import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Band} from '../src/spectrum.js';
import {DataUtils} from 'three';
import {inspect} from './model.mjs';
import {Box3,Vector3} from 'three';
const file=readFileSync(new URL('../model/Haemu.glb',import.meta.url));
assert.equal(file.toString('ascii',0,4),'glTF');
assert.equal(file.readUInt32LE(8),file.length);
const json=JSON.parse(file.toString('utf8',20,file.readUInt32LE(12)+20));
const parts=json.meshes.flatMap(m=>m.primitives);
assert.ok(parts.every(p=>['COLOR_0','NORMAL','POSITION'].every(attr=>attr in p.attributes)));
const tris=parts.reduce((n,m)=>n+json.accessors[m.indices].count/3,0);
console.log(json.meshes.length,'mesh groups,',tris,'triangles');
for(const [length,rms,lo,hi,seed] of [[184,.64,.105,1.47,372],[23,.082,.97,12,602]]){
 const band=new Band(length,rms,lo,hi,seed);
 let energy=0;
 for(let i=0;i<36;i++){
   band.update(3.14+i*.094,1.27);
   const value=band.height(19.3,-5.25);
   assert(Math.abs(band.height(19.3+length,-5.25-length)-value)<1e-6);
   for(const arr of [band.disp.image.data,band.norm.image.data]){
     assert(arr.every(v=>(v&0x7C00)!==0x7C00),'invalid float16');
   }
   assert(Math.abs(DataUtils.fromHalfFloat(band.disp.image.data[1])-band.height(0,0))<.004);
   for(let j=0;j<band.h.length;j+=2)energy+=band.h[j]**2;
 }
 const observed=Math.sqrt(energy/(36*128*128));assert(observed>rms*.5&&observed<rms*1.5);
 console.log(length,'metre tile, RMS',observed.toFixed(3));
}
const html=readFileSync('dist/index.html','utf8');
assert(!/<(?:link|script|img) [^>]*(?:src|href)=/i.test(html));
assert(html.includes(file.toString('base64').slice(0,64)));
assert(!html.includes('<!--APPLICATION-->'));
console.log('Embedded model and page verified');
assert(html.includes('Noncommercial License'));
assert(html.includes('three.js authors'));
const cfg={bow:'-x',length:40,draft:.25};
const {group}=await inspect(file,cfg);
const box=new Box3().setFromObject(group,true);
const size=box.getSize(new Vector3());
assert(Math.abs(size.x-40)<1e-4);
assert(Math.abs(box.min.y+.25*size.y)<1e-4);
assert(Math.abs(box.min.z+box.max.z)<1e-4);
await assert.rejects(inspect(file.subarray(0,20),cfg),/GLB/);
await assert.rejects(inspect(file,{...cfg,bow:'+z'}),/wide/);
console.log('Custom fit and waterline verified');
