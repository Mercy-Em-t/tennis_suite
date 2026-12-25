import { NextResponse } from 'next/server';
import { sendRawEmail } from '@/lib/mail/dispatch';
import { apiLimiter, getIpIdentifier } from '@/lib/rate-limit';
import { ContactSubmissionSchema, escapeHtml } from '@/lib/schemas';
import { parseJsonBody } from '@/lib/http/parse-json';

export async function POST(request: Request) {
  try {
    const ip = getIpIdentifier(request);
    const { success: allowed } = await apiLimiter.limit(`contact:${ip}`);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Too many contact requests. Please try again shortly.' },
        { status: 429 }
      );
    }

    const bodyResult = await parseJsonBody(request);
    if (!bodyResult.ok) return bodyResult.response;
    const rawBody = bodyResult.data;
    const parsed = ContactSubmissionSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid contact submission.', issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { name, email, message } = parsed.data;
    const inboxEmail = process.env.CONTACT_INBOX_EMAIL || 'support@tmsavannah.com';

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replace(/\n/g, '<br />');

    const result = await sendRawEmail({
      to: inboxEmail,
      replyTo: email,
      subject: `New Contact from ${name}`,
      html: `<p><strong>Name:</strong> ${safeName}</p><p><strong>Email:</strong> ${safeEmail}</p><p><strong>Message:</strong></p><p>${safeMessage}</p>`,
      messageType: 'transactional',
    });

    if (!result?.success) {
      return NextResponse.json(
        { error: 'Failed to deliver message. Please try again later.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Message received. We will be in touch shortly.',
    });
  } catch (error) {
    console.error('Contact form error:', error);
    return NextResponse.json({ error: 'Failed to submit form' }, { status: 500 });
  }
}
