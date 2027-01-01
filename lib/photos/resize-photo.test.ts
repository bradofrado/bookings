import sharp from 'sharp';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PhotoError } from './photo-error';
import { resizePhoto } from './resize-photo';

afterEach(() => vi.restoreAllMocks());

function image(width: number, height: number, background = '#336699') {
  return sharp({ create: { width, height, channels: 3, background } });
}

/** The start of an ISO media file, which is what HEIC and AVIF files are. */
function mediaFile(...brands: string[]) {
  const box = Buffer.from(`\0\0\0\0ftyp${brands[0]}\0\0\0\0${brands.slice(1).join('')}`, 'latin1');
  box.writeUInt32BE(box.length);
  return Buffer.concat([box, Buffer.alloc(200)]);
}

describe('resizePhoto', () => {
  it.each(['jpeg', 'png', 'webp'] as const)('turns a %s into a smaller JPEG', async (format) => {
    const original = await image(3000, 1500).toFormat(format).toBuffer();

    const photo = await resizePhoto(original);

    expect(photo).toMatchObject({ width: 2560, height: 1280 });
    expect(await sharp(photo.data).metadata()).toMatchObject({
      format: 'jpeg',
      width: 2560,
      height: 1280,
    });
  });

  it('limits the height of a tall photo, and never enlarges a small one', async () => {
    const tall = await resizePhoto(await image(1500, 3000).jpeg().toBuffer());
    const small = await resizePhoto(await image(300, 200).jpeg().toBuffer());

    expect(tall).toMatchObject({ width: 1280, height: 2560 });
    expect(small).toMatchObject({ width: 300, height: 200 });
  });

  it('turns a sideways phone photo upright', async () => {
    // Stored lying down, red on the left. Orientation 6 says to turn it clockwise.
    const original = await image(300, 200, '#0000ff')
      .composite([{ input: await image(150, 200, '#ff0000').png().toBuffer(), left: 0, top: 0 }])
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();

    const photo = await resizePhoto(original);

    expect(photo).toMatchObject({ width: 200, height: 300 });
    expect((await sharp(photo.data).metadata()).orientation).toBeUndefined();
    const topPart = await sharp(photo.data)
      .extract({ left: 50, top: 20, width: 100, height: 50 })
      .toBuffer();
    const top = await sharp(topPart).stats(); // Ignores a crop in the same step
    expect(top.channels[0].mean).toBeGreaterThan(200);
    expect(top.channels[2].mean).toBeLessThan(50);
  });

  it('removes the GPS location and all other camera data', async () => {
    const original = await image(300, 200)
      .withExif({
        IFD0: { Model: 'Test Camera' },
        IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '40/1 14/1 0/1' },
      })
      .jpeg()
      .toBuffer();
    // The GPS tag (0x8825) is there to begin with, in either byte order.
    const { exif } = await sharp(original).metadata();
    expect(exif!.includes('\x88\x25', 'latin1') || exif!.includes('\x25\x88', 'latin1')).toBe(true);

    const { data } = await resizePhoto(original);

    const metadata = await sharp(data).metadata();
    expect(metadata.exif).toBeUndefined();
    expect(metadata.xmp).toBeUndefined();
    expect(metadata.iptc).toBeUndefined();
    expect(data.includes('Exif')).toBe(false);
  });

  it('puts a see-through PNG on white', async () => {
    const original = await sharp({
      create: { width: 20, height: 20, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    })
      .png()
      .toBuffer();

    const { channels } = await sharp((await resizePhoto(original)).data).stats();

    expect(channels[0].mean).toBeGreaterThan(250);
  });

  it.each([['heic', 'mif1', 'heic'], ['mif1', 'mif1', 'heic'], ['hevc', 'hevc']])(
    'says how to export an iPhone photo (%s)',
    async (...brands) => {
      await expect(resizePhoto(mediaFile(...brands))).rejects.toThrow(/HEIC.*Export.*JPEG/);
    }
  );

  it.each([
    ['text', Buffer.from('not a photo')],
    ['an empty file', Buffer.alloc(0)],
    ['SVG', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>')],
    ['GIF', Buffer.from('GIF89a')],
    ['AVIF', mediaFile('avif', 'mif1')],
    ['AVIF with a general brand first', mediaFile('mif1', 'avif')],
  ])('refuses %s', async (_, file) => {
    await expect(resizePhoto(file)).rejects.toThrow('not a JPEG, PNG or WebP');
  });

  it('refuses a file that only starts like a photo, or stops halfway', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const whole = await image(600, 400).jpeg().toBuffer();

    for (const file of [
      Buffer.from('\xff\xd8\xffnot a photo', 'latin1'),
      whole.subarray(0, whole.length / 2),
    ]) {
      await expect(resizePhoto(file)).rejects.toThrow(PhotoError);
    }
  });
});
