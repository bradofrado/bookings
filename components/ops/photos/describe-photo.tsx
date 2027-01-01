'use client';

import { useId, useState } from 'react';
import { Pencil } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import { updatePhotoAlt } from '@/lib/actions/photo.actions';
import { callAction, type AdminPhoto } from '@/lib/photos/admin';
import { PhotoErrorText } from './photo-error-text';

export const MAX_DESCRIPTION = 300;
export const descriptionHint =
  'Say what the photo shows, such as: Parents and two children laughing in a field.';

/** A button that opens a form to change the description of a photo. */
export function DescribePhoto({ photo }: { photo: AdminPhoto }) {
  const [open, setOpen] = useState(false);
  const [alt, setAlt] = useState(photo.alt);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  function changeOpen(next: boolean) {
    setAlt(photo.alt);
    setError(null);
    setOpen(next);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const result = await callAction(() => updatePhotoAlt(photo.id, alt));
    setSaving(false);
    if (result.success) setOpen(false);
    else setError(result.error);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8" title="Describe">
          <Pencil />
          <span className="sr-only">Describe {photo.alt}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Describe this photo</DialogTitle>
            <DialogDescription>
              {descriptionHint} It changes everywhere the photo is used.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Textarea
              aria-label="Description"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              maxLength={MAX_DESCRIPTION}
              value={alt}
              onChange={(event) => setAlt(event.target.value)}
            />
            <PhotoErrorText id={`${id}-error`}>{error}</PhotoErrorText>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => changeOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saving}
              className="bg-foreground text-background hover:bg-foreground/90"
            >
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
