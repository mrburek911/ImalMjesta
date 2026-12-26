/**
 * upload.js - photo upload handling (with the multer library).
 *
 * Security measures:
 *  - Only JPEG / PNG / WebP, at most 3 MB, at most 1 file.
 *  - Files get a random name; the user's original file name is never used
 *    (prevents path tricks like "../../server/app.js" and name collisions).
 *  - The browser-supplied type can be faked, so after saving we also check
 *    the file's first bytes ("magic numbers") and delete fakes.
 *  - Only the relative path ("uploads/<name>") is stored in the database;
 *    the files themselves live in #_NOT_FOR_GITHUB/uploads (see config.js).
 */
import crypto from 'node:crypto'; // creates random file names
import { open, unlink } from 'node:fs/promises'; // open = read the first bytes, unlink = delete a file
import multer from 'multer'; // library that receives multipart (file) uploads
import { HttpError } from '../utils/httpError.js'; // our error class
import { UPLOAD_DIR } from '../config.js'; // where photos are saved

const MAX_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB

const EXTENSIONS = { // allowed types and the file extension we give them
  'image/jpeg': '.jpg', // JPEG photo
  'image/png': '.png', // PNG image
  'image/webp': '.webp', // WebP image
}; // end of EXTENSIONS

const storage = multer.diskStorage({ // save uploads directly to disk
  destination: UPLOAD_DIR, // the uploads folder
  filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${EXTENSIONS[file.mimetype]}`), // random name + correct extension
}); // end of storage

/**
 * Accept only allowed image types (first check, based on what the browser says).
 * @param {import('express').Request} _req the request (unused)
 * @param {Express.Multer.File} file information about the file
 * @param {Function} cb callback: cb(error) or cb(null, true)
 */
function fileFilter(_req, file, cb) { // multer calls this before saving
  if (EXTENSIONS[file.mimetype]) return cb(null, true); // allowed type: accept
  cb(new HttpError(400, 'INVALID_FILE_TYPE', 'Only JPEG, PNG or WebP images are allowed.')); // anything else: reject
} // end of fileFilter

/** Middleware that receives one optional file field named "photo". */
export const uploadPhoto = multer({ // configure multer
  storage, // save to disk as above
  fileFilter, // check the type
  limits: { fileSize: MAX_SIZE_BYTES, files: 1, fields: 10, fieldSize: 4096 }, // size and count limits against abuse
}).single('photo'); // only the field "photo", at most one file

/**
 * Check that the file's real first bytes match the claimed type.
 * @param {string} filePath where the file was saved
 * @param {string} mimetype the type the browser claimed
 * @returns {Promise<boolean>} true if the content really is that image type
 */
async function hasValidSignature(filePath, mimetype) { // second, reliable check
  const handle = await open(filePath, 'r'); // open the file for reading
  try { // always close the file afterwards
    const { buffer } = await handle.read(Buffer.alloc(12), 0, 12, 0); // read the first 12 bytes
    if (mimetype === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff; // JPEG starts with FF D8 FF
    if (mimetype === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])); // PNG signature
    if (mimetype === 'image/webp') return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP'; // WebP = RIFF....WEBP
    return false; // any other type is not allowed
  } finally { // success or error
    await handle.close(); // close the file
  } // end of try/finally
} // end of hasValidSignature

/**
 * Delete an uploaded file, ignoring "already gone".
 * @param {Express.Multer.File|undefined} file the uploaded file (or nothing)
 */
export async function removeUpload(file) { // used when a report could not be saved
  if (!file) return; // no file was uploaded
  await unlink(file.path).catch(() => {}); // delete it; ignore errors (e.g. it is already deleted)
} // end of removeUpload

/** Middleware that runs after multer and rejects files that are not really images. */
export async function verifyPhoto(req, _res, next) { // used in routes/problemReports.js
  if (!req.file) return next(); // no photo: nothing to check
  if (await hasValidSignature(req.file.path, req.file.mimetype)) return next(); // real image: continue
  await removeUpload(req.file); // fake image: delete it
  next(new HttpError(400, 'INVALID_FILE_TYPE', 'The file is not a valid image.')); // and report the error
} // end of verifyPhoto
