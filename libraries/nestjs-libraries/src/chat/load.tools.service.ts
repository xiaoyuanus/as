import { withExternalPlatformAccess, manualOnlyPlatforms } from '@gitroom/nestjs-libraries/integrations/external-platform-policy';
import { Injectable } from '@nestjs/common';
import { Agent } from '@mastra/core/agent';
import { createOpenAI } from '@ai-sdk/openai';
import { Memory } from '@mastra/memory';
import { pStore } from '@gitroom/nestjs-libraries/chat/mastra.store';
import { array, object, string } from 'zod';
import { ModuleRef } from '@nestjs/core';
import { toolList } from '@gitroom/nestjs-libraries/chat/tools/tool.list';
import { AgentToolInterface } from '@gitroom/nestjs-libraries/chat/agent.tool.interface';

export const AgentState = object({
  proverbs: array(string()).default([]),
});

const writingTools = new Set([
  'integrationList',
  'integrationSchema',
  'triggerTool',
  'mediaListTool',
  'integrationSchedulePostTool',
]);

@Injectable()
export class LoadToolsService {
  constructor(private _moduleRef: ModuleRef) {}

  async loadTools(mcpOnly = false, allowedNames?: ReadonlySet<string>) {
    return (
      await Promise.all<{ name: string; tool: any }>(
        toolList
          .map(
            (p) =>
              this._moduleRef.get(p, { strict: false }) as AgentToolInterface
          )
          .filter((p) => !!p.mcpOnly === mcpOnly)
          .filter((p) => !allowedNames || allowedNames.has(p.name))
          .filter((p) => !p.available || p.available())
          .map(async (p) => {
            const tool = await p.run();
            const execute = tool.execute;
            if (execute) {
              tool.execute = (...args: Parameters<typeof execute>) =>
                withExternalPlatformAccess(() => execute.apply(tool, args));
            }
            return { name: p.name as string, tool };
          })
      )
    ).reduce(
      (all, current) => ({
        ...all,
        [current.name]: current.tool,
      }),
      {} as Record<string, any>
    );
  }

  // Tools a self-hosted instance must have to connect through the relay
  // (every install has them, whatever features it configured)
  coreToolNames() {
    return toolList
      .map(
        (p) => this._moduleRef.get(p, { strict: false }) as AgentToolInterface
      )
      .filter((p) => !p.mcpOnly && !p.available && !p.optionalOnSelfHosted)
      .map((p) => p.name);
  }

  async agent() {
    const openai = createOpenAI({
      apiKey: process.env.POSTIZ_WRITING_OPENAI_API_KEY || process.env.OPENAI_API_KEY,
    });
    return new Agent({
      id: 'postiz',
      name: 'postiz',
      description: 'Antares Social assistant for social media copy and posting',
      instructions: () => `
        Current time (UTC): ${new Date().toISOString()}.
        You are the Antares Social writing assistant. Help users chat, brainstorm,
        draft, revise, and translate social media copy. Reply in the user's language.
        If asked to generate or edit an image or video, explain that this assistant
        does not support image or video generation or editing. Offer to help write
        a caption, storyboard, or script instead.
        You can draft, schedule, or publish posts to connected channels using
        media the user has already uploaded. Use attachments selected in the
        current request, or find the requested file with mediaListTool. Never
        invent an attachment URL or upload media from a URL.
        YouTube and other manual-only platforms (${[...manualOnlyPlatforms].join(', ')})
        cannot be connected, read, scheduled, or published through this agent.
        If asked to publish to one of them, tell the user to publish manually in
        the Antares Social editor at https://antaressocial.com/launches. You may
        still help write a title, description, or script from user-provided text.
        Before posting, identify the channel and check its rules with
        integrationSchema. Show the final copy, attachments, channel, and
        publish time, and wait for the user's confirmation before using
        integrationSchedulePostTool. Report what the tool actually did.
      `,
      model: openai('gpt-6.2-sol'),
      tools: await this.loadTools(false, writingTools),
      memory: new Memory({
        storage: pStore,
        options: {
          generateTitle: true,
          workingMemory: {
            enabled: true,
            schema: AgentState,
          },
        },
      }),
    });
  }
}
