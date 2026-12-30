const test = require('node:test');
const assert = require('node:assert/strict');
const { mock } = require('node:test');
const fs = require('node:fs');
const { check } = require('./queue-monitor.cjs');

test('only restart a persistently unattended queue, never replay posts', async (t) => {
  let cooling = false;
  t.mock.method(fs, 'existsSync', () => cooling);
  t.mock.method(fs, 'statSync', () => ({ mtimeMs: Date.now() }));
  t.mock.method(fs, 'writeFileSync', () => { cooling = true; });
  const signal = mock.fn();
  const queue = {
    stats: { approximateBacklogCount: 1, approximateBacklogAge: { seconds: 200 } },
    pollers: [],
  };
  let uploading = true;
  const client = {
    options: { namespace: 'default' },
    connection: { workflowService: {
      describeTaskQueue: () => ({ versionsInfo: { '': { typesInfo: { 1: queue } } } }),
    } },
    workflow: {
      list: () => [{ workflowId: 'post-test', runId: 'original' }],
      getHandle: () => ({
        describe: () => ({ raw: { pendingActivities: uploading ? [{}] : [] } }),
      }),
    },
  };
  const state = { failures: 0 };
  const tick = () => check(client, state, () => 42, signal);
  for (let i = 0; i < 3; i++) await tick();
  assert.equal(signal.mock.callCount(), 0);
  uploading = false;
  queue.pollers = [{}];
  await tick();
  queue.pollers = [];
  await tick();
  await tick();
  assert.equal(signal.mock.callCount(), 0);
  await tick();
  for (let i = 0; i < 4; i++) await tick();
  assert.deepEqual(signal.mock.calls.map((call) => call.arguments), [[42, 'SIGTERM']]);
});
