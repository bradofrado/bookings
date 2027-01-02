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
  {
    question: 'How many photos will we get?',
    answer: '85+ photos, whichever session you choose.',
  },
  {
    question: 'How will we get our photos, and when?',
    answer:
      "You'll get your photos within 3 days. I email and text you a link to your online gallery on Pixieset, with a download PIN.",
  },
  {
    question: 'What should we wear?',
    answer:
      "Coordinate, don't match! Pick 2-3 colors that go together, skip big logos, and wear something you feel great in and can move in. Contrast always looks nice, so think creams for photos in pine trees, and dark brown against a white backdrop!",
  },
  {
    question: 'Will you help us pose?',
    answer:
      "Yes! I'll guide you the whole time, so there's no worrying about what to do with your hands. I also consider myself an expert in capturing babies' attention!",
  },
  {
    question: 'Can we print our photos?',
    answer:
      "Yes, download them and print wherever you like. For local clients, I recommend Persnickety Prints and Snelson PhotoColor Lab, or Walgreens Photo for a more budget-friendly option!",
  },
  {
    question: 'What if the weather is bad, or we need to reschedule?',
    answer:
      "If the weather's bad, we'll find a new time at no extra charge. If you need to reschedule, just text me as soon as you can.",
  },
];
