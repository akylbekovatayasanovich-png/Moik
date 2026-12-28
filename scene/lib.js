import * as T from 'three';
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)), mix=(a,b,u)=>a+(b-a)*u, s=(a,b,t)=>{let u=clamp((t-a)/(b-a));return u*u*(3-2*u)},v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function rng(seed){let n=seed|0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
export function group(parent,x=0,y=0,z=0){let a=new T.Group();a.position.set(x,y,z);parent?.add(a);return a}
const texes={},materials=new Map(),unit=new T.BoxGeometry();
const names='oak_log dirt tnt_top gravel oak_log_top farmland cobblestone grass_side tnt_side oak_leaves birch_log redstone_ore grass_top oak_planks stone sand pine moss default_grass_3 default_grass_4 default_grass_5 farming_wheat_8 flowers_rose flowers_dandelion_yellow flowers_dandelion_white flowers_viola'.split(' ');
await Promise.all(names.map(async n=>{let m=await new T.TextureLoader().loadAsync('./assets/blocks/'+n+'.png');m.colorSpace=T.SRGBColorSpace;m.magFilter=T.NearestFilter;m.minFilter=T.NearestMipmapLinearFilter;m.wrapS=m.wrapT=T.RepeatWrapping;texes[n]=m}));
export const tex=n=>texes[n];
export function mat(color,options={}){
 if(color?.isMaterial||Array.isArray(color))return color;
 let key=color+"|"+JSON.stringify(options);
 if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({roughness:.8,...(tex(color)?{map:tex(color)}:{color}),...options}));
 return materials.get(key)
}
export function box(parent,m,x,y,z,w,h,d){
 let mesh=new T.Mesh(unit,mat(m));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.receiveShadow=mesh.castShadow=true;parent?.add(mesh);return mesh
}
export function batch(parent,m,boxes){
 let mesh=new T.InstancedMesh(unit,mat(m),boxes.length),obj=new T.Object3D(),col=new T.Color();
 boxes.forEach(([x,y,z,w,h,d,rx=0,ry=0,rz=0,c=0xffffff],i)=>{obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.scale.set(w,h,d);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,col.set(c))});
 mesh.receiveShadow=mesh.castShadow=true;parent?.add(mesh);return mesh
}
export function aim(cam,from,to,fov,roll=0,focus=null){
 cam.position.set(...from);cam.up.set(0,1,0);cam.lookAt(...to);cam.rotateZ(roll);cam.fov=fov;cam.updateProjectionMatrix();cam.userData.focusDistance=focus??cam.position.distanceTo(v(...to));cam.updateMatrixWorld()
}
