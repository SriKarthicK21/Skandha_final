const fs=require('fs');const [a,b,o]=process.argv.slice(2);
const load=f=>{const m=new Map();for(const l of fs.readFileSync(f,'utf8').split('\n')){if(!l)continue;const [c,xy,h,p]=l.split('\t');m.set(c+'\t'+p,{c,xy,h,p});}return m;};
const A=load(a),B=load(b);const out=[];const cnt={};
for(const [k,v] of A){const w=B.get(k);const s=!w?'REMOVED':(w.h===v.h?'UNCHANGED':'CHANGED');cnt[s]=(cnt[s]||0)+1;out.push([s,v.c,v.xy,w?w.xy:'',v.h,w?w.h:'',v.p].join('\t'));}
for(const [k,w] of B){if(!A.has(k)){cnt.ADDED=(cnt.ADDED||0)+1;out.push(['ADDED',w.c,'',w.xy,'',w.h,w.p].join('\t'));}}
fs.writeFileSync(o,'status\tcategory\txy_before\txy_now\tsha_before\tsha_now\tpath\n'+out.join('\n')+'\n');console.log(cnt);
for(const l of out)if(!l.startsWith('UNCHANGED'))console.log(l.split('\t').filter((_,i)=>i!==4&&i!==5).join(' | '));
