import type { ServicePage } from '@/lib/services/pages';

/**
 * The words on the home page, in the first person, as Kylie. Prices come from
 * the database, so never write them here.
 */
export const home = {
  headline: 'Moments Framed Forever',
  /** Taken from Kylie's bio in content/about.ts. One entry for each paragraph. */
  intro: [
    "I've been taking photos for people since high school, and I still love it just as much.",
    'My favorite moments are the candid ones: the real laughs, the big smiles and the little looks between you and the people you love. I want you to feel comfortable, have fun and walk away with photos that feel like you.',
  ],
  style: {
    title: 'My style',
    /** Supplied by Kylie. */
    text: 'Warm, candid and natural. I love real laughs and little moments more than stiff poses!',
  },
  /** One sentence for each kind of session, and the words of its link. */
  sessions: {
    couples: {
      text: 'Engaged, celebrating an anniversary or here just because: this time is for the two of you.',
      link: 'See couples sessions',
    },
    families: {
      text: 'From your own little crew to a reunion with everyone there, bring the big smiles and the giggles.',
      link: 'See family sessions',
    },
    portraits: {
      text: "Whether you're graduating or just want photos of you right now, this session is all yours.",
      link: 'See portrait sessions',
    },
  } satisfies Record<ServicePage, { text: string; link: string }>,
  closing: "I can't wait to meet you!",
};
