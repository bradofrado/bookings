import { Link, Text } from '@react-email/components';
import * as React from 'react';
import type { PreferredDate } from '@/lib/inquiries/schema';
import { EmailLayout } from './email-layout';
import { DetailList, describeDates, describeLocations } from './inquiry-details';

interface InquiryNotificationEmailProps {
  bookingId: number;
  name: string;
  email: string;
  contactMethod: 'text' | 'email';
  phone: string;
  serviceName: string;
  /** Empty when the client is flexible. */
  dates: PreferredDate[];
  locationNames: string[];
  otherLocation: string;
  instagram: string;
  referral: string;
  message: string;
  opsUrl: string;
}

const NOT_GIVEN = 'Not given';

/** Tells the owner about a contact form message, with everything in it. */
export const InquiryNotificationEmail = (props: InquiryNotificationEmailProps) => (
  <EmailLayout
    previewText={`New booking request #${props.bookingId} from ${props.name}`}
    heading="New Booking Request"
  >
    <Text className="text-brand-charcoal text-base leading-relaxed m-0">
      Reply to this email to write to {props.name}, or{' '}
      <Link href={props.opsUrl} className="text-brand-teal underline">
        see the request in Operations
      </Link>
      .
    </Text>

    <DetailList
      title={`Request #${props.bookingId}`}
      details={[
        ['Name', props.name],
        ['Email', props.email],
        ['Phone', props.phone || NOT_GIVEN],
        ['Prefers', props.contactMethod === 'text' ? 'Text' : 'Email'],
        ['Interested in', props.serviceName],
        ['Preferred dates', describeDates(props.dates)],
        ['Preferred locations', describeLocations(props.locationNames, props.otherLocation)],
        ['Instagram', props.instagram || NOT_GIVEN],
        ['Heard about you from', props.referral || NOT_GIVEN],
        ['Message', props.message],
      ]}
    />
  </EmailLayout>
);

export default InquiryNotificationEmail;
