import sharp from 'sharp';
import { PhotoError } from './photo-error';

// Scripts use this file too, so it must not import 'server-only'.

const MAX_SIDE = 2560;

/**
 * Makes the version of a photo that the site keeps: upright, at most 2,560 px on
 * its longest side, and a JPEG without camera data such as the GPS location.
 * Throws a PhotoError when the file is not a JPEG, PNG or WebP image.
 */
export async function resizePhoto(original: Buffer) {
  checkFileType(original);

  try {
    // sharp leaves out all metadata and converts to sRGB unless told otherwise.
    const { data, info } = await sharp(original, { failOn: 'error' })
      .rotate() // Turns the photo the way its camera data says
      .resize({
        width: MAX_SIDE,
        height: MAX_SIDE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .flatten({ background: '#ffffff' }) // JPEG has no transparency
      .jpeg({ quality: 90, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  } catch (error) {
    console.error('Failed to resize photo:', error);
    throw new PhotoError('This photo could not be read. The file may be damaged.');
  }
}

/** Goes by the first bytes of the file, because a name can say anything. */
function checkFileType(file: Buffer) {
  const text = (start: number, end: number) => file.toString('latin1', start, end);

  const isJpeg = text(0, 3) === '\xff\xd8\xff';
  const isPng = text(0, 8) === '\x89PNG\r\n\x1a\n';
  const isWebp = text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP';
  if (isJpeg || isPng || isWebp) return;

  // AVIF files have the same structure, but always name "avif" as a brand.
  const isHeif = text(4, 8) === 'ftyp' && /^(he[iv]|mif1|msf1)/.test(text(8, 12));
  if (isHeif && !text(8, 64).includes('avif')) {
    throw new PhotoError(
      'iPhone HEIC photos are not supported. Export the photo as JPEG and upload it again.'
    );
  }
  throw new PhotoError('This file is not a JPEG, PNG or WebP photo.');
}
