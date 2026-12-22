import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';

import { verifyToken } from '@/lib/auth';
import { sendTemplateEmail } from '@/lib/mail/dispatch';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const tokenMatch = cookieHeader.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const payload = await verifyToken(token);
    if (!payload || !payload.sub) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { franchiseName, categories } = await request.json();
    const { id: tournamentId } = await params;

    if (!tournamentId || !franchiseName) {
      return NextResponse.json({ error: 'Missing checkout context' }, { status: 400 });
    }

    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: { registrationPhase: true, updatedAt: true, name: true }
    });

    if (!tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    let isLateRegistration = false;

    if (tournament.registrationPhase === 'CLOSED') {
      return NextResponse.json({ error: 'Registration is closed for this tournament.' }, { status: 403 });
    } else if (tournament.registrationPhase === 'PRE_REGISTRATION') {
      return NextResponse.json({ error: 'Registration has not opened yet.' }, { status: 403 });
    } else if (tournament.registrationPhase === 'LATE') {
      isLateRegistration = true;
    }

    const categoryList: string[] = categories || [];

    // Wrap in a transaction to ensure atomic Ledger writing + Team creation
    // Using Serializable isolation level to guarantee absolute consistency for financial ledgers
    await prisma.$transaction(async (tx) => {
      // 1. Finalize Team
      if (categoryList.length === 0) {
        await tx.team.create({
          data: {
            franchiseName,
            tournamentId,
            categories: JSON.stringify(["Open"]),
            isLateRegistration,
            players: { connect: { id: payload.sub } }
          }
        });
      } else {
        for (const cat of categoryList) {
          await tx.team.create({
            data: {
              franchiseName,
              tournamentId,
              categories: JSON.stringify([cat]),
              isLateRegistration,
              players: { connect: { id: payload.sub } }
            }
          });
        }
      }

      // 2. Automate Ledgers (Simulating $150 entry fee, $7.50 platform cut)
      const ENTRY_FEE = 150;
      const PLATFORM_FEE_PERCENT = 5.0;
      const platformCut = ENTRY_FEE * (PLATFORM_FEE_PERCENT / 100);

      await tx.rainmakerFee.create({
        data: {
          tournamentId,
          brokerName: 'Stripe Gateway (Mock)',
          dealAmount: ENTRY_FEE,
          feePercent: PLATFORM_FEE_PERCENT,
          payoutAmount: platformCut
        }
      });

      // 3. Mock Partner Payout (e.g., local club gets 10%)
      await tx.partnerPayout.create({
        data: {
          tournamentId,
          partnerName: 'Local Country Club',
          service: 'FACILITY_FEE',
          amountOwed: ENTRY_FEE * 0.10,
          status: 'PENDING'
        }
      });
    }, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 5000, // default is 2000
      timeout: 10000 // default is 5000
    });

    // Send registration confirmation asynchronously
    prisma.user.findUnique({ where: { id: payload.sub } }).then(user => {
      if (user) {
        sendTemplateEmail({
          to: user.email,
          template: 'system_notification',
          variables: {
            brand_name: 'Tennis Suite',
            alert_title: 'Tournament Registration Confirmed',
            alert_body: `You have successfully registered for ${tournament.name || 'the tournament'} with team: ${franchiseName}.`,
            timestamp: new Date().toISOString()
          }
        }).catch(e => console.error('Failed to send registration confirmation:', e));
      }
    });

    return NextResponse.json({ success: true, message: 'Checkout and ledgering complete' });
  } catch (error) {
    console.error('[tournaments/[id]/register/POST]', error);
    return NextResponse.json({ error: 'Payment processing failed' }, { status: 500 });
  }
}
