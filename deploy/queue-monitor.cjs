// Runs separately from the worker so a stalled Nest process cannot silence it.
// This VPS has one orchestrator. Do not use this PID-based recovery across hosts.
const fs = require('node:fs');
const { promisify } = require('node:util');
const { Connection, Client } = require('@temporalio/client');
const pm2 = require('pm2');
const describe = promisify(pm2.describe.bind(pm2));
const sleep = promisify(setTimeout);
const minute = 60_000;
const cooldownFile = '/tmp/antares-orchestrator-recovery';

// Older releases run pnpm -> dotenv -> node. Only signal the actual listener
// owned by PM2's orchestrator tree. Never kill by port alone or use SIGKILL.
async function listener() {
  const [proc] = await describe('orchestrator');
  if (proc?.pm2_env.status !== 'online' || proc.pid <= 1) return;
  const port = Number(process.env.ORCHESTRATOR_PORT || 3002);
  const sockets = ['tcp6', 'tcp'].flatMap((name) =>
    fs.readFileSync('/proc/net/' + name, 'utf8').trim().split('\n')
      .map((line) => line.trim().split(/\s+/))
      .filter((row) => row[3] === '0A' && parseInt(row[1].split(':')[1], 16) === port)
      .map((row) => 'socket:[' + row[9] + ']')
  );
  if (sockets.length !== 1) return;
  let pid = proc.pid;
  while (pid > 1) {
    const args = fs.readFileSync('/proc/' + pid + '/cmdline', 'utf8').split('\0');
    if (args.some((arg) => arg.endsWith('/apps/orchestrator/src/main.js')) &&
        fs.readdirSync('/proc/' + pid + '/fd').some((fd) =>
          sockets.includes(fs.readlinkSync('/proc/' + pid + '/fd/' + fd)))) return pid;
    const children = fs.readFileSync('/proc/' + pid + '/task/' + pid + '/children', 'utf8').trim().split(/\s+/);
    if (children.length !== 1) return;
    pid = Number(children[0]);
  }
}

async function stalled(client) {
  const response = await client.connection.workflowService.describeTaskQueue({
    namespace: client.options.namespace,
    taskQueue: { name: 'main', kind: 1 },
    apiMode: 1, // Enhanced DescribeTaskQueue, unversioned workflow tasks.
    taskQueueTypes: [1],
    reportStats: true,
    reportPollers: true,
  });
  const queue = response.versionsInfo?.['']?.typesInfo?.[1];
  // Idle queues and slow video processing are healthy. Require actual waiting
  // work AND no recent pollers. Missing statistics never authorize a restart.
  return Number(queue?.stats?.approximateBacklogCount) > 0 &&
    Number(queue.stats.approximateBacklogAge?.seconds) >= 180 &&
    queue.pollers?.length === 0;
}

async function busy(client) {
  // Sleeping scheduled workflows are durable. Pending activities may already
  // have sent a request to a provider, so never resubmit or cancel them here.
  for await (const run of client.workflow.list({ query: 'ExecutionStatus="Running"' })) {
    const info = await client.workflow.getHandle(run.workflowId, run.runId).describe();
    if (info.raw.pendingActivities?.length) return true;
  }
  return false;
}

async function check(client, state, getPid = listener, signal = process.kill) {
  const pid = await getPid();
  if (!pid || pid !== state.pid) state.failures = 0;
  state.pid = pid;
  if (!pid || !(await stalled(client))) {
    state.failures = 0;
    return;
  }
  console.warn('Temporal main backlog without pollers', ++state.failures);
  if (state.failures < 3) return;
  // Persist the one-hour limit across monitor restarts in this container.
  if (fs.existsSync(cooldownFile) &&
      Date.now() - fs.statSync(cooldownFile).mtimeMs < 60 * minute) return;
  if (await busy(client) || !(await stalled(client)) || (await getPid()) !== pid) return;
  fs.writeFileSync(cooldownFile, String(pid), { mode: 0o600 });
  console.warn('Graceful restart requested for orchestrator', pid);
  signal(pid, 'SIGTERM');
  state.failures = 0;
}

async function monitor() {
  const connection = await Connection.connect({
    address: process.env.TEMPORAL_ADDRESS || 'localhost:7233',
    tls: process.env.TEMPORAL_TLS === 'true' ? true : undefined,
    apiKey: process.env.TEMPORAL_API_KEY || undefined,
  });
  const client = new Client({ connection, namespace: process.env.TEMPORAL_NAMESPACE || 'default' });
  const state = { failures: 0 };
  if (process.argv.includes('--check')) {
    console.log({ pid: await listener(), stalled: await stalled(client), busy: await busy(client) });
    await connection.close();
    pm2.disconnect();
    return;
  }
  while (true) {
    await sleep(minute);
    try {
      await connection.withDeadline(Date.now() + 30000, () => check(client, state));
    } catch (err) {
      // A failed observation is not evidence of a failed worker.
      state.failures = 0;
      console.error('Queue observation failed', err.message);
    }
  }
}

module.exports = { check };

if (require.main === module) pm2.connect((error) => {
  if (error) throw error;
  monitor().catch((err) => {
    console.error('Queue monitor stopped', err.message);
    process.exit(1);
  });
});
