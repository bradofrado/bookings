import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PhotoGrid } from './photo-grid';
import { PhotoTiles } from './photo-tiles';
import { TestimonialCards } from './testimonial-cards';
import { coverScale } from './styles';

const photo = (name: string, width = 300, height = 200) => ({
  url: `/${name}.jpg`,
  alt: name,
  width,
  height,
});

describe.each([
  ['PhotoGrid', PhotoGrid],
  ['PhotoTiles', PhotoTiles],
])('%s', (_, Photos) => {
  it('shows nothing when the list is empty', () => {
    expect(renderToStaticMarkup(<Photos photos={[]} />)).toBe('');
  });

  it('keeps the order of the list', () => {
    const names = ['one', 'two', 'three', 'four', 'five'];
    const html = renderToStaticMarkup(
      <Photos photos={names.map((name) => photo(name))} />
    );
    expect([...html.matchAll(/alt="(\w+)"/g)].map((m) => m[1])).toEqual(names);
  });
});

describe('TestimonialCards', () => {
  const testimonial = (name: string) => ({ quote: `From ${name}`, name });

  it('shows nothing when the list is empty', () => {
    expect(renderToStaticMarkup(<TestimonialCards testimonials={[]} />)).toBe('');
  });

  it('shows at most three', () => {
    const html = renderToStaticMarkup(
      <TestimonialCards testimonials={['A', 'B', 'C', 'D'].map(testimonial)} />
    );
    expect(html.match(/<figure/g)).toHaveLength(3);
    expect(html).not.toContain('From D');
  });
});

describe('coverScale', () => {
  it('grows when the photo is wider than its box', () => {
    expect(coverScale(photo('wide', 300, 200), 1)).toBe(1.5);
  });

  it('is 1 when the photo is narrower than its box', () => {
    expect(coverScale(photo('tall', 200, 300), 1)).toBe(1);
  });
});
