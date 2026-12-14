// Attribute each HEAD->CURRENT hunk of src/index.css: Layer Z if all its added lines occur among the HEAD->PORT added lines
// (ZTNA Skandha port copy), Layer U if none do, MIXED otherwise. Also tags lines first present in the 12:11 copy vs 12:29.
const fs=require('fs'),cp=require('child_process');const d=process.argv[2];
const rd=f=>fs.readFileSync(d+'/'+f,'utf8').replace(/\r/g,'');
const diff=(a,b)=>{try{return cp.execFileSync('diff',['-U0',d+'/'+a,d+'/'+b]).toString()}catch(e){return e.stdout.toString()}};
const added=t=>{const s=new Map();for(const l of t.split('\n'))if(l.startsWith('+')&&!l.startsWith('+++')){const k=l.slice(1).trim();s.set(k,(s.get(k)||0)+1)}return s};
const portAdded=added(diff('HEAD_index.css','PORT_index.css'));const f1211=new Set(rd('FCOPY_1211_index.css').split('\n').map(l=>l.trim()));const port=new Set(rd('PORT_index.css').split('\n').map(l=>l.trim()));
const hunks=[];let cur=null;for(const l of diff('HEAD_index.css','CURRENT_index.css').split('\n')){if(l.startsWith('@@')){cur={h:l,add:[],del:0};hunks.push(cur)}else if(cur&&l.startsWith('+')&&!l.startsWith('+++'))cur.add.push(l.slice(1));else if(cur&&l.startsWith('-')&&!l.startsWith('---'))cur.del++;}
const out=['hunk\tadded\tremoved\tadded_in_port\tadded_in_1211_copy\tlayer'];const tot={Z:0,U:0,MIXED:0,DEL_ONLY:0};
for(const h of hunks){const a=h.add.filter(x=>x.trim()!=='');const inP=a.filter(x=>portAdded.has(x.trim())||port.has(x.trim())).length;const in11=a.filter(x=>f1211.has(x.trim())).length;
const layer=a.length===0?'DEL_ONLY':inP===a.length?'Z':inP===0?'U':'MIXED';tot[layer]++;out.push([h.h,h.add.length,h.del,inP,in11,layer].join('\t'));}
fs.writeFileSync(d+'/hunk_attribution.tsv',out.join('\n')+'\n');console.log('hunks',hunks.length,JSON.stringify(tot));
const u=hunks.filter(h=>{const a=h.add.filter(x=>x.trim()!=='');return a.length&&a.some(x=>!(portAdded.has(x.trim())||port.has(x.trim())))});
console.log('non-port added lines:',u.reduce((n,h)=>n+h.add.filter(x=>x.trim()&&!(portAdded.has(x.trim())||port.has(x.trim()))).length,0),'; of which absent from 12:11 copy:',u.reduce((n,h)=>n+h.add.filter(x=>x.trim()&&!(portAdded.has(x.trim())||port.has(x.trim()))&&!f1211.has(x.trim())).length,0));
