'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { addMonths, format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { getAvailableDays } from '@/lib/actions/booking.actions';
import { formatDateText } from '@/lib/dates';
import {
  MAX_PREFERRED_DATES,
  timesOfDay,
  type PreferredDate,
  type TimeOfDay,
} from '@/lib/inquiries/schema';
import { cn } from '@/lib/utils';
import { Choice, errorId, FieldError, LabelText } from './field';
import { groupStyle, textButtonStyle } from './styles';

const timeLabels: Record<TimeOfDay, string> = {
  morning: 'Morning',
  evening: 'Evening',
  flexible: 'Flexible',
};

// The calendar works with local dates. They become text with the local day, and
// back, so the time zone of the visitor never changes the day.
const toText = (date: Date) => format(date, 'yyyy-MM-dd');
const toMonth = (date: Date) => format(date, 'yyyy-MM');
function toDate(text: string) {
  const [year, month, day] = text.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** The days that can be chosen in each month. Null when loading them failed. */
type DaysByMonth = Record<string, string[] | null>;

function useAvailableDays(month: Date, firstMonth: string, firstDays: string[] | null) {
  const [days, setDays] = useState<DaysByMonth>({ [firstMonth]: firstDays });
  const requested = useRef(new Set(firstDays ? [firstMonth] : []));

  const load = useCallback(async (key: string) => {
    if (requested.current.has(key)) return;
    requested.current.add(key);
    const result = await getAvailableDays(key).catch(() => null);
    const loaded = result?.success ? result.data : null;
    // So that it is tried again when the visitor comes back to the month.
    if (!loaded) requested.current.delete(key);
    setDays((current) => ({ ...current, [key]: loaded }));
  }, []);

  const shown = toMonth(month);
  const next = toMonth(addMonths(month, 1));
  useEffect(() => {
    void load(shown);
    // The arrow keys can only move into a month that is loaded.
    void load(next);
  }, [load, shown, next]);

  return { days, retry: () => load(shown) };
}

export function DatesField({
  today,
  firstDays,
  dates,
  onDatesChange,
  flexible,
  onFlexibleChange,
  error,
}: {
  /** `YYYY-MM-DD` */
  today: string;
  /** The days of the month of `today` that can be chosen. */
  firstDays: string[] | null;
  dates: PreferredDate[];
  onDatesChange: (dates: PreferredDate[]) => void;
  flexible: boolean;
  onFlexibleChange: (flexible: boolean) => void;
  error?: string;
}) {
  const firstMonth = toDate(today);
  const [month, setMonth] = useState(firstMonth);
  const { days, retry } = useAvailableDays(month, toMonth(firstMonth), firstDays);
  const group = useRef<HTMLFieldSetElement>(null);

  const shownDays = days[toMonth(month)];
  const isFull = dates.length >= MAX_PREFERRED_DATES;

  function select(selected: Date[] = []) {
    onDatesChange(
      selected
        .map(toText)
        .sort()
        .map(
          (date) =>
            dates.find((chosen) => chosen.date === date) ?? { date, timeOfDay: 'flexible' }
        )
    );
  }

  function remove(date: string) {
    onDatesChange(dates.filter((chosen) => chosen.date !== date));
    // The button that had focus is gone.
    group.current?.focus();
  }

  return (
    <fieldset
      ref={group}
      tabIndex={-1}
      data-invalid={error ? true : undefined}
      aria-describedby={error ? errorId('dates') : undefined}
      className={groupStyle}
    >
      <legend className="mb-2">
        <LabelText required>Preferred dates</LabelText>
      </legend>
      <Choice
        type="checkbox"
        checked={flexible}
        onChange={(event) => onFlexibleChange(event.target.checked)}
      >
        I&apos;m flexible
      </Choice>

      {flexible ? null : (
        <>
          <p className="mb-3 mt-1 text-muted-foreground">
            Or choose up to {MAX_PREFERRED_DATES} dates that suit you.
          </p>
          <div className="border border-muted-foreground bg-white p-2 sm:p-4">
            <Calendar
              id="dates-calendar"
              mode="multiple"
              max={MAX_PREFERRED_DATES}
              selected={dates.map(({ date }) => toDate(date))}
              onSelect={select}
              month={month}
              onMonthChange={setMonth}
              fromMonth={firstMonth}
              today={firstMonth}
              disabled={(day) => !days[toMonth(day)]?.includes(toText(day))}
              showOutsideDays={false}
              formatters={{
                formatDay: (day) => (
                  <>
                    <span aria-hidden>{day.getDate()}</span>
                    <span className="sr-only">{formatDateText(toText(day))}</span>
                  </>
                ),
              }}
              className="p-0"
              classNames={{
                months: '',
                caption: 'relative flex h-11 items-center justify-center',
                caption_label: 'text-base font-medium',
                nav_button:
                  'flex size-11 items-center justify-center text-foreground hover:bg-brand-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-charcoal disabled:opacity-30',
                nav_button_previous: 'absolute left-0',
                nav_button_next: 'absolute right-0',
                head_cell: 'flex-1 text-sm font-normal text-muted-foreground',
                row: 'mt-1 flex w-full',
                cell: 'flex-1 p-0.5 text-center',
                day: 'h-10 w-full text-base font-medium text-foreground enabled:hover:bg-brand-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-charcoal focus-visible:ring-offset-2',
                day_selected:
                  // Both must win from the colors of `day`.
                  '!bg-brand-charcoal !text-brand-ivory',
                day_today: '',
                day_disabled: 'font-normal line-through opacity-40',
              }}
            />
          </div>

          <div role="status" className="mt-2 text-muted-foreground">
            {shownDays === undefined ? <p>Loading the open days…</p> : null}
            {shownDays === null ? (
              <p className="text-foreground">
                The open days of this month could not be loaded. You can still tick
                &ldquo;I&apos;m flexible&rdquo; and write your dates in the message.
              </p>
            ) : null}
            {shownDays?.length === 0 ? (
              <p>There are no open days in {format(month, 'MMMM')}. Please try the next month.</p>
            ) : null}
            {dates.length > 0 ? (
              <p>
                {dates.length} of {MAX_PREFERRED_DATES} dates chosen.
                {isFull ? ' Remove one to choose another.' : ''}
              </p>
            ) : null}
          </div>
          {shownDays === null ? (
            <button type="button" onClick={retry} className={cn(textButtonStyle, '-ml-2')}>
              Load the days again
            </button>
          ) : null}

          {dates.length > 0 ? (
            <ul role="list" className="mt-3 space-y-3">
              {dates.map(({ date, timeOfDay }) => (
                <li key={date} className="bg-brand-ivory px-4 py-3">
                  <fieldset className="min-w-0">
                    <legend className="float-left w-full font-medium">
                      {formatDateText(date)}
                    </legend>
                    <div className="clear-both flex flex-wrap items-center gap-x-4 sm:gap-x-6">
                      {timesOfDay.map((time) => (
                        <Choice
                          key={time}
                          type="radio"
                          className="gap-2"
                          name={`time-${date}`}
                          value={time}
                          checked={timeOfDay === time}
                          onChange={() =>
                            onDatesChange(
                              dates.map((chosen) =>
                                chosen.date === date ? { date, timeOfDay: time } : chosen
                              )
                            )
                          }
                        >
                          {timeLabels[time]}
                        </Choice>
                      ))}
                      <button
                        type="button"
                        onClick={() => remove(date)}
                        aria-label={`Remove ${formatDateText(date)}`}
                        className={cn(textButtonStyle, '-ml-2 sm:ml-auto')}
                      >
                        Remove
                      </button>
                    </div>
                  </fieldset>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
      <FieldError name="dates" error={error} />
    </fieldset>
  );
}
