import * as T from './vendor/three.module.min.js';

// UV coordinates on modeled pieces are in metres. Each profile has its own
// physical repeat rate, gloss range and micro-surface geometry.
const profiles={
  wood:{repeat:[1.20,1.65], color:.84,contrast:.24,rough:.68,variation:.19,bump:.44,spec:.34},
  satinOak:{repeat:[1.25,1.80], color:.85,contrast:.21,rough:.68,variation:.18,bump:.39,coat:.06,spec:.28},
  brushed:{repeat:[2.8,3.4],color:.94,contrast:.13,rough:.39,variation:.24,bump:.23,metal:.74,anisotropy:.48},
  metal:{repeat:[2.0,2.9],color:.82,contrast:.16,rough:.47,variation:.23,bump:.33,metal:.74,anisotropy:.30},
  fabric:{repeat:[5.2,5.2],color:.86,contrast:.31,rough:.84,variation:.15,bump:.73,sheen:.32},
  leather:{repeat:[4.4,4.4],color:.89,contrast:.19,rough:.59,variation:.22,bump:.45,coat:.20},
  wicker:{repeat:[3.2,3.2],color:.84,contrast:.36,rough:.74,variation:.16,bump:.90},
  paper:{repeat:[3.4,3.4],color:.93,contrast:.16,rough:.88,variation:.10,bump:.20},
  stone:{repeat:[1.18,1.18],color:.88,contrast:.29,rough:.42,variation:.17,bump:.30,coat:.12},
  ceramic:{repeat:[3.8,3.8],color:.94,contrast:.12,rough:.30,variation:.20,bump:.19,coat:.75},
  foliage:{repeat:[1.15,1.15],color:.88,contrast:.32,rough:.66,variation:.20,bump:.13},
  matte:{repeat:[4,4],color:.92,contrast:.08,rough:.88,variation:.18,bump:.20},
  original:{repeat:[3.3,3.3],color:.94,contrast:.10,rough:.73,variation:.16,bump:.20},
};
const bits=new Map();
const clamp=(value)=>Math.max(0,Math.min(1,value));
const tau=Math.PI*2;
const mix=(a,b,x)=>a+(b-a)*x;
function hash(x,y){
  let n=Math.imul(x,374761393)+Math.imul(y,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967295;
}
function noise(u,v,a,b){
  const x=u*a,y=v*b,i=Math.floor(x),j=Math.floor(y);
  const wrap=(k,p)=>(k%p+p)%p;
  const smooth=k=>k*k*(3-2*k);
  const U=smooth(x-i),V=smooth(y-j);
  return mix(mix(hash(wrap(i,a),wrap(j,b)),hash(wrap(i+1,a),wrap(j,b)),U),
    mix(hash(wrap(i,a),wrap(j+1,b)),hash(wrap(i+1,a),wrap(j+1,b)),U),V);
}
function relief(f,u,v){
  const fine=noise(u,v,107,103);
  const medium=noise(u,v,17,19);
  if(f==='wood'||f==='satinOak'){
    // Grain runs along U; the changing split between earlywood and latewood
    // keeps the figure from looking like straight, identical stripes.
    const fig=noise(u,v,4,7);
    const bend=noise(u,v,3,7)*.095+Math.sin(tau*u)*.022;
    const growth=noise(u,v+bend,4,39);
    const pores=noise(u,v+bend,11,107);
    return growth*.37+fig*.36+pores*.20+fine*.07;
  }
  if(f==='brushed'||f==='metal'){
    return noise(u,v,5,86)*.57+noise(u,v,4,139)*.28+medium*.12+fine*.03;
  }
  if(f==='fabric'||f==='wicker'){
    const scale=f==='wicker'?15:26;
    const cell=Math.floor(u*scale)+Math.floor(v*scale);
    const wave=.5+.5*Math.cos(tau*(cell%2===0?u:v)*scale);
    const warp=.5+.5*Math.cos(tau*u*scale),weft=.5+.5*Math.cos(tau*v*scale);
    return .40*wave+.22*warp+.22*weft+.16*fine;
  }
  if(f==='stone'){
    const vein=.5+.5*Math.sin(tau*(3*u+2*v)+noise(u,v,4,4)*7);
    return .42*Math.pow(vein,5)+.34*medium+.24*fine;
  }
  if(f==='leather')return noise(u,v,42,41)*.56+Math.abs(fine-.5)*.25+medium*.19;
  if(f==='foliage')return .45*noise(u,v,3,18)+.35*medium+.20*fine;
  if(f==='paper')return .39*noise(u,v,17,63)+.61*fine;
  return .47*medium+.53*fine;
}
function textures(f,profile){
  if(bits.has(f))return bits.get(f);
  const size=256;
  const field=new Float32Array(size*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)field[y*size+x]=relief(f,x/size,y/size);
  const diffuse=new Uint8Array(size*size*4),normal=new Uint8Array(diffuse.length),rough=new Uint8Array(diffuse.length);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,offset=i*4,v=field[i];
    const X=(field[y*size+((x+1)%size)]-field[y*size+((x+size-1)%size)])*profile.bump;
    const Y=(field[((y+1)%size)*size+x]-field[((y+size-1)%size)*size+x])*profile.bump;
    const inv=1/Math.hypot(X,Y,1), color=clamp(profile.color+(v-.47)*profile.contrast);
    const r=clamp(.85+(v-.48)*profile.variation);
    diffuse[offset]=diffuse[offset+1]=diffuse[offset+2]=Math.round(color*255);
    normal[offset]=Math.round((.5-X*inv*.5)*255);normal[offset+1]=Math.round((.5-Y*inv*.5)*255);
    normal[offset+2]=Math.round((.5+inv*.5)*255);
    rough[offset]=rough[offset+1]=rough[offset+2]=Math.round(r*255);
    diffuse[offset+3]=normal[offset+3]=rough[offset+3]=255;
  }
  const create=(pixels,color)=>{
    const texture=new T.DataTexture(pixels,size,size);
    if(color)texture.colorSpace=T.SRGBColorSpace;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.repeat.set(...profile.repeat);
    texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;
    texture.generateMipmaps=true;texture.anisotropy=8;texture.needsUpdate=true;
    return texture;
  };
  const result={map:create(diffuse,true),normalMap:create(normal,false),roughnessMap:create(rough,false)};
  bits.set(f,result);
  return result;
}

export const isGlazing=finish=>['glass','windowGlass','caseGlass','mirrorGlass','ovalMirrorGlass'].includes(finish);
export function objectSurface(finish){
  if(finish==='windowGlass'||finish==='glass'){
    // Thin glass for windows and small containers. Fresnel comes from the
    // physical coat; transparent panes don't darken the picture like green plastic.
    return {physical:true,transparent:true,opacity:finish==='windowGlass'?.12:.24,
      depthWrite:false,roughness:.077,metalness:.06,ior:1.49,clearcoat:1,clearcoatRoughness:.08};
  }
  if(finish==='caseGlass'){
    return {physical:true,transmission:.97,thickness:.006,roughness:.025,ior:1.49,
      attenuationColor:new T.Color('#d7f2e8'),attenuationDistance:.58};
  }
  if(finish==='mirrorGlass'){
    return {physical:true,metalness:1,roughness:.092,clearcoat:.70,clearcoatRoughness:.065};
  }
  if(finish==='ovalMirrorGlass'){
    return {physical:true,metalness:.81,roughness:.12,clearcoat:.76,clearcoatRoughness:.06,
      emissive:'#96aaa4',emissiveIntensity:.10};
  }
  if(finish==='opalGlass'){
    return {physical:true,roughness:.38,ior:1.47,clearcoat:.5,clearcoatRoughness:.26,
      emissive:'#eed0a2',emissiveIntensity:.14};
  }
  if(finish==='polishedSteel'){
    return {physical:true,metalness:.94,roughness:.21,clearcoat:.38,clearcoatRoughness:.18};
  }
  if(finish==='bulb')return {roughness:.48};
  const id=Object.hasOwn(profiles,finish)?finish:'original',p=profiles[id];
  const physical=Boolean(p.coat||p.sheen||p.anisotropy||p.spec);
  return {...textures(id,p),roughness:p.rough,metalness:p.metal??0,physical,
    ...(id==='foliage'?{side:T.DoubleSide}:{}),
    ...(p.spec?{specularIntensity:p.spec}:{}),
    ...(p.coat?{clearcoat:p.coat,clearcoatRoughness:p.rough*.69}:{}),
    ...(p.anisotropy?{anisotropy:p.anisotropy,anisotropyRotation:.04}:{}),
    ...(p.sheen?{sheen:p.sheen,sheenRoughness:.81,sheenColor:new T.Color('#bbaa94')}:{}),
  };
}

export function boxMetres(geometry,w,h,d,normalized=true){
  const {position,normal,uv}=geometry.attributes;
  for(let i=0;i<uv.count;i++){
    const x=position.getX(i)*(normalized?w:1), y=position.getY(i)*(normalized?h:1),z=position.getZ(i)*(normalized?d:1);
    const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i)),nz=Math.abs(normal.getZ(i));
    if(ny>=nx&&ny>=nz)uv.setXY(i,x,z);
    else if(nx>=nz)uv.setXY(i,y,z);
    else uv.setXY(i,y,x);
  }
  return geometry;
}

export function cylinderMetres(geometry,r,h){
  const {position,normal,uv}=geometry.attributes;
  for(let i=0;i<uv.count;i++){
    if(Math.abs(normal.getY(i))>.94)uv.setXY(i,position.getX(i)*r,position.getZ(i)*r);
    else uv.setXY(i,position.getY(i)*h,uv.getX(i)*tau*r);
  }
  return geometry;
}
