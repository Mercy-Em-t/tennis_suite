import { verifyToken } from '@/lib/auth';
import { MessageObject, OsiErrorCode } from './types';
import { serverApplicationLayer } from './ServerApplicationModule';

export class ServerSessionModule {
  public async receive(message: MessageObject) {
    // 1. Real JWT Session Validation
    const token = message.header.session_id;
    if (!token || token === 'invalid_token' || token === 'auth_token_here') {
      return {
        status: 'failure',
        error_code: OsiErrorCode.ERR_SESSION_EXPIRED,
        message: 'Session token is invalid or expired.',
        suggested_action: 'Please log in again.',
      };
    }

    const decoded = await verifyToken(token);
    if (!decoded) {
      return {
        status: 'failure',
        error_code: OsiErrorCode.ERR_SESSION_EXPIRED,
        message: 'Session token is invalid or expired.',
        suggested_action: 'Please log in again.',
      };
    }

    // 2. Bind verified caller identity for SUPPORT_AGENT (prevent cross-player IDOR)
    const activeRole = (
      decoded.context?.activeRole ||
      decoded.roles?.[0] ||
      'PLAYER'
    ).toUpperCase();

    const sanitizedPayload =
      message.header.recipient_id === 'SUPPORT_AGENT' &&
      activeRole !== 'ADMIN' &&
      activeRole !== 'HOST' &&
      message.payload &&
      typeof message.payload === 'object'
        ? { ...message.payload, playerId: decoded.sub }
        : message.payload;

    // 3. Hand off to L7 (Application Layer)
    return await serverApplicationLayer.processMessage({
      ...message,
      payload: sanitizedPayload,
    });
  }
}

export const serverSessionLayer = new ServerSessionModule();
