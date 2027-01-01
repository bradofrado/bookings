import { requireAdmin } from '@/lib/auth/admin';
import { MAX_PHOTO_BYTES, UPLOADS_FOLDER } from '@/lib/photos/limits';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextResponse } from 'next/server';

export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        // Generate a client token for the browser to upload the file

        // ⚠️ Authenticate users before generating the token.
        // Otherwise, you're allowing anonymous uploads.
        const auth = await requireAdmin();
        if (!auth.success) {
          throw new Error(auth.error);
        }

        return {
          ...uploadRules(pathname),
          // Two files with the same name must not clash.
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({
            // optional, sent to your server on upload completion
            userId: auth.user.id,
          }),
        };
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400 } // The webhook will retry 5 times waiting for a 200
    );
  }
}

function uploadRules(pathname: string) {
  // Site photos, which `createPhoto` checks, resizes and deletes again. HEIC is
  // let through so that it can answer with how to export the photo as JPEG.
  if (pathname.startsWith(UPLOADS_FOLDER)) {
    return {
      allowedContentTypes: [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/heic',
        'image/heif',
      ],
      maximumSizeInBytes: MAX_PHOTO_BYTES,
    };
  }
  // Location photos, which are kept as they are.
  return { allowedContentTypes: ['image/jpeg', 'image/png', 'image/gif'] };
}
