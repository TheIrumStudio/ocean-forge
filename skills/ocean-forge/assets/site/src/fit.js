import {Box3, Group, Mesh, Vector3} from 'three';

// Bake the imported hierarchy in waterline coordinates. Shadows and the
// live boat use the same local frame, including meshes shared by many nodes.
export function fitShip(scene, {length, draft, bow}) {
  const angle = {'+x':0, '-x':Math.PI, '+z':Math.PI/2, '-z':-Math.PI/2}[bow];
  const group = new Group(), bounds = new Box3();
  scene.updateMatrixWorld(true);
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld).rotateY(angle);
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    bounds.union(geometry.boundingBox);
    group.add(new Mesh(geometry, mesh.material));
  });
  const size = bounds.getSize(new Vector3()), center = bounds.getCenter(new Vector3());
  if (![size.x,size.y,size.z].every(v=>Number.isFinite(v) && v>0))
    throw Error('Expected a solid 3D hull with finite, nonzero dimensions.');
  const scale = length / size.x;
  if (size.z*scale>28 || size.y*scale>30)
    throw Error('Hull too wide or tall. Check --bow or decrease --length.');
  for (const mesh of group.children) {
    mesh.geometry.translate(-center.x,-bounds.min.y-size.y*draft,-center.z);
    mesh.geometry.scale(scale,scale,scale);
  }
  return {group, beam:size.z*scale};
}
