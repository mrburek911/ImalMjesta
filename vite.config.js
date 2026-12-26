/**
 * vite.config.js - Vite configuration for the React frontend (client/).
 *
 * - `npm run dev`: Vite serves the app on http://localhost:5173 with hot
 *   reload and forwards /api to the Express server, so the
 *   browser sees ONE origin and the auth cookie works unchanged. This also
 *   forwards the 2.1 live event stream /api/live.
 * - `npm run build`: writes the production files to client/dist, which
 *   Express serves on http://localhost:3000 (`npm start`). 2.4: it also
 *   writes client/dist/sw.js, the service worker of the installable app.
 *
 * Uses: no other file of the project
 * Started by: Vite reads it for "npm run dev" and "npm run build"
 */
import { createHash } from 'node:crypto'; // 2.4: createHash makes a short "fingerprint" of data: other data, other fingerprint. import { a } from file = take the part with the name a out of that file
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'; // 2.4: list a folder, read a file, write a file. "Sync" = wait until it is done, which is fine in a build
import path from 'node:path'; // 2.4: joins folder names with the right sign ("/" or "\") for each operating system. without { } = the main thing ("export default") of that file
import { defineConfig } from 'vite'; // only helps the editor to show suggestions; it gives the object back unchanged
import react from '@vitejs/plugin-react'; // teaches Vite to translate JSX (HTML inside JavaScript) and to update the page while you type
import dotenv from 'dotenv'; // the same package that server/config.js uses to read the .env file

// Read PORT from the private settings file, so the proxy always points at
// the port the Express server really uses.
dotenv.config({ path: '#_NOT_FOR_GITHUB/.env', quiet: true }); // puts the lines of the file into process.env; quiet: true = do not write a message
const API_TARGET = `http://localhost:${process.env.PORT || 3000}`; // process.env.PORT if it is there, || = otherwise 3000. The result is e.g. "http://localhost:3000". `text ${value}` = a text with values put into it. const = a name whose value is set once

/**
 * 2.4: after every build, write client/dist/sw.js from client/src/sw/sw.js.
 * The build fills in the list of all built files and a version number made
 * from their contents: any change gives a new number, so browsers notice it.
 * There is no service worker in "npm run dev" (it would hide code changes).
 * @returns {import('vite').Plugin} a Vite plugin
 */
function serviceWorker() { // our own small Vite plugin. A plugin is a function that gives back an object with a name and some functions
  const root = path.resolve('client'); // the full path of the folder client/
  const dist = path.join(root, 'dist'); // client/dist: here Vite writes the finished files. path.join puts the parts of a path together with the right slash
  return { // this object is the plugin. return = the result of the function
    name: 'imalmjesta-service-worker', // every plugin needs a name
    apply: 'build', // not for "npm run dev"
    closeBundle() { // Vite calls this function by itself at the very end of the build
      const files = readdirSync(dist, { recursive: true, withFileTypes: true }) // recursive = also all folders inside; withFileTypes = also tell us what is a file and what is a folder
        .filter((entry) => entry.isFile() && entry.name !== 'sw.js') // sw.js itself is left out, because it is only being made now. .filter() keeps only the elements for which the condition is true. && = and
        .map((entry) => path.join(entry.parentPath, entry.name)) // parentPath is the folder, name the file; together the full path. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
        .sort(); // without a fixed order the fingerprint could change although no file changed. .sort() puts a list in order
      const template = readFileSync(path.join(root, 'src', 'sw', 'sw.js'), 'utf8'); // the source text of the service worker, with two placeholders in it
      const hash = createHash('sha256').update(template); // 'sha256' = the method; update() adds text to the fingerprint
      for (const file of files) hash.update(readFileSync(file)); // every file of the app influences the fingerprint. for (... of list) = do this once for every element
      const urls = files.map((file) => `/${path.relative(dist, file).split(path.sep).join('/')}`.replace('/index.html', '/')); // relative() gives e.g. "assets/index-abc.js" and the front "/" makes an address of it; split/join changes "\" to "/" on Windows; the page itself is stored as "/". .replace() puts something else in the place of a text
      const code = template // template.replace(a, b) gives a new text in which a is changed to b
        .replace('__APP_VERSION__', hash.digest('hex').slice(0, 12)) // digest('hex') = the finished fingerprint as text; 12 characters of it are enough as a version number. .slice(a, b) takes a part, from position a up to b
        .replace("'__APP_FILES__'", urls.map((url) => `'${url}'`).join(', ')); // join(', ') makes one text of the list; the result stands in the array FILES of sw.js
      writeFileSync(path.join(dist, 'sw.js'), code); // writes client/dist/sw.js; the browser finds it under /sw.js
    }, // end of closeBundle: } ends the function, the comma says that something follows
  }; // end of the plugin: } ends the object, the semicolon ends the command
} // end of serviceWorker: } ends the function serviceWorker

export default defineConfig({ // "export default": Vite reads this object when it starts
  root: 'client', // so npm commands can be started in the main folder
  plugins: [react(), serviceWorker()], // react() from the package, serviceWorker() from above (2.4)
  server: { // only for the time in which you write code
    port: 5173, // the address is then http://localhost:5173
    strictPort: true, // otherwise it would silently take 5174 and you would look at the wrong page
    proxy: { // "proxy" = pass on: the browser asks Vite, Vite asks our server
      '/api': API_TARGET, // every address that starts with /api goes to Express, including the open stream /api/live
    }, // end of proxy: } ends the object, the comma says that something follows
  }, // end of server: } ends the object, the comma says that something follows
  build: { // only for the finished version
    outDir: 'dist', // inside client/, so client/dist; server/app.js serves this folder
    emptyOutDir: true, // no old files are left over from the last build
  }, // end of build: } ends the object, the comma says that something follows
}); // end of the configuration: } ends the object, ) ends defineConfig(, the semicolon ends the command
