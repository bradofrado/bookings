import { describe, expect, it } from 'vitest';
import {
  formatDateText,
  getDayOfWeek,
  getDaysBetween,
  getLastDayOfMonth,
  getTodayInDenver,
  isDateText,
  isMonthText,
} from './dates';

describe('getTodayInDenver', () => {
  it.each([
    ['late evening in winter, already tomorrow in UTC', '2030-01-15T06:59:59Z', '2030-01-14'],
    ['midnight in winter', '2030-01-15T07:00:00Z', '2030-01-15'],
    ['late evening in summer', '2030-07-15T05:59:59Z', '2030-07-14'],
    ['midnight in summer', '2030-07-15T06:00:00Z', '2030-07-15'],
  ])('%s', (_, now, today) => {
    expect(getTodayInDenver(new Date(now))).toBe(today);
  });
});

it('isDateText accepts only days that exist', () => {
  expect(isDateText('2028-02-29')).toBe(true);
  for (const text of ['2030-02-29', '2030-13-01', '2030-1-5', '', '2030-01-15T00:00:00Z']) {
    expect(isDateText(text)).toBe(false);
  }
});

it('reads the day of the date itself, in any time zone', () => {
  expect(getDayOfWeek('2030-01-15')).toBe(2);
  expect(getDayOfWeek('2030-01-20')).toBe(0);
  expect(formatDateText('2030-01-15')).toBe('Tuesday, January 15, 2030');
});

it('isMonthText accepts only months that exist', () => {
  expect(isMonthText('2030-12')).toBe(true);
  for (const text of ['2030-13', '2030-1', '2030', '', '2030-01-15']) {
    expect(isMonthText(text)).toBe(false);
  }
});

it('finds the last day of a month', () => {
  expect(getLastDayOfMonth('2030-01')).toBe('2030-01-31');
  expect(getLastDayOfMonth('2028-02')).toBe('2028-02-29');
  expect(getLastDayOfMonth('2030-12')).toBe('2030-12-31');
});

it('lists the days between two days, both included', () => {
  expect(getDaysBetween('2030-02-27', '2030-03-02')).toEqual([
    '2030-02-27', '2030-02-28', '2030-03-01', '2030-03-02',
  ]);
  expect(getDaysBetween('2030-01-15', '2030-01-15')).toEqual(['2030-01-15']);
});
