/** Ship only the playable game, not tests, docs, tooling, or repository metadata. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(path.join(output, 'styles'), { recursive: true });
for (const file of ['index.html', 'style.css', 'styles/utilities.generated.css']) {
  fs.copyFileSync(path.join(root, file), path.join(output, file));
}
fs.cpSync(path.join(root, 'js'), path.join(output, 'js'), { recursive: true });
console.log('Static game built in dist/');
