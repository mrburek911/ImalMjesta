/**
 * config.js - where the project folder and the private settings file are.
 *
 * The settings (passwords and secrets) are in the .env file in the project
 * folder, a copy of .env.example. Git ignores it, so it never goes to GitHub.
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
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); // read from the inside out: import.meta.url is this file's own address, fileURLToPath makes it a path, dirname cuts off "config.js" (leaving the "server" folder), and resolve(..., '..') goes one folder up. Result: the full path of the project folder
export const ENV_FILE = path.join(ROOT, '.env'); // path.join puts the two parts together with the right slash: <project>/.env. app.js also shows this path in its error message when the secret is missing. Used by app.js

// Load the settings. Values that are ALREADY set in the environment win
// (dotenv never overwrites them); the automated tests rely on this to use
// the test database instead of the normal one.
dotenv.config({ path: ENV_FILE, quiet: true }); // read the file now and fill process.env: PG... for db.js, JWT_SECRET for middleware/auth.js, PORT for server.js. quiet: true means "print no message"
