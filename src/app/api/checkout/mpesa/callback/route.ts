import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { parseJsonBody } from '@/lib/http/parse-json';

export async function POST(request: Request) {
  try {
    const secret = process.env.GATEWAY_WEBHOOK_SECRET;
    if (!secret) {
      return NextResponse.json(
        { error: 'Webhook secret not configured' },
        { status: 503 }
      );
    }

    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const bodyResult = await parseJsonBody<Record<string, any>>(request);
    if (!bodyResult.ok) return bodyResult.response;
    const payload = bodyResult.data && typeof bodyResult.data === 'object' ? bodyResult.data : {};

    if (!payload.gateway_transaction_id || !payload.source_reference) {
      return NextResponse.json({ error: 'Invalid callback payload' }, { status: 400 });
    }

    const { status, amount, mpesa_receipt, raw_result_code, raw_result_desc, source_reference } =
      payload;
    const isSuccess = status === 'COMPLETED';

    logger.info(
      `Gateway Callback Received: ${raw_result_code} - ${raw_result_desc}. Receipt: ${mpesa_receipt}`
    );

    if (isSuccess) {
      logger.info(
        `Payment of KES ${amount} successful for ${source_reference}. Receipt: ${mpesa_receipt}`
      );
      const team = await prisma.team.findFirst({
        where: { stripeSessionId: source_reference },
      });
      if (team) {
        await prisma.team.update({
          where: { id: team.id },
          data: { paymentStatus: 'REGISTERED' },
        });
      }
    } else {
      logger.warn(`Gateway Payment Failed. Reason: ${raw_result_desc}`);
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  } catch (error) {
    logger.error('M-Pesa Callback Processing Error', {}, error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
