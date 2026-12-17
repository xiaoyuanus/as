import { getAuth, getContext } from '@gitroom/nestjs-libraries/chat/async.storage';

export const checkAuth = (
  inputData: any,
  context: any
) => {
  if (getContext()?.mcpPlanAllowed === false) {
    throw new Error('Your Antares Social plan does not include MCP access. Manage your subscription at https://antaressocial.com/billing.');
  }
  const auth = getAuth();
  const authInfo = context?.mcp?.extra?.authInfo || auth;
  if (authInfo && context?.requestContext) {
    (context.requestContext as any).set(
      'organization',
      JSON.stringify(authInfo)
    );
    (context.requestContext as any).set('ui', 'false');
  }
};
