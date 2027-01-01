import { beforeEach, vi } from 'vitest';
import { sentEmails } from './mocks/send-email';

// No test may send real email: the module is replaced, and the key is gone in
// case a test loads the real one.
delete process.env.RESEND_API_KEY;
process.env.BOOKING_NOTIFICATION_EMAIL = 'bookings@example.com';
vi.mock('@/lib/email/send-email', () => import('./mocks/send-email'));

// The real package throws when it is loaded outside of Next.js.
vi.mock('server-only', () => ({}));

beforeEach(() => {
  sentEmails.length = 0;
});
