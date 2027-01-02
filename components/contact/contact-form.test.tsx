// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CreateInquiryResult } from '@/lib/actions/inquiry.actions';
import type { InquiryInput } from '@/lib/inquiries/schema';
import { ContactForm } from './contact-form';

const { createInquiry, getAvailableDays, push } = vi.hoisted(() => ({
  createInquiry: vi.fn<(input: unknown) => Promise<unknown>>(),
  getAvailableDays: vi.fn<(month: string) => Promise<unknown>>(),
  push: vi.fn(),
}));
vi.mock('@/lib/actions/inquiry.actions', () => ({ createInquiry }));
vi.mock('@/lib/actions/booking.actions', () => ({ getAvailableDays }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const openDays: Record<string, string[]> = {
  '2030-01': ['2030-01-22', '2030-01-23', '2030-01-29', '2030-01-30'],
  '2030-02': ['2030-02-01', '2030-02-05'],
};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2030-01-15T18:00:00Z'), toFake: ['Date'] });
  createInquiry.mockReset().mockResolvedValue({ success: true } satisfies CreateInquiryResult);
  getAvailableDays
    .mockReset()
    .mockImplementation(async (month) => ({ success: true, data: openDays[month] ?? [] }));
  push.mockReset();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function open(change: Partial<Parameters<typeof ContactForm>[0]> = {}) {
  render(
    <ContactForm
      serviceGroups={[
        { label: 'Couples', services: [{ value: 'couple', label: 'Couple, $100, 40 min' }] },
      ]}
      locations={[{ id: 1, name: 'Park' }, { id: 2, name: 'Lake' }]}
      today="2030-01-15"
      firstDays={openDays['2030-01']}
      initial={{ service: '', name: '', email: '', phone: '' }}
      {...change}
    />
  );
  return userEvent.setup();
}
type Visitor = ReturnType<typeof open>;

const field = (name: RegExp) => screen.getByRole<HTMLInputElement>('textbox', { name });
const service = () => screen.getByRole('combobox', { name: /interested in/ });
const day = (name: RegExp) => screen.getByRole<HTMLButtonElement>('gridcell', { name });
const send = (visitor: Visitor) => visitor.click(screen.getByRole('button', { name: 'Send' }));
const description = (element: Element) =>
  document.getElementById(element.getAttribute('aria-describedby') ?? '')?.textContent;

it('links to the privacy page in a new tab, so that nothing typed is lost', () => {
  open();
  const link = screen.getByRole('link', { name: /How I handle your details/ });
  expect(link.getAttribute('href')).toBe('/privacy');
  expect(link.getAttribute('target')).toBe('_blank');
});

/** Fills in everything that is required. */
async function fillIn(visitor: Visitor, skip: 'service' | 'dates' | null = null) {
  await visitor.type(field(/First and last name/), 'Ana Client');
  await visitor.type(field(/Email address/), 'ana@example.com');
  await visitor.click(screen.getByRole('radio', { name: 'Email' }));
  if (skip !== 'service') await visitor.selectOptions(service(), 'couple');
  await visitor.click(screen.getByRole('checkbox', { name: 'Park' }));
  if (skip !== 'dates') await visitor.click(day(/January 22/));
  await visitor.type(field(/Tell me about/), 'Hello');
}

describe('sending', () => {
  it('sends everything that was chosen, then shows the thank-you page', async () => {
    const visitor = open();
    await fillIn(visitor);
    await visitor.click(screen.getByRole('radio', { name: 'Text' }));
    await visitor.type(field(/Phone number/), '555-0100');
    await visitor.click(screen.getByRole('checkbox', { name: 'Somewhere else' }));
    await visitor.type(field(/Where/), 'A barn');
    await visitor.click(day(/January 29/));
    await visitor.click(
      within(screen.getByRole('group', { name: /January 29/ })).getByRole('radio', { name: 'Evening' })
    );
    await visitor.type(field(/Instagram/), '@ana');
    await visitor.type(field(/hear about me/), 'A friend');
    await send(visitor);

    expect(createInquiry).toHaveBeenCalledExactlyOnceWith({
      name: 'Ana Client',
      email: 'ana@example.com',
      contactMethod: 'text',
      phone: '555-0100',
      service: 'couple',
      locationIds: [1],
      otherLocation: 'A barn',
      dates: [
        { date: '2030-01-22', timeOfDay: 'flexible' },
        { date: '2030-01-29', timeOfDay: 'evening' },
      ],
      datesFlexible: false,
      instagram: '@ana',
      referral: 'A friend',
      message: 'Hello',
      website: '',
    } satisfies InquiryInput);
    expect(push).toHaveBeenCalledExactlyOnceWith('/contact/thank-you');
  });

  it('leaves out what was unticked again', async () => {
    const visitor = open();
    await fillIn(visitor);
    const somewhereElse = screen.getByRole('checkbox', { name: 'Somewhere else' });
    await visitor.click(somewhereElse);
    await visitor.type(field(/Where/), 'A barn');
    await visitor.click(somewhereElse);
    await visitor.click(screen.getByRole('checkbox', { name: "I'm flexible" }));
    await send(visitor);

    expect(createInquiry.mock.calls[0][0]).toMatchObject({
      otherLocation: '', dates: [], datesFlexible: true,
    });
  });

  it('cannot be sent twice', async () => {
    createInquiry.mockReturnValue(new Promise(() => {}));
    const visitor = open();
    await fillIn(visitor);
    await send(visitor);

    const button = screen.getByRole('button', { name: 'Sending…' });
    expect(button.getAttribute('aria-disabled')).toBe('true');
    button.click();
    await visitor.type(field(/First and last name/), '{Enter}');
    expect(createInquiry).toHaveBeenCalledOnce();
  });
});

describe('errors', () => {
  it('marks every field, and moves focus to the first', async () => {
    const visitor = open();
    await send(visitor);

    const name = field(/First and last name/);
    expect(document.activeElement).toBe(name);
    expect(name.getAttribute('aria-invalid')).toBe('true');
    expect(description(name)).toBe('Please enter your name.');
    for (const element of [
      field(/Email address/),
      screen.getByRole('radiogroup', { name: /Preferred way/ }),
      service(),
      screen.getByRole('group', { name: /Preferred locations/ }),
      screen.getByRole('group', { name: /Preferred dates/ }),
      field(/Tell me about/),
    ]) {
      expect(description(element)).toMatch(/^Please/);
    }
    expect(createInquiry).not.toHaveBeenCalled();
  });

  it('asks for a service', async () => {
    const visitor = open();
    await fillIn(visitor, 'service');
    await send(visitor);

    expect(document.activeElement).toBe(service());
    expect(description(service())).toBe('Please choose what you are interested in.');
    expect(createInquiry).not.toHaveBeenCalled();
  });

  it('asks for a date', async () => {
    const visitor = open();
    await fillIn(visitor, 'dates');
    await send(visitor);

    const dates = screen.getByRole('group', { name: /Preferred dates/ });
    expect(document.activeElement).toBe(dates);
    expect(description(dates)).toBe('Please choose a date, or say that you are flexible.');
    expect(createInquiry).not.toHaveBeenCalled();
  });

  it('requires a phone number only for Text', async () => {
    const visitor = open();
    await fillIn(visitor);
    const phone = field(/Phone number/);
    expect(phone.required).toBe(false);
    await visitor.click(screen.getByRole('radio', { name: 'Text' }));
    expect(phone.required).toBe(true);
    await send(visitor);

    expect(document.activeElement).toBe(phone);
    expect(description(phone)).toMatch(/phone number/);
    expect(createInquiry).not.toHaveBeenCalled();

    await visitor.click(screen.getByRole('radio', { name: 'Email' }));
    expect(phone.getAttribute('aria-invalid')).toBeNull();
    await send(visitor);
    expect(createInquiry).toHaveBeenCalledOnce();
  });

  it('asks where when only the box is ticked', async () => {
    const visitor = open();
    await fillIn(visitor);
    await visitor.click(screen.getByRole('checkbox', { name: 'Somewhere else' }));
    await send(visitor);

    expect(document.activeElement).toBe(field(/Where/));
    expect(createInquiry).not.toHaveBeenCalled();
  });

  it('shows that a service was hidden after the page loaded, and keeps what was typed', async () => {
    createInquiry.mockResolvedValueOnce({
      success: false,
      error: 'Please check the marked fields.',
      fieldErrors: { service: 'This session is no longer offered. Please choose another.' },
    } satisfies CreateInquiryResult);
    const visitor = open();
    await fillIn(visitor);
    await send(visitor);

    await waitFor(() => expect(document.activeElement).toBe(service()));
    expect(description(service())).toMatch(/no longer offered/);
    expect(field(/First and last name/).value).toBe('Ana Client');
    expect(field(/Tell me about/).value).toBe('Hello');
    expect(screen.getByRole('group', { name: /January 22/ })).toBeTruthy();
    expect(push).not.toHaveBeenCalled();

    expect(screen.getByRole('alert').textContent).toMatch(/marked fields/);
    await visitor.selectOptions(service(), 'something-else');
    expect(screen.getByRole('alert').textContent).toBe('');
    // Fixing one field must not move focus away from it.
    expect(document.activeElement).toBe(service());
    await send(visitor);
    expect(push).toHaveBeenCalledOnce();
  });

  it('can be sent again when the connection fails', async () => {
    createInquiry.mockRejectedValueOnce(new Error('offline'));
    const visitor = open();
    await fillIn(visitor);
    await send(visitor);

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(/or email hello@comeadow.com/)
    );
    expect(field(/Tell me about/).value).toBe('Hello');
    await send(visitor);
    expect(push).toHaveBeenCalledOnce();
  });
});

describe('the calendar', () => {
  it('opens only the days that are available', () => {
    open();
    const enabled = screen
      .getAllByRole<HTMLButtonElement>('gridcell')
      .filter((cell) => cell.tagName === 'BUTTON' && !cell.disabled);
    expect(enabled.map((cell) => cell.textContent)).toEqual([
      '22Tuesday, January 22, 2030',
      '23Wednesday, January 23, 2030',
      '29Tuesday, January 29, 2030',
      '30Wednesday, January 30, 2030',
    ]);
  });

  it('asks for each month once', async () => {
    const visitor = open();
    await visitor.click(screen.getByRole('button', { name: /next month/i }));
    await visitor.click(day(/February 5/));
    await visitor.click(screen.getByRole('button', { name: /previous month/i }));
    await visitor.click(screen.getByRole('button', { name: /next month/i }));

    expect(getAvailableDays.mock.calls.flat()).toEqual(['2030-02', '2030-03']);
    expect(day(/February 5/).getAttribute('aria-selected')).toBe('true');
  });

  it('works by keyboard, into the next month, and stops at three dates', async () => {
    const visitor = open();
    await waitFor(() => expect(getAvailableDays).toHaveBeenCalledWith('2030-02'));
    day(/January 29/).focus();
    await visitor.keyboard('{Enter}{ArrowRight}{Enter}{ArrowRight}');
    await waitFor(() => expect(document.activeElement).toBe(day(/February 1,/)));
    await visitor.keyboard('{Enter}');

    expect(screen.getByText(/3 of 3 dates chosen/)).toBeTruthy();
    expect(day(/February 5/).disabled).toBe(true);

    await visitor.click(screen.getByRole('button', { name: 'Remove Tuesday, January 29, 2030' }));
    expect(document.activeElement).toBe(screen.getByRole('group', { name: /Preferred dates/ }));
    expect(day(/February 5/).disabled).toBe(false);
  });

  it('tries again when a month could not be loaded', async () => {
    getAvailableDays.mockResolvedValueOnce({ success: false, error: 'x' });
    const visitor = open({ firstDays: null });
    await screen.findByText(/could not be loaded/);
    await visitor.click(screen.getByRole('button', { name: 'Load the days again' }));

    await waitFor(() => expect(day(/January 22/).disabled).toBe(false));
    expect(screen.queryByText(/could not be loaded/)).toBeNull();
  });
});
