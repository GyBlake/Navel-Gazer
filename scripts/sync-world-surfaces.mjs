// Local app world sources are canonical. Regenerate the static public mirror
// with this script and run tests/world-preview.test.mjs to prevent drift.
import {copyFile} from 'node:fs/promises';
const names=['world3d.html','world3d.css','world3d.mjs','world3d-shamayim.mjs','world3d-expansion.mjs','world3d-runtime.mjs','world-runtime.mjs','world.html','world.mjs','world.css'];
await Promise.all(names.map(name=>copyFile(new URL('../app/'+name,import.meta.url),new URL('../website/'+name,import.meta.url))));
