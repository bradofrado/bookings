import { afterEach, describe, expect, it } from 'vitest';
import { getLinkRow, site } from './site';

const startingMenu = structuredClone(site.menu);
const startingBookHref = site.bookHref;

afterEach(() => {
  site.menu = structuredClone(startingMenu);
  site.bookHref = startingBookHref;
});

function setPortfolioLive(live: boolean) {
  site.menu.find(({ path }) => path === '/portfolio')!.live = live;
}

const hrefs = () => getLinkRow().map(({ href }) => href);

describe('getLinkRow', () => {
  it('leads to the photos on the home page until Portfolio is live', () => {
    setPortfolioLive(false);
    expect(hrefs()).toEqual(['/about', '/#gallery', site.bookHref]);
  });

  it('leads to Portfolio once it is live', () => {
    setPortfolioLive(true);
    expect(hrefs()[1]).toBe('/portfolio');
  });

  it('sends Contact wherever the Book buttons lead', () => {
    site.bookHref = '/contact';
    expect(hrefs()[2]).toBe('/contact');
  });
});
