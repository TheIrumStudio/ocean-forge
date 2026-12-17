import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {resolve} from 'node:path';
import {inspect} from './model.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=path=>readFileSync(resolve(root,path),'utf8');
const {values:v}=parseArgs({options:Object.fromEntries(
  ['model','bow','length','draft','motion','wake','waves','weather'].map(key=>[key,{type:'string'}]))});
const custom=v.model!==undefined;
if (!custom && ['bow','length','draft'].some(k=>k in v))
  throw Error('Fit options require --model.');
function number(key, fallback, min, max){
  const n=Number(v[key]??fallback);
  if(!(min<=n && n<=max)) throw Error('--'+key+' must be between '+min+' and '+max);
  return n;
}
const config={
  custom, bow:v.bow??'+x', length:number('length',52,24,60), draft:number('draft',.16,0,.8),
  motion:number('motion',1,0,1.5),wake:number('wake',1,0,1.5),waves:number('waves',1,.25,1.5),
  weather:['day','dusk','storm'].indexOf(v.weather??'day')
};
if(!['+x','-x','+z','-z'].includes(config.bow)||config.weather<0)
  throw Error('Use --bow=+x|-x|+z|-z and --weather=day|dusk|storm.');
const file=readFileSync(custom?v.model:resolve(root,'model/Haemu.glb'));
const {beam}=await inspect(file,config);
config.beam=custom?beam:11.78;
const result=await build({
  absWorkingDir:root,entryPoints:['src/app.js'],bundle:true,write:false,minify:true,
  target:'es2020',legalComments:'inline',define:{OCEAN:JSON.stringify(config)},
  plugins:[{name:'embed-ship',setup(api){
    api.onResolve({filter:/^ocean:vessel$/},()=>({path:'ship',namespace:'model'}));
    api.onLoad({filter:/.*/,namespace:'model'},()=>({contents:file,loader:'binary'}));
  }}]
});
const script=result.outputFiles[0].text.replaceAll('</script','<\\/script');
const notices=[read('LICENSE'),read('THREE-LICENSE.txt')].join('\n').replaceAll('&','&amp;').replaceAll('<','&lt;');
const html=read('src/page.html').replace('<!--NOTICES-->',()=>notices)
  .replace('<!--APPLICATION-->',()=>'<script>'+script+'</script>');
const directory=custom?'custom':'dist';
mkdirSync(directory,{recursive:true});
writeFileSync(directory+'/index.html',html);
console.log('Built '+directory+'/index.html with embedded GLB. Share only models cleared for redistribution.');
