import { site } from '@/lib/site';

interface PrivacySection {
  title: string;
  paragraphs?: string[];
  /** Shown after the paragraphs. `name` stands out at the start of the line. */
  items?: { name?: string; text: string }[];
}

/**
 * The words on /privacy, in the first person, as Kylie. They must match what the
 * site does, so change them together with the forms, `booking_requests`, sign-in,
 * the emails, lib/analytics or the services that the site uses.
 */
export const privacy: {
  title: string;
  /** When the words last changed. */
  updated: string;
  intro: string;
  sections: PrivacySection[];
  deletion: { title: string; before: string; after: string };
} = {
  title: 'Privacy',
  updated: 'January 1, 2027',
  intro: `This page says what ${site.name} learns about you when you use this website, why, and who handles it.`,
  sections: [
    {
      title: 'When you ask for a session',
      paragraphs: ['The contact form saves what you enter:'],
      items: [
        { text: 'your name and email address, and how you prefer to be contacted' },
        { text: 'your phone number, which is optional unless you ask me to text you' },
        { text: 'the session, places and dates you would like' },
        { text: 'your message' },
        { text: 'your Instagram handle and how you heard about me, if you fill them in' },
      ],
    },
    {
      title: 'Why I ask for it',
      paragraphs: [
        'I use it to answer you and to plan your session. If we agree on a session, its date, time and place are saved with your request.',
        'An earlier booking form on this site asked for your name, email address, phone number, session, date, time, place and notes, for the same reason.',
        'The contact form also saves a code made from your network (IP) address, but not the address itself. It limits how many messages can be sent from one place, which keeps out spam.',
      ],
    },
    {
      title: 'If you create an account',
      paragraphs: [
        'You do not need an account to ask for a session. If you create one, the site saves your first and last name, your email address and your password. Supabase, which runs the sign-in, keeps the password in a scrambled form that I cannot read.',
        'If you continue with Google instead, Google shares your name, email address and profile picture, and no password.',
        'Your account lets you sign in, and fills in your details on the forms for you.',
      ],
    },
    {
      title: 'Cookies and visitor counts',
      paragraphs: [
        'The site sets cookies only for signing in, to keep you signed in. There are no advertising trackers.',
        'I count visits with Vercel, without cookies. For each visit it records the page, the website you came from, your approximate location (such as your city), your type of device and browser, and how fast the page loaded. To tell visits apart it uses a code made from your request, which it stops using after a day. Your name and email address are not part of this, and the sign-in and account pages are not counted.',
        'When something breaks, the site writes down which page failed and the type of error, but not what you typed.',
      ],
    },
    {
      title: 'Who handles it for me',
      paragraphs: ['These companies run parts of this website:'],
      items: [
        { name: 'Vercel', text: 'runs the website, so every visit passes through it, and counts visits.' },
        { name: 'Supabase', text: 'stores booking requests and accounts.' },
        {
          name: 'Resend',
          text: `sends the emails about your request to you and to me, and passes on what you write to ${site.email}.`,
        },
        { name: 'Google', text: 'confirms who you are, only if you choose to continue with Google.' },
      ],
    },
  ],
  deletion: {
    title: 'How to have it deleted',
    before: 'Nothing is deleted automatically. To have your requests or your account deleted, email me at ',
    after: ' from the address you used on the site, and say what you would like deleted.',
  },
};
