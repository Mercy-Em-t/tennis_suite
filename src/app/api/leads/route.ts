import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiLimiter, getIpIdentifier } from '@/lib/rate-limit';
import { parseJsonBody } from '@/lib/http/parse-json';

const LeadInputSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().max(120).optional(),
  service: z.string().trim().min(1).max(120),
});

export async function POST(request: Request) {
  const { success } = await apiLimiter.limit(`leads:${getIpIdentifier(request)}`);
  if (!success) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const validated = LeadInputSchema.safeParse(parsed.data);
  if (!validated.success) {
    return NextResponse.json(
      { error: 'Invalid lead input', details: validated.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const { email, name, service } = validated.data;
    const lead = await prisma.lead.create({
      data: { email, name, service }
    });

    return NextResponse.json({ success: true, lead });
  } catch {
    return NextResponse.json({ error: 'Failed to capture lead' }, { status: 400 });
  }
}
