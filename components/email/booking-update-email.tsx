import { Text } from '@react-email/components';
import * as React from 'react';
import type { BookingEmailKind } from '@/lib/bookings/schema';
import { formatDateText, formatTimeText } from '@/lib/dates';
import { EmailLayout } from './email-layout';
import { DetailList } from './inquiry-details';

interface BookingUpdateEmailProps {
  kind: BookingEmailKind;
  name: string;
  /** Empty when a request is cancelled before it had a time. */
  session?: { date: string; time: string };
  serviceName: string;
  /** Such as "$150". */
  price?: string;
  /** Minutes */
  duration?: number;
  location?: { name: string; address?: string | null };
  /** From the admin. */
  note: string;
}

/** The subject is the heading as well. */
export function getBookingUpdateSubject({
  kind,
  session,
}: Pick<BookingUpdateEmailProps, 'kind' | 'session'>): string {
  if (kind === 'confirmed') return 'Your session is confirmed';
  if (kind === 'rescheduled') return 'Your session has changed';
  return session ? 'Your session is cancelled' : 'Your session request is cancelled';
}

function getIntro({ kind, session }: BookingUpdateEmailProps): string {
  if (kind === 'confirmed') return 'Your session is booked. Here are the details.';
  if (kind === 'rescheduled') {
    return 'Your session has new details. They replace the ones I sent you before.';
  }
  return session
    ? `Your session on ${formatDateText(session.date)} at ${formatTimeText(session.time)} is cancelled.`
    : 'Your session request is cancelled.';
}

/** Tells the client that the admin confirmed, changed or cancelled the session. */
export const BookingUpdateEmail = (props: BookingUpdateEmailProps) => {
  const { kind, session, location, note } = props;
  const subject = getBookingUpdateSubject(props);

  const details: [string, string | undefined | null][] = [
    ['Session', props.serviceName],
    ['Price', props.price],
    ['Length', props.duration ? `${props.duration} minutes` : undefined],
    ['Date', session && formatDateText(session.date)],
    ['Time', session && formatTimeText(session.time)],
    ['Location', location?.name],
    ['Address', location?.address],
  ];

  return (
    <EmailLayout previewText={subject} heading={subject}>
      <Text className="text-brand-charcoal text-base leading-relaxed m-0 mb-4">
        Hi {props.name},
      </Text>
      <Text className="text-brand-charcoal text-base leading-relaxed m-0">{getIntro(props)}</Text>

      {note && <DetailList title="A note from Kylie" details={[['Note', note]]} />}
      {kind !== 'cancelled' && (
        <DetailList
          title={kind === 'rescheduled' ? 'Your new session details' : 'Your session'}
          details={details.filter((detail): detail is [string, string] => !!detail[1])}
        />
      )}

      <Text className="text-brand-charcoal text-base leading-relaxed m-0 my-4">
        If you have any questions, just reply to this email.
      </Text>
      <Text className="text-brand-charcoal text-base leading-relaxed m-0">Kylie</Text>
    </EmailLayout>
  );
};

export default BookingUpdateEmail;
