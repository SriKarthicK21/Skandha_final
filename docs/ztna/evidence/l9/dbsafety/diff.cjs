// Diff two snapshot JSON files: added/removed objects, added columns, row-count changes.
const fs = require('fs');
const [a, b] = [process.argv[2], process.argv[3]].map(f => JSON.parse(fs.readFileSync(f, 'utf8').trim().split('\n').pop()));
const addObj = b.objects.filter(o => !a.objects.includes(o)), delObj = a.objects.filter(o => !b.objects.includes(o));
const addCols = {}; for (const t of Object.keys(b.cols)) { if (!a.cols[t]) continue; const n = b.cols[t].filter(c => !a.cols[t].includes(c)); if (n.length) addCols[t] = n; }
const rowChanges = {}; for (const t of Object.keys(b.counts)) { const before = a.counts[t] ?? null; if (before !== b.counts[t]) rowChanges[t] = `${before ?? 'absent'} -> ${b.counts[t]}`; }
console.log(JSON.stringify({ schemaChanged: a.schemaHash !== b.schemaHash, addedObjects: addObj, removedObjects: delObj, addedColumns: addCols, rowCountChanges: rowChanges }, null, 1));
