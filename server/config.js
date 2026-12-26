/**
 * config.js - central place for paths to private, machine-specific files.
 *
 * Everything that must NOT go to GitHub lives in the #_NOT_FOR_GITHUB folder:
 *   #_NOT_FOR_GITHUB/.env       passwords and secrets (a copy of .env.example)
 *   #_NOT_FOR_GITHUB/uploads/   photos uploaded by users
 *
 * This module is imported first by app.js and db.js, so the settings from
 * .env are loaded before any other code reads process.env.
 */
import path from 'node:path'; // Node's helper for building file paths that work on every operating system
import { mkdirSync } from 'node:fs'; // function that creates a folder
import { fileURLToPath } from 'node:url'; // converts this module's URL (file:///...) into a normal path
import dotenv from 'dotenv'; // library that reads KEY=value lines from a .env file into process.env

// The project root folder: one level above this "server" folder.
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); // absolute path of ImalMjesta_2.2
export const PRIVATE_DIR = path.join(ROOT, '#_NOT_FOR_GITHUB'); // folder with private files
export const ENV_FILE = path.join(PRIVATE_DIR, '.env'); // the private settings file
export const UPLOAD_DIR = path.join(PRIVATE_DIR, 'uploads'); // folder where uploaded photos are saved

// Load the settings. Values that are ALREADY set in the environment win
// (dotenv never overwrites them); the automated tests rely on this to use
// the test database instead of the normal one.
dotenv.config({ path: ENV_FILE, quiet: true }); // read #_NOT_FOR_GITHUB/.env without printing a message

// Create the uploads folder on first start (it is not in the repository).
mkdirSync(UPLOAD_DIR, { recursive: true }); // recursive: no error if it already exists
