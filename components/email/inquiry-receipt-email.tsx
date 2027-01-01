import { Text } from '@react-email/components';
import * as React from 'react';
import type { PreferredDate } from '@/lib/inquiries/schema';
import { EmailLayout } from './email-layout';
import { DetailList, describeDates, describeLocations } from './inquiry-details';

interface InquiryReceiptEmailProps {
  name: string;
  serviceName: string;
  /** Empty when the client is flexible. */
  dates: PreferredDate[];
  locationNames: string[];
  otherLocation: string;
}

/**
 * Tells the client that the message arrived. It leaves the message itself out,
 * so that nobody can use the form to send their own text to a stranger.
 */
export const InquiryReceiptEmail = (props: InquiryReceiptEmailProps) => (
  <EmailLayout previewText="Your request has arrived" heading="Your Request Has Arrived">
    <Text className="text-brand-charcoal text-base leading-relaxed m-0 mb-4">
      Hi {props.name},
    </Text>
    <Text className="text-brand-charcoal text-base leading-relaxed m-0 mb-4">
      Thank you for your message! I&apos;ll get back to you to agree on a date, time and
      place.
    </Text>
    <Text className="text-brand-charcoal text-base leading-relaxed m-0">
      <strong>
        This is a request, not a booking yet. Your session is booked only once I confirm it.
      </strong>
    </Text>

    <DetailList
      title="What you asked for"
      details={[
        ['Session', props.serviceName],
        ['Preferred dates', describeDates(props.dates)],
        ['Preferred locations', describeLocations(props.locationNames, props.otherLocation)],
      ]}
    />

    <Text className="text-brand-charcoal text-base leading-relaxed m-0 mb-4">
      If you have any questions, just reply to this email.
    </Text>
    <Text className="text-brand-charcoal text-base leading-relaxed m-0">Kylie</Text>
  </EmailLayout>
);

export default InquiryReceiptEmail;
