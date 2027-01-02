import { Section, Text, Hr } from '@react-email/components';
import * as React from 'react';
import { EmailLayout } from './email-layout';

interface BookingConfirmationEmailProps {
  customerName: string;
  serviceName?: string;
  servicePrice?: string;
  serviceDuration?: number;
  locationName: string;
  locationAddress?: string;
  bookingDate?: string;
  bookingTime?: string;
  notes?: string;
}

export const BookingConfirmationEmail = ({
  customerName,
  serviceName = 'Something else',
  servicePrice = 'Not set',
  serviceDuration,
  locationName,
  locationAddress,
  bookingDate = 'Not set',
  bookingTime = 'Not set',
  notes,
}: BookingConfirmationEmailProps) => {
  return (
    <EmailLayout
      previewText={`Booking request received for ${serviceName}`}
      heading="Booking Request Received"
      headerColor="bg-brand-teal"
    >
      <Text className="text-brand-charcoal text-lg leading-relaxed font-medium m-0 mb-4">
        Hi {customerName},
      </Text>

      <Text className="text-brand-charcoal text-base leading-relaxed m-0 mb-4">
        Thank you for your booking request! We&apos;ve received your information and
        will get back to you shortly to confirm your appointment.
      </Text>

      <Section className="bg-brand-ivory rounded-lg p-6 my-6 border border-brand-sand">
        <Text className="text-brand-teal text-xl font-semibold m-0 mb-5">
          Booking Details
        </Text>

        <Section className="my-3">
          <Text className="text-brand-teal text-sm font-semibold uppercase tracking-wide m-0 mb-1">
            Service
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {serviceName}
          </Text>
        </Section>

        <Section className="my-3">
          <Text className="text-brand-teal text-sm font-semibold uppercase tracking-wide m-0 mb-1">
            Price
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {servicePrice}
          </Text>
        </Section>

        <Section className="my-3">
          <Text className="text-brand-teal text-sm font-semibold uppercase tracking-wide m-0 mb-1">
            Duration
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {serviceDuration ? `${serviceDuration} minutes` : 'Not set'}
          </Text>
        </Section>

        <Hr className="border-brand-sand my-4" />

        <Section className="my-3">
          <Text className="text-brand-teal text-sm font-semibold uppercase tracking-wide m-0 mb-1">
            Location
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {locationName}
          </Text>
        </Section>

        {locationAddress && (
          <Section className="my-3">
            <Text className="text-brand-teal text-sm font-semibold uppercase tracking-wide m-0 mb-1">
              Address
            </Text>
            <Text className="text-brand-charcoal text-base leading-relaxed m-0">
              {locationAddress}
            </Text>
          </Section>
        )}

        <Section className="my-3">
          <Text className="text-brand-teal text-sm font-semibold uppercase tracking-wide m-0 mb-1">
            Date
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {bookingDate}
          </Text>
        </Section>

        <Section className="my-3">
          <Text className="text-brand-teal text-sm font-semibold uppercase tracking-wide m-0 mb-1">
            Time
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {bookingTime}
          </Text>
        </Section>

        {notes && (
          <>
            <Hr className="border-brand-sand my-4" />
            <Section className="my-3">
              <Text className="text-brand-teal text-sm font-semibold uppercase tracking-wide m-0 mb-1">
                Notes
              </Text>
              <Text className="text-brand-charcoal text-base leading-relaxed m-0">
                {notes}
              </Text>
            </Section>
          </>
        )}
      </Section>

      <Text className="text-brand-charcoal text-base leading-relaxed m-0 mb-4">
        We&apos;ll review your request and send you a confirmation email within 24
        hours.
      </Text>

      <Text className="text-brand-charcoal text-base leading-relaxed m-0 mt-6">
        If you have any questions, feel free to reply to this email.
      </Text>
    </EmailLayout>
  );
};

export default BookingConfirmationEmail;
