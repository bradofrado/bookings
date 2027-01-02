import type { StaticImageData } from 'next/image';
import Ellis3 from '@/assets/images/ellis-3.jpeg';
import Ellis7 from '@/assets/images/ellis-7.jpeg';
import Family from '@/assets/images/family.jpeg';
import HeroPhoto from '@/assets/images/hero.jpg';
import Kylie from '@/assets/images/kylie-1.jpeg';
import Truscott2 from '@/assets/images/truscott-2.jpeg';
import { ButtonLink } from '@/components/site/button-link';
import { CommonQuestions } from '@/components/site/common-questions';
import { CtaBanner } from '@/components/site/cta-banner';
import { Hero } from '@/components/site/hero';
import { IntroPanel } from '@/components/site/intro-panel';
import { LinkRow } from '@/components/site/link-row';
import { LinkTiles } from '@/components/site/link-tiles';
import { OverlapPanel } from '@/components/site/overlap-panel';
import { PageBanner } from '@/components/site/page-banner';
import { PhotoBanner } from '@/components/site/photo-banner';
import { PhotoGrid } from '@/components/site/photo-grid';
import { PhotoTiles } from '@/components/site/photo-tiles';
import { SectionHeading } from '@/components/site/section-heading';
import { ServicePrices } from '@/components/site/service-prices';
import { SplitRow } from '@/components/site/split-row';
import { TestimonialCards } from '@/components/site/testimonial-cards';
import type { SitePhoto } from '@/components/site/types';

const sample = (image: StaticImageData, name: string): SitePhoto => ({
  url: image.src,
  alt: `Sample photo: ${name}`,
  width: image.width,
  height: image.height,
});

const hero = sample(HeroPhoto, 'hero');
const family = sample(Family, 'family');
const portrait = sample(Kylie, 'portrait');
const couple = sample(Ellis7, 'couple, landscape');
const white: SitePhoto = {
  url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="3" height="2"><rect width="3" height="2" fill="#fff"/></svg>')}`,
  alt: 'Sample photo: plain white, the brightest a photo can be',
  width: 3,
  height: 2,
};
const grid = [
  sample(Ellis3, 'couple, portrait'),
  couple,
  family,
  sample(Truscott2, 'family, portrait'),
  hero,
];

const short = 'This is sample text for a section.';
const long =
  'This is a much longer sample text, to show what a section does when someone writes more than expected. It keeps going for several sentences. The panel should grow with it, and nothing should be cut off or run into the photo. On a phone it takes up many lines, and it should still be comfortable to read. Averyveryverylongwordwithoutanyspacesinitatallshouldalsowrap.';
const longTitle = 'A sample title that is a good deal longer than most titles';

const button = { href: '#button', label: 'Sample button' };
const link = { href: '#link', label: 'Sample link' };
const longLabel = {
  href: '#long',
  label: 'A sample label that is longer than usual',
};

function Sample({
  name,
  children,
}: {
  name: string;
  children: React.ReactNode;
}) {
  return (
    <div data-sample={name}>
      <p className="mb-6 border-t border-dashed border-brand-taupe px-6 pt-2 font-mono text-xs text-muted-foreground">
        {name}
      </p>
      {children}
    </div>
  );
}

export function SectionSamples() {
  return (
    <main className="space-y-16 pb-16">
      <Sample name="Hero">
        <Hero photo={hero} title="Sample title" button={button} />
      </Sample>
      <Sample name="Hero, white photo and long text">
        <Hero photo={white} title={longTitle} button={longLabel} />
      </Sample>

      <Sample name="PageBanner">
        <PageBanner photo={hero} title="Sample title" text={short} />
      </Sample>
      <Sample name="PageBanner, no text">
        <PageBanner photo={family} title="Sample title" />
      </Sample>
      <Sample name="PageBanner, white photo and long text">
        <PageBanner photo={white} title={longTitle} text={long} />
      </Sample>

      <Sample name="PhotoBanner">
        <PhotoBanner photo={hero} />
      </Sample>

      <Sample name="SectionHeading">
        <SectionHeading eyebrow="Small line" title="Sample heading" />
      </Sample>
      <Sample name="SectionHeading, no small line">
        <SectionHeading title="Sample heading" />
      </Sample>
      <Sample name="SectionHeading, long text">
        <SectionHeading eyebrow={longTitle} title={longTitle} />
      </Sample>

      <Sample name="SplitRow">
        <SplitRow
          photo={couple}
          title="Sample row"
          text={short}
          price="From $000"
          link={link}
        />
      </Sample>
      <Sample name="SplitRow, flipped, no price">
        <SplitRow photo={family} title="Sample row" text={short} link={link} flip />
      </Sample>
      <Sample name="SplitRow, long text">
        <SplitRow
          photo={portrait}
          title={longTitle}
          text={`${long} ${long}`}
          price="From $000"
          link={longLabel}
        />
      </Sample>
      <Sample name="SplitRow with ServicePrices">
        <SplitRow photo={couple} title="Sample row">
          <ServicePrices
            services={[
              { value: 'sample', label: 'Sample service', price: 0, duration: 0 },
              { value: 'sample-long', label: longTitle, price: 0, duration: 0 },
            ]}
          />
        </SplitRow>
      </Sample>

      <Sample name="IntroPanel">
        <IntroPanel photo={portrait} title="Sample intro" text={short} button={button} />
      </Sample>
      <Sample name="IntroPanel, long text">
        <IntroPanel photo={portrait} title={longTitle} text={`${long} ${long}`} button={longLabel} />
      </Sample>

      <Sample name="OverlapPanel">
        <OverlapPanel photos={[couple, portrait]} title="Sample panel" text={short} button={button} />
      </Sample>
      <Sample name="OverlapPanel, long text">
        <OverlapPanel photos={[portrait, family]} title={longTitle} text={long} button={longLabel} />
      </Sample>

      <Sample name="PhotoGrid">
        <PhotoGrid photos={grid} />
      </Sample>
      <Sample name="PhotoGrid, one photo">
        <PhotoGrid photos={[couple]} />
      </Sample>
      <Sample name="PhotoGrid, empty list (shows nothing)">
        <PhotoGrid photos={[]} />
      </Sample>

      <Sample name="PhotoTiles">
        <PhotoTiles photos={grid} />
      </Sample>
      <Sample name="PhotoTiles, one photo">
        <PhotoTiles photos={[portrait]} />
      </Sample>
      <Sample name="PhotoTiles, empty list (shows nothing)">
        <PhotoTiles photos={[]} />
      </Sample>

      <Sample name="LinkTiles">
        <LinkTiles
          tiles={[
            { href: '#first', label: 'First', photo: portrait },
            { href: '#second', label: 'Second', photo: family },
            { href: '#third', label: 'Third', photo: couple },
          ]}
        />
      </Sample>
      <Sample name="LinkTiles, white photos">
        <LinkTiles
          tiles={[
            { href: '#first', label: 'First', photo: white },
            { href: '#second', label: 'Second', photo: white },
            { href: '#third', label: 'Third', photo: white },
          ]}
        />
      </Sample>

      <Sample name="TestimonialCards">
        <TestimonialCards
          testimonials={[
            { quote: short, name: 'Sample name' },
            { quote: long, name: 'A sample name that is longer' },
            { quote: short, name: 'Sample name' },
          ]}
        />
      </Sample>
      <Sample name="TestimonialCards, two">
        <TestimonialCards
          testimonials={[
            { quote: short, name: 'Sample name' },
            { quote: short, name: 'Sample name' },
          ]}
        />
      </Sample>
      <Sample name="TestimonialCards, one">
        <TestimonialCards testimonials={[{ quote: short, name: 'Sample name' }]} />
      </Sample>
      <Sample name="TestimonialCards, empty list (shows nothing)">
        <TestimonialCards testimonials={[]} />
      </Sample>

      <Sample name="CommonQuestions">
        <CommonQuestions
          questions={[
            { question: 'A sample question?', answer: short },
            { question: `${longTitle}?`, answer: long },
          ]}
        />
      </Sample>
      <Sample name="CommonQuestions, none answered (shows nothing)">
        <CommonQuestions questions={[{ question: 'A sample question?', answer: '' }]} />
      </Sample>

      <Sample name="LinkRow">
        <LinkRow
          links={[
            { href: '#about', label: 'About' },
            { href: '#portfolio', label: 'Portfolio' },
            { href: '#contact', label: 'Contact' },
          ]}
        />
      </Sample>

      <Sample name="CtaBanner">
        <CtaBanner photo={hero} text={short} button={button} />
      </Sample>
      <Sample name="CtaBanner, white photo and long text">
        <CtaBanner photo={white} text={long} button={longLabel} />
      </Sample>

      <Sample name="ButtonLink">
        <div className="px-6 text-center">
          <ButtonLink {...button} />
        </div>
      </Sample>
    </main>
  );
}
