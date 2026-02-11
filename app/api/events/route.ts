import { resend } from '@/lib/email/send-email';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { EmailReceivedEvent } from 'resend';

export const POST = async (request: NextRequest) => {
  const event = (await request.json()) as EmailReceivedEvent;

  if (event.type === 'email.received') {
    const { data, error } = await resend.emails.receiving.forward({
      emailId: event.data.email_id,
      to: 'kyliesowjones@gmail.com',
      from: event.data.to[0],
    });

    if (error) {
      return new NextResponse(`Error: ${error.message}`, { status: 500 });
    }

    return NextResponse.json(data);
  }

  return NextResponse.json({});
};
