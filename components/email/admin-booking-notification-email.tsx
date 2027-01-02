import { Section, Text, Hr } from '@react-email/components';
import * as React from 'react';
import { EmailLayout } from './email-layout';

interface AdminBookingNotificationEmailProps {
  bookingId: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  serviceName?: string;
  servicePrice?: string;
  serviceDuration?: number;
  locationName: string;
  locationAddress?: string;
  bookingDate?: string;
  bookingTime?: string;
  notes?: string;
}

export const AdminBookingNotificationEmail = ({
  bookingId,
  customerName,
  customerEmail,
  customerPhone = 'Not set',
  serviceName = 'Something else',
  servicePrice = 'Not set',
  serviceDuration,
  locationName,
  locationAddress,
  bookingDate = 'Not set',
  bookingTime = 'Not set',
  notes,
}: AdminBookingNotificationEmailProps) => {
  return (
    <EmailLayout
      previewText={`New booking request #${bookingId} from ${customerName}`}
      heading="New Booking Request"
      headerColor="bg-brand-teal"
    >
      <Text className="text-brand-charcoal text-base leading-relaxed m-0 mb-5">
        A new booking request has been submitted and requires your review.
      </Text>

      <Section className="bg-brand-teal rounded-lg px-5 py-4 mb-6">
        <Text className="text-brand-ivory text-[15px] leading-relaxed m-0">
          <strong>Action Required:</strong> Review and confirm this booking
          request.
        </Text>
      </Section>

      {/* Customer Information Section */}
      <Section className="bg-brand-ivory rounded-lg p-6 mb-5 border border-brand-sand">
        <Text className="text-brand-teal text-lg font-semibold m-0 mb-4 pb-2 border-b-2 border-brand-sand">
          Customer Information
        </Text>

        <Section className="my-3">
          <Text className="text-brand-teal text-[13px] font-semibold uppercase tracking-wide m-0 mb-1">
            Name
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {customerName}
          </Text>
        </Section>

        <Section className="my-3">
          <Text className="text-brand-teal text-[13px] font-semibold uppercase tracking-wide m-0 mb-1">
            Email
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {customerEmail}
          </Text>
        </Section>

        <Section className="my-3">
          <Text className="text-brand-teal text-[13px] font-semibold uppercase tracking-wide m-0 mb-1">
            Phone
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {customerPhone}
          </Text>
        </Section>
      </Section>

      {/* Booking Details Section */}
      <Section className="bg-brand-ivory rounded-lg p-6 mb-5 border border-brand-sand">
        <Text className="text-brand-teal text-lg font-semibold m-0 mb-4 pb-2 border-b-2 border-brand-sand">
          Booking Details
        </Text>

        <Section className="my-3">
          <Text className="text-brand-teal text-[13px] font-semibold uppercase tracking-wide m-0 mb-1">
            Booking ID
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            #{bookingId}
          </Text>
        </Section>

        <Section className="my-3">
          <Text className="text-brand-teal text-[13px] font-semibold uppercase tracking-wide m-0 mb-1">
            Service
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {serviceName}
          </Text>
        </Section>

        <Section className="my-3">
          <Text className="text-brand-teal text-[13px] font-semibold uppercase tracking-wide m-0 mb-1">
            Price
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {servicePrice}
          </Text>
        </Section>

        <Section className="my-3">
          <Text className="text-brand-teal text-[13px] font-semibold uppercase tracking-wide m-0 mb-1">
            Duration
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {serviceDuration ? `${serviceDuration} minutes` : 'Not set'}
          </Text>
        </Section>

        <Hr className="border-brand-taupe my-4" />

        <Section className="my-3">
          <Text className="text-brand-teal text-[13px] font-semibold uppercase tracking-wide m-0 mb-1">
            Location
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {locationName}
          </Text>
        </Section>

        {locationAddress && (
          <Section className="my-3">
            <Text className="text-brand-teal text-[13px] font-semibold uppercase tracking-wide m-0 mb-1">
              Address
            </Text>
            <Text className="text-brand-charcoal text-base leading-relaxed m-0">
              {locationAddress}
            </Text>
          </Section>
        )}

        <Section className="my-3">
          <Text className="text-brand-teal text-[13px] font-semibold uppercase tracking-wide m-0 mb-1">
            Date
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {bookingDate}
          </Text>
        </Section>

        <Section className="my-3">
          <Text className="text-brand-teal text-[13px] font-semibold uppercase tracking-wide m-0 mb-1">
            Time
          </Text>
          <Text className="text-brand-charcoal text-base leading-relaxed m-0">
            {bookingTime}
          </Text>
        </Section>

        {notes && (
          <>
            <Hr className="border-brand-taupe my-4" />
            <Section className="my-3">
              <Text className="text-brand-teal text-[13px] font-semibold uppercase tracking-wide m-0 mb-1">
                Customer Notes
              </Text>
              <Text className="text-brand-charcoal text-base leading-relaxed m-0">
                {notes}
              </Text>
            </Section>
          </>
        )}
      </Section>
    </EmailLayout>
  );
};

export default AdminBookingNotificationEmail;
