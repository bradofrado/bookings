import { expect, it, vi } from 'vitest';
import type { NextRequest } from 'next/server';

const forward = vi.hoisted(() => {
  process.env.RESEND_WEBHOOK_SECRET = 'test';
  return vi.fn(async () => ({ data: { id: '1' }, error: null }));
});
vi.mock('@/lib/email/send-email', () => ({
  resend: {
    webhooks: {
      verify: () => ({
        type: 'email.received',
        data: { email_id: 'email-1', from: 'ana@example.com', to: ['hello@comeadow.com'] },
      }),
    },
    emails: { receiving: { forward } },
  },
}));

it('forwards received email to BOOKING_NOTIFICATION_EMAIL', async () => {
  const { POST } = await import('./route');

  const response = await POST(new Request('http://localhost', { method: 'POST' }) as NextRequest);

  expect(response.status).toBe(200);
  expect(forward).toHaveBeenCalledWith(expect.objectContaining({ to: 'bookings@example.com' }));
});
