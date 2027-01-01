import { Section, Text } from '@react-email/components';
import * as React from 'react';
import { formatDateText } from '@/lib/dates';
import type { PreferredDate } from '@/lib/inquiries/schema';

const timeOfDayLabels: Record<PreferredDate['timeOfDay'], string> = {
  morning: 'morning',
  evening: 'evening',
  flexible: 'any time of day',
};

/** One line for each date, or that the client is flexible. */
export function describeDates(dates: PreferredDate[]): string {
  if (dates.length === 0) return 'Flexible';
  return dates
    .map(({ date, timeOfDay }) => `${formatDateText(date)}, ${timeOfDayLabels[timeOfDay]}`)
    .join('\n');
}

/** One line for each location, with the client's own idea last. */
export function describeLocations(names: string[], otherLocation: string): string {
  return [...names, ...(otherLocation ? [`Own idea: ${otherLocation}`] : [])].join('\n');
}

/** Always text, never HTML, because clients typed some of it. */
export function DetailList({ title, details }: { title: string; details: [string, string][] }) {
  return (
    <Section className="bg-brand-ivory rounded-lg p-6 my-6 border border-brand-sand">
      <Text className="text-brand-teal text-lg font-semibold m-0 mb-4">{title}</Text>
      {details.map(([label, value]) => (
        <Section key={label} className="my-3">
          <Text className="text-brand-teal text-[13px] font-semibold uppercase tracking-wide m-0 mb-1">
            {label}
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {value.split('\n').map((line, index) => (
              <React.Fragment key={index}>
                {index > 0 && <br />}
                {line}
              </React.Fragment>
            ))}
          </Text>
        </Section>
      ))}
    </Section>
  );
}
