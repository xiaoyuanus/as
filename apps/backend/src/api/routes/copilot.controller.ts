import { isManualOnlyPlatform } from '@gitroom/nestjs-libraries/integrations/manual-only-platforms';
import {
  Logger,
  Controller,
  Get,
  Post,
  Req,
  Res,
  Query,
  Param,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  CopilotRuntime,
  OpenAIAdapter,
  copilotRuntimeNodeHttpEndpoint,
} from '@copilotkit/runtime';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { Organization } from '@prisma/client';
import { SubscriptionService } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service';
import { MastraAgent } from '@ag-ui/mastra';
import { MastraService } from '@gitroom/nestjs-libraries/chat/mastra.service';
import { Request, Response } from 'express';
import OpenAI from 'openai';
import { RequestContext } from '@mastra/core/di';
import { PermissionsService } from '@gitroom/backend/services/auth/permissions/permissions.service';
import { CheckPolicies } from '@gitroom/backend/services/auth/permissions/permissions.ability';
import { AuthorizationActions, Sections } from '@gitroom/backend/services/auth/permissions/permission.exception.class';

export type ChannelsContext = {
  integrations: string;
  organization: string;
  canCreatePost: boolean;
  ui: string;
};

// the copilot runtime writes its own CORS headers on the response, keep them aligned with main.ts
const copilotCors = () => ({
  origin: [
    process.env.FRONTEND_URL,
    'http://localhost:6274',
    ...(process.env.MAIN_URL ? [process.env.MAIN_URL] : []),
  ],
  credentials: !process.env.NOT_SECURED,
});

@Controller('/copilot')
export class CopilotController {
  constructor(
    private _subscriptionService: SubscriptionService,
    private _mastraService: MastraService,
    private _permissionsService: PermissionsService
  ) {}
  @Post('/chat')
  chatAgent(@Req() req: Request, @Res() res: Response) {
    if (
      process.env.OPENAI_API_KEY === undefined ||
      process.env.OPENAI_API_KEY === ''
    ) {
      Logger.warn('OpenAI API key not set, chat functionality will not work');
      return;
    }

    const copilotRuntimeHandler = copilotRuntimeNodeHttpEndpoint({
      endpoint: '/copilot/chat',
      cors: copilotCors(),
      runtime: new CopilotRuntime(),
      serviceAdapter: new OpenAIAdapter({
        model: 'gpt-6.2-sol',
      }),
    });

    return copilotRuntimeHandler(req, res);
  }

  @Post('/agent')
  @CheckPolicies([AuthorizationActions.Create, Sections.WRITING_ASSISTANT])
  async agent(
    @Req() req: Request,
    @Res() res: Response,
    @GetOrgFromRequest() organization: Organization
  ) {
    const apiKey =
      process.env.POSTIZ_WRITING_OPENAI_API_KEY || process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new ServiceUnavailableException('The writing assistant is not configured.');
    }
    const mastra = await this._mastraService.mastra();
    const requestContext = new RequestContext<ChannelsContext>();
    const forwardedProps = req?.body?.body?.forwardedProps;
    const integrations = forwardedProps?.integrations;
    if (Array.isArray(integrations)) {
      forwardedProps.integrations = integrations.filter((integration) =>
        !isManualOnlyPlatform(integration?.identifier || integration?.providerIdentifier || integration?.platform)
      );
    }
    requestContext.set('integrations', forwardedProps?.integrations || []);
    const messages = req?.body?.body?.messages;
    if (Array.isArray(messages)) {
      const sanitizeChannels = (serialized: string, original: string) => {
        try {
          const channels = JSON.parse(serialized);
          if (!Array.isArray(channels)) return '';
          const allowed = channels.filter((channel) =>
            !isManualOnlyPlatform(channel?.platform || channel?.identifier || channel?.providerIdentifier)
          );
          return allowed.length === channels.length ? original :
            `\nSelected supported channels: ${JSON.stringify(allowed)}. Any excluded channel must be published manually in Antares Social.`;
        } catch {
          return '';
        }
      };
      for (const message of messages) {
        if (message?.role !== 'user' || typeof message.content !== 'string') continue;
        // Older web and iOS clients append a structured channel selection to each message.
        message.content = message.content
          .replace(/\n\[--integrations--\]\s*Use the following social media platforms: (\[[^\n]*\])\s*\[--integrations--\]/g,
            (original, serialized) => sanitizeChannels(serialized, original))
          .replace(/\n\n\[Sending context\] The user selected these target channels in the app: (\[[^\n]*\])\. Confirm these channels before publishing\./g,
            (original, serialized) => sanitizeChannels(serialized, original));
      }
    }

    requestContext.set('organization', JSON.stringify(organization));
    requestContext.set('ui', 'true');
    const publishingAbility = await this._permissionsService.check(
      organization.id,
      organization.createdAt,
      'USER',
      [[AuthorizationActions.Create, Sections.POSTS_PER_MONTH]]
    );
    requestContext.set(
      'canCreatePost',
      publishingAbility.can(AuthorizationActions.Create, Sections.POSTS_PER_MONTH)
    );

    const agents = MastraAgent.getLocalAgents({
      resourceId: organization.id,
      mastra,
      requestContext: requestContext as any,
    });

    const runtime = new CopilotRuntime({
      agents,
    });

    const copilotRuntimeHandler = copilotRuntimeNodeHttpEndpoint({
      endpoint: '/copilot/agent',
      cors: copilotCors(),
      runtime,
      serviceAdapter: new OpenAIAdapter({
        openai: new OpenAI({ apiKey }),
        model: 'gpt-6.2-sol',
      }),
    });

    return copilotRuntimeHandler(req, res);
  }

  @Get('/credits')
  calculateCredits(
    @GetOrgFromRequest() organization: Organization,
    @Query('type')
    type: 'ai_images' | 'ai_videos' | 'clipping_minutes'
  ) {
    return this._subscriptionService.checkCredits(
      organization,
      type || 'ai_images'
    );
  }

  @Get('/:thread/list')
  @CheckPolicies([AuthorizationActions.Create, Sections.WRITING_ASSISTANT])
  async getMessagesList(
    @GetOrgFromRequest() organization: Organization,
    @Param('thread') threadId: string
  ): Promise<any> {
    const mastra = await this._mastraService.mastra();
    const memory = await mastra.getAgent('postiz').getMemory();
    try {
      return await memory.recall({
        resourceId: organization.id,
        threadId,
      });
    } catch (err) {
      Logger.warn(`Could not recall messages for thread ${threadId}: ${err}`);
      return { messages: [] };
    }
  }

  @Get('/list')
  @CheckPolicies([AuthorizationActions.Create, Sections.WRITING_ASSISTANT])
  async getList(@GetOrgFromRequest() organization: Organization) {
    const mastra = await this._mastraService.mastra();
    const memory = await mastra.getAgent('postiz').getMemory();
    const list = await memory.listThreads({
      filter: { resourceId: organization.id },
      perPage: 100000,
      page: 0,
      orderBy: { field: 'createdAt', direction: 'DESC' },
    });

    return {
      threads: list.threads.map((p) => ({
        id: p.id,
        title: p.title,
      })),
    };
  }
}
