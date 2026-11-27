import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {buildCafeDecor} from './cafe-decor.mjs';
import {CAFE_DECOR} from './catalog.mjs';
import {cafeFixture,cafeBookcase} from './cafe-fixtures.mjs';
import {serviceModelBuilders} from './cafe-service.mjs';
import {commercialSink} from './cafe-sink.mjs';
import {detailedModel,scannedFurnitureFinish} from './realism.mjs';
import {ceramicSet,botanical,foliageGeometry} from './cafe-object-details.mjs';
import {objectSurface,isGlazing,boxMetres,cylinderMetres} from './object-surfaces.mjs';

const geometry = new Map();
const materials = new Map();
const wood = '#77573e';
const woodDark = '#584435';
const ivory = '#e4d6bc';
const steel = '#8e9288';
const green = '#626d44';
const terra = '#a56950';
const black = '#45453d';
const colors = [terra, ivory, green, '#b8975b', '#7a836c', '#958377'];

function geom(key, factory) {
  if (!geometry.has(key)) geometry.set(key, factory());
  return geometry.get(key);
}
export function mat(color, finish = 'original') {
  const key = color + '|' + finish;
  if (!materials.has(key)) {
    const {physical,...properties}=scannedFurnitureFinish(finish)??objectSurface(finish);
    const options={color,...properties};
    if(finish==='bulb')Object.assign(options,{emissive:color,emissiveIntensity:.48});
    const Material=physical?T.MeshPhysicalMaterial:T.MeshStandardMaterial;
    materials.set(key,new Material(options));
    if (materials.size > 240) {
      const oldest = materials.keys().next().value;
      materials.delete(oldest);
    }
  }
  return materials.get(key);
}
function part(group, shape, key, factory, scale, pos, color, finish, rot) {
  const mesh = new T.Mesh(geom(shape+key,factory), mat(color,finish));
  mesh.scale.set(...scale);
  mesh.position.set(...pos);
  if (rot) mesh.rotation.set(...rot);
  mesh.castShadow=!isGlazing(finish);
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
export const box = (g,w,h,d,x,y,z,c,f,rot) =>
  part(g,'box',w+':'+h+':'+d,()=>boxMetres(new T.BoxGeometry(1,1,1),w,h,d),[w,h,d],[x,y,z],c,f,rot);
export const cyl = (g,r,h,x,y,z,c,f,base=1,segments=24,rot) =>
  part(g,'cyl',base+':'+segments+':'+r.toFixed(4)+':'+h.toFixed(4),
    ()=>cylinderMetres(new T.CylinderGeometry(1,base,1,segments),r,h),[r,h,r],[x,y,z],c,f,rot);
export const ell = (g,w,h,d,x,y,z,c,f,rot) =>
  part(g,'ell','',()=>new T.SphereGeometry(1,20,13),[w,h,d],[x,y,z],c,f,rot);
export const ring = (g,r,x,y,z,c,f,rot,tube=.065) =>
  part(g,'ring',tube,()=>new T.TorusGeometry(1,tube,10,36),[r,r,r],[x,y,z],c,f,rot);
export function rod(g,a,b,r,c,f='original') {
  const start = new T.Vector3(...a), end = new T.Vector3(...b);
  const mid = start.clone().lerp(end,.5);
  const piece = cyl(g,r,start.distanceTo(end),mid.x,mid.y,mid.z,c,f,1,16);
  piece.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize());
  return piece;
}
function bevelGeometry(w,h,d,r){
  const geo=boxMetres(new T.BoxGeometry(1,1,1,4,4,4),w,h,d);
  const pts=geo.attributes.position,normals=geo.attributes.normal;
  const size=new T.Vector3(w/2,h/2,d/2);
  const from=new T.Vector3(),corner=new T.Vector3(),normal=new T.Vector3();
  const axis=(p,s)=>Math.abs(p)===.25?Math.sign(p)*(s-r):p*s*2;
  for(let i=0;i<pts.count;i++){
    from.set(axis(pts.getX(i),size.x),axis(pts.getY(i),size.y),axis(pts.getZ(i),size.z));
    corner.set(
      T.MathUtils.clamp(from.x,-size.x+r,size.x-r),
      T.MathUtils.clamp(from.y,-size.y+r,size.y-r),
      T.MathUtils.clamp(from.z,-size.z+r,size.z-r));
    normal.copy(from).sub(corner).normalize();
    from.copy(corner).addScaledVector(normal,r);
    pts.setXYZ(i,from.x,from.y,from.z);
    normals.setXYZ(i,normal.x,normal.y,normal.z);
  }
  return geo;
}
function finishedBox(group,w,h,d,x,y,z,color,finish,rotation){
  const radius=Math.min(w/5,h/5,d/5,finish==='fabric'||finish==='leather'?.035:.018);
  if(radius<.006||isGlazing(finish))return box(group,w,h,d,x,y,z,color,finish,rotation);
  const dims=[w,h,d,radius].map(value=>value.toFixed(5)).join(':');
  return part(group,'beveledBox',dims,()=>bevelGeometry(w,h,d,radius),[1,1,1],[x,y,z],color,finish,rotation);
}
function bentwoodChair(group,item,paint,finish,b,cy,line,tor){
  const {w,d,h}=item,y=.446;
  const oak=finish==='original'?'satinOak':finish;
  const tube=(name,points,r)=>{
    const geometry=geom('bentwood-'+name+'-'+w+'-'+h+'-'+d,()=>{
      const curve=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
      const tube=new T.TubeGeometry(curve,48,r,12,false);
      const uv=tube.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*curve.getLength(),uv.getY(i)*Math.PI*2*r);
      return tube;
    });
    const mesh=new T.Mesh(geometry,mat(paint,oak));
    mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  };
  const arc=[];
  for(let i=0;i<=14;i++){
    const angle=i*Math.PI/14;
    arc.push([w*.405*Math.cos(angle),h*.65+h*.312*Math.sin(angle),-d*.402-.02*Math.sin(angle)]);
  }
  tube('outer-back',[[w*.35,y,-d*.30],...arc,[-w*.35,y,-d*.30]],.022);
  const inset=[];
  for(let i=0;i<=12;i++){
    const angle=i*Math.PI/12;
    inset.push([w*.251*Math.cos(angle),h*.62+h*.222*Math.sin(angle),-d*.399-.016*Math.sin(angle)]);
  }
  tube('inner-back',[[w*.21,y+.006,-d*.30],...inset,[-w*.21,y+.006,-d*.30]],.014);
  cy(w*.477,.041,0,y,0,paint,oak);
  const seat=cy(w*.424,.012,0,y+.022,0,'#9b6e45',oak);
  seat.scale.z*=.98;
  tor(w*.384,0,.211,0,paint,oak,[Math.PI/2,0,0],.066);
  for(const x of [-1,1])for(const z of [-1,1]){
    line([x*w*.407,.022,z*d*.38],[x*w*.340,y-.016,z*d*.35],.020,paint,oak);
    cy(.015,.011,x*w*.407,.010,z*d*.38,'#776451','matte');
  }
  for(const x of [-1,1])b(.012,.035,.073,x*w*.38,y-.046,-d*.28,paint,oak);
}

const defaultFinishes={
  workSink:'brushed',counterSteel:'brushed',shelfSteel:'metal',bin:'brushed',
  chairBench:'fabric',chairSling:'fabric',chairArm:'leather',chairStack:'matte',
  rug:'fabric',rugOval:'fabric',rugStripe:'fabric',floorLamp:'metal',sconce:'metal',
  basket:'wicker',umbrella:'brushed',vase:'ceramic',cups:'ceramic',teaSet:'ceramic',
  frameArt:'satinOak',framePair:'satinOak',mirror:'satinOak',clock:'satinOak',
  aFrame:'wood',partition:'wood',coat:'wood',bookPile:'paper',boxes:'paper',
  displayScreen:'matte',board:'matte',grinder:'matte',foodCase:'satinOak',sacks:'fabric',
};
function nativeFinish({kind,category}){
  if(kind.startsWith('plant'))return 'foliage';
  return defaultFinishes[kind]??(['table','chair','counter','shelf','prop'].includes(category)?'satinOak':'original');
}
function batchFixture(group){
  group.updateMatrixWorld(true);
  const byMaterial=new Map();
  group.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material.transparent||mesh.material.transmission>0)return;
    if(!byMaterial.has(mesh.material))byMaterial.set(mesh.material,[]);
    byMaterial.get(mesh.material).push(mesh);
  });
  for(const [material,meshes] of byMaterial){
    if(meshes.length<2)continue;
    const parts=meshes.map(mesh=>mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));
    const geometry=mergeGeometries(parts);
    parts.forEach(part=>part.dispose());
    if(!geometry)continue;
    for(const mesh of meshes){
      mesh.removeFromParent();
      if(mesh.userData.privateGeometry)mesh.geometry.dispose();
    }
    const batch=new T.Mesh(geometry,material);
    batch.userData.privateGeometry=true;
    batch.castShadow=batch.receiveShadow=true;
    group.add(batch);
  }
}
const serviceLabels=new Map(),screenMaterials=new WeakMap();
function serviceLabel(text){
  if(serviceLabels.has(text))return serviceLabels.get(text);
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=116;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#363c32';ctx.fillRect(0,0,384,116);
  ctx.fillStyle='#f1e7d5';ctx.font='700 73px "Store Hangul", sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,192,58,315);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshStandardMaterial({map,roughness:.85});
  serviceLabels.set(text,material);
  return material;
}
let menuMaterial;
function cafeMenu(){
  if(menuMaterial)return menuMaterial;
  const canvas=document.createElement('canvas');
  canvas.width=1536;canvas.height=432;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#252e29';ctx.fillRect(0,0,1536,432);
  ctx.textBaseline='middle';
  const columns=[
    ['커피','아메리카노','카페라테'],
    ['논커피','말차 라테','딸기 스무디'],
    ['디저트','버터 쿠키','베리 타르트'],
  ];
  for(const [column,[heading,...rows]] of columns.entries()){
    const x=52+column*505;
    ctx.fillStyle='#f2cf98';ctx.font='700 58.5px "Store Hangul", sans-serif';
    ctx.fillText(heading,x,82);
    ctx.fillRect(x,145,427,4);
    ctx.fillStyle='#fffaf0';ctx.font='700 55.5px "Store Hangul", sans-serif';
    rows.forEach((text,i)=>ctx.fillText(text,x,227+i*116,448));
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=8;
  menuMaterial=new T.MeshStandardMaterial({map,roughness:.85,emissive:'#ffffff',emissiveMap:map,emissiveIntensity:.32});
  return menuMaterial;
}

function hash(value) {
  let n=0;
  for(const ch of value) n=(n*31+ch.charCodeAt(0))>>>0;
  return n;
}
export function makeObject(item, paint=item.color, finish='original') {
  const detailed=detailedModel(item,paint,finish);
  if(detailed)return detailed;
  const g = new T.Group();
  const {kind,w,d,h,id} = item;
  const mainFinish=finish==='original'?nativeFinish(item):finish;
  const resolved=f=>f==='original'?mainFinish:f;
  const s = hash(id);
  const b = (w,h,d,x,y,z,c=paint,f=mainFinish,rot) => finishedBox(g,w,h,d,x,y,z,c,resolved(f),rot);
  const cy = (r,h,x,y,z,c=paint,f=mainFinish,base=1,rot) => cyl(g,r,h,x,y,z,c,resolved(f),base,32,rot);
  const e = (w,h,d,x,y,z,c=paint,f=mainFinish,rot) => ell(g,w,h,d,x,y,z,c,resolved(f),rot);
  const line = (a,b,r,c=paint,f=mainFinish) => rod(g,a,b,r,c,resolved(f));
  const tor = (r,x,y,z,c=paint,f=mainFinish,rot,tube) => ring(g,r,x,y,z,c,resolved(f),rot,tube);
  const feet = (height, spread=.37, color=woodDark, r=.028) => {
    for (const x of [-1,1]) for (const z of [-1,1]) {
      line([x*w*spread,.02,z*d*spread],[x*w*.35,height,z*d*.34],r,color);
    }
  };
  const glass = (w,h,d,x,y,z) => b(w,h,d,x,y,z,'#e0eee9','caseGlass');
  const pills = (count,y,z,size=.09) => {
    for(let i=0;i<count;i++) e(size, size*.7,size*.68, (i-(count-1)/2)*w/(count+1),y,z,colors[(i+s)%colors.length]);
  };
  const bottle = (x,z,btm,H,rad,col) => {
    cy(rad,H*.7,x,btm+H*.35,z,col,finish==='original'?'ceramic':finish,.95);
    cy(rad*.43,H*.24,x,btm+H*.78,z,col,'ceramic',1.18);
    cy(rad*.48,H*.075,x,btm+H*.94,z,woodDark);
    cy(rad*1.008,H*.22,x,btm+H*.4,z,ivory);
  };

  const stageModel=(asset,x,y,z,w,d,h,yaw=0)=>{
    const model=detailedModel({id:asset,w,d,h,color:''},'','original',id);
    if(!model)return false;
    model.position.set(x,y,z);model.rotation.y=yaw;
    g.add(model);return true;
  };
  const panel=(image,w,h,x,y,z,rotation)=>{
    if(!screenMaterials.has(image)){
      const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace;
      screenMaterials.set(image,new T.MeshStandardMaterial({map,emissiveMap:map,
        emissive:'#ffffff',emissiveIntensity:.36,roughness:.31}));
    }
    const face=new T.Mesh(geom('service-label',()=>new T.PlaneGeometry(1,1)),screenMaterials.get(image));
    face.scale.set(w,h,1);face.position.set(x,y,z);face.rotation.set(...rotation);g.add(face);
  };
  if(CAFE_DECOR.has(id)){
    buildCafeDecor({g,b,cy,e,line,tor,mat},item,paint,finish);
    batchFixture(g);
  }else if(Object.hasOwn(serviceModelBuilders,kind)){
    const label=(text,w,h,x,y,z)=>{
      const face=new T.Mesh(geom('service-label',()=>new T.PlaneGeometry(1,1)),serviceLabel(text));
      face.scale.set(w,h,1);face.position.set(x,y,z);g.add(face);
    };
    serviceModelBuilders[kind]({b,cy,e,tor,label,panel},item,paint);
    batchFixture(g);
  } else if(['cafeEspresso','cafeBar','cafeDisplay','cafeOrder'].includes(kind)){
    cafeFixture(kind,{b,cy,e,line,tor,stageModel,panel},item,paint,(x,y,z)=>{
      const machine=makeObject({...item,kind:'cafeEspresso'},'#e2d5bf','original');
      machine.position.set(x,y,z);machine.rotation.y=Math.PI;
      g.add(machine);
    },finish);
    batchFixture(g);
  } else if(kind==='coffeeBackbar'){
    b(w,.88,d,0,.46,0,paint,'wood');
    b(w+.02,.052,d+.02,0,.904,0,'#c7b9a4','wood');
    b(w,.066,d*.95,0,.06,0,'#4b3a30','wood');
    b(w*.96,.74,.041,0,1.289,-d*.44,'#c3b59d','wood');
    for(const side of [-1,1])b(.049,.74,d*.86,side*w*.48,1.289,0,paint,'wood');
    for(const level of [.97,1.29,1.65])b(w,.049,d*.89,0,level,0,paint,'wood');
    b(.043,.71,d*.84,w*.14,1.29,0,paint,'wood');
    for(let i=0;i<4;i++){
      const x=(i-1.5)*w*.227;
      b(w*.211,.69,.035,x,.472,d*.493,paint,'wood');
      b(.107,.019,.028,x+.066,.75,d*.522,'#706057','metal');
    }
    for(let i=0;i<9;i++){
      const x=(i-4)*w*.095-.037, y=1.36, z=.067;
      const shade=['#d5cbb3','#c1b1a0','#e2dac7'][i%3];
      cy(.061,.097,x,y,z,shade,'ceramic',.89);
      tor(.027,x+.056,y-.004,z,shade,'ceramic',undefined,.17);
    }
    for(let i=0;i<7;i++)bottle((i-3)*w*.132,-.016,1.006,.17+i%3*.022,.038,['#846652','#687253','#838176'][i%3]);
    for(let i=0;i<5;i++){
      const x=(i-2)*w*.137;
      b(.117,.17,.091,x,1.413,-.063,['#d8c394','#b59470','#a89267'][i%3],'matte');
      b(.067,.034,.008,x,1.425,-.016,'#e5d8ad');
    }
  } else if(kind==='workSink'){
    const pipe=(points,r,c,f)=>{
      const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      const tube=new T.Mesh(new T.TubeGeometry(curve,32,r,12,false),mat(c,f));
      tube.castShadow=tube.receiveShadow=true;tube.userData.privateGeometry=true;
      g.add(tube);
    };
    const mesh=(key,factory,color,finish)=>{
      const panel=new T.Mesh(geom(key+'-'+w+'-'+d,factory),mat(color,finish));
      panel.castShadow=panel.receiveShadow=true;
      g.add(panel);
    };
    commercialSink({b,cy,line,pipe,mesh},item,paint,finish);
    batchFixture(g);
  } else if(kind==='cafeBookcase'){
    cafeBookcase({b},item,paint);
    batchFixture(g);
  } else if (kind==='diagnostics'){
    b(w,.13,d*.83,0,.083,0,paint,mainFinish==='original'?'matte':mainFinish);
    b(w*.20,1.31,d*.19,-w*.31,.76,-d*.24,paint);
    b(w*.47,.16,d*.53,w*.12,.72,d*.20,paint);
    b(w*.43,.047,d*.50,w*.12,.819,d*.20,'#7c9e94','fabric');
    b(w*.22,1.42,.19,w*.25,.86,-d*.29,steel,'brushed');
    e(w*.31,.60,.16,w*.08,1.16,-d*.25,paint);
    tor(.41,w*.08,1.16,-d*.087,'#7b9991',finish,undefined,.29);
    tor(.33,w*.08,1.16,-d*.058,'#e5e3d8',finish,undefined,.13);
    b(.39,.24,.07,-w*.32,1.53,-d*.13,black);
    b(.35,.19,.026,-w*.32,1.53,-d*.096,'#577871');
    for(let i=0;i<3;i++)b(.14+i*.029,.013,.009,-w*.32,1.49+i*.036,-d*.076,ivory);
  } else if(kind==='chairBent'){
    bentwoodChair(g,item,paint,finish,b,cy,line,tor);
    batchFixture(g);
  } else if (kind.startsWith('table')) {
    if (kind === 'tableRound' || kind === 'tableBistro') {
      const base=kind==='tableRound'?.34:.32;
      const topFinish=finish==='original'?'satinOak':finish;
      cy(w*.498,.039,0,h-.020,0,paint,topFinish,.992);
      cy(w*.489,.012,0,h-.045,0,paint,topFinish,.96);
      cy(.078,.041,0,h-.064,0,'#615548','brushed');
      cy(.042,h-.10,0,(h-.10)/2+.035,0,'#4b4440','brushed',1.10);
      cy(w*base,.034,0,.022,0,'#4b4440','matte',1.03);
      if(kind==='tableRound')stageModel('tablePlantScan',w*.12,h+.002,-.054,.135,.13,.155,.5);
    } else {
      b(w,.075,d,0,h-.038,0);
      if (kind === 'tableTrestle' || kind === 'tableFold') {
        for(const a of [-1,1]) {
          line([a*w*.37,.025,-d*.38],[a*w*.37,h-.06,d*.36],.035,woodDark);
          line([a*w*.37,.025,d*.38],[a*w*.37,h-.06,-d*.36],.035,woodDark);
        }
        if(kind === 'tableTrestle') b(w*.75,.065,.055,0,h*.44,0);
      } else {
        feet(h-.06,.4,kind==='tableIndustrial' ? black : woodDark,kind==='tableLow' ? .04 : .03);
        if (kind !== 'tableLow') b(w*.92,.095,d*.86,0,h-.12,0,kind==='tableIndustrial' ? black : paint);
        if (kind === 'tableLong') b(w*.79,.09,.07,0,h*.38,0,woodDark);
      }
    }
  } else if (kind.startsWith('chair')) {
    const y = h * (kind === 'chairStool' ? .91 : kind === 'chairBar' ? .74 : .49);
    if (kind === 'chairStool' || kind === 'chairBar') cy(w*.47,.065,0,y,0);
    else b(w*.96,.08,d*.85,0,y,0);
    feet(y,.43,kind==='chairStack' ? black : woodDark,.023);
    if (kind === 'chairBar') {
      tor(w*.4,0,y*.46,0,woodDark,'metal',[Math.PI/2,0,0],.08);
      b(w*.85,.13,.07,0,h-.07,-d*.38);
    } else if (kind === 'chairSpindle') {
      for(let i=-2;i<=2;i++) line([w*i*.17,y,-d*.37],[w*i*.22,h-.05,-d*.46],.016);
      b(w,.055,.046,0,h-.028,-d*.45);
    } else if (kind !== 'chairStool') {
      b(w*.92,kind==='chairStack'? .16 : h*.32,.09,0,h*.79,-d*.39,paint,
        finish==='original' && kind!=='chairStack'?'fabric':finish,[-.13,0,0]);
      for (const a of [-1,1]) {
        line([a*w*.38,y,-d*.37],[a*w*.38,h*.84,-d*.45],.026,woodDark);
        if(kind==='chairArm' || kind==='chairSling') {
          b(.09,.065,d*.72,a*w*.45,y+.2,0,kind==='chairArm'?paint:wood);
          line([a*w*.42,y,d*.32],[a*w*.45,y+.2,d*.31],.027,woodDark);
        }
      }
    }
  } else if (kind.startsWith('counter')) {
    const glassCase = kind === 'counterGlass', work = kind === 'counterSteel';
    const top = glassCase ? h*.66 : h;
    if (work) {
      feet(h-.08,.42,steel,.039);
      b(w*.9,.06,d*.87,0,h*.34,0,paint,'brushed');
      b(w,.077,d,0,h-.04,0,paint,'brushed');
    } else {
      b(w*.94,top-.13,d*.88,0,(top-.13)/2+.048,0);
      if (kind === 'counterRound') {
        for(const a of [-1,1]) {
          const end = cy(d*.43,top-.14,a*w*.38,(top-.14)/2+.045,0);
          end.scale.x *= .55;
        }
      }
      b(w,.08,d,0,top-.04,0,kind==='counterSlats'? '#c4a179':ivory,
        finish==='original'?(kind==='counterSlats'?'satinOak':'stone'):finish);
      b(w*.94,.085,d*.87,0,.059,0,woodDark);
      const panels = kind === 'counterSlats' ? 17 : 3;
      for(let i=0;i<panels;i++){
        const x=(i+.5)*w/panels-w/2;
        b(w/panels*.42,top*.77,.023,x,top*.49,d*.454,kind==='counterSlats'?paint:wood);
      }
      if(kind==='counterRegister') {
        b(.37,.055,.24,w*.25,h+.03,0,black);
        b(.37,.18,.045,w*.25,h+.14,-.02,black,'matte',[-.25,0,0]);
      }
      if(kind==='counterIsland') b(w*.42,.08,d*.96,0,h*.58,.05,ivory);
      if(glassCase){
        glass(w*.92,h-top,d*.83,0,(h+top)/2,0);
        b(w*.95,.034,d*.86,0,h-.017,0,wood);
        for(const a of [-1,1]) for(const z of [-1,1]) b(.03,h-top,.03,a*w*.45,(h+top)/2,z*d*.4,wood);
        pills(5,top+.06,.04,.08);
      }
    }
  } else if (kind.startsWith('shelf') || kind === 'productRack' || kind === 'bottleRack') {
    const steps=kind==='shelfConsole'?2:kind==='shelfCube'?3:4;
    const wall=kind==='shelfPeg';
    if (wall || kind==='shelfCabinet' || kind==='productRack') b(w,h,.052,0,h/2,-d*.39);
    for(let i=0;i<steps;i++) {
      const y=h*(.12+i*.79/(steps-1));
      b(w,.052,d*(kind==='shelfLadder'?1-i*.12:1),0,y,0);
      if(kind==='productRack' || kind==='bottleRack'){
        for(let j=0;j<5;j++) {
          const x=(j-2)*w*.164;
          if(kind==='bottleRack') bottle(x,0,y+.026,h*.17+(j%2)*.02,w*.053,colors[(j+i+s)%colors.length]);
          else b(w*.106,h*.11,d*.45,x,y+h*.07,.053,colors[(j+i+s)%colors.length]);
        }
      }
    }
    for(const a of [-1,1]){
      if(kind==='shelfLadder') line([a*w*.45,.025,d*.49],[a*w*.45,h,-d*.3],.033);
      else if(!wall) b(.052,h,d*.93,a*w*.47,h/2,0,kind==='shelfSteel'?black:paint);
    }
    if(kind==='shelfCube') b(.048,h*.89,d,0,h*.47,0);
    if(wall) for(let i=0;i<35;i++) cy(.011,.009,(i%7-3)*w*.122,h*(.15+Math.floor(i/7)*.16),-d*.25,woodDark,'matte',1,[Math.PI/2,0,0]);
  } else if(kind.startsWith('plant')){
    const leaf=(base,direction,length,width,curl,color)=>{
      const geometry=geom('leaf-'+[length,width,curl].map(value=>value.toFixed(4)).join(':'),()=>foliageGeometry(length,width,curl));
      const mesh=new T.Mesh(geometry,mat(color,'foliage'));
      mesh.position.copy(base);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction);
      mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
    };
    botanical(item,paint,finish,{cylinder:cy,ring:tor,line,leaf});
    batchFixture(g);
  } else if(kind==='vase'){
    cy(w*.26,h*.31,0,h*.163,0,paint,mainFinish,.72);
    e(w*.216,h*.102,d*.218,0,h*.299,0,paint,mainFinish);
    cy(w*.127,h*.077,0,h*.401,0,paint,mainFinish);
    cy(w*.103,.012,0,h*.447,0,'#45382e','matte');
    for(let i=0;i<13;i++){
      const a=i*2.399,x=Math.cos(a)*w*(.15+i%4*.07),z=Math.sin(a)*d*(.10+i%5*.06);
      const y=h*(.63+i%6*.058);
      line([x*.17,h*.42,z*.17],[x,y,z],.0025,'#96865e','paper');
      for(let n=0;n<4;n++)e(.014,.015,.013,x+Math.cos(n*2.4)*.011,y+n*.011,z+Math.sin(n*2.4)*.011,colors[(i+n)%colors.length],'paper');
    }
    batchFixture(g);
  } else if (kind.startsWith('rug')) {
    const oval=kind==='rugOval';
    if(oval){
      e(w*.5,.014,d*.5,0,.015,0);
      e(w*.43,.015,d*.43,0,.017,0,'#b2977b','fabric');
    } else {
      b(w,.03,d,0,.015,0,paint,finish==='original'?'fabric':finish);
      const stripes=kind==='rugStripe'?11:3;
      for(let i=0;i<stripes;i++) b(w*.91,.006,.023,0,.032,(i-(stripes-1)/2)*d/(stripes+1),i%2?ivory:wood);
      for(const a of [-1,1]) for(let i=0;i<14;i++) b(.013,.006,.061,(i-6.5)*w/15,.007,a*d*.504,ivory);
    }
  } else if (['frameArt','framePair','mirror','board','displayScreen','wallTiles','cross','noren','wallBundle','clock','sconce','lantern'].includes(kind)) {
    if(kind==='clock'){
      cy(w/2,d,0,h/2,0,paint,finish,1,[Math.PI/2,0,0]);
      cy(w*.414,.011,0,h/2,d*.53,ivory,'matte',1,[Math.PI/2,0,0]);
      line([0,h/2,d*.62],[w*.08,h*.7,d*.62],.009,black);
      line([0,h/2,d*.62],[-w*.16,h*.49,d*.62],.009,black);
    } else if(kind==='sconce' || kind==='lantern'){
      b(w*.52,h*.37,d*.35,0,h*.49,-d*.29,black);
      e(w*.49,h*.31,d*.54,0,h*.55,0,paint,kind==='sconce'?'bulb':finish);
      for(let i=0;i<4;i++) tor(w*(.33+(i%2)*.08),0,h*(.33+i*.13),0,wood,finish,[Math.PI/2,0,0],.035);
    } else if(kind==='cross'){
      b(w*.34,h,d,0,h/2,0);
      b(w,h*.34,d,0,h/2,0);
    } else if(kind==='noren'){
      line([-w/2,h,0],[w/2,h,0],.025,wood);
      for(let i=-1;i<=1;i++){b(w*.31,h*.88,d*.4,i*w/3,h*.49,0);b(w*.21,.035,d*.051,i*w/3,h*.27,d*.22,ivory);}
    } else if(kind==='wallBundle'){
      for(let i=0;i<8;i++) e(w*.097,h*.27,d*.38,(i-3.5)*w*.1,h*(.42+(i%3)*.08),0,paint,finish,[0,0,(i-3.5)*.13]);
      line([-w*.4,h*.8,0],[w*.4,h*.8,0],.017,wood);
    } else if(kind==='wallTiles'){
      for(let x=-1;x<=1;x++)for(let y=0;y<3;y++)b(w*.296,h*.296,d,x*w/3,h*(y+.5)/3,0,x===0&&y===1?paint:colors[(s+x+y+6)%colors.length]);
    } else {
      const frames=kind==='framePair'?2:1;
      for(let i=0;i<frames;i++){
        const fw=w/frames*.94, x=(i-(frames-1)/2)*w/frames;
        b(fw,h,d,x,h/2,0);
        const face=kind==='mirror'?'#b5c2bc':kind==='board'?'#4c5547':kind==='displayScreen'?'#343934':ivory;
        b(fw*.87,h*.86,.012,x,h/2,d*.55,face,kind==='mirror'?'mirrorGlass':kind==='frameArt'||kind==='framePair'?'paper':'matte');
        if(kind==='frameArt' || kind==='framePair') {
          e(fw*.27,h*.21,.006,x-.02,h*.51,d*.68,colors[(s+i)%colors.length]);
          b(fw*.52,h*.22,.01,x+.03,h*.35,d*.7,colors[(s+i+1)%colors.length]);
        }
        if(kind==='board'){
          const plate=new T.Mesh(geom('cafe-menu',()=>new T.PlaneGeometry(1,1)),cafeMenu());
          plate.scale.set(fw*.865,h*.853,1);plate.position.set(x,h/2,d*.63);
          g.add(plate);
        }
        if(kind==='displayScreen') for(let j=0;j<4;j++) b(fw*(.35+(j%3)*.13),.012,.009,x,h*(.31+j*.115),d*.67,ivory);
      }
    }
  } else if(kind==='aFrame' || kind==='partition') {
    if(kind==='partition'){
      for(let i=0;i<7;i++) b(.037,h,d*.46,(i-3)*w*.15,h/2,0);
      for(let i=0;i<5;i++) b(w,.036,d*.49,0,h*(.09+i*.21),0);
      for(const a of [-1,1]) b(.16,.055,d,a*w*.4,.035,0,wood);
    } else {
      for(const a of [-1,1]){
        b(w,h*.82,.066,0,h*.52,a*d*.22,paint,finish,[a*.23,0,0]);
        b(w*.85,h*.63,.009,0,h*.55,a*d*.285,black,'matte',[a*.23,0,0]);
      }
      for(let i=0;i<3;i++) b(w*(.38+i*.11),.018,.01,0,h*(.45+i*.13),d*(.39-i*.05),ivory);
    }
  } else if(['floorLamp','coat','standUnit','headset'].includes(kind)) {
    cy(w*.43,.055,0,.03,0,woodDark);
    cy(.029,h*.86,0,h*.45,0,kind==='floorLamp'?paint:steel,'metal');
    if(kind==='floorLamp'){
      cy(w*.34,h*.18,0,h*.89,0,paint,finish,1.55);
      e(w*.14,.09,w*.14,0,h*.79,0,ivory,'bulb');
    } else if(kind==='coat' || id==='iv'){
      for(let i=0;i<4;i++){
        const a=i*1.57;line([0,h*.79,0],[Math.cos(a)*w*.4,h*.94,Math.sin(a)*d*.4],.022,paint);
      }
      if(id==='iv') b(.17,.29,.065,w*.23,h*.79,0,'#b4c3aa','glass');
    } else if(kind==='headset'){
      tor(w*.35,0,h*.75,0,paint,finish,undefined,.13);
      for(const x of [-.35,.35]) e(w*.12,h*.14,d*.21,x*w,h*.59,0,black);
    } else {
      e(w*.39,h*(id==='mic'?.10:.16),d*.37,0,h*.88,0,paint,finish,[0,0,-.25]);
      if(id!=='mic') b(w*.37,.055,d*.25,0,h*.66,.07,black);
    }
  } else if (['umbrella','basket','bin','barrel','pot','steamer','sacks'].includes(kind)) {
    const width=Math.min(w,d), r=width*.47;
    if(kind==='sacks'){
      for(let i=0;i<3;i++) {
        const x=(i-1)*w*.19,z=i%2*d*.22-d*.1;
        e(w*.28,h*(.38-i*.05),d*.32,x,h*.39,z,paint,finish);
        cy(.065,.06,x,h*(.74-i*.07),z,wood);
      }
    } else {
      const shell=kind==='umbrella'?h*.52:h*.85;
      cy(r,shell,0,shell/2,0,paint,finish,kind==='barrel'? .88:.82);
      tor(r*.99,0,shell*.96,0,wood,finish,[Math.PI/2,0,0],.08);
      if(kind==='barrel' || kind==='steamer' || kind==='basket') {
        for(let j=1;j<4;j++) tor(r*(.89+j*.025),0,shell*j*.23,0,kind==='barrel'?black:wood,finish,[Math.PI/2,0,0],.035);
      }
      if(kind==='umbrella'){
        for(let j=0;j<3;j++){
          const x=(j-1)*w*.22;
          line([x,shell*.4,0],[x*.75,h*(.76+j*.092),0],.021,colors[(s+j)%colors.length]);
          tor(w*.12,x*.77,h*(.76+j*.092),0,colors[(s+j)%colors.length],finish,undefined,.14);
        }
      } else if(kind==='basket') {
        tor(r*.88,0,h*.64,0,paint,finish,undefined,.085);
      } else {
        cy(r*.98,.045,0,shell+.012,0,paint,kind==='pot'?'metal':finish);
        if(kind!=='barrel') cy(r*.22,.06,0,h*.94,0,woodDark);
        if(kind==='bin') b(w*.31,.031,d*.26,0,.045,d*.42,black);
      }
    }
  } else if (['foodCase','vending','oven','gacha','tower','speaker','appliance'].includes(kind)) {
    const show=kind==='foodCase'||kind==='gacha';
    b(w,h*(show?.3:.92),d,0,h*(show?.15:.46),0);
    if(show){
      glass(w*.94,h*.66,d*.93,0,h*.65,0);
      b(w,.047,d,0,h-.024,0);
      for(const x of [-1,1])for(const z of [-1,1])b(.025,h*.66,.027,x*w*.47,h*.65,z*d*.46,wood);
      for(let j=0;j<2;j++){
        const y=h*(.36+j*.28);
        b(w*.91,.022,d*.86,0,y,0,ivory);
        pills(4,y+.055,0,Math.min(w,d)*.135);
      }
      if(kind==='gacha')cy(w*.11,.058,0,h*.2,d*.52,black,finish,1,[Math.PI/2,0,0]);
    } else if(kind==='speaker'){
      for(let j=0;j<3;j++){
        const r=w*(j===0?.31:.19);
        cy(r,.036,0,h*(.32+j*.23),d*.51,black,'matte',1,[Math.PI/2,0,0]);
        cy(r*.57,.045,0,h*(.32+j*.23),d*.53,steel,'metal',1,[Math.PI/2,0,0]);
      }
    } else {
      const rows=kind==='oven'?2:1;
      for(let j=0;j<rows;j++) {
        const y=h*(.56+j*.29);
        b(w*.75,h*.26,.025,0,y,d*.51,black);
        b(w*.49,.025,.027,-w*.054,y+h*.07,d*.54,steel,'metal');
      }
      for(let i=0;i<3;i++) e(.025,.025,.012,(i-1)*w*.19,h*.81,d*.52,colors[(s+i)%colors.length]);
      if(kind==='appliance') {
        b(w*.81,h*.35,.022,0,h*.25,d*.51,ivory);
        for(const x of [-1,1]) {cy(.023,h*.22,x*w*.21,h*.35,d*.63,steel,'metal');cy(.069,h*.11,x*w*.21,h*.16,d*.63,black,'ceramic');}
      }
      if(kind==='tower') b(.021,h*.51,.026,-w*.26,h*.51,d*.53,green,'bulb');
    }
  } else if (['computer','record','tools','bookStand','bookPile','medKit','utensils'].includes(kind)) {
    if(kind==='computer'){
      b(w*.37,.039,d,0,.022,0,black);
      b(.058,h*.39,.053,0,h*.21,-d*.13,steel);
      b(w,h*.64,.062,0,h*.67,-d*.14);
      b(w*.93,h*.56,.014,0,h*.67,-d*.03,'#383d37');
    } else if(kind==='record') {
      b(w,h*.46,d,0,h*.28,0);cy(d*.39,.025,-w*.13,h*.57,0,black);
      cy(d*.09,.027,-w*.13,h*.59,0,terra);
      line([w*.37,h*.77,-d*.25],[w*.06,h*.68,d*.16],.014,steel);
    } else if(kind==='utensils') {
      cy(w*.38,h*.51,0,h*.26,0);
      for(let i=0;i<8;i++) {
        const a=i*2.399;
        line([Math.cos(a)*w*.21,h*.12,Math.sin(a)*d*.21],[Math.cos(a)*w*.33,h*(.76+i*.028),Math.sin(a)*d*.33],.012,colors[(s+i)%colors.length]);
      }
    } else if(kind==='medKit'){
      b(w,h*.69,d,0,h*.36,0);tor(w*.2,0,h*.79,0,woodDark);
      b(w*.22,h*.42,.017,0,h*.36,d*.52,ivory);b(w*.36,h*.16,.017,0,h*.36,d*.52,ivory);
    } else {
      const n=kind==='tools'?3:kind==='bookStand'?5:4;
      if(kind!=='bookPile') b(w,.049,d,0,.026,0);
      for(let j=0;j<n;j++){
        const vertical=kind==='bookStand' || (kind==='tools'&&id==='press');
        const x=vertical?(j-(n-1)/2)*w/n:kind==='tools'? (j-1)*w*.27:0;
        b(vertical?w/n*.78:kind==='tools'?w*.29:w*(.9-j*.09),vertical?h*.76:h/n*.72,d*(.83-j*.055),
          x,vertical?h*.41:(j+.52)*h/n,0,j===0?paint:colors[(s+j)%colors.length],finish,[0,(j%3-1)*.13,0]);
      }
    }
  } else if(kind==='cups'||kind==='teaSet'){
    const lathe=(profile,x,y,z,color,surface)=>{
      const geometry=geom('ceramic-'+JSON.stringify(profile),()=>new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),36));
      const mesh=new T.Mesh(geometry,mat(color,surface));
      mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
      return mesh;
    };
    ceramicSet(item,paint,finish,{lathe,ring:tor});
    batchFixture(g);
  } else if (['foodBasket','plate','bowl','capsules','jars','bottles','candle','dome'].includes(kind)) {
    if(kind==='jars'||kind==='bottles'||kind==='candle'){
      const n=kind==='candle'&&w<.4?1:3;
      for(let i=0;i<n;i++){
        const x=(i-(n-1)/2)*w/n, r=Math.min(w/n,d)*.36, H=h*(.77+(i%2)*.22),z=(i%2-.5)*d*.2;
        if(kind==='bottles') bottle(x,z,0,H,r,paint);
        else {
          cy(r,H*.72,x,H*.36,z,paint,finish,kind==='jars'? .79:.85);
          cy(r*.8,.012,x,H*.733,z,woodDark);
          if(kind==='candle')e(.024,.035,.025,x,H*.86,z,'#dfad64','bulb');
          if(kind==='jars')cy(r*1.03,.051,x,H*.76,z,ivory);
        }
      }
    } else if(kind==='dome'){
      cy(w*.46,.043,0,h*.23,0,paint,'metal');
      e(w*.41,h*.55,d*.41,0,h*.3,0,paint,finish==='original'?'metal':finish);
      e(.045,.034,.045,0,h*.92,0,woodDark);
    } else {
      const base=cy(Math.min(w,d)*.49,h*.4,0,h*.2,0,paint,finish,kind==='plate'?.94:.64);
      base.scale.x*=w/Math.min(w,d);base.scale.z*=d/Math.min(w,d);
      const n=kind==='capsules'?9:kind==='bowl'?8:7;
      if(kind==='foodBasket') tor(d*.44,0,h*.43,0,wood,finish,undefined,.08);
      for(let i=0;i<n;i++){
        const a=i*2.399, x=Math.cos(a)*w*(.13+(i%3)*.1),z=Math.sin(a)*d*.28;
        e(w*(id==='taco'?.12:.083),h*(.15+(i%3)*.04),d*.11,x,h*(.47+i%3*.07),z,colors[(s+i)%colors.length],finish,[0,a,.16]);
      }
    }
  } else if (['stove','bed','salonChair','trolley','grinder','bags','boxes','crates','towels'].includes(kind)){
    if(kind==='bed'||kind==='trolley'||kind==='stove'||kind==='salonChair'){
      if(kind==='salonChair'){
        cy(w*.43,.075,0,.05,0,steel,'metal');cy(.084,h*.45,0,h*.28,0,steel,'metal');
        b(w*.79,.145,d*.63,0,h*.49,.03);b(w*.78,h*.46,.18,0,h*.74,-d*.36,paint,finish,[-.21,0,0]);
        for(const x of [-1,1]) b(.14,.091,d*.57,x*w*.4,h*.61,.02,black);
      } else {
        feet(h*.76,.41,kind==='bed'?woodDark:steel,.037);
        b(w,h*.15,d,0,h*.79,0);
        if(kind==='bed'){
          b(w*.96,h*.16,d*.94,0,h*.91,0,paint,finish==='original'?'fabric':finish);
          b(w*.78,h*.12,d*.24,0,h*.97,-d*.33,ivory,'fabric');
        } else if(kind==='trolley'){
          b(w*.96,.06,d*.95,0,h*.41,0,paint);
          for(const x of [-1,1])for(const z of [-1,1])e(.051,.051,.051,x*w*.39,.051,z*d*.39,black);
          line([-w*.43,h*.93,-d*.4],[w*.43,h*.93,-d*.4],.028,steel);
        } else {
          for(let i=0;i<2;i++){
            cy(d*.22,.054,(i-.5)*w*.48,h*.9,0,black,'metal');
            tor(d*.16,(i-.5)*w*.48,h*.95,0,woodDark,'metal',[Math.PI/2,0,0]);
          }
          for(let i=0;i<3;i++)e(.027,.027,.021,(i-1)*w*.23,h*.76,d*.52,terra);
        }
      }
    } else if(kind==='grinder'){
      b(w,.078,d,0,.044,0,black);
      cy(w*.32,h*.52,0,h*.34,0);
      cy(w*.48,h*.34,0,h*.78,0,paint,finish,.61);
      cy(w*.45,.03,0,h*.96,0,black);
      b(.07,.08,.039,0,h*.39,d*.32,green);
    } else {
      const count=kind==='towels'?5:3;
      for(let i=0;i<count;i++){
        const offset=kind==='bags' ? (i-1)*w*.27 : 0;
        const y=kind==='bags' ? h*(.36+i*.035) : h*(i+.48)/count;
        b(kind==='bags'?w*.32:w*(1-i*.08),kind==='bags'?h*.68:h/count*.91,d*(.95-i*.14),offset,y,0,paint,
          kind==='towels'&&finish==='original'?'fabric':finish,[0,(i%3-1)*.12,0]);
        if(kind==='bags')tor(w*.13,offset,y+h*.34,0,woodDark,finish,undefined,.13);
        if(kind==='boxes')b(w*.105,h/count*.93,d*(.96-i*.14),0,y,0,ivory);
        if(kind==='crates') b(w*.69,.036,.026,0,y,d*.492,woodDark);
      }
    }
  }
  return g;
}
