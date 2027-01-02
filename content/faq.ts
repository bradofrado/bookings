export interface Question {
  question: string;
  /** Empty until the owner answers. The site then leaves the question out. */
  answer: string;
}

/**
 * The common questions on /pricing, in the first person, as Kylie. Only write
 * an answer that the site already proves, or that Kylie supplied.
 */
export const faq: Question[] = [
  {
    question: 'How do I book?',
    answer:
      "Send the contact form. I'll reply to agree on a date, time and place, and your session is booked once I confirm it.",
  },
  {
    question: 'Can we choose our own location?',
    answer: 'Yes. Choose “Somewhere else” on the contact form and describe it.',
  },
  { question: 'How many photos will we get?', answer: '' },
  { question: 'How will we get our photos, and when?', answer: '' },
  { question: 'What should we wear?', answer: '' },
  { question: 'Will you help us pose?', answer: '' },
  { question: 'Can we print our photos?', answer: '' },
  { question: 'What if the weather is bad, or we need to reschedule?', answer: '' },
];
