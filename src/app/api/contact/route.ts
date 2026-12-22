import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(request: Request) {
  try {
    const data = await request.json();
    
    // Connect to the SMTP server at tms-mail.tmsavannah.com
    const transporter = nodemailer.createTransport({
      host: 'tms-mail.tmsavannah.com',
      port: 587, // standard SMTP port, could also be 465 or 25
      secure: false, // true for 465, false for other ports
      // auth: { user: '...', pass: '...' } // Omitted if unauthenticated
    });

    await transporter.sendMail({
      from: '"Tennis Suite Contact" <no-reply@tennissuite.dev>',
      to: 'memurugat@gmail.com', // Updated to use the requested email
      subject: `New Contact from ${data.name}`,
      text: `Name: ${data.name}\nEmail: ${data.email}\n\nMessage:\n${data.message}`,
      html: `<p><strong>Name:</strong> ${data.name}</p><p><strong>Email:</strong> ${data.email}</p><p><strong>Message:</strong></p><p>${data.message}</p>`
    });
    
    console.log('[Contact Us Submission]', data);
    
    return NextResponse.json({ success: true, message: 'Message received. We will be in touch shortly.' });
  } catch (error) {
    console.error('Contact form error:', error);
    return NextResponse.json({ error: 'Failed to submit form' }, { status: 500 });
  }
}
