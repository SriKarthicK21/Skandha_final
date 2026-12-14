// Origin of every line ADDED in CURRENT relative to HEAD (line-multiset diff), by first snapshot containing it:
// PORT (ZTNA Skandha port copy, 2026-11-24) -> Layer Z; else BASE1144 (recorded Phase 0 baseline, 11:44 IST) -> Layer U (pre-baseline);
// else FCOPY_1211 (copy taken 12:22 IST, file mtime 12:11:52) -> Layer U (edit 12:11); else -> Layer U (edit 12:29).
const fs=require('fs'),cp=require('child_process');const d=process.argv[2];
const lines=f=>fs.readFileSync(d+'/'+f,'utf8').replace(/\r/g,'').split('\n').map(s=>s.trim());
const set=f=>new Set(lines(f));const P=set('PORT_index.css'),B=set('BASE1144_index.css'),F=set('FCOPY_1211_index.css');
let t;try{t=cp.execFileSync('diff',['-U0',d+'/HEAD_index.css',d+'/CURRENT_index.css']).toString()}catch(e){t=e.stdout.toString()}
const add=t.split('\n').filter(l=>l.startsWith('+')&&!l.startsWith('+++')).map(l=>l.slice(1).trim()).filter(Boolean);
const c={Z_port:0,U_pre_baseline:0,U_edit_1211:0,U_edit_1229:0};const ex={};
for(const l of add){const k=P.has(l)?'Z_port':B.has(l)?'U_pre_baseline':F.has(l)?'U_edit_1211':'U_edit_1229';c[k]++;(ex[k]=ex[k]||[]).length<3&&ex[k].push(l.slice(0,110));}
const rem=t.split('\n').filter(l=>l.startsWith('-')&&!l.startsWith('---')).length;
console.log(JSON.stringify({added_nonblank:add.length,removed:rem,...c}));for(const k in ex)console.log(k,'e.g.',JSON.stringify(ex[k]));
// baseline-relative: what changed since the recorded baseline (BASE1144 -> CURRENT)
let t2;try{t2=cp.execFileSync('diff',['-U0',d+'/BASE1144_index.css',d+'/CURRENT_index.css']).toString()}catch(e){t2=e.stdout.toString()}
console.log('since baseline: +'+t2.split('\n').filter(l=>l.startsWith('+')&&!l.startsWith('+++')).length+' -'+t2.split('\n').filter(l=>l.startsWith('-')&&!l.startsWith('---')).length+' hunks '+t2.split('\n').filter(l=>l.startsWith('@@')).length);
