import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {LoadingManager} from 'three';
import {fitShip} from '../src/fit.js';

export async function inspect(file, config) {
  if (file.length<28 || file.toString('ascii',0,4)!=='glTF' ||
      file.readUInt32LE(4)!==2 || file.readUInt32LE(8)!==file.length ||
      file.toString('ascii',16,20)!=='JSON') throw Error('Expected GLB 2.0.');
  const json = JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  const unsupported = ['animations','skins','images','textures','extensionsUsed','extensionsRequired'];
  const parts = json.meshes?.flatMap(m=>m.primitives);
  if (unsupported.some(k=>json[k]?.length) || json.buffers?.length!==1 ||
      !parts?.length || parts.some(p=>(p.mode??4)!==4 || p.targets || p.attributes.POSITION==null) ||
      json.materials?.some(m=>(m.alphaMode??'OPAQUE')!=='OPAQUE') ||
      /"(uri|extensions)":/.test(JSON.stringify(json)))
    throw Error('Use an opaque static triangle GLB with one embedded buffer and no textures or extensions.');
  const manager = new LoadingManager();
  manager.setURLModifier(()=>{throw Error('External assets are not supported.')});
  const {scene} = await new GLTFLoader(manager).parseAsync(
    file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  return fitShip(scene,config);
}
