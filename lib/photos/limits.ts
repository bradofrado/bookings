/** The largest photo that can be uploaded. */
export const MAX_PHOTO_MB = 40;
export const MAX_PHOTO_BYTES = MAX_PHOTO_MB * 1024 * 1024;

/** Where the browser puts originals. They are deleted once they are resized. */
export const UPLOADS_FOLDER = 'uploads/';

/** Why a file is refused. The browser checks first, and the server checks again. */
export const fileProblems = {
  tooLarge: `This photo is larger than ${MAX_PHOTO_MB} MB.`,
  heic: 'iPhone HEIC photos are not supported. Export the photo as JPEG and upload it again.',
  wrongType: 'This file is not a JPEG, PNG or WebP photo.',
};
