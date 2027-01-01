import type { sendEmail as realSendEmail } from '@/lib/email/send-email';

type EmailRequest = Parameters<typeof realSendEmail>[0];

/** Every email the code under test tried to send. Emptied before each test. */
export const sentEmails: EmailRequest[] = [];

export const sendEmail: typeof realSendEmail = async (request) => {
  sentEmails.push(request);
  return { data: { id: `test-${sentEmails.length}` }, error: null, headers: null };
};
