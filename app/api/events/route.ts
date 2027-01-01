import { BOOKING_NOTIFICATION_EMAIL } from '@/lib/email/booking-notification-email';
import { resend } from '@/lib/email/send-email';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

const resendWebhookSecret = process.env.RESEND_WEBHOOK_SECRET;
if (!resendWebhookSecret) {
  throw new Error('RESEND_WEBHOOK_SECRET is not set');
}

export const POST = async (request: NextRequest) => {
  try {
    const payload = await request.text();

    // Throws an error if the webhook is invalid
    // Otherwise, returns the parsed payload object
    const event = resend.webhooks.verify({
      payload,
      headers: {
        id: request.headers.get('svix-id') ?? '',
        timestamp: request.headers.get('svix-timestamp') ?? '',
        signature: request.headers.get('svix-signature') ?? '',
      },
      webhookSecret: resendWebhookSecret,
    });

    if (event.type === 'email.received') {
      const { data, error } = await resend.emails.receiving.forward({
        emailId: event.data.email_id,
        passthrough: false,
        to: BOOKING_NOTIFICATION_EMAIL,
        from: `Meadow & Co <${event.data.to[0]}>`,
        html: `<p>from ${event.data.from}</p>`,
      });

      if (error) {
        return new NextResponse(`Error: ${error.message}`, { status: 500 });
      }

      return NextResponse.json(data);
    }

    return NextResponse.json({});

    // Handle the result after validating it
  } catch {
    return new NextResponse('Invalid webhook', { status: 400 });
  }
};
