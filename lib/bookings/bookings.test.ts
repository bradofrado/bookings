import { describe, expect, it } from 'vitest';
import type {
  BookingAvailability,
  BookingAvailabilityException,
  BookingLocation,
  BookingRequestWithDetails,
} from '@/lib/types/booking.types';
import { getFinalLocation, getFirstSession, getMainDate } from './details';
import { getEmailHref, getInstagramHref, getPhoneHref } from './links';
import { getTimeWarning } from './time-warning';

const empty: BookingRequestWithDetails = {
  id: 1, name: 'Ana', email: 'ana@example.com', phone: null, contactMethod: null, serviceId: null,
  locationId: null, requestedDate: null, requestedTime: null, preferredDates: null,
  datesFlexible: false, preferredLocations: null, otherLocation: null, instagramHandle: null,
  referralSource: null, scheduledDate: null, scheduledTime: null, ipHash: null, status: 'pending',
  notes: null, customLocation: false, confirmedAt: null, createdAt: new Date(0),
  updatedAt: new Date(0), service: null, location: null,
};
const old = { ...empty, serviceId: 1, locationId: 2, requestedDate: '2030-01-16', requestedTime: '17:00:00' };
const full: BookingRequestWithDetails = {
  ...empty,
  serviceId: 1,
  preferredDates: [
    { date: '2030-01-22', timeOfDay: 'evening' },
    { date: '2030-01-15', timeOfDay: 'flexible' },
  ],
  preferredLocations: [{ id: 2, name: 'Lake' }, { id: 1, name: 'Park' }],
  otherLocation: 'A barn',
};
const scheduled = { scheduledDate: '2030-02-01', scheduledTime: '09:30:00', status: 'confirmed' };

describe('getMainDate', () => {
  it.each([
    ['the final time', { ...full, ...scheduled }, 'Feb 1, 2030', '9:30 AM'],
    ['the first preferred date', full, 'Jan 22, 2030', 'Preferred, evening'],
    ['the requested time', old, 'Jan 16, 2030', 'Requested, 5:00 PM'],
    ['that the client is flexible', { ...empty, datesFlexible: true }, 'Flexible', undefined],
    ['that nothing is set', empty, 'Not set', undefined],
  ])('shows %s', (_, booking, date, detail) => {
    expect(getMainDate(booking)).toEqual({ date, detail });
  });
});

describe('getFirstSession', () => {
  it.each([
    ['an old booking', old, { serviceId: 1, date: '2030-01-16', time: '17:00', locationId: 2, otherLocation: '' }],
    ['a full request', full, { serviceId: 1, date: '2030-01-22', time: '', locationId: 2, otherLocation: '' }],
    [
      'a location that is no longer offered',
      { ...full, preferredLocations: [{ id: 9, name: 'Closed field' }] },
      { serviceId: 1, date: '2030-01-22', time: '', locationId: null, otherLocation: 'Closed field' },
    ],
    [
      'the client\'s own idea',
      { ...empty, datesFlexible: true, otherLocation: 'A beach' },
      { serviceId: null, date: '', time: '', locationId: null, otherLocation: 'A beach' },
    ],
    [
      'a confirmed session with a typed location',
      { ...full, ...scheduled },
      { serviceId: 1, date: '2030-02-01', time: '09:30', locationId: null, otherLocation: 'A barn' },
    ],
  ])('starts with %s', (_, booking, expected) => {
    expect(getFirstSession(booking, [1, 2])).toEqual(expected);
  });
});

it('getFinalLocation keeps the client\'s own idea apart until a time is set', () => {
  const park = { name: 'Park' } as BookingLocation;
  expect(getFinalLocation(full)).toBeUndefined();
  expect(getFinalLocation({ ...full, ...scheduled })).toEqual({ name: 'A barn' });
  expect(getFinalLocation({ ...full, ...scheduled, location: park })).toBe(park);
});

describe('links', () => {
  it.each([
    ['ana.photo_1', 'https://www.instagram.com/ana.photo_1/'],
    [' @ana ', 'https://www.instagram.com/ana/'],
    ['https://instagram.com/ana/?hl=en', 'https://www.instagram.com/ana/'],
    ['javascript:alert(1)', undefined],
    ['https://evil.example/ana', undefined],
    ['@ana/../../evil', undefined],
    ['..', undefined],
    ['ana and ben', undefined],
    ['a'.repeat(31), undefined],
    ['', undefined],
  ])('reads the Instagram handle %j', (text, href) => {
    expect(getInstagramHref(text)).toBe(href);
  });

  it('keeps an email address from adding anything else', () => {
    expect(getEmailHref('ana+1@example.com')).toBe('mailto:ana%2B1@example.com');
    expect(getEmailHref('a@b.co?bcc=c@d.co')).toBe('mailto:a@b.co%3Fbcc%3Dc@d.co');
  });

  it.each([
    ['(801) 555-0100', 'tel:8015550100'],
    ['+44 20 7946 0000', 'tel:+442079460000'],
    ['555-0100 x12', 'tel:5550100'],
    ['none', undefined],
  ])('reads the phone number %j', (text, href) => {
    expect(getPhoneHref(text)).toBe(href);
  });
});

describe('getTimeWarning', () => {
  // January 15, 2030 is a Tuesday.
  const slot = {
    dayOfWeek: 2, startTime: '09:00:00', endTime: '17:00:00', isActive: true,
    effectiveFrom: null, effectiveUntil: null,
  } as BookingAvailability;
  const exception = (values: Partial<BookingAvailabilityException>) =>
    ({ date: '2030-01-15', type: 'blackout', allDay: false, startTime: null, endTime: null, ...values }) as BookingAvailabilityException;
  const warn = (
    time: string,
    exceptions: BookingAvailabilityException[] = [],
    availability = [slot],
    date = '2030-01-15'
  ) => getTimeWarning(date, time, { availability, exceptions });

  const BLACKED_OUT = 'This date is blacked out.';
  const OUTSIDE = 'This time is outside working hours.';
  const NO_HOURS = 'This day has no working hours.';

  it('says nothing during working hours, or before a date is chosen', () => {
    expect(warn('09:00')).toBeUndefined();
    expect(warn('16:59')).toBeUndefined();
    expect(warn('')).toBeUndefined();
    expect(warn('12:00', [], [slot], '')).toBeUndefined();
  });

  it('warns outside working hours', () => {
    expect(warn('08:59')).toBe(OUTSIDE);
    expect(warn('17:00')).toBe(OUTSIDE);
    expect(warn('12:00', [], [slot], '2030-01-16')).toBe(NO_HOURS);
    expect(warn('12:00', [], [{ ...slot, isActive: false }])).toBe(NO_HOURS);
    expect(warn('12:00', [], [{ ...slot, effectiveFrom: '2030-01-16' }])).toBe(NO_HOURS);
    expect(warn('12:00', [], [{ ...slot, effectiveUntil: '2030-01-14' }])).toBe(NO_HOURS);
  });

  it('warns about blackouts, for a part of the day only when the session starts in it', () => {
    expect(warn('', [exception({ allDay: true })])).toBe(BLACKED_OUT);
    expect(warn('12:00', [exception({ allDay: true, date: '2030-01-16' })])).toBeUndefined();
    const lunch = exception({ startTime: '12:00:00', endTime: '13:00:00' });
    expect(warn('12:30', [lunch])).toBe('This time is blacked out.');
    expect(warn('13:00', [lunch])).toBeUndefined();
  });

  it('uses custom hours instead of the regular ones', () => {
    const late = exception({ type: 'customHours', startTime: '18:00:00', endTime: '20:00:00' });
    expect(warn('18:30', [late])).toBeUndefined();
    expect(warn('12:00', [late])).toBe(OUTSIDE);
  });
});
