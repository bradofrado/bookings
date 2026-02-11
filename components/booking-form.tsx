'use client';

import { format } from 'date-fns';
import { Check, Clock, Users, Camera } from 'lucide-react';
import Image from 'next/image';

import { cn, formatPrice } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  getActiveServices,
  getActiveLocations,
  createBookingRequest,
  getAvailableTimeSlotsForBooking,
} from '@/lib/actions/booking.actions';
import { createClient } from '@/lib/supabase/client';
import type {
  BookingService,
  BookingLocation,
} from '@/lib/types/booking.types';
import { useState, useEffect, FormEvent } from 'react';

export function BookingForm() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState('');
  const [date, setDate] = useState<Date>();
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [customLocation, setCustomLocation] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [services, setServices] = useState<BookingService[]>([]);
  const [locations, setLocations] = useState<BookingLocation[]>([]);
  const [timeSlots, setTimeSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsMessage, setSlotsMessage] = useState<string | null>(null);

  // Pre-fill email for authenticated users
  useEffect(() => {
    async function loadUserEmail() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user?.email) {
        setEmail(user.email);
      }
      if (user?.phone) {
        setPhone(user.phone);
      }
      if (user?.user_metadata.full_name) {
        setName(user.user_metadata.full_name);
      }
    }

    loadUserEmail();
  }, []);

  // Load services and locations on mount
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [servicesResult, locationsResult] = await Promise.all([
          getActiveServices(),
          getActiveLocations(),
        ]);

        if (servicesResult.success) {
          setServices(servicesResult.data);
        } else {
          setError(servicesResult.error || 'Failed to load services');
        }

        if (locationsResult.success) {
          setLocations(locationsResult.data);
        } else {
          setError(locationsResult.error || 'Failed to load locations');
        }
      } catch (err) {
        setError('Failed to load booking data');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  // Load available time slots when date changes
  useEffect(() => {
    async function loadTimeSlots() {
      if (!date) {
        setTimeSlots([]);
        setSlotsMessage(null);
        return;
      }

      setLoadingSlots(true);
      setSlotsMessage(null);
      setTime(''); // Reset selected time when date changes

      try {
        const result = await getAvailableTimeSlotsForBooking(date);

        if (result.success) {
          setTimeSlots(result.data.timeSlots);
          setSlotsMessage(result.data.message || null);
        } else {
          setTimeSlots([]);
          setSlotsMessage(result.error);
        }
      } catch (err) {
        setTimeSlots([]);
        setSlotsMessage('Failed to load available time slots');
      } finally {
        setLoadingSlots(false);
      }
    }

    loadTimeSlots();
  }, [date]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!date) {
      setError('Please select a date');
      setLoading(false);
      return;
    }

    if (!customLocation && !location) {
      setError('Please select a location or check "Custom Location"');
      setLoading(false);
      return;
    }

    try {
      const result = await createBookingRequest({
        name,
        email,
        phone,
        service,
        location,
        date,
        time,
        notes,
        customLocation,
      });

      if (result.success) {
        setSubmitted(true);
      } else {
        setError(result.error || 'Failed to submit booking');
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-brand-teal bg-brand-teal/10">
          <Check className="h-8 w-8 text-brand-teal" />
        </div>
        <h3 className="mt-6 font-serif text-2xl text-foreground">
          Booking Request Sent
        </h3>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
          {'Thank you, '}
          {name}
          {
            "! We'll review your request and get back to you within 24 hours to confirm your session."
          }
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setName('');
            setPhone('');
            setEmail('');
            setService('');
            setDate(undefined);
            setTime('');
            setLocation('');
            setNotes('');
            setCustomLocation(false);
            setError(null);
          }}
          className="mt-8 text-xs font-medium uppercase tracking-widest text-brand-teal underline underline-offset-4 transition-colors hover:text-brand-charcoal"
        >
          Book Another Session
        </button>
      </div>
    );
  }

  if (loading && services.length === 0) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-muted-foreground">Loading booking options...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-12">
      {error && (
        <div className="rounded border border-red-500/20 bg-red-500/10 p-4">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}
      {/* Contact Info */}
      <div className="flex flex-col gap-6">
        <h3 className="font-serif text-xl text-foreground">Your Details</h3>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Label
              htmlFor="name"
              className="text-xs uppercase tracking-widest text-muted-foreground"
            >
              Full Name
            </Label>
            <Input
              id="name"
              placeholder="Your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="rounded-none border-brand-taupe/40 bg-white text-foreground placeholder:text-muted-foreground/60 focus-visible:ring-brand-teal"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label
              htmlFor="phone"
              className="text-xs uppercase tracking-widest text-muted-foreground"
            >
              Phone
            </Label>
            <Input
              id="phone"
              type="tel"
              placeholder="(555) 123-4567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="rounded-none border-brand-taupe/40 bg-white text-foreground placeholder:text-muted-foreground/60 focus-visible:ring-brand-teal"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label
              htmlFor="email"
              className="text-xs uppercase tracking-widest text-muted-foreground"
            >
              Email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="rounded-none border-brand-taupe/40 bg-white text-foreground placeholder:text-muted-foreground/60 focus-visible:ring-brand-teal"
            />
          </div>
        </div>
      </div>

      {/* Service Cards */}
      <div className="flex flex-col gap-6">
        <h3 className="font-serif text-xl text-foreground">
          Choose Your Session
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((option) => {
            const isSelected = service === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setService(option.value)}
                className={cn(
                  'group flex flex-col items-start gap-3 border p-5 text-left transition-all',
                  isSelected
                    ? 'border-brand-teal bg-brand-teal/5 ring-2 ring-brand-teal shadow-lg'
                    : 'border-brand-taupe/40 bg-white hover:border-brand-teal/50'
                )}
              >
                <div className="flex w-full items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-foreground">
                      {option.label}
                    </span>
                  </div>
                  <div
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                      isSelected
                        ? 'border-brand-teal bg-brand-teal text-white'
                        : 'border-brand-taupe'
                    )}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </div>
                </div>
                {option.description && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {option.description}
                  </p>
                )}
                <div className="flex w-full items-center justify-between border-t border-brand-taupe/30 pt-3">
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {option.duration} min
                  </span>
                  <span className="font-serif text-lg text-foreground">
                    {formatPrice(option.price)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Date & Time */}
      <div className="flex flex-col gap-6">
        <h3 className="font-serif text-xl text-foreground">
          Pick a Date & Time
        </h3>
        <div className="grid gap-8 md:grid-cols-2">
          {/* Inline Calendar */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs uppercase tracking-widest text-muted-foreground">
              Date
            </Label>
            <div className="border border-brand-taupe/40 bg-white p-2">
              <Calendar
                mode="single"
                selected={date}
                onSelect={(newDate) => {
                  setDate(newDate);
                }}
                disabled={(day) => day < new Date()}
                className="w-full"
              />
            </div>
          </div>

          {/* Time Slots */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs uppercase tracking-widest text-muted-foreground">
              Time
            </Label>
            {date ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-muted-foreground">
                  Available slots for{' '}
                  <span className="font-medium text-foreground">
                    {format(date, 'MMMM d, yyyy')}
                  </span>
                </p>
                {loadingSlots ? (
                  <div className="flex flex-1 items-center justify-center border border-dashed border-brand-taupe/40 bg-white p-12">
                    <p className="text-sm text-muted-foreground">
                      Loading available times...
                    </p>
                  </div>
                ) : timeSlots.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center border border-dashed border-brand-taupe/40 bg-white p-12">
                    <p className="text-sm text-muted-foreground">
                      {slotsMessage || 'No available time slots for this date'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {timeSlots.map((slot) => {
                      const isSelected = time === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setTime(slot)}
                          className={cn(
                            'flex items-center justify-center gap-2 border px-4 py-3 text-sm transition-all',
                            isSelected
                              ? 'border-brand-teal bg-brand-teal text-white shadow-md'
                              : 'border-brand-taupe/40 bg-white text-foreground hover:border-brand-teal/50'
                          )}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center border border-dashed border-brand-taupe/40 bg-white p-12">
                <p className="text-sm text-muted-foreground">
                  Select a date to see available times
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Location Cards */}
      <div className="flex flex-col gap-6">
        <h3 className="font-serif text-xl text-foreground">
          Preferred Location
          {!customLocation && (
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              (Required)
            </span>
          )}
        </h3>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {locations.map((loc) => {
            const isSelected = location === loc.value;
            return (
              <button
                key={loc.value}
                type="button"
                onClick={() => setLocation(loc.value)}
                disabled={customLocation}
                className={cn(
                  'group relative aspect-[4/3] overflow-hidden border transition-all',
                  customLocation
                    ? 'opacity-50 cursor-not-allowed'
                    : isSelected
                    ? 'border-brand-teal ring-2 ring-brand-teal shadow-lg'
                    : 'border-brand-taupe/40 hover:border-brand-teal/50'
                )}
              >
                {loc.imageUrl && (
                  <Image
                    src={loc.imageUrl}
                    alt={loc.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 768px) 50vw, 33vw"
                  />
                )}
                {/* Overlay */}
                <div
                  className={cn(
                    'absolute inset-0 transition-colors',
                    isSelected
                      ? 'bg-brand-teal/20'
                      : 'bg-brand-charcoal/20 group-hover:bg-brand-charcoal/30'
                  )}
                />
                {/* Label */}
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-8">
                  <span className="flex items-center gap-1.5 text-sm font-medium text-white">
                    <Camera className="h-3.5 w-3.5" />
                    {loc.name}
                  </span>
                  {isSelected && (
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-teal text-white">
                      <Check className="h-3 w-3" />
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            id="customLocation"
            checked={customLocation}
            onCheckedChange={(checked) => {
              setCustomLocation(checked === true);
              if (checked) {
                setLocation('');
              }
            }}
          />
          <Label
            htmlFor="customLocation"
            className="text-sm font-normal text-foreground cursor-pointer"
          >
            Other Location (Include location details in notes)
          </Label>
        </div>
      </div>

      {/* Notes Section */}
      <div className="flex flex-col gap-6">
        <h3 className="font-serif text-xl text-foreground">
          Additional Information
        </h3>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label
              htmlFor="notes"
              className="text-xs uppercase tracking-widest text-muted-foreground"
            >
              Notes
            </Label>
            <Textarea
              id="notes"
              placeholder="Any special requests or additional information..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[120px] rounded-none border-brand-taupe/40 bg-white text-foreground placeholder:text-muted-foreground/60 focus-visible:ring-brand-teal"
            />
          </div>
        </div>
      </div>

      {/* Submit */}
      <div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-none border-2 border-brand-teal bg-brand-teal px-8 py-4 text-xs font-medium uppercase tracking-[0.2em] text-white transition-all hover:bg-brand-charcoal hover:border-brand-charcoal shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Submitting...' : 'Request Booking'}
        </button>
      </div>
    </form>
  );
}
