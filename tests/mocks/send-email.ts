import { vi } from 'vitest';
import type { sendEmail as realSendEmail } from '@/lib/email/send-email';

type EmailRequest = Parameters<typeof realSendEmail>[0];

/** Every email the code under test tried to send. Emptied before each test. */
export const sentEmails: EmailRequest[] = [];

/** Use `mockImplementationOnce` to make an email fail. */
export const sendEmail = vi.fn<typeof realSendEmail>(async (request) => {
  sentEmails.push(request);
  return { data: { id: `test-${sentEmails.length}` }, error: null, headers: null };
});
