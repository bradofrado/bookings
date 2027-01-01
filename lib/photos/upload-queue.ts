import { checkPhotoFile } from './check-file';

export const MAX_UPLOADS_AT_ONCE = 3;

export type PhotoUpload = {
  id: number;
  file: File;
  /** A local address that shows the file before it is saved. */
  preview: string;
  /** `refused` means that trying the same file again cannot help. */
  status: 'waiting' | 'uploading' | 'uploaded' | 'failed' | 'refused';
  /** From 0 to 100. */
  progress: number;
  /** Where the original is, once it is uploaded. */
  url?: string;
  error?: string;
};

type Options = {
  /** Uploads one file and returns its address. */
  upload: (
    file: File,
    options: { signal: AbortSignal; onProgress: (progress: number) => void }
  ) => Promise<string>;
  /** Deletes an original that will not be saved. */
  discard: (url: string) => void;
  onChange: (uploads: PhotoUpload[]) => void;
};

/** Uploads files a few at a time. One that fails does not stop the others. */
export function createUploadQueue({ upload, discard, onChange }: Options) {
  let uploads: PhotoUpload[] = [];
  let lastId = 0;
  const running = new Map<number, AbortController>();

  function set(next: PhotoUpload[]) {
    uploads = next;
    onChange(uploads);
  }

  function change(id: number, changes: Partial<PhotoUpload>) {
    set(uploads.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }

  function startNext() {
    while (running.size < MAX_UPLOADS_AT_ONCE) {
      const next = uploads.find(({ status }) => status === 'waiting');
      if (!next) return;
      void start(next);
    }
  }

  async function start({ id, file }: PhotoUpload) {
    const controller = new AbortController();
    const { signal } = controller;
    running.set(id, controller);
    change(id, { status: 'uploading', progress: 0, error: undefined });

    try {
      const url = await upload(file, {
        signal,
        onProgress: (progress) => {
          if (!signal.aborted) change(id, { progress });
        },
      });
      // Removed just as the upload finished.
      if (signal.aborted) discard(url);
      else change(id, { status: 'uploaded', progress: 100, url });
    } catch (error) {
      if (!signal.aborted) {
        console.error('Failed to upload photo:', error);
        change(id, {
          status: 'failed',
          error: 'The upload failed. Check your connection and try again.',
        });
      }
    }
    running.delete(id);
    startNext();
  }

  function drop(id: number) {
    const item = uploads.find((item) => item.id === id);
    if (item) URL.revokeObjectURL(item.preview);
    running.get(id)?.abort();
    set(uploads.filter((item) => item.id !== id));
    return item;
  }

  function remove(id: number) {
    const url = drop(id)?.url;
    if (url) discard(url);
  }

  return {
    add(files: File[]) {
      const added = files.map((file): PhotoUpload => {
        const error = checkPhotoFile(file) ?? undefined;
        return {
          id: ++lastId,
          file,
          preview: URL.createObjectURL(file),
          status: error ? 'refused' : 'waiting',
          progress: 0,
          error,
        };
      });
      set([...uploads, ...added]);
      startNext();
    },
    /** Uploads the file again after a failure. */
    retry(id: number) {
      change(id, { status: 'waiting', error: undefined });
      startNext();
    },
    /** The server could not save it, and has deleted the original. */
    fail(id: number, error: string) {
      change(id, { status: 'failed', url: undefined, error });
    },
    /** The server saved it, and has deleted the original. */
    finish(id: number) {
      drop(id);
    },
    /** Stops the upload, or deletes the original. */
    remove,
    clear() {
      uploads.forEach(({ id }) => remove(id));
    },
  };
}
