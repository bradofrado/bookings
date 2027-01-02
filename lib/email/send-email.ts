import { Resend } from 'resend';
import { render } from '@react-email/render';
import { ReactElement } from 'react';

if (!process.env.RESEND_API_KEY) {
  throw new Error('RESEND_API_KEY is not set');
}

export const resend = new Resend(process.env.RESEND_API_KEY);

interface EmailRequest {
  to: string;
  subject: string;
  /** Who gets the answer when someone replies. */
  replyTo?: string;
  /** Resend delivers only one of the emails with the same key, for 24 hours. */
  idempotencyKey?: string;
  html?: string;
  react?: ReactElement;
}

export async function sendEmail(request: EmailRequest) {
  let htmlContent: string;

  if (request.react) {
    // Render React component to HTML
    htmlContent = await render(request.react);
  } else if (request.html) {
    // Use provided HTML string
    htmlContent = request.html;
  } else {
    throw new Error('Either html or react must be provided');
  }

  return resend.emails.send(
    {
      from: 'Meadow & Co <info@comeadow.com>',
      to: request.to,
      replyTo: request.replyTo,
      subject: request.subject,
      html: htmlContent,
    },
    { idempotencyKey: request.idempotencyKey }
  );
}
