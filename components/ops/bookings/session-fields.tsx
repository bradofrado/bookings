'use client';

import { useId } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getFirstSession } from '@/lib/bookings/details';
import { getTimeWarning } from '@/lib/bookings/time-warning';
import type {
  BookingAvailability,
  BookingAvailabilityException,
  BookingLocation,
  BookingRequestWithDetails,
  BookingService,
} from '@/lib/types/booking.types';

/** What the admin chooses from, and the hours to check the time against. */
export interface SessionOptions {
  services: BookingService[];
  locations: BookingLocation[];
  availability: BookingAvailability[];
  exceptions: BookingAvailabilityException[];
}

const TYPED = 'typed';

export interface SessionDraft {
  serviceId: string;
  date: string;
  time: string;
  /** The id of a location, `TYPED`, or empty. */
  location: string;
  otherLocation: string;
}

/** Hidden services and locations are left out, unless the booking has them. */
function getOffered(booking: BookingRequestWithDetails, { services, locations }: SessionOptions) {
  return {
    services: services.filter(({ id, isActive }) => isActive || id === booking.serviceId),
    locations: locations.filter(({ id, isActive }) => isActive || id === booking.locationId),
  };
}

export function getFirstDraft(
  booking: BookingRequestWithDetails,
  options: SessionOptions
): SessionDraft {
  const { locations } = getOffered(booking, options);
  const first = getFirstSession(booking, locations.map(({ id }) => id));
  return {
    serviceId: first.serviceId?.toString() ?? '',
    date: first.date,
    time: first.time,
    location: first.locationId?.toString() ?? (first.otherLocation && TYPED),
    otherLocation: first.otherLocation,
  };
}

/** What the server action expects. Empty fields are refused there. */
export function readDraft({ serviceId, date, time, location, otherLocation }: SessionDraft) {
  const isListed = location !== '' && location !== TYPED;
  return {
    // Not a number while it is empty, so that the schema asks for a service.
    serviceId: serviceId ? Number(serviceId) : NaN,
    date,
    time,
    locationId: isListed ? Number(location) : null,
    otherLocation: location === TYPED ? otherLocation : '',
  };
}

interface SessionFieldsProps {
  booking: BookingRequestWithDetails;
  options: SessionOptions;
  draft: SessionDraft;
  onChange: (draft: SessionDraft) => void;
}

/** The service, date, time and location of a session. */
export function SessionFields({ booking, options, draft, onChange }: SessionFieldsProps) {
  const id = useId();
  const { services, locations } = getOffered(booking, options);
  const warning = getTimeWarning(draft.date, draft.time, options);
  const change = (values: Partial<SessionDraft>) => onChange({ ...draft, ...values });

  return (
    <>
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-service`}>Service</Label>
        <Select value={draft.serviceId} onValueChange={(serviceId) => change({ serviceId })}>
          <SelectTrigger id={`${id}-service`}>
            <SelectValue placeholder="Choose a service" />
          </SelectTrigger>
          <SelectContent>
            {services.map((service) => (
              <SelectItem key={service.id} value={service.id.toString()}>
                {service.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-date`}>Date</Label>
          <Input
            id={`${id}-date`}
            type="date"
            required
            value={draft.date}
            onChange={(event) => change({ date: event.target.value })}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-time`}>Time</Label>
          <Input
            id={`${id}-time`}
            type="time"
            required
            value={draft.time}
            onChange={(event) => change({ time: event.target.value })}
          />
        </div>
      </div>
      <div role="status">
        {warning && (
          <p className="rounded-md bg-yellow-100 p-3 text-sm text-yellow-900">
            {warning} You can still continue.
          </p>
        )}
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-location`}>Location</Label>
        <Select value={draft.location} onValueChange={(location) => change({ location })}>
          <SelectTrigger id={`${id}-location`}>
            <SelectValue placeholder="Choose a location" />
          </SelectTrigger>
          <SelectContent>
            {locations.map((location) => (
              <SelectItem key={location.id} value={location.id.toString()}>
                {location.name}
              </SelectItem>
            ))}
            <SelectItem value={TYPED}>Somewhere else</SelectItem>
          </SelectContent>
        </Select>
        {draft.location === TYPED && (
          <Input
            aria-label="Other location"
            placeholder="Name or address"
            required
            maxLength={300}
            value={draft.otherLocation}
            onChange={(event) => change({ otherLocation: event.target.value })}
          />
        )}
      </div>
    </>
  );
}
