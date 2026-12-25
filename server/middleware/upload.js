/**
 * Photo upload handling (multer).
 *
 * Security measures:
 *  - Only JPEG / PNG / WebP, max 3 MB, max 1 file.
 *  - Files get a random name; the user's original filename is never used
 *    (prevents path tricks like "../../server/app.js" and name collisions).
 *  - The browser-supplied MIME type can be faked, so after saving we also
 *    check the file's first bytes ("magic numbers") and delete fakes.
 *  - Only the relative path ("uploads/<name>") is stored in the database;
 *    the files themselves live in #_NOT_FOR_GITHUB/uploads (see config.js).
 */
import crypto from 'node:crypto';
import { open, unlink } from 'node:fs/promises';
import multer from 'multer';
import { HttpError } from '../utils/httpError.js';
import { UPLOAD_DIR } from '../config.js';

const MAX_SIZE_BYTES = 3 * 1024 * 1024;

const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${EXTENSIONS[file.mimetype]}`),
});

function fileFilter(_req, file, cb) {
  if (EXTENSIONS[file.mimetype]) return cb(null, true);
  cb(new HttpError(400, 'INVALID_FILE_TYPE', 'Only JPEG, PNG or WebP images are allowed.'));
}

/** Middleware for a single optional field named "photo". */
export const uploadPhoto = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_SIZE_BYTES, files: 1, fields: 10, fieldSize: 4096 },
}).single('photo');

/** Check the real file signature matches the claimed type. */
async function hasValidSignature(filePath, mimetype) {
  const handle = await open(filePath, 'r');
  try {
    const { buffer } = await handle.read(Buffer.alloc(12), 0, 12, 0);
    if (mimetype === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    if (mimetype === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    if (mimetype === 'image/webp') return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
    return false;
  } finally {
    await handle.close();
  }
}

/** Delete an uploaded file, ignoring "already gone". */
export async function removeUpload(file) {
  if (!file) return;
  await unlink(file.path).catch(() => {});
}

/** Runs after multer: rejects files whose content is not really an image. */
export async function verifyPhoto(req, _res, next) {
  if (!req.file) return next();
  if (await hasValidSignature(req.file.path, req.file.mimetype)) return next();
  await removeUpload(req.file);
  next(new HttpError(400, 'INVALID_FILE_TYPE', 'The file is not a valid image.'));
}
