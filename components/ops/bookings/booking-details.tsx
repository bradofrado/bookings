'use client';

import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getFinalLocation, getServiceLabel, getSession } from '@/lib/bookings/details';
import { getEmailHref, getInstagramHref, getPhoneHref } from '@/lib/bookings/links';
import { getBookingSteps, type BookingStep } from '@/lib/bookings/steps';
import { formatDateText, formatMoment, formatTimeText } from '@/lib/dates';
import { timeOfDayLabels, type ContactMethod } from '@/lib/inquiries/schema';
import type { BookingRequestWithDetails } from '@/lib/types/booking.types';
import { formatPrice } from '@/lib/utils';
import { BookingStatusBadge } from './booking-status-badge';

const NOT_GIVEN = 'Not given';

const contactMethodLabels: Record<ContactMethod, string> = { text: 'Text', email: 'Email' };

const stepButtons: Record<BookingStep, string> = {
  confirm: 'Confirm',
  reschedule: 'Reschedule',
  complete: 'Complete',
  cancel: 'Cancel booking',
  reopen: 'Reopen',
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      <dl className="space-y-2">{children}</dl>
    </section>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium">{children}</dd>
    </div>
  );
}

/** Plain text when there is no safe address to link to. */
function ContactLink({ href, children }: { href?: string; children: string }) {
  if (!href) return children;
  const isWebsite = href.startsWith('https:');
  return (
    <a
      href={href}
      className="underline underline-offset-4 hover:text-muted-foreground"
      {...(isWebsite && { target: '_blank', rel: 'noopener noreferrer' })}
    >
      {children}
    </a>
  );
}

function PreferredDates({ booking }: { booking: BookingRequestWithDetails }) {
  const dates = booking.preferredDates ?? [];
  if (dates.length === 0) return booking.datesFlexible ? 'Flexible' : NOT_GIVEN;
  return dates.map(({ date, timeOfDay }) => (
    <span key={date} className="block">
      {formatDateText(date)}, {timeOfDayLabels[timeOfDay]}
    </span>
  ));
}

function PreferredLocations({ booking }: { booking: BookingRequestWithDetails }) {
  const locations = booking.preferredLocations ?? [];
  // Once a time is set, a typed location is shown as the final one.
  const ownIdea = getSession(booking) && !booking.location ? null : booking.otherLocation;
  if (locations.length === 0 && !ownIdea) return NOT_GIVEN;
  return (
    <>
      {locations.map(({ id, name }) => (
        <span key={id} className="block">
          {name}
        </span>
      ))}
      {ownIdea && <span className="block">Own idea: {ownIdea}</span>}
    </>
  );
}

/** Everything about a booking, without the dialog around it. */
export function BookingDetails({ booking }: { booking: BookingRequestWithDetails }) {
  const session = getSession(booking);
  const location = getFinalLocation(booking);
  // The old booking form asked for an exact time, and the contact form does not.
  const isOld = booking.requestedDate !== null;

  return (
    <div className="space-y-6">
      <Section title="Client">
        <Detail label="Name">{booking.name}</Detail>
        <Detail label="Email">
          <ContactLink href={getEmailHref(booking.email)}>{booking.email}</ContactLink>
        </Detail>
        <Detail label="Phone">
          {booking.phone ? (
            <ContactLink href={getPhoneHref(booking.phone)}>{booking.phone}</ContactLink>
          ) : (
            NOT_GIVEN
          )}
        </Detail>
        {!isOld && (
          <>
            <Detail label="Prefers">
              {booking.contactMethod ? contactMethodLabels[booking.contactMethod] : NOT_GIVEN}
            </Detail>
            <Detail label="Instagram">
              {booking.instagramHandle ? (
                <ContactLink href={getInstagramHref(booking.instagramHandle)}>
                  {booking.instagramHandle}
                </ContactLink>
              ) : (
                NOT_GIVEN
              )}
            </Detail>
            <Detail label="Heard about you from">{booking.referralSource || NOT_GIVEN}</Detail>
          </>
        )}
      </Section>

      <Section title="Session">
        <Detail label="Status">
          <BookingStatusBadge status={booking.status} />
        </Detail>
        <Detail label="Service">{getServiceLabel(booking)}</Detail>
        {booking.service && (
          <>
            <Detail label="Price">{formatPrice(booking.service.price)}</Detail>
            <Detail label="Length">{booking.service.duration} minutes</Detail>
          </>
        )}
        <Detail label="Date">{session ? formatDateText(session.date) : 'Not set'}</Detail>
        <Detail label="Time">{session ? formatTimeText(session.time) : 'Not set'}</Detail>
        <Detail label="Location">{location?.name ?? 'Not set'}</Detail>
        {location?.address && <Detail label="Address">{location.address}</Detail>}
      </Section>

      <Section title="What the client asked for">
        {isOld ? (
          <>
            <Detail label="Requested date">{formatDateText(booking.requestedDate!)}</Detail>
            <Detail label="Requested time">
              {booking.requestedTime ? formatTimeText(booking.requestedTime) : 'Not set'}
            </Detail>
          </>
        ) : (
          <>
            <Detail label="Preferred dates">
              <PreferredDates booking={booking} />
            </Detail>
            <Detail label="Preferred locations">
              <PreferredLocations booking={booking} />
            </Detail>
          </>
        )}
      </Section>

      {booking.notes && (
        <section>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Message
          </h3>
          <p className="whitespace-pre-wrap break-words rounded-md bg-muted/50 p-3 text-sm">
            {booking.notes}
          </p>
        </section>
      )}

      <Section title="History (Denver time)">
        <Detail label="Received">{formatMoment(booking.createdAt)}</Detail>
        {booking.confirmedAt && (
          <Detail label="Confirmed">{formatMoment(booking.confirmedAt)}</Detail>
        )}
        <Detail label="Updated">{formatMoment(booking.updatedAt)}</Detail>
      </Section>
    </div>
  );
}

interface BookingDetailsDialogProps {
  booking: BookingRequestWithDetails;
  onClose: () => void;
  onStep: (step: BookingStep) => void;
  /** Where the focus goes. */
  onCloseAutoFocus: (event: Event) => void;
}

export function BookingDetailsDialog({
  booking,
  onClose,
  onStep,
  onCloseAutoFocus,
}: BookingDetailsDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-h-[90dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-lg"
        aria-describedby={undefined}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle className="font-serif">Booking #{booking.id}</DialogTitle>
        </DialogHeader>
        <BookingDetails booking={booking} />
        <DialogFooter className="flex-row flex-wrap justify-end gap-2 sm:space-x-0">
          {getBookingSteps(booking).map((step, index) => (
            <Button
              key={step}
              size="sm"
              variant={index === 0 ? 'default' : 'outline'}
              className={index === 0 ? 'bg-foreground text-background hover:bg-foreground/90' : ''}
              onClick={() => onStep(step)}
            >
              {stepButtons[step]}
            </Button>
          ))}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
