/**
 * Central place for paths to private, machine-specific files.
 *
 * Everything that must NOT go to GitHub lives in /#_NOT_FOR_GITHUB:
 *   #_NOT_FOR_GITHUB/.env       passwords and secrets (copy of .env.example)
 *   #_NOT_FOR_GITHUB/uploads/   photos uploaded by users
 *
 * This module is imported first by app.js and db.js, so the settings from
 * .env are loaded before anything else reads process.env.
 */
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PRIVATE_DIR = path.join(ROOT, '#_NOT_FOR_GITHUB');
export const ENV_FILE = path.join(PRIVATE_DIR, '.env');
export const UPLOAD_DIR = path.join(PRIVATE_DIR, 'uploads');

dotenv.config({ path: ENV_FILE, quiet: true });

// Create the uploads folder on first start (it is not in the repository).
mkdirSync(UPLOAD_DIR, { recursive: true });
