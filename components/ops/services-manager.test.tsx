import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type { GallerySpotKey } from '@/lib/photos/spots';
import type { BookingService } from '@/lib/types/booking.types';
import { ServicesManager } from './services-manager';

vi.mock('@/lib/actions/ops.actions', () => ({}));

const brandShoot: BookingService = {
  id: 1, value: 'brand-shoot', label: 'Brand Shoot', description: null, price: 20000, duration: 60,
  page: 'portraits', requiresGallery: 'portraits.brand', isActive: true, displayOrder: 0,
  createdAt: new Date(0), updatedAt: new Date(0),
};

const render = (service: Partial<BookingService>, galleriesWithPhotos: GallerySpotKey[] = []) =>
  renderToStaticMarkup(
    <ServicesManager
      initialServices={[{ ...brandShoot, ...service }]}
      galleriesWithPhotos={galleriesWithPhotos}
    />
  );

it('says when an active service is hidden because it has no photos', () => {
  const hidden = 'Hidden: no photos yet';
  expect(render({})).toContain(hidden);
  expect(render({}, ['portraits.individuals'])).toContain(hidden);
  expect(render({}, ['portraits.brand'])).not.toContain(hidden);
  expect(render({ requiresGallery: null })).not.toContain(hidden);
  expect(render({ isActive: false })).not.toContain(hidden);
});

it('shows the page, or that the service is only on the contact form', () => {
  expect(render({})).toContain('Portraits');
  expect(render({})).not.toContain('Contact form only');
  expect(render({ page: null })).toContain('Contact form only');
});
