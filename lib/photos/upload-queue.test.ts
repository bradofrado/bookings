import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { checkPhotoFile } from './check-file';
import { MAX_PHOTO_BYTES } from './limits';
import { createUploadQueue, type PhotoUpload } from './upload-queue';

type Call = { resolve: (url: string) => void; reject: (error: Error) => void; signal: AbortSignal };

let uploads: PhotoUpload[];
let calls: Map<string, Call>;
const discard = vi.fn();

beforeEach(() => {
  uploads = [];
  calls = new Map();
  discard.mockClear();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

function makeQueue() {
  return createUploadQueue({
    upload: (file, { signal }) =>
      new Promise((resolve, reject) => calls.set(file.name, { resolve, reject, signal })),
    discard,
    onChange: (next) => (uploads = next),
  });
}

const jpeg = (name: string) => new File(['photo'], name, { type: 'image/jpeg' });
const statuses = () => uploads.map(({ status }) => status);
/** Lets the promises of the queue settle. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

it('uploads three at a time, and a failure does not stop the rest', async () => {
  const queue = makeQueue();
  queue.add(['1', '2', '3', '4', '5'].map(jpeg));
  expect(statuses()).toEqual(['uploading', 'uploading', 'uploading', 'waiting', 'waiting']);

  calls.get('1')!.resolve('url-1');
  calls.get('2')!.reject(new Error('offline'));
  await settle();
  expect(statuses()).toEqual(['uploaded', 'failed', 'uploading', 'uploading', 'uploading']);
  expect(uploads[0].url).toBe('url-1');
  expect(uploads[1].error).toMatch(/try again/);

  // A retry waits for its turn like any other file.
  queue.retry(uploads[1].id);
  expect(statuses()[1]).toBe('waiting');
  calls.get('3')!.resolve('url-3');
  await settle();
  expect(statuses()[1]).toBe('uploading');
  expect(uploads[1].error).toBeUndefined();
});

it('does not upload a file that will be refused, and says why', () => {
  makeQueue().add([new File(['x'], 'IMG_1.HEIC'), jpeg('1')]);
  expect(statuses()).toEqual(['refused', 'uploading']);
  expect(uploads[0].error).toMatch(/JPEG/);
  expect([...calls.keys()]).toEqual(['1']);
});

it('leaves no original behind when a file is removed', async () => {
  const queue = makeQueue();
  queue.add(['1', '2', '3', '4'].map(jpeg));
  calls.get('1')!.resolve('url-1');
  await settle();

  queue.remove(uploads[0].id);
  expect(discard.mock.calls).toEqual([['url-1']]);

  queue.clear();
  expect(uploads).toEqual([]);
  expect(calls.get('2')!.signal.aborted).toBe(true);
  // This one finished uploading before the abort reached it.
  calls.get('2')!.resolve('url-2');
  await settle();
  expect(discard).toHaveBeenLastCalledWith('url-2');
  expect(uploads).toEqual([]);
});

it('keeps an original that the server has used', async () => {
  const queue = makeQueue();
  queue.add([jpeg('1'), jpeg('2')]);
  calls.get('1')!.resolve('url-1');
  calls.get('2')!.resolve('url-2');
  await settle();

  queue.finish(uploads[0].id);
  queue.fail(uploads[0].id, 'This photo could not be read.');
  expect(uploads).toMatchObject([{ status: 'failed', error: 'This photo could not be read.' }]);
  queue.clear();
  expect(discard).not.toHaveBeenCalled();
});

it.each([
  ['a.jpg', 'image/jpeg', 1, null],
  ['a.png', 'image/png', 1, null],
  ['a.webp', 'image/webp', MAX_PHOTO_BYTES, null],
  ['a.heic', '', 1, /HEIC/],
  ['a', 'image/heif', 1, /HEIC/],
  ['a.gif', 'image/gif', 1, /not a JPEG/],
  ['a.jpg', 'image/jpeg', MAX_PHOTO_BYTES + 1, /larger than 40 MB/],
])('checkPhotoFile: %s, %s, %i bytes', (name, type, size, problem) => {
  const result = checkPhotoFile({ name, type, size });
  if (problem) expect(result).toMatch(problem);
  else expect(result).toBeNull();
});
