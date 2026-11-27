import * as T from './vendor/three.module.min.js';
import {objectSurface,isGlazing} from './object-surfaces.mjs';

const assetRoot=new URL('./assets/interior/',import.meta.url);
const textureLoader=new T.TextureLoader();
const sourceTextures=new Map();
const materialMaps=new Map();
const listeners=new Set();
const pending=new Set();
const changedModels=new Set();
let frameScheduled=false;
const temporaryPixels=new Map();

function track(operation){
  const entry=operation.then(()=>{},()=>{});
  pending.add(entry);
  entry.then(()=>pending.delete(entry));
  return operation;
}
export async function awaitVisuals(timeout=4200){
  if(pending.size){
    let timer;
    await Promise.race([Promise.all([...pending]),new Promise(resolve=>{timer=setTimeout(resolve,timeout);})]);
    clearTimeout(timer);
  }
  await new Promise(resolve=>requestAnimationFrame(resolve));
}
export function watchVisuals(fn){
  listeners.add(fn);
  return ()=>listeners.delete(fn);
}
function visualChanged(model){
  if(model)changedModels.add(model);
  if(frameScheduled)return;
  frameScheduled=true;
  requestAnimationFrame(()=>{
    frameScheduled=false;
    const models=new Set(changedModels);
    changedModels.clear();
    for(const fn of listeners)fn(models);
  });
}
function sourceTexture(family,channel){
  const key=family+'/'+channel;
  if(sourceTextures.has(key))return sourceTextures.get(key);
  const copies=new Set();
  let ready;
  track(new Promise(resolve=>{ready=resolve;}));
  const original=textureLoader.load(new URL('materials/'+family+'/'+channel+'.webp',assetRoot).href,()=>{
    // Texture storage is immutable after the placeholder has been uploaded.
    // Invalidate both sampling variants and the original before uploading the full image.
    original.dispose();original.needsUpdate=true;
    for(const copy of copies){copy.dispose();copy.needsUpdate=true;}
    visualChanged();
    ready();
  },undefined,ready);
  if(!temporaryPixels.has(channel)){
    const pixel=document.createElement('canvas');
    pixel.width=pixel.height=1;
    const ctx=pixel.getContext('2d');
    ctx.fillStyle=channel==='normal'?'#8080ff':'#ffffff';ctx.fillRect(0,0,1,1);
    temporaryPixels.set(channel,pixel);
  }
  original.image=temporaryPixels.get(channel);
  original.wrapS=original.wrapT=T.RepeatWrapping;
  original.anisotropy=8;
  if(channel==='color')original.colorSpace=T.SRGBColorSpace;
  const source={original,copies};
  sourceTextures.set(key,source);
  return source;
}
function maps(family, repeat=[1,1]){
  const key=family+':'+repeat.join(':');
  if(!materialMaps.has(key)){
    const result={};
    for(const [option,channel] of [['map','color'],['normalMap','normal'],['roughnessMap','rough']]){
      const {original,copies}=sourceTexture(family,channel);
      if(repeat[0]===1&&repeat[1]===1)result[option]=original;
      else {
        const copy=original.clone();
        copy.repeat.set(...repeat);
        copies.add(copy);
        result[option]=copy;
      }
    }
    materialMaps.set(key,result);
  }
  return materialMaps.get(key);
}
function scaledMaps(family,w,d,period){
  const repeat=[w,d].map(size=>Math.max(.5,Math.round(size/period*2)/2));
  return maps(family,repeat);
}

export function architecturalFinish(opt,w,h,floor){
  const {id,pattern,color}=opt;
  const baseId=id.startsWith('zone-')?id.split('-')[1]:id;
  const derived=id.startsWith('zone-');
  const choose=(family,period,roughness,strength,tint,extra={})=>({
    ...scaledMaps(family,w,h,period),
    roughness,normalScale:new T.Vector2(strength,strength),color:tint,...extra,
  });
  const softly=color=>new T.Color('#ffffff').lerp(new T.Color(color),.37);
  if(floor){
    if(id==='street-paving')return choose('tiles',2.45,.93,.31,'#c6c0b1');
    if(id==='street-asphalt')return choose('concrete',3.2,.97,.36,'#787570');
    if(baseId==='oak'||baseId==='pine')return choose('oak',3.28,.78,.44,derived?softly(color):baseId==='pine'?'#e3dbce':'#ffffff');
    if(baseId==='walnut')return choose('parquet',3.24,.81,.55,derived?softly(color):'#f1e6d9');
    if(baseId==='marble')return choose('marble',3.2,.62,.29,derived?softly(color):'#eee9dc');
    if(baseId==='concrete'||baseId==='terrazzo')return choose('concrete',4.1,.88,.32,softly(color));
    if(baseId==='slate')return choose('tiles',3.20,.83,.56,derived?softly(color):'#a4a5a0');
    // Retain the pattern for the geometric finishes such as check, hex and mosaic.
    const {normalMap,roughnessMap}=scaledMaps('plaster',w,h,2.50);
    return {normalMap,roughnessMap,roughness:.86,normalScale:new T.Vector2(.27,.27)};
  }
  if(pattern==='paint'){
    const {normalMap}=scaledMaps('plaster',w,h,1.32);
    return {normalMap,normalScale:new T.Vector2(.07,.07),roughness:.82};
  }
  if(pattern==='glazed'){
    const {normalMap}=scaledMaps('tiles',w,h,2.45);
    return {normalMap,normalScale:new T.Vector2(.065,.065),roughness:.32,envMapIntensity:.57};
  }
  if(pattern==='brick')return choose('brick',5.4,.92,.74,color);
  if(pattern==='grain'||pattern==='wash')return choose('plaster',4.1,.94,.47,color);
  const family=pattern==='slat'||pattern==='panel'?'wood':'plaster';
  const {normalMap,roughnessMap}=scaledMaps(family,w,h,3.20);
  return {normalMap,roughnessMap,roughness:.92,normalScale:new T.Vector2(.29,.29)};
}

export function scannedFurnitureFinish(finish){
  if(typeof document==='undefined')return null;
  if(finish==='satinOak'||finish==='wood'){
    return {...maps('walnut',[.79,1.61]),physical:true,roughness:finish==='satinOak'?.53:.62,
      normalScale:new T.Vector2(.24,.24),clearcoat:.17,clearcoatRoughness:.32};
  }
  if(finish==='honedStone'){
    return {...maps('honed-stone',[.66,.66]),physical:true,roughness:.52,
      normalScale:new T.Vector2(.19,.19),clearcoat:.11,clearcoatRoughness:.43};
  }
  if(finish==='fabric'||finish==='leather'){
    const fabric=finish==='fabric';
    const {normalMap,roughnessMap}=maps(finish,fabric?[3.1,3.1]:[2.4,2.4]);
    return {normalMap,roughnessMap,normalScale:new T.Vector2(fabric?.46:.32,fabric?.46:.32),
      physical:true,roughness:fabric?.91:.69,sheen:fabric?.35:0,
      sheenColor:new T.Color('#d7c8b3'),sheenRoughness:.82,clearcoat:fabric?0:.17};
  }
  if(finish==='brushed'){
    const {normalMap,roughnessMap}=maps('metal',[2.15,3.8]);
    return {normalMap,roughnessMap,normalScale:new T.Vector2(.12,.12),physical:true,
      metalness:.84,roughness:.49,anisotropy:.52,anisotropyRotation:Math.PI/2};
  }
  return null;
}

const MODEL_REPLACEMENTS={
  windsor:['painted_wooden_chair_01',0],
  barstool:['bar_chair_round_01',Math.PI], stool:['wooden_stool_01',0],
  dining:['dining_table',0],
  coffee:['modern_coffee_table_01',0], armchair:['modern_arm_chair_01',0],
  fiddle:['potted_plant_02',0],
  olive:['potted_plant_02',.55],
  round:['round_wooden_table_02',0],
  'stitched-chair':['dining_chair_02',0],
  croissantScan:['croissant',0],
  carrotCakeScan:['carrot_cake',0],
  chocolateCakeScan:['strawberry_chocolate_cake',0],
  tablePlantScan:['potted_plant_04',0],
};
const furniture=new Map();
let gltfLoader;
export function hasModel(id){return Object.hasOwn(MODEL_REPLACEMENTS,id);}
function modelAsset(id,owner=id){
  const [asset,angle]=MODEL_REPLACEMENTS[id];
  if(!furniture.has(asset)){
    const info={scene:null,ids:new Set([owner])};
    furniture.set(asset,info);
    gltfLoader??=import('./vendor/addons/loaders/GLTFLoader.js').then(({GLTFLoader})=>new GLTFLoader());
    track(gltfLoader.then(loader=>loader.loadAsync(new URL('models/'+asset+'/'+asset+'.gltf.json',assetRoot).href)).then(gltf=>{
      info.scene=gltf.scene;
      for(const changed of info.ids)visualChanged(changed);
    }).catch(()=>{}));
  }
  const info=furniture.get(asset);
  info.ids.add(owner);
  return {scene:info.scene,angle};
}
const tintMaps=new WeakMap();
function tintMap(source){
  if(!source?.image)return null;
  if(!tintMaps.has(source)){
    const image=source.image;
    const canvas=document.createElement('canvas');
    canvas.width=image.width;canvas.height=image.height;
    const context=canvas.getContext('2d');
    context.filter='grayscale(1)';
    context.drawImage(image,0,0);
    context.filter='none';
    context.globalAlpha=.57;
    context.fillStyle='#fff';
    context.fillRect(0,0,canvas.width,canvas.height);
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    texture.flipY=source.flipY;
    texture.wrapS=source.wrapS;texture.wrapT=source.wrapT;
    texture.repeat.copy(source.repeat);
    texture.offset.copy(source.offset);
    texture.channel=source.channel;
    tintMaps.set(source,texture);
  }
  return tintMaps.get(source);
}
export function detailedModel(item, paint, finish, owner=item.id){
  if(typeof document==='undefined'||!hasModel(item.id))return null;
  const {scene,angle}=modelAsset(item.id,owner);
  if(!scene)return null;
  const group=new T.Group(),orientation=new T.Group(),model=scene.clone(true);
  orientation.add(model);
  orientation.rotation.y=angle;
  orientation.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(orientation);
  const center=bounds.getCenter(new T.Vector3()),dimensions=bounds.getSize(new T.Vector3());
  const fit=new T.Group();
  fit.add(orientation);
  orientation.position.set(-center.x,-bounds.min.y,-center.z);
  fit.scale.set(item.w/dimensions.x,item.h/dimensions.y,item.d/dimensions.z);
  group.add(fit);
  model.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const old=mesh.material;
    const keepsCutout=old.alphaTest>0;
    const original=finish==='original'||keepsCutout;
    const material=original?old.clone():new T.MeshPhysicalMaterial({
      vertexColors:old.vertexColors,side:old.side,color:paint,
    });
    mesh.material=material;
    mesh.castShadow=original||!isGlazing(finish);mesh.receiveShadow=true;
    if(original&&paint!==item.color){
      material.color.set(paint).multiplyScalar(1.24);
      if(!keepsCutout)material.map=tintMap(old.map);
    }
    if(!original){
      const {physical,...properties}=scannedFurnitureFinish(finish)??objectSurface(finish);
      material.setValues(properties);
    }
    if(material.transparent&&material.alphaTest>0){
      material.transparent=false;
      material.side=T.DoubleSide;
    }
    mesh.userData.privateMaterial=true;
  });
  group.userData.photographicModel=true;
  return group;
}

let studio;
export function studioEnvironment(scene){
  studio??=track(import('./vendor/addons/loaders/RGBELoader.js').then(({RGBELoader})=>
    new RGBELoader().loadAsync(new URL('studio_small_03.hdr.wasm',assetRoot).href)));
  return studio.then(texture=>{
    texture.mapping=T.EquirectangularReflectionMapping;
    scene.environment=texture;
    scene.environmentRotation.y=.70;
    visualChanged();
  }).catch(()=>{});
}

let contact;
export function groundedObject(group,item){
  if(item.mount==='wall'||item.h<.1)return;
  if(!contact){
    const canvas=document.createElement('canvas');
    canvas.width=128;canvas.height=128;
    const ctx=canvas.getContext('2d');
    const ramp=ctx.createRadialGradient(64,64,14,64,64,64);
    ramp.addColorStop(0,'#251b148b');ramp.addColorStop(.43,'#251b1458');ramp.addColorStop(1,'#251b1400');
    ctx.fillStyle=ramp;ctx.fillRect(0,0,128,128);
    contact={
      geometry:new T.PlaneGeometry(1,1),
      material:new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,opacity:.65}),
    };
  }
  const stamp=(x,z,w,d)=>{
    const shadow=new T.Mesh(contact.geometry,contact.material);
    shadow.rotation.x=-Math.PI/2;
    shadow.position.set(x,.019,z);
    shadow.scale.set(w,d,1);
    shadow.raycast=()=>{};
    group.add(shadow);
  };
  if(item.id==='bent'){
    for(const x of [-1,1])for(const z of [-1,1])stamp(x*item.w*.407,z*item.d*.38,.162,.162);
  }else if(item.id==='round'||item.id==='bistro'){
    stamp(0,0,item.w*.84,item.d*.84);
  }else{
    stamp(0,0,item.w*1.38,item.d*1.43);
  }
}
