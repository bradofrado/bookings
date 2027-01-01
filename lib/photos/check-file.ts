import { fileProblems, MAX_PHOTO_BYTES } from './limits';

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Why this file cannot be a site photo, or null. It saves the admin from waiting
 * for an upload that will be refused. The server looks at the real contents.
 */
export function checkPhotoFile(file: Pick<File, 'name' | 'type' | 'size'>): string | null {
  // Some browsers do not know HEIC and leave the type empty.
  if (/^image\/hei[cf]/.test(file.type) || /\.hei[cf]$/i.test(file.name)) {
    return fileProblems.heic;
  }
  if (!PHOTO_TYPES.includes(file.type)) return fileProblems.wrongType;
  if (file.size > MAX_PHOTO_BYTES) return fileProblems.tooLarge;
  return null;
}
