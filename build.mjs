import {readFileSync as read,writeFileSync as write,cpSync,rmSync,readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const src=name=>read('src/'+name,'utf8');
const html=src('page.html').replace(/@@([\w./-]+)@@/g,(_,name)=>'\n/* '+name+' */\n'+src(name));
if(html.includes('@@')) throw Error('Unresolved source marker');
for(const [,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(script);
const hash=createHash('sha256').update(html).update(src('worker.js'));
function digest(dir){
  for(const name of readdirSync(dir).sort()){
    const file=dir+'/'+name;
    if(statSync(file).isDirectory())digest(file);
    else hash.update(file).update(read(file));
  }
}
digest('public');
const rev=hash.digest('hex').slice(0,16);
const worker=src('worker.js').replace('@@revision@@',rev);
new Script(worker);
rmSync('_site',{force:true,recursive:true});
cpSync('public','_site',{recursive:true});
write('_site/index.html',html);
write('_site/sw.js',worker);
console.log('Built Fitball',rev);
