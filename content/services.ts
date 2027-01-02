import type { ServicePage } from '@/lib/services/pages';

interface ServiceContent {
  title: string;
  /** One or two sentences, in the first person, as Kylie. */
  intro: string;
  /** Shown by search engines and when the page is shared. */
  description: string;
}

/** Shown once on each session page, above its sessions. */
export const photoCount = 'Every session includes 85+ photos.';

/**
 * The words on /couples, /families and /portraits. Sessions, lengths and prices
 * come from the database, so never write them here.
 */
export const serviceContent: Record<ServicePage, ServiceContent> = {
  couples: {
    title: 'Couples',
    intro:
      "Engaged, celebrating an anniversary or here just because: this time is for the two of you. I'll be watching for the real laughs and the little looks between you.",
    description:
      'Couples photos by Kylie of Meadow & Co, for engagements, anniversaries or just because. See photos, sessions and prices.',
  },
  families: {
    title: 'Families',
    intro:
      'I love photographing families, from your own little crew to a reunion with everyone there. Bring the big smiles and the giggles, because the candid moments are my favorite.',
    description:
      'Family photos by Kylie of Meadow & Co, for small families, big families and reunions. See photos, sessions and prices.',
  },
  portraits: {
    title: 'Portraits',
    intro:
      "Whether you're graduating or just want photos of you right now, this session is all yours. I want you to feel comfortable, have fun and see yourself in every photo.",
    description:
      'Portraits by Kylie of Meadow & Co, for graduates and anyone who wants photos that feel like them. See photos, sessions and prices.',
  },
};
