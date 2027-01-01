import { ListFoldedBlobResult, PutBlobResult, list, put } from '@vercel/blob';

export const uploadImage = async (
  imageName: string,
  imageFile: Parameters<typeof put>[1]
): Promise<PutBlobResult> => {
  const blob = await put(`images/${imageName}`, imageFile, {
    access: 'public',
    addRandomSuffix: true,
  });

  return blob;
};

/**
 * The location photos. Leaves out folders, because a site photo in `images/site/`
 * can be deleted without checking whether a location uses it.
 */
export const listImages = async (): Promise<ListFoldedBlobResult> => {
  const images = await list({ prefix: 'images/', mode: 'folded' });

  return images;
};
``;
