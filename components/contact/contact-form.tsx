'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { focusRing } from '@/components/site/styles';
import { createInquiry } from '@/lib/actions/inquiry.actions';
import type { InquiryFormOptions } from '@/lib/inquiries/form-options';
import {
  getFieldErrors,
  inquirySchema,
  SOMETHING_ELSE,
  type InquiryField,
  type InquiryFieldErrors,
  type InquiryInput,
  type PreferredDate,
} from '@/lib/inquiries/schema';
import { site } from '@/lib/site';
import { cn } from '@/lib/utils';
import { DatesField } from './dates-field';
import { Choice, errorId, errorProps, Field, FieldError, LabelText } from './field';
import { groupStyle, inputStyle } from './styles';

const contactMethodLabels = [
  ['text', 'Text'],
  ['email', 'Email'],
] as const;

const emailLink = (
  <a href={`mailto:${site.email}`} className="underline underline-offset-4">
    {site.email}
  </a>
);

/**
 * The form on /contact. The browser keeps what is typed in most fields, and the
 * state holds only what changes the form itself.
 */
export function ContactForm({
  serviceGroups,
  locations,
  today,
  firstDays,
  initial,
}: InquiryFormOptions & {
  initial: { service: string; name: string; email: string; phone: string };
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const isSending = useRef(false);
  const [sending, setSending] = useState(false);
  const [contactMethod, setContactMethod] = useState('');
  const [somewhereElse, setSomewhereElse] = useState(false);
  const [dates, setDates] = useState<PreferredDate[]>([]);
  const [datesFlexible, setDatesFlexible] = useState(false);
  const [errors, setErrors] = useState<InquiryFieldErrors>({});
  const [formError, setFormError] = useState('');

  // Counts, so that focus moves each time the form is refused, and never when
  // an error is cleared while somebody types.
  const [refusals, setRefusals] = useState(0);
  useEffect(() => {
    form.current?.querySelector<HTMLElement>('[data-invalid]')?.focus();
  }, [refusals]);

  function clearErrors(...fields: InquiryField[]) {
    if (!fields.some((field) => errors[field])) return;
    const rest = { ...errors };
    for (const field of fields) delete rest[field];
    setErrors(rest);
    // It says to check the marked fields, and none are left.
    if (Object.keys(rest).length === 0) setFormError('');
  }

  function refuse(error: string, fieldErrors: InquiryFieldErrors = {}) {
    isSending.current = false;
    setSending(false);
    setFormError(error);
    setErrors(fieldErrors);
    setRefusals((count) => count + 1);
  }

  function readForm(element: HTMLFormElement): InquiryInput {
    const data = new FormData(element);
    const text = (name: InquiryField) => String(data.get(name) ?? '');
    return {
      name: text('name'),
      email: text('email'),
      contactMethod: text('contactMethod'),
      phone: text('phone'),
      service: text('service'),
      locationIds: data.getAll('locationIds').map(Number),
      otherLocation: text('otherLocation'),
      dates: datesFlexible ? [] : dates,
      datesFlexible,
      instagram: text('instagram'),
      referral: text('referral'),
      message: text('message'),
      website: text('website'),
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending.current) return;

    const input = readForm(event.currentTarget);
    const parsed = inquirySchema.safeParse(input);
    const fieldErrors = parsed.success ? {} : getFieldErrors(parsed.error);
    // Only the browser knows that the box is ticked.
    if (somewhereElse && !input.otherLocation?.trim()) {
      delete fieldErrors.locationIds;
      fieldErrors.otherLocation = 'Please write where, or untick “Somewhere else”.';
    }
    if (Object.keys(fieldErrors).length > 0) {
      return refuse('Please check the marked fields.', fieldErrors);
    }

    isSending.current = true;
    setSending(true);
    setFormError('');
    setErrors({});
    try {
      const result = await createInquiry(input);
      if (!result.success) return refuse(result.error, result.fieldErrors);
      // It stays "sending" until the next page shows.
      router.push('/contact/thank-you');
    } catch {
      refuse(`Your message could not be sent. Please try again, or email ${site.email}.`);
    }
  }

  const textIsChosen = contactMethod === 'text';

  return (
    <form
      ref={form}
      onSubmit={submit}
      // If it is sent before the script has loaded, this keeps personal details
      // out of the address.
      method="post"
      noValidate
      aria-label="Contact"
      className="space-y-8"
    >
      <p className="text-muted-foreground">Fields with * are required.</p>

      <Field name="name" label="First and last name" required error={errors.name}>
        <input
          id="name"
          name="name"
          autoComplete="name"
          defaultValue={initial.name}
          required
          onChange={() => clearErrors('name')}
          className={inputStyle}
          {...errorProps('name', errors.name)}
        />
      </Field>

      <Field name="email" label="Email address" required error={errors.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={initial.email}
          required
          onChange={() => clearErrors('email')}
          className={inputStyle}
          {...errorProps('email', errors.email)}
        />
      </Field>

      <fieldset
        role="radiogroup"
        aria-required
        aria-describedby={errors.contactMethod ? errorId('contactMethod') : undefined}
        className={groupStyle}
      >
        <legend className="mb-1">
          <LabelText required>Preferred way to be contacted</LabelText>
        </legend>
        <div className="flex gap-x-8">
          {contactMethodLabels.map(([value, label], index) => (
            <Choice
              key={value}
              type="radio"
              name="contactMethod"
              value={value}
              checked={contactMethod === value}
              onChange={() => {
                setContactMethod(value);
                clearErrors('contactMethod', 'phone');
              }}
              {...(index === 0 ? errorProps('contactMethod', errors.contactMethod) : {})}
            >
              {label}
            </Choice>
          ))}
        </div>
        <FieldError name="contactMethod" error={errors.contactMethod} />
      </fieldset>

      <Field
        name="phone"
        label="Phone number"
        required={textIsChosen}
        optional={!textIsChosen}
        error={errors.phone}
      >
        <input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          defaultValue={initial.phone}
          required={textIsChosen}
          onChange={() => clearErrors('phone')}
          className={inputStyle}
          {...errorProps('phone', errors.phone)}
        />
      </Field>

      <Field name="service" label="What are you interested in?" required error={errors.service}>
        <select
          id="service"
          name="service"
          defaultValue={initial.service}
          required
          onChange={() => clearErrors('service')}
          className={inputStyle}
          {...errorProps('service', errors.service)}
        >
          <option value="">Please choose</option>
          {serviceGroups?.map(({ label, services }) => {
            const options = services.map((service) => (
              <option key={service.value} value={service.value}>
                {service.label}
              </option>
            ));
            return label ? (
              <optgroup key={label} label={label}>
                {options}
              </optgroup>
            ) : (
              options
            );
          })}
          <option value={SOMETHING_ELSE}>Something else</option>
        </select>
        {serviceGroups ? null : (
          <p className="mt-2">
            The list of sessions could not be loaded. Please choose &ldquo;Something
            else&rdquo; and describe your session below, or email {emailLink}.
          </p>
        )}
      </Field>

      <fieldset
        aria-describedby={errors.locationIds ? errorId('locationIds') : undefined}
        className={groupStyle}
      >
        <legend className="mb-1">
          <LabelText required>Preferred locations</LabelText>
        </legend>
        {locations ? null : (
          <p className="mb-1">
            The list of locations could not be loaded. Please tick &ldquo;Somewhere
            else&rdquo; and write where, or email {emailLink}.
          </p>
        )}
        {locations?.map(({ id, name }, index) => (
          <Choice
            key={id}
            type="checkbox"
            name="locationIds"
            value={id}
            onChange={() => clearErrors('locationIds')}
            {...(index === 0 ? errorProps('locationIds', errors.locationIds) : {})}
          >
            {name}
          </Choice>
        ))}
        <Choice
          type="checkbox"
          checked={somewhereElse}
          onChange={(event) => {
            setSomewhereElse(event.target.checked);
            clearErrors('locationIds', 'otherLocation');
          }}
          {...(locations?.length ? {} : errorProps('locationIds', errors.locationIds))}
        >
          Somewhere else
        </Choice>
        {/* Hidden instead of removed, so that the text is still there if the box
            is ticked again. A disabled field is not sent. */}
        <div hidden={!somewhereElse} className="mt-2">
          <Field name="otherLocation" label="Where?" required error={errors.otherLocation}>
            <input
              id="otherLocation"
              name="otherLocation"
              disabled={!somewhereElse}
              required
              onChange={() => clearErrors('otherLocation')}
              className={inputStyle}
              {...errorProps('otherLocation', errors.otherLocation)}
            />
          </Field>
        </div>
        <FieldError name="locationIds" error={errors.locationIds} />
      </fieldset>

      <DatesField
        today={today}
        firstDays={firstDays}
        dates={dates}
        onDatesChange={(chosen) => {
          setDates(chosen);
          clearErrors('dates');
        }}
        flexible={datesFlexible}
        onFlexibleChange={(flexible) => {
          setDatesFlexible(flexible);
          clearErrors('dates');
        }}
        error={errors.dates}
      />

      <Field name="instagram" label="Instagram handle" optional error={errors.instagram}>
        <input
          id="instagram"
          name="instagram"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={() => clearErrors('instagram')}
          className={inputStyle}
          {...errorProps('instagram', errors.instagram)}
        />
      </Field>

      <Field name="referral" label="How did you hear about me?" optional error={errors.referral}>
        <input
          id="referral"
          name="referral"
          autoComplete="off"
          onChange={() => clearErrors('referral')}
          className={inputStyle}
          {...errorProps('referral', errors.referral)}
        />
      </Field>

      <Field
        name="message"
        label="Tell me about yourself and the photos you have in mind"
        required
        error={errors.message}
      >
        <textarea
          id="message"
          name="message"
          rows={7}
          required
          onChange={() => clearErrors('message')}
          className={cn(inputStyle, 'block h-auto py-3')}
          {...errorProps('message', errors.message)}
        />
      </Field>

      {/* For bots only. See `website` in lib/inquiries/schema.ts. */}
      <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" />
        </label>
      </div>

      <div>
        <div role="alert">
          {formError ? <p className="mb-4 font-medium text-red-800">{formError}</p> : null}
        </div>
        <button
          type="submit"
          // Not `disabled`, which would take the focus away from the button.
          aria-disabled={sending}
          className={cn(
            'w-full border-2 border-brand-ivory bg-brand-teal px-8 py-4 text-sm font-medium uppercase tracking-[0.2em] text-brand-ivory transition-colors hover:border-brand-teal hover:bg-brand-ivory hover:text-brand-charcoal aria-disabled:pointer-events-none aria-disabled:opacity-60',
            focusRing
          )}
        >
          {sending ? 'Sending…' : 'Send'}
        </button>
        <p role="status" className="sr-only">
          {sending ? 'Sending your message' : ''}
        </p>
        <p className="mt-4 text-center">
          {/* In a new tab, because leaving the page would empty the form. */}
          <a
            href="/privacy"
            target="_blank"
            className={cn('underline underline-offset-4', focusRing)}
          >
            How I handle your details<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      </div>
    </form>
  );
}
