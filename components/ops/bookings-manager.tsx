'use client';

import { useState } from 'react';
import { Eye } from 'lucide-react';
import { BookingDetailsDialog } from '@/components/ops/bookings/booking-details';
import { BookingStatusBadge } from '@/components/ops/bookings/booking-status-badge';
import { BookingStepDialog } from '@/components/ops/bookings/booking-step-dialog';
import type { SessionOptions } from '@/components/ops/bookings/session-fields';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getMainDate, getServiceLabel } from '@/lib/bookings/details';
import { getBookingSteps, type BookingStep } from '@/lib/bookings/steps';
import type { BookingRequestWithDetails } from '@/lib/types/booking.types';

interface BookingsManagerProps {
  initialBookings: BookingRequestWithDetails[];
  /** What a session can be set to. */
  options: SessionOptions;
}

/** The step that leads to each status. A new time does not change the status. */
const statusItems: Partial<Record<BookingStep, string>> = {
  confirm: 'Confirmed',
  complete: 'Completed',
  cancel: 'Cancelled',
  reopen: 'Pending',
};

const detailsButtonId = ({ id }: BookingRequestWithDetails) => `booking-${id}-details`;

/** After a dialog closes, keyboard users continue at the same booking. */
function focusRow(event: Event, booking: BookingRequestWithDetails) {
  event.preventDefault();
  document.getElementById(detailsButtonId(booking))?.focus();
}

export function BookingsManager({ initialBookings, options }: BookingsManagerProps) {
  const [bookings, setBookings] = useState(initialBookings);
  const [opened, setOpened] = useState<{
    booking: BookingRequestWithDetails;
    /** Shows the details while it is empty. */
    step?: BookingStep;
  } | null>(null);
  const [message, setMessage] = useState('');

  function open(booking: BookingRequestWithDetails, step?: BookingStep) {
    setMessage('');
    setOpened({ booking, step });
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-serif text-lg text-foreground">Bookings</h2>
        <p className="text-sm text-muted-foreground">View and manage all booking requests.</p>
      </div>

      <p role="status" className={message ? 'mb-4 text-sm text-emerald-800' : ''}>
        {message}
      </p>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs uppercase tracking-wider">Client</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Service</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Date</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Status</TableHead>
              <TableHead className="text-right text-xs uppercase tracking-wider">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bookings.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                  No bookings yet.
                </TableCell>
              </TableRow>
            ) : (
              bookings.map((booking) => {
                const { date, detail } = getMainDate(booking);
                return (
                  <TableRow key={booking.id}>
                    <TableCell>
                      <span className="block font-medium">{booking.name}</span>
                      <span className="block text-xs text-muted-foreground">{booking.email}</span>
                    </TableCell>
                    <TableCell className="text-sm">{getServiceLabel(booking)}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span className="block text-sm">{date}</span>
                      {detail && (
                        <span className="block text-xs text-muted-foreground">{detail}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {/* Choosing a status opens a form, so the value only changes after it. */}
                      <Select
                        value="current"
                        onValueChange={(step) => {
                          // Later, or the Enter key that chose it also presses
                          // the first button of the form.
                          setTimeout(() => open(booking, step as BookingStep));
                        }}
                      >
                        <SelectTrigger
                          aria-label={`Status of ${booking.name}`}
                          className="h-7 w-[130px] border-none p-0"
                        >
                          <SelectValue>
                            <BookingStatusBadge status={booking.status} />
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="current" className="capitalize">
                            {booking.status}
                          </SelectItem>
                          {getBookingSteps(booking).map(
                            (step) =>
                              statusItems[step] && (
                                <SelectItem key={step} value={step}>
                                  {step === 'confirm' && booking.status === 'confirmed'
                                    ? 'Set a time'
                                    : statusItems[step]}
                                </SelectItem>
                              )
                          )}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        id={detailsButtonId(booking)}
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        onClick={() => open(booking)}
                      >
                        <Eye className="size-3.5" />
                        <span className="sr-only">View details of {booking.name}</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {opened && !opened.step && (
        <BookingDetailsDialog
          booking={opened.booking}
          onClose={() => setOpened(null)}
          onStep={(step) => open(opened.booking, step)}
          onCloseAutoFocus={(event) => focusRow(event, opened.booking)}
        />
      )}
      {opened?.step && (
        <BookingStepDialog
          booking={opened.booking}
          step={opened.step}
          options={options}
          onClose={() => setOpened(null)}
          onSaved={(saved) =>
            setBookings((all) => all.map((booking) => (booking.id === saved.id ? saved : booking)))
          }
          onDone={(text) => {
            setOpened(null);
            setMessage(text);
          }}
          onCloseAutoFocus={(event) => focusRow(event, opened.booking)}
        />
      )}
    </div>
  );
}
