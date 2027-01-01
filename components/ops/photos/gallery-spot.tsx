'use client';

import { startTransition, useOptimistic, useRef, useState } from 'react';
import Image from 'next/image';
import { Eye, EyeOff, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DraggableList } from '@/components/ui/draggable-list';
import {
  removeFromSpot,
  reorderGallery,
  setPlacementVisible,
} from '@/lib/actions/photo.actions';
import {
  callAction,
  photosInSpot,
  type AdminPhoto,
  type PlacedPhoto,
} from '@/lib/photos/admin';
import type { PhotoSpot } from '@/lib/photos/spots';
import { cn } from '@/lib/utils';
import { DescribePhoto } from './describe-photo';
import { PhotoErrorText } from './photo-error-text';
import { PhotoPicker } from './photo-picker';

interface GallerySpotProps {
  spot: Extract<PhotoSpot, { kind: 'gallery' }>;
  photos: AdminPhoto[];
  /** Services that stay hidden while this gallery has no visible photo. */
  waitingServices: string[];
}

export function GallerySpot({ spot, photos, waitingServices }: GallerySpotProps) {
  const saved = photosInSpot(photos, spot.key);
  // Shows the new order at once, and the saved one again if saving fails.
  const [placed, setPlaced] = useOptimistic(saved);
  const [error, setError] = useState<string | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  function handleReorder(reordered: PlacedPhoto[]) {
    setError(null);
    startTransition(async () => {
      setPlaced(reordered);
      const ids = reordered.map(({ placementId }) => placementId);
      const result = await callAction(() => reorderGallery(spot.key, ids));
      if (!result.success) {
        setError(`The photos are back in their old order. ${result.error}`);
      }
    });
  }

  return (
    <section aria-label={spot.label} className="rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-medium">
          {spot.label}{' '}
          <span className="text-sm font-normal text-muted-foreground">
            {placed.length === 0
              ? 'Empty'
              : `${placed.length} ${placed.length === 1 ? 'photo' : 'photos'}`}
          </span>
        </h4>
        <PhotoPicker spot={spot} photos={photos}>
          <Button
            ref={addButton}
            size="sm"
            className="bg-foreground text-background hover:bg-foreground/90"
          >
            <Plus />
            Add photos
            <span className="sr-only">to {spot.label}</span>
          </Button>
        </PhotoPicker>
      </div>

      <GalleryNotice placed={placed} waitingServices={waitingServices} />
      <PhotoErrorText>{error}</PhotoErrorText>

      {placed.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <DraggableList
            layout="grid"
            items={placed}
            onReorder={handleReorder}
            getItemId={({ placementId }) => placementId}
            getItemLabel={({ photo }) => photo.alt}
            renderItem={(item, { button, attributes }) => (
              <li {...attributes}>
                <GalleryPhoto
                  item={item}
                  dragButton={button}
                  onRemoved={() => addButton.current?.focus()}
                />
              </li>
            )}
          />
        </ul>
      )}
    </section>
  );
}

function GalleryNotice({
  placed,
  waitingServices,
}: {
  placed: PlacedPhoto[];
  waitingServices: string[];
}) {
  if (placed.some(({ isVisible }) => isVisible)) return null;

  const fix = placed.length === 0 ? 'add a photo here' : 'show a photo here';
  const names = new Intl.ListFormat('en').format(waitingServices);
  return (
    <p className="mt-1 text-sm text-muted-foreground">
      {waitingServices.length > 0
        ? `${names} ${waitingServices.length === 1 ? 'is' : 'are'} hidden on the site until you ${fix}.`
        : `Visitors do not see this gallery until you ${fix}.`}
    </p>
  );
}

interface GalleryPhotoProps {
  item: PlacedPhoto;
  dragButton: React.ReactNode;
  /** The button that had the focus is gone, so the focus must go elsewhere. */
  onRemoved: () => void;
}

function GalleryPhoto({ item, dragButton, onRemoved }: GalleryPhotoProps) {
  const { placementId, isVisible, photo } = item;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(
    action: () => Promise<{ success: true } | { success: false; error: string }>
  ) {
    setBusy(true);
    setError(null);
    const result = await callAction(action);
    setBusy(false);
    if (!result.success) setError(result.error);
    return result.success;
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="relative aspect-square overflow-hidden rounded-md bg-muted">
        <Image
          src={photo.url}
          alt={photo.alt}
          fill
          sizes="(min-width: 1024px) 220px, (min-width: 640px) 33vw, 50vw"
          className={cn('object-cover', !isVisible && 'opacity-40')}
        />
        {!isVisible && (
          <span className="absolute left-2 top-2 rounded bg-foreground px-2 py-0.5 text-xs text-background">
            Hidden
          </span>
        )}
      </div>
      <div className="flex items-center justify-between">
        {dragButton}
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          title={isVisible ? 'Hide' : 'Show'}
          // Not disabled while busy, because that would lose the keyboard focus.
          aria-disabled={busy}
          onClick={() => {
            if (!busy) void run(() => setPlacementVisible(placementId, !isVisible));
          }}
        >
          {isVisible ? <Eye /> : <EyeOff />}
          <span className="sr-only">
            {isVisible ? 'Hide' : 'Show'} {photo.alt}
          </span>
        </Button>
        <DescribePhoto photo={photo} />
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          title="Remove from this gallery"
          aria-disabled={busy}
          onClick={async () => {
            if (!busy && (await run(() => removeFromSpot(placementId)))) onRemoved();
          }}
        >
          <X />
          <span className="sr-only">Remove {photo.alt} from this gallery</span>
        </Button>
      </div>
      <p className="line-clamp-2 text-xs text-muted-foreground">{photo.alt}</p>
      <PhotoErrorText>{error}</PhotoErrorText>
    </div>
  );
}
