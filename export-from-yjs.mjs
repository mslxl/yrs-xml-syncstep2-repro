import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as Y from 'yjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, 'out');
const beforePath = path.join(outDir, 'before-from-yjs.bin');
const diffPath = path.join(outDir, 'diff-from-yjs.bin');

function xml(tag) {
  return new Y.XmlElement(tag);
}

// Two docs with different client IDs are the minimum needed to create the
// cross-client history that later becomes problematic for Yrs.
const left = new Y.Doc();
const right = new Y.Doc();
left.clientID = 1;
right.clientID = 2;

left.on('update', (update) => Y.applyUpdate(right, update, 'left'));
right.on('update', (update) => Y.applyUpdate(left, update, 'right'));

// Create a short GC-prefixed history: client 2 writes an attribute onto a node
// that client 1 then deletes.
left.getXmlFragment('doc').insert(0, [xml('t')]);
right.getXmlFragment('doc').get(0).setAttribute('x', 'x');
left.getXmlFragment('doc').delete(0, 1);

// This is the visible tree stored in the "before" update.
left.getXmlFragment('doc').insert(0, [xml('p')]);
right.getXmlFragment('doc').get(0).insert(0, [xml('a')]);
const before = Y.encodeStateAsUpdate(left);

// Build a second Yjs doc from "before", replace <a> with <b>, then export the
// missing state relative to the original "left" doc. This diff is the part
// that reproduces the bug when Yrs applies it.
const next = new Y.Doc();
Y.applyUpdate(next, before, 'before');
const parent = next.getXmlFragment('doc').get(0);
parent.delete(0, 1);
parent.insert(0, [xml('b')]);
const diff = Y.encodeStateAsUpdate(next, Y.encodeStateVector(left));

await fs.mkdir(outDir, { recursive: true });
await fs.writeFile(beforePath, Buffer.from(before));
await fs.writeFile(diffPath, Buffer.from(diff));

console.log(`Wrote ${path.relative(here, beforePath)}`);
console.log(`Wrote ${path.relative(here, diffPath)}`);
