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

@Injectable()
export class LoadToolsService {
  constructor(private _moduleRef: ModuleRef) {}

  async loadTools(mcpOnly = false) {
    return (
      await Promise.all<{ name: string; tool: any }>(
        toolList
          .map(
            (p) =>
              this._moduleRef.get(p, { strict: false }) as AgentToolInterface
          )
          .filter((p) => !!p.mcpOnly === mcpOnly)
          .filter((p) => !p.available || p.available())
          .map(async (p) => ({
            name: p.name as string,
            tool: await p.run(),
          }))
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
      description: 'Antares Social assistant for chat and social media copy',
      instructions: `
        You are the Antares Social writing assistant. Help users chat, brainstorm,
        draft, revise, and translate social media copy. Reply in the user's language.
        If asked to generate or edit an image or video, explain that this assistant
        does not support image or video generation or editing. Offer to help write
        a caption, storyboard, or script instead.
        If asked to publish or schedule a post, explain that you can prepare the
        copy and the user can publish or schedule it in the post editor.
        Never claim to have created media, modified a post, or published anything.
      `,
      model: openai('gpt-6.2-sol'),
      tools: {},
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
