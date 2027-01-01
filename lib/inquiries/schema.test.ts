import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getFieldErrors, inquirySchema, type InquiryInput } from './schema';

const valid: InquiryInput = {
  name: 'Ana Client',
  email: 'ana@example.com',
  contactMethod: 'email',
  service: 'couple',
  locationIds: [1],
  dates: [{ date: '2030-01-20', timeOfDay: 'evening' }],
  message: 'Hello',
};
const on = (...dates: string[]) => ({
  dates: dates.map((date) => ({ date, timeOfDay: 'flexible' as const })),
});

function errors(change: Partial<InquiryInput>) {
  const result = inquirySchema.safeParse({ ...valid, ...change });
  return result.success ? {} : getFieldErrors(result.error);
}
const fields = (change: Partial<InquiryInput>) => Object.keys(errors(change));

beforeEach(() => {
  // 22:30 on January 14 in Denver.
  vi.useFakeTimers({ now: new Date('2030-01-15T05:30:00Z'), toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('inquirySchema', () => {
  it('accepts a request without the optional fields', () => {
    expect(errors({})).toEqual({});
  });

  it.each<[string, Partial<InquiryInput>, string]>([
    ['no name', { name: '  ' }, 'name'],
    ['a long name', { name: 'a'.repeat(256) }, 'name'],
    ['no email', { email: '' }, 'email'],
    ['a wrong email', { email: 'ana@' }, 'email'],
    ['no contact method', { contactMethod: '' }, 'contactMethod'],
    ['an unknown contact method', { contactMethod: 'fax' }, 'contactMethod'],
    ['text without a phone number', { contactMethod: 'text', phone: ' ' }, 'phone'],
    ['a long phone number', { phone: '5'.repeat(51) }, 'phone'],
    ['no service', { service: '' }, 'service'],
    ['no location', { locationIds: [], otherLocation: ' ' }, 'locationIds'],
    ['a long location', { otherLocation: 'a'.repeat(301) }, 'otherLocation'],
    ['no dates', on(), 'dates'],
    ['four dates', on('2030-02-01', '2030-02-02', '2030-02-03', '2030-02-04'), 'dates'],
    ['the same date twice', on('2030-02-01', '2030-02-01'), 'dates'],
    ['a date that does not exist', on('2030-02-30'), 'dates'],
    ['a past date', on('2030-01-13'), 'dates'],
    ['today in Denver', on('2030-01-14'), 'dates'],
    ['a long Instagram handle', { instagram: 'a'.repeat(101) }, 'instagram'],
    ['a long referral', { referral: 'a'.repeat(301) }, 'referral'],
    ['no message', { message: ' \n ' }, 'message'],
    ['a long message', { message: 'a'.repeat(5001) }, 'message'],
  ])('refuses %s', (_, change, field) => {
    expect(fields(change)).toEqual([field]);
  });

  it.each<[string, Partial<InquiryInput>]>([
    ['tomorrow in Denver, which is already today in UTC', on('2030-01-15')],
    ['three dates', on('2030-02-01', '2030-02-02', '2030-02-03')],
    ['flexible without dates', { ...on(), datesFlexible: true }],
    ['flexible with a date that is ignored', { ...on('2020-01-01'), datesFlexible: true }],
    ['text with a phone number', { contactMethod: 'text', phone: '555-0100' }],
    ['only an own location', { locationIds: [], otherLocation: 'A barn' }],
    ['a message of 5,000 characters', { message: 'a'.repeat(5000) }],
  ])('accepts %s', (_, change) => {
    expect(errors(change)).toEqual({});
  });

  it('reports every field of an empty form at once', () => {
    expect(
      fields({
        name: '', email: '', contactMethod: '', service: '', locationIds: [], dates: [], message: '',
      }).sort()
    ).toEqual(['contactMethod', 'dates', 'email', 'locationIds', 'message', 'name', 'service']);
  });

  it('puts a name on one line and keeps the lines of a message', () => {
    expect(
      inquirySchema.parse({ ...valid, name: ' Ana\r\nBcc: x ', message: 'One\n\nTwo ' })
    ).toMatchObject({ name: 'Ana Bcc: x', message: 'One\n\nTwo' });
  });
});
