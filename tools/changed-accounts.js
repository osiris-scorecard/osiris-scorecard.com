// OSIRIS: list the handles of accounts added, changed or removed in data/accounts.json
// compared with the last commit (HEAD). Used by update-and-push.bat / .sh to build the
// commit message. Prints the handles on one line, space-separated (nothing if none).
// No dependencies; needs Node and git on the PATH.

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const file = path.join(root, 'data', 'accounts.json');

function byId(list) {
  const map = new Map();
  (Array.isArray(list) ? list : []).forEach((a, i) => map.set(a && a.id ? a.id : `#${i}`, a));
  return map;
}

let before = [];
try {
  before = JSON.parse(execSync('git show HEAD:data/accounts.json', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8'));
} catch (e) {
  before = []; // no previous commit of the file: every account counts as new
}
const after = JSON.parse(fs.readFileSync(file, 'utf8'));

const oldMap = byId(before), newMap = byId(after);
const handles = [];
for (const [id, a] of newMap) {
  if (!oldMap.has(id) || JSON.stringify(oldMap.get(id)) !== JSON.stringify(a)) handles.push(a.handle || id);
}
for (const [id, a] of oldMap) {
  if (!newMap.has(id)) handles.push(`${a.handle || id} (removed)`);
}
process.stdout.write(handles.join(' '));
