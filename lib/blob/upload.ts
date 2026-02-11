import { ListBlobResult, PutBlobResult, list, put } from '@vercel/blob';

export const uploadImage = async (
  imageName: string,
  imageFile: Parameters<typeof put>[1]
): Promise<PutBlobResult> => {
  const blob = await put(`images/${imageName}`, imageFile, {
    access: 'public',
  });

  return blob;
};

export const listImages = async (): Promise<ListBlobResult> => {
  const images = await list({ prefix: 'images/' });

  return images;
};
``;
