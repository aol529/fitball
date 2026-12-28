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

// Set done: reps are added on the tap, rest runs to the next set, and an untapped set still counts once.
{
 const c={assert,button:{}};
 runInNewContext(['src/timing.js','src/match/sets.js'].map(text).join('\n').replace('$(\'mv-set\').onclick = $(\'s-set\').onclick = setDone;','')+`
var BLOCKS=[0,15,30,45,60,75].map(from=>({from})),half='first',now=0,gap=2,replacedMin=-1,stats={reps:0,feed:[]};
var C={reps:{t:[6,6,6,'3–5',6,6]}},setup={tier:'t'};
var blockAt=m=>fitballBlock(m,half,BLOCKS),isSetMinute=(m,i)=>(m-BLOCKS[i].from)%gap===0,secs=()=>now,isLive=()=>half==='first'||half==='second';
var results=[],duty=()=>null,firstNum=v=>parseInt(v,10),movement=()=>'squats',saveStats=()=>{},say=()=>{},drawNow=()=>{};
var upcomingSet=m=>{do m++;while(!isSetMinute(m,blockAt(m)));return m};
openSet(0);assert.equal(stats.reps,0);
now=20;setDone();assert.equal(stats.reps,6);assert.equal(setRest(20).left,100);assert.equal(setRest(70).part,.5);
setDone();assert.equal(stats.reps,6);                       // a second tap adds nothing
assert.equal(restCount(100),'1:40');assert.equal(restCount(59.2),'60');
openSet(2);assert.equal(setRest(121),null);                 // next set: work again
openSet(4);assert.equal(stats.reps,12);                     // untapped set counted
now=310;setDone();assert.equal(stats.reps,18);assert.equal(setRest(310).left,50);   // tapped late, in the rest minute
replaceSet(6);now=365;assert.equal(canSetDone(6),false);assert.equal(stats.reps,18); // an event took it
openSet(8);settleSet();assert.equal(stats.reps,24);         // the whistle counts the open set
openSet(8);now=490;setDone();assert.equal(stats.reps,24);   // rewound: never twice
half='second';now=2705;openSet(45);setDone();assert.equal(stats.reps,27);
assert.equal(stats.feed.filter(f=>f.cls==='set').length,1);
assert.equal(stats.moves.squats,27);
results=[{moves:{squats:20}},{reps:90},{moves:{squats:31,flyes:9}}];
assert.deepEqual({...moveMarks('squats')},{now:27,last:20,best:31});assert.deepEqual({...moveMarks('flyes')},{now:0,last:9,best:9});
assert.deepEqual({...moveMarks('plank')},{now:0,last:0,best:0});
half='ht';assert.equal(canSetDone(45),false);assert.equal(setRest(2710),null);
`,c);
 console.log('PASS set done, rest and rep total');
}

// Consequences: saved during the half, done in its stoppage time, leftovers at the break and after full time.
{
 const nodes={},node=()=>({classList:{toggle(){},add(){}},style:{},dataset:{},textContent:'',replaceChildren(){}});
 runInNewContext(['src/match/core.js','src/match/rules.js','src/match/equipment.js'].map(text).join('\n').replace(/const \$ = .*/,'')
  .replace(/\n  const KEY = [\s\S]*?function drawSetup[\s\S]*?\n  }\n/,"\n  let setup={tier:'regular',kit:'body',b4:'deadlift',b2:'flye',leg:'drops'};\n")+'\n'+text('src/match/owed.js')+`
var C=clone(DEFAULTS),half='first',now=0,clock=0,page='play',stats={reps:0,burpees:0,held:0,feed:[]},spoken='',saves=0;
var Date={now:()=>clock},RING=1,participation={reportAt:7},results=[{at:7,reps:0,burpees:0,held:0}];
var secs=()=>now,isLive=()=>half==='first'||half==='second',saveStats=()=>{},saveResults=()=>saves++,drawNow=()=>{},beep=()=>{},say=t=>spoken=t;
var logFeed=f=>stats.feed.unshift(f),firstNum=v=>parseInt(v,10)||0,showText=(id,v)=>{$(id).textContent=v},blockAt=()=>2;
var ev=id=>EVENTS.find(e=>e.id===id);
owe(ev('yellow'),10);owe(ev('red'),20);owe(ev('legsave'),30);owe(ev('hand'),31);
now=44*60+59;assert.equal(dutyNow(),null);                                 // not before 45:00
dropOwed(4);assert.equal(owedLeft().length,3);                              // a mistaken tap
now=45*60;assert.equal(dutyNow().what,'Wall sit');assert.equal(dutyButton(dutyNow()),'Start hold');
dutyTap();clock=500;dutyTap();assert.equal(owedLeft().length,3);            // a double tap doesn't end the hold
clock=30000;dutyTick();assert.equal(stats.held,30);assert.equal(dutyNow().burpees,30);
dutyTap();assert.equal(stats.burpees,30);
half='ht';assert.equal(dutyNow().what,'8 leg drops');                       // the whistle went first
half='second';now=46*60;assert.equal(dutyNow(),null);                       // 46' of the second half is not stoppage time
now=90*60;assert.equal(dutyNow().label,'Keeper save: legs');
half='full';dutyTap();assert.equal(stats.reps,8);assert.equal(dutyNow(),null);
assert.deepEqual({...results[0]},{at:7,reps:8,burpees:30,held:30});assert.equal(saves,1);   // added to the saved match
`,{assert,$:id=>nodes[id]||(nodes[id]=node()),document:{body:node(),querySelectorAll:()=>[],createElement:()=>({...node(),setAttribute(){},append(){}})},localStorage:{getItem:()=>null}});
 console.log('PASS consequences in stoppage time');
}
