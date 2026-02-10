import { Resend } from 'resend';

if (!process.env.RESEND_API_KEY) {
  throw new Error('RESEND_API_KEY is not set');
}

export const resend = new Resend(process.env.RESEND_API_KEY);

interface EmailRequest {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail(request: EmailRequest) {
  return resend.emails.send({
    from: 'Meadow & Co <info@comeadow.com>',
    to: request.to,
    subject: request.subject,
    html: request.html,
  });
}
