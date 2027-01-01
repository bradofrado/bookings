'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { deletePhoto } from '@/lib/actions/photo.actions';
import { callAction, type AdminPhoto } from '@/lib/photos/admin';
import { photoSpots } from '@/lib/photos/spots';
import { DescribePhoto } from './describe-photo';
import { PhotoErrorText } from './photo-error-text';

/** Every uploaded photo, where it is used, and a way to delete the unused ones. */
export function AllPhotos({ photos }: { photos: AdminPhoto[] }) {
  const heading = useRef<HTMLHeadingElement>(null);

  return (
    <section>
      <h3 ref={heading} tabIndex={-1} className="mb-4 font-medium outline-none">
        All photos{' '}
        <span className="text-sm font-normal text-muted-foreground">{photos.length}</span>
      </h3>
      {photos.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No photos yet. Add one to a spot under &quot;By page&quot;.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {photos.map((photo) => (
            <li key={photo.id}>
              <LibraryPhoto photo={photo} onDeleted={() => heading.current?.focus()} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function LibraryPhoto({ photo, onDeleted }: { photo: AdminPhoto; onDeleted: () => void }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const usedIn = photoSpots.flatMap(({ key, label }) => {
    const placement = photo.placements.find(({ spot }) => spot === key);
    if (!placement) return [];
    return [placement.isVisible ? label : `${label} (hidden)`];
  });

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    const result = await callAction(() => deletePhoto(photo.id));
    setDeleting(false);
    if (result.success) onDeleted();
    else setError(result.error);
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="relative aspect-square overflow-hidden rounded-md bg-muted">
        <Image
          src={photo.url}
          alt={photo.alt}
          fill
          sizes="(min-width: 1024px) 220px, (min-width: 640px) 33vw, 50vw"
          className="object-cover"
        />
      </div>
      <p className="line-clamp-2 text-xs">{photo.alt}</p>
      <p className="text-xs text-muted-foreground">
        {photo.placements.length > 0 ? `Used in: ${usedIn.join(', ')}` : 'Not used'}
      </p>
      <div className="flex items-center gap-1">
        <DescribePhoto photo={photo} />
        {photo.placements.length === 0 && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="text-red-700 hover:text-red-700"
                disabled={deleting}
              >
                <Trash2 />
                {deleting ? 'Deleting...' : 'Delete'}
                <span className="sr-only">{photo.alt}</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this photo?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently deletes &quot;{photo.alt}&quot;. It cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  className="bg-red-700 text-white hover:bg-red-800"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
      <PhotoErrorText>{error}</PhotoErrorText>
    </div>
  );
}
