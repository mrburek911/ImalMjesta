/**
 * config.js - central place for paths to private, machine-specific files.
 *
 * Everything that must NOT go to GitHub lives in the #_NOT_FOR_GITHUB folder:
 *   #_NOT_FOR_GITHUB/.env       passwords and secrets (a copy of .env.example)
 * (2.3: there are no photo uploads any more, so no uploads folder.)
 *
 * This module is imported first by app.js and db.js, so the settings from
 * .env are loaded before any other code reads process.env.
 *
 * Uses: no other file of the project
 * Used by: server/app.js, server/db.js
 */
import path from 'node:path'; // Node's built-in helper for file paths; it uses "/" or "\" correctly for each operating system. without { } = the main thing ("export default") of that file
import { fileURLToPath } from 'node:url'; // one function from Node's url module; { } picks it out by name. It turns "file:///home/..." into "/home/...". import { a } from file = take the part with the name a out of that file
import dotenv from 'dotenv'; // outside library (see package.json); it copies the KEY=value lines of a .env file into process.env, where every other file can read them

// The project root folder: one level above this "server" folder.
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); // read from the inside out: import.meta.url is this file's own address, fileURLToPath makes it a path, dirname cuts off "config.js" (leaving the "server" folder), and resolve(..., '..') goes one folder up. "export" lets app.js use it. Result: the full path of ImalMjesta_2.8. Used by app.js
export const PRIVATE_DIR = path.join(ROOT, '#_NOT_FOR_GITHUB'); // join puts the two parts together with a slash: <project>/#_NOT_FOR_GITHUB, the folder with everything that must stay private. path.join puts the parts of a path together with the right slash. const = a name whose value is set once
export const ENV_FILE = path.join(PRIVATE_DIR, '.env'); // the full path of the private settings file; app.js also shows it in its error message when the secret is missing. Used by app.js

// Load the settings. Values that are ALREADY set in the environment win
// (dotenv never overwrites them); the automated tests rely on this to use
// the test database instead of the normal one.
dotenv.config({ path: ENV_FILE, quiet: true }); // read the file now and fill process.env: PG... for db.js, JWT_SECRET for middleware/auth.js, PORT for server.js. quiet: true means "print no message"
