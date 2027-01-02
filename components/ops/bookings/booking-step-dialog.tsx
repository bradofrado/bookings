'use client';

import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  cancelBooking,
  completeBooking,
  confirmBooking,
  reopenBooking,
  rescheduleBooking,
  resendBookingEmail,
  type BookingResult,
} from '@/lib/actions/booking-steps.actions';
import { getSession } from '@/lib/bookings/details';
import { MAX_NOTE, sessionSchema, type BookingEmailKind } from '@/lib/bookings/schema';
import type { BookingStep } from '@/lib/bookings/steps';
import { formatDateText, formatTimeText } from '@/lib/dates';
import { callAction } from '@/lib/photos/admin';
import type { BookingRequestWithDetails } from '@/lib/types/booking.types';
import { getFirstDraft, readDraft, SessionFields, type SessionOptions } from './session-fields';

const steps: Record<
  BookingStep,
  { title: string; submit: string; done: string; email?: BookingEmailKind }
> = {
  confirm: { title: 'Confirm', submit: 'Confirm', done: 'confirmed', email: 'confirmed' },
  reschedule: { title: 'Reschedule', submit: 'Save', done: 'rescheduled', email: 'rescheduled' },
  cancel: { title: 'Cancel', submit: 'Cancel booking', done: 'cancelled', email: 'cancelled' },
  complete: { title: 'Complete', submit: 'Mark as completed', done: 'completed' },
  reopen: { title: 'Reopen', submit: 'Reopen', done: 'pending again' },
};

function describeStep(step: BookingStep, booking: BookingRequestWithDetails): string {
  const session = getSession(booking);
  const time = session && `${formatDateText(session.date)} at ${formatTimeText(session.time)}`;
  switch (step) {
    case 'confirm':
      return `Set the final details of the session with ${booking.name}.`;
    case 'reschedule':
      return `Change the details of the session with ${booking.name}.`;
    case 'cancel':
      return booking.status === 'confirmed' && time
        ? `This frees ${time}.`
        : `This turns down the request from ${booking.name}.`;
    case 'complete':
      return `The session with ${booking.name} took place. The client gets no email.`;
    case 'reopen':
      return time
        ? `It becomes a request again and no longer has a time. It was set to ${time}. The client gets no email.`
        : 'It becomes a request again. The client gets no email.';
  }
}

interface BookingStepDialogProps {
  booking: BookingRequestWithDetails;
  step: BookingStep;
  options: SessionOptions;
  onClose: () => void;
  /** The booking is saved. The dialog stays open when the email failed. */
  onSaved: (booking: BookingRequestWithDetails) => void;
  /** All is done, with a sentence that says what happened. */
  onDone: (message: string) => void;
  /** Where the focus goes, because what opened the dialog may be gone. */
  onCloseAutoFocus: (event: Event) => void;
}

/** Asks what is needed for one step, such as the final time, and takes it. */
export function BookingStepDialog({
  booking,
  step,
  options,
  onClose,
  onSaved,
  onDone,
  onCloseAutoFocus,
}: BookingStepDialogProps) {
  const { title, submit, done, email } = steps[step];
  const hasSession = step === 'confirm' || step === 'reschedule';

  const id = useId();
  const [draft, setDraft] = useState(() => getFirstDraft(booking, options));
  const [sendEmail, setSendEmail] = useState(true);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailFailed, setEmailFailed] = useState(false);

  async function take(action: () => Promise<BookingResult>) {
    setBusy(true);
    setError(null);
    const result = await callAction(action);
    setBusy(false);

    if (!result.success) {
      setError(result.error);
      return;
    }
    onSaved(result.data);
    if (result.email === 'failed') {
      setEmailFailed(true);
      return;
    }
    const sent = result.email === 'sent' ? ` ${booking.email} got an email.` : '';
    onDone(`Booking #${booking.id} is ${done}.${sent}`);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (hasSession) {
      const input = { ...readDraft(draft), sendEmail, note };
      const parsed = sessionSchema.safeParse(input);
      if (!parsed.success) {
        setError(parsed.error.issues[0].message);
        return;
      }
      const action = step === 'confirm' ? confirmBooking : rescheduleBooking;
      return take(() => action(booking.id, input));
    }
    if (step === 'cancel') return take(() => cancelBooking(booking.id, { sendEmail, note }));
    return take(() => (step === 'complete' ? completeBooking : reopenBooking)(booking.id));
  }

  const errorText = error && (
    <p role="alert" className="text-sm text-red-700">
      {error}
    </p>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent
        className="max-h-[90dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-md"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        {emailFailed && email ? (
          <div className="grid gap-4">
            <DialogHeader>
              <DialogTitle className="font-serif">The email was not sent</DialogTitle>
              <DialogDescription role="alert" className="break-words">
                Booking #{booking.id} is {done}, but the email to {booking.email} failed.
              </DialogDescription>
            </DialogHeader>
            {errorText}
            <DialogFooter className="gap-2 sm:space-x-0">
              <Button variant="outline" size="sm" disabled={busy} onClick={onClose}>
                Close without sending
              </Button>
              <Button
                size="sm"
                disabled={busy}
                className="bg-foreground text-background hover:bg-foreground/90"
                onClick={() => take(() => resendBookingEmail(booking.id, email, note))}
              >
                {busy ? 'Sending...' : 'Send again'}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-4">
            <DialogHeader>
              <DialogTitle className="font-serif">
                {title} booking #{booking.id}
              </DialogTitle>
              <DialogDescription className="break-words">
                {describeStep(step, booking)}
              </DialogDescription>
            </DialogHeader>

            {hasSession && (
              <SessionFields
                booking={booking}
                options={options}
                draft={draft}
                onChange={setDraft}
              />
            )}

            {email && (
              <>
                <div className="flex items-start gap-2">
                  <Checkbox
                    id={`${id}-send`}
                    className="mt-0.5"
                    checked={sendEmail}
                    onCheckedChange={(checked) => setSendEmail(checked === true)}
                  />
                  <Label htmlFor={`${id}-send`} className="min-w-0 break-words leading-normal">
                    Send an email about this to {booking.name}, {booking.email}
                  </Label>
                </div>
                {sendEmail && (
                  <div className="grid gap-1.5">
                    <Label htmlFor={`${id}-note`}>Note to the client (optional)</Label>
                    <Textarea
                      id={`${id}-note`}
                      rows={3}
                      maxLength={MAX_NOTE}
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                    />
                  </div>
                )}
              </>
            )}

            {errorText}
            <DialogFooter className="gap-2 sm:space-x-0">
              <Button type="button" variant="outline" size="sm" disabled={busy} onClick={onClose}>
                Back
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={busy}
                className="bg-foreground text-background hover:bg-foreground/90"
              >
                {busy ? 'Saving...' : submit}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
