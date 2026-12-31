const fs=require('fs');const F=JSON.parse(fs.readFileSync('/tmp/claude-0/s/651700981193/scratchpad/films.json'));
const map=fs.existsSync('assets.json')?JSON.parse(fs.readFileSync('assets.json')):{};
const M={};for(const f of F){M[f.id]={p:map[f.poster]||'',v:map[f.v169]||'',m:map[f.v916]||''};}
const data=fs.readFileSync('/tmp/claude-0/s/651700981193/scratchpad/data.js','utf8')+'\nconst M='+JSON.stringify(M)+';';
fs.writeFileSync('index.html',fs.readFileSync('tpl.html','utf8').replace('/*DATA*/',data));
console.log('ok',Object.keys(map).length);
