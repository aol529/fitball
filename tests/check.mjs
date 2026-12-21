import assert from 'node:assert/strict';
import {readFileSync as read,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const text=f=>read(f,'utf8');
const app=text('_site/index.html'),sw=text('_site/sw.js');
const ids=[...app.matchAll(/\sid="([\w-]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size,'Duplicate element ID');
const paths=[...sw.matchAll(/'\.\/([^']+)'/g)].map(m=>m[1]);
for(const p of paths)assert.ok(existsSync('_site/'+p),p);
for(const icon of JSON.parse(text('_site/manifest.webmanifest')).icons)assert.ok(paths.includes(icon.src));
for(const [,file] of app.matchAll(/url\((fonts\/[^)]+|logo-ball.png)\)/g))assert.ok(paths.includes(file),file);
assert(!app.includes('@@'));
const context={assert};
runInNewContext(['src/timing.js','src/match/core.js','src/match/rules.js','src/progress.js'].map(text).join('\n')+`
assert.equal(parseClock('47:30'),2850);
assert.equal(parseClock('130'),7800);
for(const invalid of ['-2','47:60','130:01','abc',''])assert(Number.isNaN(parseClock(invalid)));
for(let i=0;i<6;i++)for(const minute of [i*15,i*15+14])assert.equal(fitballBlock(minute,i<3?'first':'second',BLOCKS),i);
assert.equal(fitballBlock(47,'first',BLOCKS),2);
assert.equal(fitballBlock(47,'second',BLOCKS),3);
assert.equal(fitballBlock(97,'second',BLOCKS),5);
const now=new Date(2026,11,21,12);
const history=Array.from({length:25},(_,i)=>({status:'Full match',reps:100-i,held:20,burpees:3,activeSeconds:5400,at:new Date(2026,11,21-i,10).getTime()}));
const latest=history[0],older=history[1],partial={...latest,status:'Partial match',reps:140},stop={...latest,status:'Stopped',reps:300};
assert.equal(fitballProgress(history,now).streak,25);
assert.equal(fitballProgress(history,now).current[0],21);
assert.equal(fitballProgress([partial,stop,latest],now).best[0],140);
assert.equal(fitballProgress([stop,latest],now).best[0],100);
assert.equal(fitballProgress([{status:'Completed'}],now).totals[4],null);
assert.equal(fbReview(latest,[latest,stop,partial,older]).metrics[0].record,true);
assert.equal(fbReview(latest,[latest,{...latest}]).metrics[0].record,false);
assert.equal(fbReview(latest,[latest]).metrics[0].record,false);
assert.equal(fitballProgress([],now).streak,0);
`,context);
const handlers={},root='https://example.org/fitball/',cached={ok:true};
runInNewContext(sw,{URL,self:{registration:{scope:root},location:new URL(root),addEventListener:(k,f)=>handlers[k]=f},
  caches:{match:async name=>name==='./index.html'?cached:null},fetch:async()=>{throw Error('offline')}});
for(const [path,expected] of [['',cached],['index.html',cached],['unrelated.html',undefined]]){
 let response;
 handlers.fetch({request:{url:root+path,method:'GET',mode:'navigate'},respondWith:v=>response=v});
 assert.equal(await response,expected);
}
console.log('PASS assets, IDs, match timing, history, records and offline navigation');

// Nodes used on startup, including empty progress and the local theme editor.
{
 const page = (await import('node:fs')).readFileSync('_site/index.html','utf8');
 for(const name of ['first-finish','fp-body','club-label','club-list','kit-file','kit-primary','kit-secondary','badge-home','badge-away','kit-save','kit-reset','kit-remove','active-badge'])
   if(!page.includes('id="'+name+'"'))throw new Error('Missing startup element '+name);
 console.log('PASS theme and progress markup');
}
