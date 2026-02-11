import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
  Tailwind,
} from '@react-email/components';
import * as React from 'react';

interface EmailLayoutProps {
  previewText: string;
  heading: string;
  children: React.ReactNode;
  headerColor?: string;
}

export const EmailLayout = ({
  previewText,
  heading,
  children,
  headerColor = 'bg-brand-teal',
}: EmailLayoutProps) => {
  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Tailwind
        config={{
          theme: {
            extend: {
              colors: {
                brand: {
                  teal: '#618185',
                  ivory: '#FAF7F2',
                  sand: '#E8DED3',
                  taupe: '#CBBFB3',
                  charcoal: '#3A3A3A',
                },
              },
            },
          },
        }}
      >
        <Body className="bg-brand-ivory font-sans">
          <Container className="mx-auto py-5 max-w-[600px]">
            {/* Header */}
            <Section
              className={`${headerColor} px-5 py-8 text-center rounded-t-lg`}
            >
              <Heading className="text-brand-ivory text-[28px] font-semibold m-0 leading-tight">
                {heading}
              </Heading>
            </Section>

            {/* Content */}
            <Section className="bg-white px-5 py-8 rounded-b-lg">
              {children}
            </Section>

            {/* Footer */}
            <Section className="text-center py-5 mt-5">
              <Text className="text-brand-charcoal text-base font-semibold m-0 mb-2">
                Meadow & Co
              </Text>
              <Text className="text-brand-teal text-xs m-0 leading-relaxed">
                This is an automated email from our booking system.
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};
