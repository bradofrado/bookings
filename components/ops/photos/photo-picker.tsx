'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import { upload as uploadToBlob } from '@vercel/blob/client';
import { Check, RotateCcw, Upload, X } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import {
  addToGallery,
  createPhoto,
  discardUpload,
  setSinglePhoto,
} from '@/lib/actions/photo.actions';
import { callAction, photosInSpot, type AdminPhoto } from '@/lib/photos/admin';
import { PHOTO_TYPES } from '@/lib/photos/check-file';
import { MAX_PHOTO_MB, UPLOADS_FOLDER } from '@/lib/photos/limits';
import type { PhotoSpot } from '@/lib/photos/spots';
import { createUploadQueue, type PhotoUpload } from '@/lib/photos/upload-queue';
import { cn } from '@/lib/utils';
import { descriptionHint, MAX_DESCRIPTION } from './describe-photo';
import { PhotoErrorText } from './photo-error-text';

interface PhotoPickerProps {
  spot: PhotoSpot;
  /** Every photo of the site, newest first. */
  photos: AdminPhoto[];
  /** The button that opens the picker. */
  children: React.ReactNode;
}

/** Chooses photos for a spot, from those already uploaded or from new files. */
export function PhotoPicker({ spot, photos, children }: PhotoPickerProps) {
  const isGallery = spot.kind === 'gallery';
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [askToDiscard, setAskToDiscard] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [uploads, setUploads] = useState<PhotoUpload[]>([]);
  const [descriptions, setDescriptions] = useState<Record<number, string>>({});
  const [showMissing, setShowMissing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [queue] = useState(() =>
    createUploadQueue({
      // The name does not matter, because the original is deleted after saving.
      upload: async (file, { signal, onProgress }) => {
        const blob = await uploadToBlob(`${UPLOADS_FOLDER}photo`, file, {
          access: 'public',
          handleUploadUrl: '/api/upload',
          contentType: file.type,
          abortSignal: signal,
          onUploadProgress: ({ percentage }) => onProgress(percentage),
        });
        return blob.url;
      },
      discard: (url) => void callAction(() => discardUpload(url)),
      onChange: setUploads,
    })
  );

  const placedIds = photosInSpot(photos, spot.key).map(({ photo }) => photo.id);
  const isUploading = uploads.some(({ status }) => status === 'waiting' || status === 'uploading');
  const uploaded = uploads.filter(({ status }) => status === 'uploaded');
  const count = selected.length + uploaded.length;
  const hasUploads = uploads.length > 0;

  // Files that are not saved yet are lost when the page closes.
  useEffect(() => {
    if (!hasUploads) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUploads]);

  useEffect(() => () => queue.clear(), [queue]);

  function close() {
    queue.clear();
    setSelected([]);
    setDescriptions({});
    setShowMissing(false);
    setError(null);
    setNotice(null);
    setAskToDiscard(false);
    setOpen(false);
  }

  function changeOpen(next: boolean) {
    if (next) setOpen(true);
    else if (saving) return;
    else if (hasUploads) setAskToDiscard(true);
    else close();
  }

  function addFiles(files: File[]) {
    if (files.length === 0 || saving) return;
    setNotice(null);
    if (!isGallery && files.length + uploads.length > 1) {
      setError('This spot shows one photo, so add only one file.');
      return;
    }
    setError(null);
    if (!isGallery) setSelected([]);
    queue.add(files);
  }

  function toggle(photoId: number) {
    setError(null);
    setNotice(null);
    setSelected((current) => {
      if (current.includes(photoId)) return current.filter((id) => id !== photoId);
      return isGallery ? [...current, photoId] : [photoId];
    });
  }

  async function handleSave() {
    const missing = uploaded.find((item) => !descriptions[item.id]?.trim());
    if (missing) {
      setShowMissing(true);
      document.getElementById(`${id}-alt-${missing.id}`)?.focus();
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);

    const photoIds = [...selected];
    for (const item of uploaded) {
      const { url = '' } = item;
      const result = await callAction(() => createPhoto({ url, alt: descriptions[item.id] }));
      if (result.success) {
        photoIds.push(result.data.id);
        // From here on it is an uploaded photo like any other.
        setSelected([...photoIds]);
        queue.finish(item.id);
      } else {
        queue.fail(item.id, result.error);
      }
    }

    if (photoIds.length > 0) {
      const result = await callAction<{ success: true } | { success: false; error: string }>(() =>
        spot.kind === 'gallery'
          ? addToGallery(spot.key, photoIds)
          : setSinglePhoto(spot.key, photoIds[0])
      );
      if (!result.success) {
        setError(result.error);
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    if (photoIds.length === uploads.length + selected.length) {
      close();
    } else {
      setSelected([]);
      if (photoIds.length > 0) {
        setNotice(
          `${photoIds.length === 1 ? '1 photo was' : `${photoIds.length} photos were`} added. ` +
            'The files below were not.'
        );
      }
    }
  }

  function saveLabel() {
    if (saving) return 'Saving...';
    if (isUploading) return 'Uploading...';
    if (!isGallery) return 'Use this photo';
    return count === 0 ? 'Add photos' : `Add ${count} ${count === 1 ? 'photo' : 'photos'}`;
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        className="flex max-h-[100dvh] max-w-2xl flex-col gap-0 p-0 sm:max-h-[90dvh]"
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragOver(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          addFiles([...event.dataTransfer.files]);
        }}
      >
        <DialogHeader className="border-b p-4 pr-10 text-left sm:px-6">
          <DialogTitle>{spot.label}</DialogTitle>
          <DialogDescription>
            {isGallery
              ? 'Upload new photos, or choose some that are already uploaded.'
              : 'Upload a new photo, or choose one that is already uploaded.'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-0 flex-col gap-6 overflow-y-auto p-4 sm:px-6">
          {(isGallery || !hasUploads) && (
            <div
              className={cn(
                'flex flex-col items-center gap-2 rounded-lg border border-dashed p-5 text-center',
                dragOver && 'border-primary bg-secondary/50'
              )}
            >
              <input
                ref={fileInput}
                type="file"
                className="hidden"
                aria-label={isGallery ? 'Photo files' : 'Photo file'}
                // An iPhone turns HEIC into JPEG by itself when HEIC is not listed here.
                accept={PHOTO_TYPES.join(',')}
                multiple={isGallery}
                onChange={(event) => {
                  addFiles([...(event.target.files ?? [])]);
                  // Otherwise choosing the same file again does nothing.
                  event.target.value = '';
                }}
              />
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => fileInput.current?.click()}
              >
                <Upload />
                {isGallery ? 'Choose files' : 'Choose a file'}
              </Button>
              <p className="text-sm text-muted-foreground">
                or drop {isGallery ? 'them' : 'it'} here. JPEG, PNG or WebP, up to {MAX_PHOTO_MB} MB
                {isGallery && ' each'}.
              </p>
            </div>
          )}

          {notice && (
            <p role="status" className="text-sm">
              {notice}
            </p>
          )}

          {hasUploads && (
            <section aria-labelledby={`${id}-new`} className="flex flex-col gap-3">
              <div>
                <h3 id={`${id}-new`} className="text-sm font-medium">
                  {isGallery ? 'New photos' : 'New photo'}
                </h3>
                <p id={`${id}-hint`} className="text-sm text-muted-foreground">
                  {descriptionHint}
                </p>
              </div>
              <ul className="flex flex-col gap-4">
                {uploads.map((item) => (
                  <UploadRow
                    key={item.id}
                    item={item}
                    inputId={`${id}-alt-${item.id}`}
                    hintId={`${id}-hint`}
                    description={descriptions[item.id] ?? ''}
                    showMissing={showMissing}
                    saving={saving}
                    onDescribe={(text) =>
                      setDescriptions((current) => ({ ...current, [item.id]: text }))
                    }
                    onRetry={() => queue.retry(item.id)}
                    onRemove={() => {
                      queue.remove(item.id);
                      setError(null);
                    }}
                  />
                ))}
              </ul>
            </section>
          )}

          {photos.length > 0 && (isGallery || !hasUploads) && (
            <section aria-labelledby={`${id}-existing`} className="flex flex-col gap-3">
              <h3 id={`${id}-existing`} className="text-sm font-medium">
                Already uploaded
              </h3>
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {photos.map((photo) => {
                  const isPlaced = placedIds.includes(photo.id);
                  const isSelected = selected.includes(photo.id);
                  return (
                    <li key={photo.id}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        disabled={isPlaced || saving}
                        onClick={() => toggle(photo.id)}
                        className={cn(
                          'relative block aspect-square w-full overflow-hidden rounded-md border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2',
                          isSelected && 'ring-2 ring-primary ring-offset-2'
                        )}
                      >
                        <Image
                          src={photo.url}
                          alt={photo.alt}
                          fill
                          sizes="(min-width: 640px) 130px, 33vw"
                          className={cn('object-cover', isPlaced && 'opacity-40')}
                        />
                        {isSelected && (
                          <span className="absolute right-1 top-1 rounded-full bg-foreground p-1 text-background">
                            <Check className="size-3" />
                          </span>
                        )}
                        {isPlaced && (
                          <span className="absolute inset-x-0 bottom-0 bg-foreground/80 px-1 py-0.5 text-xs text-background">
                            {isGallery ? 'In this gallery' : 'Used here now'}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <DialogFooter className="gap-2 border-t p-4 sm:items-center sm:px-6">
          <div className="sm:mr-auto">
            <PhotoErrorText>{error}</PhotoErrorText>
          </div>
          <Button type="button" variant="outline" disabled={saving} onClick={() => changeOpen(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={saving || isUploading || count === 0}
            className="bg-foreground text-background hover:bg-foreground/90"
            onClick={handleSave}
          >
            {saveLabel()}
          </Button>
        </DialogFooter>

        <AlertDialog open={askToDiscard} onOpenChange={setAskToDiscard}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Discard the new files?</AlertDialogTitle>
              <AlertDialogDescription>
                The files you added are not saved yet. You would have to add and describe them again.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep editing</AlertDialogCancel>
              <AlertDialogAction
                onClick={close}
                className="bg-foreground text-background hover:bg-foreground/90"
              >
                Discard
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}

interface UploadRowProps {
  item: PhotoUpload;
  inputId: string;
  hintId: string;
  description: string;
  showMissing: boolean;
  saving: boolean;
  onDescribe: (text: string) => void;
  onRetry: () => void;
  onRemove: () => void;
}

/** One new file: its progress, its description and what went wrong with it. */
export function UploadRow({
  item,
  inputId,
  hintId,
  description,
  showMissing,
  saving,
  onDescribe,
  onRetry,
  onRemove,
}: UploadRowProps) {
  const { file, status, progress, preview } = item;
  const isMissing = showMissing && status === 'uploaded' && !description.trim();
  const errorId = `${inputId}-error`;

  return (
    <li className="flex gap-3">
      {status === 'refused' ? (
        <div className="size-16 shrink-0 rounded-md bg-muted sm:size-20" />
      ) : (
        // A local preview, which next/image cannot load.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt=""
          className="size-16 shrink-0 rounded-md object-cover sm:size-20"
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-center gap-2 text-sm">
          <span className="min-w-0 flex-1 truncate">{file.name}</span>
          {status === 'waiting' && <span className="text-muted-foreground">Waiting</span>}
          {status === 'uploading' && (
            <span className="tabular-nums text-muted-foreground">{Math.round(progress)}%</span>
          )}
          {status === 'uploaded' && <span className="text-muted-foreground">Uploaded</span>}
          {status === 'failed' && (
            <Button type="button" variant="outline" size="sm" disabled={saving} onClick={onRetry}>
              <RotateCcw />
              Retry
              <span className="sr-only">{file.name}</span>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            title="Remove"
            disabled={saving}
            onClick={onRemove}
          >
            <X />
            <span className="sr-only">Remove {file.name}</span>
          </Button>
        </div>
        {(status === 'waiting' || status === 'uploading') && (
          <Progress value={progress} aria-label={`Uploading ${file.name}`} className="h-1.5" />
        )}
        {status !== 'refused' && (
          <Textarea
            id={inputId}
            aria-label={`Description of ${file.name}`}
            aria-describedby={isMissing ? `${errorId} ${hintId}` : hintId}
            aria-invalid={isMissing || undefined}
            aria-required
            placeholder="Description"
            maxLength={MAX_DESCRIPTION}
            disabled={saving}
            className="min-h-[60px]"
            value={description}
            onChange={(event) => onDescribe(event.target.value)}
          />
        )}
        <PhotoErrorText id={errorId}>
          {isMissing ? 'Describe what the photo shows.' : item.error}
        </PhotoErrorText>
      </div>
    </li>
  );
}
