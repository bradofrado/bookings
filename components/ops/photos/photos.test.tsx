import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { photosInSpot, type AdminPhoto } from '@/lib/photos/admin';
import { photoSpots, type PhotoSpotKey } from '@/lib/photos/spots';
import type { PhotoUpload } from '@/lib/photos/upload-queue';
import { AllPhotos } from './all-photos';
import { GallerySpot } from './gallery-spot';
import { UploadRow } from './photo-picker';
import { PhotosManager } from './photos-manager';

vi.mock('@/lib/actions/photo.actions', () => ({}));

type Placement = AdminPhoto['placements'][number];

let lastId = 0;
function placement(spot: PhotoSpotKey, changes: Partial<Placement> = {}): Placement {
  return { id: ++lastId, spot, displayOrder: 0, isVisible: true, ...changes };
}
function photo(alt: string, ...placements: Placement[]): AdminPhoto {
  const id = ++lastId;
  return {
    id, url: `/${id}.jpg`, pathname: `${id}.jpg`, alt, width: 30, height: 20,
    createdAt: new Date(0), updatedAt: new Date(0), placements,
  };
}

const brand = photoSpots.find((spot) => spot.key === 'portraits.brand')!;
const renderBrand = (photos: AdminPhoto[], waitingServices = ['Brand Shoot']) =>
  renderToStaticMarkup(
    <GallerySpot spot={brand} photos={photos} waitingServices={waitingServices} />
  );

describe('PhotosManager', () => {
  it('lists every spot, and says what visitors see when one is empty', () => {
    const html = renderToStaticMarkup(
      <PhotosManager photos={[photo('A field', placement('home.hero'))]} services={[]} />
    );
    for (const { label } of photoSpots) expect(html).toContain(`aria-label="${label}"`);

    const singles = photoSpots.filter(({ kind }) => kind === 'single');
    expect(html.split('Visitors see a default photo.')).toHaveLength(singles.length);
    expect(html).toContain('alt="A field"');
  });
});

describe('GallerySpot', () => {
  it('says which service is hidden until the gallery has a visible photo', () => {
    expect(renderBrand([])).toContain(
      'Brand Shoot is hidden on the site until you add a photo here.'
    );
    const hidden = photo('A desk', placement('portraits.brand', { isVisible: false }));
    expect(renderBrand([hidden])).toContain('hidden on the site until you show a photo here.');
    expect(renderBrand([photo('A desk', placement('portraits.brand'))])).not.toContain('until you');
    expect(renderBrand([], [])).toContain('Visitors do not see this gallery until you add');
  });

  it('marks only hidden photos', () => {
    const shown = photo('Shown', placement('portraits.brand'));
    const hidden = photo('Secret', placement('portraits.brand', { isVisible: false }));
    expect(renderBrand([shown])).not.toContain('>Hidden<');
    expect(renderBrand([shown, hidden])).toContain('>Hidden<');
  });
});

it('AllPhotos offers Delete only for unused photos, and says where the others are', () => {
  const used = photo(
    'Used', placement('home.hero'), placement('couples.gallery', { isVisible: false })
  );
  const html = renderToStaticMarkup(<AllPhotos photos={[used]} />);
  expect(html).toContain('Used in: Home: main photo, Couples gallery (hidden)');
  expect(html).not.toContain('Delete');

  expect(renderToStaticMarkup(<AllPhotos photos={[photo('Spare')]} />)).toContain('Delete');
});

it('photosInSpot follows the order of the public site', () => {
  const photos = [
    photo('third', placement('couples.gallery', { displayOrder: 1 })),
    photo('elsewhere', placement('home.hero')),
    photo('second', placement('couples.gallery', { id: 900 })),
    photo('first', placement('couples.gallery', { id: 800 })),
  ];
  expect(photosInSpot(photos, 'couples.gallery').map(({ photo }) => photo.alt)).toEqual([
    'first', 'second', 'third',
  ]);
});

it('UploadRow shows progress, errors, and a missing description', () => {
  const row = (item: Partial<PhotoUpload>, showMissing = false) =>
    renderToStaticMarkup(
      <UploadRow
        item={{
          id: 1, file: new File([], 'IMG_1.jpg'), preview: 'blob:1', status: 'uploading',
          progress: 41.6, ...item,
        }}
        inputId="alt" hintId="hint" description="" showMissing={showMissing} saving={false}
        onDescribe={() => {}} onRetry={() => {}} onRemove={() => {}}
      />
    );

  expect(row({})).toContain('42%');
  expect(row({ status: 'uploaded' })).not.toContain('role="alert"');
  expect(row({ status: 'uploaded' }, true)).toContain('Describe what the photo shows.');

  const failed = row({ status: 'failed', error: 'The upload failed.' });
  expect(failed).toContain('The upload failed.');
  expect(failed).toContain('Retry');
  expect(row({ status: 'refused', error: 'Not a photo.' })).not.toContain('Retry');
});
