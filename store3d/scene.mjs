import {objectSurface} from './object-surfaces.mjs';
import {interiorRenderer} from './interior-render.mjs';
import {walkableBuilding} from './building.mjs';
import {architecturalFinish,scannedFurnitureFinish,groundedObject,studioEnvironment,watchVisuals} from './realism.mjs';
export {watchVisuals,awaitVisuals} from './realism.mjs';
import {areasFor,dividerSegments} from './spatial.mjs';
import {CAFE_DESIGN} from './presets.mjs';
import * as T from './vendor/three.module.min.js';
import {FLOORS,WALLS,OBJECTS} from './catalog.mjs';
import {layoutOf} from './state.mjs';
import {drawSurface} from './surfaces.mjs';
import {box,cyl,ell,rod,mat,makeObject} from './models.mjs';

const tau=2*Math.PI;
const day='#e8e6e0',night='#292e31';
const frame='#715139', trim='#9d7655', brass='#a98b5f', grout='#c7a88d';
const warm='#ffd5a0', neutral='#eee9dc';
const texCache = new Map();
const shellPalette={
  base:'#b2a38e', rim:'#c9bba4', stone:'#d6c7af', brick:'#a8785f', front:'#c7ab8c',
};

function buildTexture(opt,width,height){
  const tex=new T.CanvasTexture(drawSurface(opt,width,height));
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=8;
  return tex;
}
function texture(opt) {
  const key=opt.id+'-'+opt.pattern;
  if(!texCache.has(key))texCache.set(key,buildTexture(opt,1024,640));
  return texCache.get(key);
}
function archShape(w,h,cap=1){
  const shape=new T.Shape(),r=w/2;
  shape.moveTo(-r,0);shape.lineTo(r,0);shape.lineTo(r,h-r*cap);
  shape.absellipse(0,h-r*cap,r,r*cap,0,Math.PI,false);
  shape.lineTo(-r,0);
  return shape;
}
function face(parent,shape,color,x,y,z){
  const mesh=new T.Mesh(new T.ShapeGeometry(shape),mat(color));
  mesh.position.set(x,y,z);parent.add(mesh);mesh.receiveShadow=true;
  return mesh;
}
function arcTrim(parent,w,h,x,y,z,color,r=.042,cap=1){
  const radius=w/2,cy=y+h-radius*cap;
  rod(parent,[x-radius,y,z],[x-radius,cy,z],r,color);
  rod(parent,[x+radius,y,z],[x+radius,cy,z],r,color);
  for(let i=0;i<20;i++){
    const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
    rod(parent,[x+radius*Math.cos(a),cy+radius*cap*Math.sin(a),z],
      [x+radius*Math.cos(b),cy+radius*cap*Math.sin(b),z],r,color);
  }
}
function surface(parent,opt,w,h,rotation,x,y,z,physicalFloor=false) {
  const joinery=opt.pattern==='joinery';
  let finish=architecturalFinish(opt,w,h,physicalFloor);
  if(joinery){
    const {physical,clearcoat,clearcoatRoughness,specularIntensity,...veneered}=scannedFurnitureFinish('satinOak')??objectSurface('satinOak');
    finish={...veneered,color:opt.color};
  }
  const tiled=opt.pattern==='glazed';
  const ownsMap=(physicalFloor||tiled)&&!finish.map;
  const map=finish.map??(ownsMap?buildTexture(opt,tiled?768:640,tiled?300:400):texture(opt));
  if(ownsMap){
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(w/(tiled?1.2:7.6),h/(tiled?.45:6.1));
  }
  const material=new T.MeshStandardMaterial({map,color:'#ffffff',roughness:.92,...finish,polygonOffset:true,polygonOffsetFactor:-1});
  const geometry=new T.PlaneGeometry(w,h);
  if(joinery){
    const {uv}=geometry.attributes;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)*h,uv.getX(i)*w);
  }
  const mesh=new T.Mesh(geometry,material);
  mesh.rotation.set(...rotation);mesh.position.set(x,y,z);mesh.receiveShadow=true;
  mesh.userData.privateMap=ownsMap;parent.add(mesh);
}
function signPath(c,index,x,y,w,h){
  c.beginPath();
  const r=Math.min(w,h)*.21;
  switch(index){
    case 1:c.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,tau);break;
    case 2:
      c.moveTo(x,y+h);c.lineTo(x,y+h*.47);c.bezierCurveTo(x,y-h*.13,x+w,y-h*.13,x+w,y+h*.47);
      c.lineTo(x+w,y+h);c.closePath();break;
    case 3:c.roundRect(x,y,w,h,r);break;
    case 4:c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h*.61);c.lineTo(x+w*.5,y+h);
      c.lineTo(x,y+h*.61);c.closePath();break;
    case 5:c.ellipse(x+w/2,y+h/2,h/2,h/2,0,0,tau);break;
    case 6:c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w*.89,y+h*.5);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath();break;
    case 7:case 9:{
      const a=w*(index===7?.13:.05),b=h*(index===7?.5:.2);
      c.moveTo(x+a,y);c.lineTo(x+w-a,y);c.lineTo(x+w,y+b);c.lineTo(x+w,y+h-b);
      c.lineTo(x+w-a,y+h);c.lineTo(x+a,y+h);c.lineTo(x,y+h-b);c.lineTo(x,y+b);c.closePath();break;
    }
    case 8:c.moveTo(x,y+h*.18);c.bezierCurveTo(x+w*.35,y-h*.27,x+w*.71,y+h*.3,x+w,y+h*.03);
      c.lineTo(x+w,y+h*.8);c.bezierCurveTo(x+w*.65,y+h*1.29,x+w*.31,y+h*.71,x,y+h*.97);c.closePath();break;
    default:c.rect(x,y,w,h);
  }
}
export function drawSign(sign,name,small=false,aspect=3.2) {
  const canvas=document.createElement('canvas');
  canvas.height=small?100:256;canvas.width=small?260:Math.round(canvas.height*aspect);
  const c=canvas.getContext('2d');
  const w=canvas.width,h=canvas.height,X=w*.045,Y=h*.08,W=w*.91,H=h*.84;
  signPath(c,sign.shape,X,Y,W,H);
  c.fillStyle=sign.background;c.fill();
  c.lineWidth=h*.042;c.strokeStyle='#ad8a57';c.stroke();
  if(sign.shape===0 || sign.shape===10){
    c.lineWidth=h*.009;c.strokeStyle='#e0bd897e';
    c.strokeRect(X+w*.029,Y+h*.064,W-w*.058,H-h*.128);
  }
  if(sign.shape===10) {
    c.fillStyle='#ab8d5e';c.fillRect(w*.2,0,w*.01,Y+h*.02);c.fillRect(w*.8,0,w*.01,Y+h*.02);
  }
  if(sign.shape===11){
    c.clearRect(0,0,w,h);
    c.fillStyle=sign.background;
    c.roundRect(w*.04,h*.20,w*.92,h*.59,h*.12);c.fill();
  }
  const value=name.trim();
  if(value) {
    const chars=[...value];
    const lines=sign.shape===5&&chars.length>5
      ? Array.from({length:Math.ceil(chars.length/8)},(_,i)=>{
          const length=Math.ceil(chars.length/Math.ceil(chars.length/8));
          return chars.slice(i*length,(i+1)*length).join('');
        })
      : [value];
    const max=sign.shape===5?h*(lines.length>1?.62:.69):w*(sign.shape===1?.71:.76);
    let size=h*(lines.length===1?.43:lines.length===2?.268:.182);
    c.font='700 '+size+'px "Store Hangul", sans-serif';
    const widest=Math.max(...lines.map(line=>c.measureText(line).width));
    if(widest>max)size*=max/widest;
    c.font='700 '+size+'px "Store Hangul", sans-serif';c.textAlign='center';c.textBaseline='middle';
    if(sign.shape===11){c.shadowColor='#382b22';c.shadowOffsetY=h*.028;c.shadowBlur=h*.025;}
    c.fillStyle=sign.foreground;
    lines.forEach((line,i)=>c.fillText(line,w/2,h*(sign.shape===4?.45:.51)+(i-(lines.length-1)/2)*size*1.24));
  } else if(!small) {
    c.fillStyle='#bb9b6d';
    c.fillRect(w*.28,h*.49,w*.13,h*.014);c.fillRect(w*.59,h*.49,w*.13,h*.014);
    c.translate(w*.5,h*.495);c.rotate(Math.PI/4);c.fillRect(-h*.065,-h*.065,h*.13,h*.13);
  }
  return canvas;
}

function paneFrame(g,w,h,x,y,z,index,door=false){
  const u=.09,glazing='#c6d2c1', frameColor=door&&index===3?'#61645c':frame;
  const cross=(x1,y1,x2,y2,r=.035,col=frame) => rod(g,[x+x1,y+y1,z],[x+x2,y+y2,z],r,col);
  if(index===1){
    arcTrim(g,w-.1,h-.03,x,y,z,frame,.061,.65);
    if(!door){
      const glass=face(g,archShape(w-.19,h-.1,.65),glazing,x,y,z-.043);
      glass.material=mat(glazing,'windowGlass');
    }
  } else if(index===3 && !door){
    const s=new T.Shape();s.absarc(0,0,Math.min(w,h)*.48,0,tau,false);
    const glass=face(g,s,glazing,x,y+h*.5,z-.02);glass.material=mat(glazing,'windowGlass');
    for(let j=0;j<36;j++){
      const a=j*tau/36,b=(j+1)*tau/36,r=Math.min(w,h)*.49;
      cross(Math.cos(a)*r,h*.5+Math.sin(a)*r,Math.cos(b)*r,h*.5+Math.sin(b)*r,.053);
    }
    cross(0,.08,0,h-.08);cross(-h*.45,h*.5,h*.45,h*.5);
    return;
  } else {
    box(g,u,h,.16,x-w/2,y+h/2,z,frameColor);
    box(g,u,h,.16,x+w/2,y+h/2,z,frameColor);
    box(g,w+u,u,.16,x,y+h,z,frameColor);
    if(!door)box(g,w+.19,.105,.23,x,y,z+.017,trim);
    if(!door || index===2 || index===4 || index===5)
      box(g,w-u,h-u,.034,x,y+h/2,z-.025,glazing,'windowGlass');
  }
  if(door){
    if(index===2 || index===5){
      cross(0,0,0,h,.027,trim);
      for(const side of [-1,1])cross(side*.13,h*.40,side*.13,h*.55,.022,brass);
    } else if(index===4){
      box(g,w-.13,h*.39,.075,x,y+h*.195,z,trim);
      box(g,w-.21,.047,.09,x,y+h*.41,z,frame);
      cross(w*.33,h*.44,w*.33,h*.57,.021,brass);
    } else if(index===3){
      box(g,w-.14,.028,.11,x,y+.03,z,'#646963','metal');
      cross(-w*.43,.15,w*.43,h*.84,.015,'#777d70');
    } else {
      cross(-w*.46,.12,-w*.46,h-.13,.027,trim);
      cross(w*.41,h*.41,w*.41,h*.55,.022,brass);
    }
  } else {
    if(index===0||index===4||index===5){
      const bars=index===4?7:index===5?2:3;
      for(let i=1;i<=bars;i++){
        const X=(i/(bars+1)-.5)*w;
        cross(X,0,X,h,.025);
      }
    }
    if(index===0||index===1) {
      cross(-w*.47,h*.48,w*.47,h*.48,.026);cross(0,.04,0,h-.06,.028);
    }
  }
}

function cafeBack(g,w,z,timber,wall){
  const tileWidth=w*.455;
  const tile={id:'cafe-back-tile',color:'#eeeadf',pattern:'glazed'};
  box(g,tileWidth,1.45,.055,-w*.268,1.52,z-.007,'#d5cbbb');
  surface(g,tile,tileWidth-.018,1.43,[0,0,0],-w*.268,1.52,z+.022);
  box(g,tileWidth,.031,.071,-w*.268,2.263,z+.015,timber);
  const wood={id:'cafe-wainscot',color:'#b48e67',pattern:'joinery'};
  box(g,w*.505,.91,.05,w*.226,.49,z-.009,'#9a775d');
  surface(g,wood,w*.501,.881,[0,0,0],w*.226,.49,z+.019);
  const starts=w*.226-w*.25, bays=Math.ceil(w*.501/.64),span=w*.501/bays;
  for(let i=1;i<bays;i++){
    const x=starts+i*span;
    box(g,.009,.871,.021,x,.49,z+.023,'#7b6049','satinOak');
  }
  box(g,w*.508,.048,.081,w*.225,.946,z+.013,timber,'satinOak');
  const tint='#'+new T.Color(wall).lerp(new T.Color('#b89b7f'),.27).getHexString();
  for(const x of [w*.094,w*.367]){
    face(g,archShape(1.26,1.52,.73),tint,x,1.025,z-.011);
    arcTrim(g,1.26,1.52,x,1.025,z+.012,timber,.023,.73);
    box(g,1.235,.042,.137,x,1.033,z+.044,timber);
  }
}
function zoneName(group,zone){
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(184,[...zone.name].length*74+66);canvas.height=112;
  const c=canvas.getContext('2d');
  if(!c)return;
  c.fillStyle='#363b34';c.beginPath();c.roundRect(1,1,canvas.width-2,110,22);c.fill();
  c.fillStyle='#faf1db';
  c.font='700 79px "Store Hangul", sans-serif';
  c.textAlign='center';c.textBaseline='middle';
  c.fillText(zone.name,canvas.width/2,57,canvas.width-29);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});
  const w=Math.min(zone.x1-zone.x0-.25,Math.max(1.26,zone.name.length*.36+.44));
  const marker=new T.Mesh(new T.PlaneGeometry(w,.41),material);
  const entryX=zone.x0+(zone.x1-zone.x0)*zone.door;
  const entryZ=zone.z0>0?zone.z0-.39:zone.z1+.40;
  marker.position.set(zone.closed?entryX:(zone.x0+zone.x1)/2,.061,zone.closed?entryZ:zone.z1-.47);
  marker.rotation.x=-Math.PI/2;
  marker.userData.zoneLabel=true;
  group.add(marker);
}
function buildInteriors(group,surfaces,state,space,baseFloor,baseWall,timber){
  const areas=areasFor(state,space);
  for(const zone of areas){
    const {x0,x1,z0,z1,closed,tint}=zone, w=x1-x0, d=z1-z0;
    if(closed||zone!==areas.at(-1)){
      const color='#'+new T.Color(baseFloor.color).lerp(new T.Color(tint),closed?.65:.47).getHexString();
      const opt={...baseFloor,id:'zone-'+baseFloor.id+'-'+color,color};
      surface(surfaces,opt,w-.035,d-.035,[-Math.PI/2,0,0],(x0+x1)/2,.035,(z0+z1)/2,true);
      const brass='#'+new T.Color(tint).lerp(new T.Color('#e6d5b3'),.52).getHexString();
      box(surfaces,w-.055,.018,.056,(x0+x1)/2,.034,z1-.032,brass);
      box(surfaces,.056,.018,d-.052,x1-.032,.034,(z0+z1)/2,brass);
    }
    zoneName(group,zone);
  }
  const panelTint='#'+new T.Color(baseWall).lerp(new T.Color('#c0b097'),.39).getHexString();
  const legs=new Set();
  for(const wall of dividerSegments(areas,space,true)){
    const {axis,at,start,end,door,exterior}=wall;
    const across=axis==='z', mid=(start+end)/2, width=end-start;
    const x=across?mid:at, z=across?at:mid, tall=exterior?.36:1.22;
    box(group,across?width:.145,tall,across?.145:width,x,tall/2,z,panelTint);
    box(group,across?width:.18,.063,across?.18:width,x,tall-.005,z,timber);
    box(group,across?width:.19,.092,across?.19:width,x,.067,z,timber);
    if(door!=null){
      const edge=Math.abs(start-door)<Math.abs(end-door)?start:end;
      const ox=across?edge:at,oz=across?at:edge;
      const code=axis+':'+ox.toFixed(3)+':'+oz.toFixed(3);
      if(!legs.has(code)){
        legs.add(code);
        box(group,.16,1.51,.17,ox,.755,oz,timber);
      }
    }
  }
}

function nameplate(parent,name,width,height,x,y,z,rotation=0){
  const material=new T.MeshStandardMaterial({transparent:true,alphaTest:.35,roughness:.63});
  const plate=new T.Mesh(new T.PlaneGeometry(width,height),material);
  plate.name=name;
  plate.position.set(x,y,z);
  plate.rotation.y=rotation;
  plate.userData.privateMaterial=true;
  parent.add(plate);
  return plate;
}

function buildShell(state,scene) {
  const {w,d}=layoutOf(state), H=3.10;
  const g=new T.Group();
  const W=w/2,D=d/2;
  const {trim:timber,brick}=CAFE_DESIGN;
  const stone={id:'cafe-front-paint',color:'#e3d4ba',pattern:'paint'};
  g.name='Store shell';
  box(g,w+.37,.324,d+.37,0,-.211,0,'#96918a');
  box(g,w+.272,.065,d+.272,0,-.028,0,'#beb5a7');
  const cut={id:'foundation-concrete',color:'#99958c',pattern:'grain'};
  surface(g,cut,w+.352,.319,[0,0,0],0,-.211,d/2+.186);
  surface(g,cut,d+.352,.319,[0,Math.PI/2,0],w/2+.186,-.211,0);
  box(g,w+.043,.058,d+.043,0,-.022,0,'#5f5245');
  const floor=FLOORS.find(o=>o.id===state.floor);
  surface(g,floor,w,d,[-Math.PI/2,0,0],0,.022,0,true);
  const material=WALLS.find(o=>o.id===state.wall);
  box(g,w+.16,H,.18,0,H/2,-D+.005,material.color);
  surface(g,material,w-.07,H-.085,[0,0,0],0,H/2,-D+.1);
  box(g,w+.24,.09,.25,0,H+.035,-D+.005,timber);
  box(g,w+.06,.055,.12,0,H-.11,-D+.089,timber);
  box(g,w+.04,.102,.063,0,.073,-D+.122,frame);
  box(g,w+.04,.038,.069,0,.143,-D+.123,timber);
  const side=new T.Group();side.rotation.y=Math.PI/2;side.position.x=-W;g.add(side);
  const windowW=d*.51, doorW=Math.min(1.13,d*.22), windowX=d*.115, doorX=-d*.377;
  const column=(x,size)=> {
    box(side,size,H,.25,x,H/2,0,brick);
    surface(side,material,size,H,[0,0,0],x,H/2,.127);
    surface(side,stone,size,H,[0,Math.PI,0],x,H/2,-.128);
  };
  const gapStart=doorX+doorW/2,gapEnd=windowX-windowW/2;
  const rightStart=windowX+windowW/2;
  column((-D+doorX-doorW/2)/2,Math.max(.22,doorX-doorW/2+D+.07));
  column((gapStart+gapEnd)/2,Math.max(.22,gapEnd-gapStart+.07));
  column((rightStart+D)/2,D-rightStart+.08);
  box(side,d+.12,.88,.27,0,H-.44,0,brick);
  surface(side,material,d,.86,[0,0,0],0,H-.44,.137);
  surface(side,stone,d,.86,[0,Math.PI,0],0,H-.44,-.137);
  box(side,d+.25,.091,.45,0,H+.035,-.064,'#393c31','matte');
  box(side,d+.21,.039,.40,0,H-.009,-.052,'#71614e','metal');
  box(side,d+.13,.052,.38,0,H-.077,0,timber,'satinOak');
  box(side,windowW+.058,.65,.26,windowX,.325,0,brick);
  surface(side,{id:'cafe-window-panel',color:'#ac8965',pattern:'joinery'},windowW,.65,[0,0,0],windowX,.325,.134);
  surface(side,{id:'cafe-base-brick',color:'#a38d75',pattern:'brick'},windowW,.65,[0,Math.PI,0],windowX,.325,-.134);
  box(side,windowW+.18,.086,.44,windowX,.678,-.054,'#867664','matte');
  const entryWall=gapEnd-gapStart;
  const entryCenter=(gapStart+gapEnd)/2;
  box(side,entryWall-.07,2.10,.069,entryCenter,1.077,-.146,'#77634e','wood');
  const battens=Math.max(12,Math.round(entryWall/.085));
  for(let i=0;i<battens;i++){
    const x=gapStart+.044+(i+.5)*(entryWall-.087)/battens;
    box(side,.044,2.075,.035,x,1.086,-.190,i%5?'#97775a':'#a28161','wood');
  }
  box(side,entryWall-.081,.043,.084,entryCenter,.053,-.169,'#5b5245','matte');
  for(const x of [doorX-doorW*.79,entryCenter+entryWall*.26]){
    box(side,.20,.287,.072,x,1.80,-.247,'#423a31','metal');
    box(side,.16,.214,.010,x,1.80,-.286,'#d2bd93','matte');
    for(const y of [1.667,1.932])box(side,.221,.035,.131,x,y,-.267,'#403930','metal');
  }
  if(state.window!==3)paneFrame(side,windowW,1.46,windowX,.69,.021,state.window);
  paneFrame(side,doorW,2.13,doorX,.043,.025,state.door,true);
  if(state.window===3){
    box(side,windowW,1.47,.21,windowX,1.421,-.059,brick);
    surface(side,material,windowW,1.47,[0,0,0],windowX,1.421,.05);
    const inset=new T.Group();
    inset.position.z=.075;
    side.add(inset);
    paneFrame(inset,windowW,1.46,windowX,.69,.021,state.window);
  }
  box(side,doorW+.23,.071,.37,doorX,-.024,-.239,shellPalette.stone);
  box(side,doorW+.39,.107,.49,doorX,-.225,-.42,'#c4ad90');

  cafeBack(g,w,-D+.175,timber,material.color);
  const bulbs=[];
  for(const x of [-w*.36,w*.371]){
    cyl(g,.075,.044,x,2.03,-D+.145,brass,'metal',1,24,[Math.PI/2,0,0]);
    rod(g,[x,2.05,-D+.16],[x,2.2,-D+.36],.027,brass,'metal');
    cyl(g,.08,.072,x,2.16,-D+.37,brass,'metal');
    cyl(g,.128,.154,x,2.05,-D+.37,'#8a6e4b','original',1.47);
    const b=ell(g,.087,.045,.087,x,1.963,-D+.37,'#ddc9a6');
    const bulb=new T.MeshStandardMaterial({color:neutral,emissive:warm,emissiveIntensity:0});
    b.material=bulb;bulbs.push(bulb);
  }
  const floorPlan=new T.Group();
  buildInteriors(floorPlan,g,state,{w,d},floor,material.color,timber);
  g.add(floorPlan);
  const walk=walkableBuilding(state,{w,d},material,timber,surface);
  g.add(walk.group,walk.street);
  // The facade faces −X. The fascia ends at local Z −.135; the sign faces the street beyond it.
  const facadeZ=(doorX+windowX)*.5;
  const fasciaWidth=Math.min(7.4,d*.68);
  box(side,fasciaWidth,.653,.078,facadeZ,2.712,-.173,'#393932','matte');
  for(const y of [2.389,3.035])box(side,fasciaWidth+.045,.019,.087,facadeZ,y,-.177,'#6d6251','metal');
  const exteriorSign=nameplate(side,'Storefront sign',Math.min(5.15,d*.49),.70,facadeZ,2.726,-.223,Math.PI);
  const frontLamp=new T.PointLight('#ffdba1',0,6,2);
  frontLamp.position.set(-W-2.25,2.45,-doorX-.5);
  g.add(frontLamp);
  scene.add(g);
  return {g,exteriorSign,frontLamp,facadeZ:-facadeZ,bulbs,floorPlan,walk};
}

function ambianceGrid(parent){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{tint:{value:new T.Color('#a49c8c')},alpha:{value:.38}},
    vertexShader:'varying vec2 pt; void main(){pt=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 pt; uniform vec3 tint; uniform float alpha; void main(){vec2 p=pt/0.62;vec2 q=abs(fract(p-0.5)-0.5)/fwidth(p);float l=1.0-min(min(q.x,q.y),1.0);float f=1.0-smoothstep(12.5,23.0,length(pt));gl_FragColor=vec4(tint,l*f*alpha); #include <colorspace_fragment> }'.replace(' #include','\n#include').replace('fragment> }','fragment>\n}'),
  });
  const grid=new T.Mesh(new T.PlaneGeometry(58,58),material); grid.rotation.x=-Math.PI/2;
  grid.position.y=-.383;parent.add(grid);
  return grid;
}
function contactShadow(parent){
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(64,64,12,64,64,64);
  gradient.addColorStop(0,'#4a38287f');gradient.addColorStop(.55,'#4a382873');gradient.addColorStop(1,'#4a382800');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.set(.18,-.379,.19);parent.add(shadow);
  return shadow;
}
function disposeGroup(group,fromShell=false){
  group.traverse(mesh=>{
    if(!mesh.isMesh) return;
    if(mesh.userData.privateGeometry||fromShell&&(mesh.geometry.type==='PlaneGeometry'||mesh.geometry.type==='ShapeGeometry'))mesh.geometry.dispose();
    if(fromShell && (mesh.userData.zoneLabel||mesh.userData.privateMap))mesh.material.map.dispose();
    if(mesh.userData.privateMaterial||fromShell&&mesh.material.polygonOffset)mesh.material.dispose();
  });
  group.removeFromParent();
}
export class StoreView {
  constructor(host,handleContextLoss){
    this.host=host;
    this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
    this.renderer.outputColorSpace=T.SRGBColorSpace;
    this.renderer.toneMapping=T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=.98;
    this.renderer.transmissionResolutionScale=host.clientWidth<660?.60:.87;
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.autoUpdate=false;
    this.renderer.shadowMap.needsUpdate=true;
    this.renderer.shadowMap.type=T.PCFShadowMap;
    this.renderInterior=interiorRenderer(this.renderer,host.clientWidth);
    this.canvas=this.renderer.domElement;
    this.canvas.setAttribute('aria-label','실시간 3D 매장');
    this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();handleContextLoss();});
    this.canvas.addEventListener('webglcontextrestored',()=>{this.renderer.shadowMap.needsUpdate=true;this.draw();});
    host.prepend(this.canvas);
    this.scene=new T.Scene();this.scene.background=new T.Color(day);
    studioEnvironment(this.scene);
    watchVisuals(models=>this.refreshAssets(models));
    this.camera=new T.OrthographicCamera(-8,8,6,-6,.1,90);
    this.insideCamera=new T.PerspectiveCamera(56,1,.085,100);
    this.activeCamera=this.camera;
    this.interiorMode=true;
    this.walkPose=null;
    this.frontMode=false;
    this.resultInterior=false;
    this.frontCamera=new T.PerspectiveCamera(38,1,.085,110);
    this.frontYaw=0;
    this.focus=new T.Vector3(0,.65,0);
    this.angle=.69;this.elevation=.65;this.zoom=1;
    this.presentation='intro';
    this.scene.add(this.environment=new T.HemisphereLight('#fff5df','#a18d78',2.05));
    this.sun=new T.DirectionalLight('#fff1d8',2.42);
    this.sun.position.set(-10,20,16);
    this.sun.castShadow=true;
    const shadowSize=host.clientWidth<660?1024:2048;
    this.sun.shadow.mapSize.set(shadowSize,shadowSize);
    Object.assign(this.sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:50});
    this.sun.shadow.radius=3.4;
    this.sun.shadow.normalBias=.034;
    this.sun.shadow.bias=-.00024;
    this.scene.add(this.sun);
    this.roomLights=Array.from({length:4},()=>new T.PointLight(warm,0,14,1.7));
    this.roomLights.forEach(light=>this.scene.add(light));
    this.windowLights=Array.from({length:3},()=>{
      const light=new T.PointLight('#d9e8ff',0,8,2);
      this.scene.add(light);
      return light;
    });
    this.walkLights=Array.from({length:6},(_,i)=>{
      const light=new T.SpotLight(warm,0,12,.93,.68,2);
      light.castShadow=i===0||i===4;
      if(light.castShadow){
        light.shadow.mapSize.set(512,512);
        light.shadow.camera.near=.24;
        light.shadow.camera.far=8;
        light.shadow.bias=-.0006;
        light.shadow.normalBias=.025;
        light.shadow.radius=2.8;
      }
      this.scene.add(light,light.target);
      return light;
    });
    const ground=new T.Mesh(new T.PlaneGeometry(90,90),new T.ShadowMaterial({color:'#554333',opacity:.20}));
    ground.rotation.x=-Math.PI/2;ground.position.y=-.387;ground.receiveShadow=true;this.scene.add(ground);
    this.grid=ambianceGrid(this.scene);
    this.shadow=contactShadow(this.scene);
    this.objects=new Map();
    this.pinMaterial=new T.LineBasicMaterial({color:'#677451',transparent:true,opacity:.95,depthTest:false});
    this.pin=new T.LineLoop(new T.BufferGeometry().setFromPoints([
      new T.Vector3(-.5,0,-.5),new T.Vector3(.5,0,-.5),new T.Vector3(.5,0,.5),new T.Vector3(-.5,0,.5),
    ]),this.pinMaterial);
    this.pin.renderOrder=20;this.pin.visible=false;this.scene.add(this.pin);
    this.dropGuide=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1,1,1)),
      new T.LineBasicMaterial({color:'#436e3c',depthTest:false}));
    this.dropGuide.visible=false;this.dropGuide.renderOrder=22;this.scene.add(this.dropGuide);
    this.ray=new T.Raycaster();
    this.floorPlane=new T.Plane(new T.Vector3(0,1,0),-.025);
    this.wallPlane=new T.Plane(new T.Vector3(0,0,1),0);
    this.measure();
    this.observer=new ResizeObserver(()=>{this.measure();this.draw();});
    this.observer.observe(host);
  }
  measure(){
    this.width=Math.max(1,this.host.clientWidth);this.height=Math.max(1,this.host.clientHeight);
    this.renderer.setSize(this.width,this.height,false);
  }
  setupCamera(camera,width,height,mode=this.presentation){
    const isIntro=mode==='intro',isExport=mode==='export', compact=width<700 || width/height<1.07;
    const aspect=width/height;
    const span=this.state?Math.max(layoutOf(this.state).w, layoutOf(this.state).d):16.4;
    const angle=isExport?.70:this.angle,el=isExport?.65:this.elevation;
    const zoom=isExport?1:this.zoom, projectedWidth=span*1.50;
    const isResult=mode==='opening'||mode==='result';
    const scale=isExport?.55:isResult?(compact?.58:.65):compact?(isIntro?.60:.56):isIntro?.68:.61;
    const heightScale=isExport?.57:isResult?.735:compact?.51:isIntro?.71:.63;
    const half=Math.max(span*heightScale,projectedWidth/aspect*scale)/zoom;
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
    camera.position.set(Math.sin(angle)*Math.cos(el)*22,Math.sin(el)*22,Math.cos(angle)*Math.cos(el)*22);
    const focus=isExport?new T.Vector3(0,.65,0):this.focus;
    camera.position.add(focus);
    camera.lookAt(focus);
    const shiftX=isIntro&&!compact ? -width*.106 : 0;
    const shiftY=isExport?0:isIntro ? -height*(compact?.115:.094) : 0;
    camera.setViewOffset(width,height,shiftX,shiftY,width,height);
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  }
  inside(){
    const editing=this.presentation==='intro'||this.presentation==='edit';
    return editing?this.interiorMode&&!this.frontMode:this.presentation==='result'&&this.resultInterior;
  }
  exterior(){
    return this.presentation==='opening'||this.presentation==='result'&&!this.resultInterior||this.frontMode&&!['opening','result'].includes(this.presentation);
  }
  setupFront(camera=this.frontCamera,width=this.width,height=this.height,zoom=this.zoom,yaw=this.frontYaw){
    const {w,d}=layoutOf(this.state);
    const aspect=width/height, fov=39;
    const span=Math.min(d*(aspect<.85?.68:.83),12.8);
    const distance=Math.max(7.1,span/(2*Math.tan(T.MathUtils.degToRad(fov/2))*aspect))/zoom;
    const center=this.shell.facadeZ-.37;
    camera.aspect=aspect;camera.fov=fov;
    camera.position.set(-w/2-Math.cos(yaw)*distance,2.07+Math.min(1.95,distance*.042),center+Math.sin(yaw)*distance);
    camera.lookAt(-w/2,1.63,center);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }
  setupInterior(camera=this.insideCamera,width=this.width,height=this.height){
    if(!this.walkPose){
      const menu=this.state.items.find(item=>item.kind==='menu');
      this.walkPose=menu&&this.menuPose(menu,true);
      if(!this.walkPose)this.placeAtEntrance();
    }
    const {x,z,yaw,pitch}=this.walkPose;
    camera.aspect=width/height;
    camera.fov=T.MathUtils.clamp(60/this.zoom,38,74);
    camera.position.set(x,1.60,z);
    const horizontal=Math.cos(pitch);
    camera.lookAt(x+Math.sin(yaw)*horizontal,1.60+Math.sin(pitch),z-Math.cos(yaw)*horizontal);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }
  placeAtEntrance(){
    const space=layoutOf(this.state),{w,d}=space;
    const rooms=areasFor(this.state,space).filter(a=>a.closed);
    const viewpoints=[[.205,.405,-.62],[.034,.43,-.45],[-.29,.43,.45],[-.07,.34,-.34]];
    for(const [u,v,yaw] of viewpoints){
      const x=w*u,z=d*v;
      if(rooms.some(a=>x>a.x0-.18&&x<a.x1+.18&&z>a.z0-.18&&z<a.z1+.18)||!this.canWalk(x,z))continue;
      this.walkPose={x,z,yaw,pitch:-.099};
      return;
    }
    this.walkPose={x:0,z:d*.444,yaw:-.40,pitch:-.099};
  }
  menuPose(item,atCounter){
    const subject=this.objects.get(item.id)?.group;
    if(!subject)return null;
    const {w,d}=layoutOf(this.state);
    const {w:width,h:height}=OBJECTS.menu;
    const startZ=Math.max(item.z+4.70,-d*.045+.20);
    const eye=new T.Vector3(),point=new T.Vector3(),ray=new T.Raycaster();
    this.shell.walk.group.updateMatrixWorld(true);
    const blockers=[this.shell.walk.group,...[...this.objects.values()].map(entry=>entry.group)];
    for(const dz of [0,.42,.90,1.50])for(const dx of [-.65,0,.70,-1.35,1.40]){
      const x=T.MathUtils.clamp(item.x+dx,-w/2+.34,w/2-.34),z=startZ+dz;
      if(!this.canWalk(x,z))continue;
      eye.set(x,1.60,z);
      const unobstructed=[-.36,0,.36].every(u=>[.22,.51,.78].every(v=>{
        point.set(item.x+width*u,item.y+height*v,item.z+.04);
        ray.set(eye,point.clone().sub(eye).normalize());
        ray.far=eye.distanceTo(point)+.08;
        let mesh=ray.intersectObjects(blockers,true).find(entry=>!entry.object.material.transparent)?.object;
        while(mesh&&mesh!==subject)mesh=mesh.parent;
        return mesh===subject;
      }));
      if(!unobstructed)continue;
      const targetX=item.x;
      const targetY=atCounter?(this.presentation==='intro'&&matchMedia('(max-width:760px)').matches?2.36:1.85):item.y+height*.50;
      return {x,z,yaw:Math.atan2(targetX-x,z-item.z),pitch:Math.atan2(targetY-eye.y,Math.hypot(targetX-x,z-item.z))};
    }
    return null;
  }
  canWalk(x,z){
    const {w,d}=layoutOf(this.state);
    const radius=.25;
    if(Math.abs(x)>w/2-radius-.04||Math.abs(z)>d/2-radius-.04)return false;
    for(const {axis,at,start,end} of this.walkWalls){
      const fixed=axis==='x'?x:z,along=axis==='x'?z:x;
      if(Math.abs(fixed-at)<radius+.078&&along>start-radius&&along<end+radius)return false;
    }
    for(const item of this.state.items){
      const data=OBJECTS[item.kind];
      if(data.mount==='wall'||data.h<.30)continue;
      const dx=x-item.x,dz=z-item.z;
      const yaw=item.rotation*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
      if(Math.abs(dx*c-dz*s)<data.w*.45+.11&&Math.abs(dx*s+dz*c)<data.d*.45+.11)return false;
    }
    return true;
  }
  walk(forward,side,distance){
    if(!this.inside()||this.presentation!=='edit')return;
    const p=this.walkPose;
    if(!p)return;
    const speed=distance/(Math.hypot(forward,side)||1);
    const dx=(Math.sin(p.yaw)*forward+Math.cos(p.yaw)*side)*speed;
    const dz=(-Math.cos(p.yaw)*forward+Math.sin(p.yaw)*side)*speed;
    const startX=p.x,startZ=p.z;
    if(this.canWalk(p.x+dx,p.z))p.x+=dx;
    if(this.canWalk(p.x,p.z+dz))p.z+=dz;
    if(startX!==p.x||startZ!==p.z)this.draw();
  }
  placementAhead(item){
    if(!this.inside()||!this.walkPose||item.mount==='wall')return [];
    const {x,z,yaw}=this.walkPose;
    const forwardX=Math.sin(yaw),forwardZ=-Math.cos(yaw);
    const near=Math.max(1.5,item.d*.5+.97,item.w*.44+.86);
    let furthest=0;
    for(let distance=.32;distance<=near+2.4;distance+=.24){
      if(!this.canWalk(x+forwardX*distance,z+forwardZ*distance))break;
      furthest=distance;
    }
    if(furthest<near-.32)return [];
    const spots=[];
    for(const distance of [near,near+.42,near+.88]){
      if(distance>furthest+.01)continue;
      spots.push([x+forwardX*distance,z+forwardZ*distance]);
    }
    return spots;
  }
  focusFixture(kind){
    const item=this.state.items.find(o=>o.kind===kind);
    if(!item)return false;
    if(kind==='menu'){
      const pose=this.menuPose(item,false);
      if(!pose)return false;
      this.walkPose=pose;
      this.frontMode=false;this.interiorMode=true;
      const aspect=this.width/this.height;
      const fitFov=T.MathUtils.radToDeg(2*Math.atan(OBJECTS.menu.w*.58/((pose.z-item.z)*aspect)));
      this.zoom=Math.min(this.width<640?1.36:1.17,60/fitFov);
      this.lighting();this.draw();
      return true;
    }
    const subject=this.objects.get(item.id)?.group;
    if(!subject)return false;
    const espressoBar=kind==='cafe-feature';
    const yaw=T.MathUtils.degToRad(item.rotation);
    const {h}=OBJECTS[kind];
    const counterHeight={'kitchen-sink':.93,'cafe-pickup':.90,'cafe-self':.93,'cafe-return':.92,'cafe-blender':1.08,
      'cafe-feature':1.27,'cafe-case':1.12,'cafe-kiosk':1.28,'cafe-checkout':.91,'coffee-backbar':1.18};
    const target=new T.Vector3(item.x,counterHeight[kind]??h*.65,item.z);
    const offset=espressoBar?.31:kind==='cafe-blender'?.18:0;
    target.x-=Math.cos(yaw)*offset;target.z+=Math.sin(yaw)*offset;
    const eye=new T.Vector3();
    const blockers=[this.shell.walk.group,...[...this.objects.values()].map(entry=>entry.group)];
    const ray=new T.Raycaster();
    const nearby=[[2.24,.30],[2.24,-.30],[2.24,0],[1.80,.14],[1.80,-.14],[1.48,0],[2.65,.53],[2.65,-.53]];
    const sides=espressoBar?[Math.PI,0]:[0];
    for(const side of sides)for(const [distance,offset] of nearby){
      const x=item.x+Math.sin(yaw+side+offset)*distance;
      const z=item.z+Math.cos(yaw+side+offset)*distance;
      if(!this.canWalk(x,z))continue;
      eye.set(x,1.60,z);
      ray.set(eye,target.clone().sub(eye).normalize());
      ray.far=eye.distanceTo(target)+(kind==='coffee-backbar'?.31:.08);
      const hit=ray.intersectObjects(blockers,true).find(entry=>!entry.object.material.transparent);
      let model=hit?.object;
      while(model&&model!==subject)model=model.parent;
      if(!model)continue;
      this.walkPose={x,z,yaw:Math.atan2(target.x-x,z-target.z),pitch:Math.atan2(target.y-eye.y,Math.hypot(x-target.x,z-target.z))};
      this.frontMode=false;this.interiorMode=true;this.zoom=1;
      this.lighting();this.draw();
      return true;
    }
    return false;
  }
  positionInZone(zone){
    const {x0,x1,z0,z1}=zone;
    const subject=zone.key==='bar'?this.state.items.find(item=>item.kind==='cafe-feature'):null;
    const tx=subject?.x??(x0+x1)*.5,tz=subject?.z??z0+(z1-z0)*.32;
    const lookY=subject?T.MathUtils.clamp(OBJECTS[subject.kind].h*.62,.85,1.34):1.23;
    const spots=[[.43,.80],[.63,.75],[.22,.79],[.79,.63],[.42,.56],[.51,.91],[.35,.38]];
    for(const [u,v] of spots){
      const x=x0+(x1-x0)*u,z=z0+(z1-z0)*v;
      if(this.canWalk(x,z)&&Math.hypot(tx-x,tz-z)>1.64){
        const pitch=Math.atan2(lookY-1.60,Math.hypot(tx-x,tz-z));
        this.walkPose={x,z,yaw:Math.atan2(tx-x,z-tz),pitch};
        this.zoom=1;
        return;
      }
    }
  }
  refreshAssets(ids){
    if(!this.state)return;
    let replaced=false;
    for(const item of this.state.items){
      if(!ids.has(item.kind))continue;
      const entry=this.objects.get(item.id);
      if(entry){entry.key='';replaced=true;}
    }
    if(replaced)this.apply(this.state,this.selected);
    else this.draw();
  }
  apply(state, selected=null){
    this.state=state;
    const {w,d}=layoutOf(state);
    const shellKey=[state.styleVersion,state.industry,state.roomMode,state.layout,state.wall,state.floor,state.window,state.door].join('|');
    if(shellKey!==this.shellKey){
      if(this.shell){
        this.shell.exteriorSign.material.map?.dispose();
        this.shell.bulbs.forEach(material=>material.dispose());
        this.shell.walk.material.dispose();
        disposeGroup(this.shell.g,true);
      }
      this.shell=buildShell(state,this.scene);
      this.walkWalls=dividerSegments(areasFor(state,{w,d}),{w,d});
      this.walkVisibility=null;
      if(this.walkPose&&!this.canWalk(this.walkPose.x,this.walkPose.z))this.walkPose=null;
      this.walkLights.forEach((light,i)=>{
        const f=this.shell.walk.lamps[i];
        light.position.set(f.x,f.y,f.z);
        light.target.position.set(f.x,.14,f.z);
      });
      this.renderer.shadowMap.needsUpdate=true;
      this.shellKey=shellKey;this.signKey='';
      this.shadow.scale.set(w*1.52,d*1.55,1);
      this.windowLights.forEach((light,i)=>light.position.set(-w/2-.65,1.83,-d*.115+(i-1)*d*.159));
      this.roomLights.forEach((light,i)=>light.position.set(w*(i%2?.28:-.29),2.42,d*(i<2?-.29:.25)));
    }
    const signKey=JSON.stringify([state.signage,state.name]);
    if(signKey!==this.signKey){
      const {material,geometry}=this.shell.exteriorSign,{width,height}=geometry.parameters;
      material.map?.dispose();
      const map=new T.CanvasTexture(drawSign(state.signage,state.name,false,width/height));
      map.colorSpace=T.SRGBColorSpace;
      material.map=map;material.emissiveMap=map;
      material.emissive.set('#fff0ce');material.needsUpdate=true;
      this.signKey=signKey;
    }
    const ids=new Set(state.items.map(item=>item.id));
    for(const [id,entry] of this.objects)if(!ids.has(id)){
      disposeGroup(entry.group);this.objects.delete(id);
      this.renderer.shadowMap.needsUpdate=true;
    }
    for(const item of state.items){
      const key=item.kind+item.color+item.material;
      let entry=this.objects.get(item.id);
      if(entry?.key!==key){
        if(entry)disposeGroup(entry.group);
        const data=OBJECTS[item.kind];
        const group=makeObject(data,item.color,item.material);
        groundedObject(group,data);
        group.userData.item=item.id;
        this.scene.add(group);
        entry={key,group};this.objects.set(item.id,entry);
        this.renderer.shadowMap.needsUpdate=true;
      }
      this.position(item);
    }
    this.lighting();
    this.select(selected);
  }
  position(item){
    const entry=this.objects.get(item.id);
    if(!entry)return;
    const position=entry.group.position, rotation=item.rotation*Math.PI/180, y=item.y+.024;
    if(position.x===item.x&&position.y===y&&position.z===item.z&&entry.group.rotation.y===rotation)return;
    position.set(item.x,y,item.z);
    entry.group.rotation.y=rotation;
    this.renderer.shadowMap.needsUpdate=true;
    entry.group.updateMatrixWorld(true);
  }
  select(id){
    this.selected=id;
    const item=this.state.items.find(o=>o.id===id);
    this.pin.visible=!!item;
    if(item)this.positionSelection(item);
    this.draw();
  }
  positionSelection(item){
    const size=OBJECTS[item.kind];
    this.pin.scale.set(size.w+.1,1,(size.mount==='wall'?size.h:size.d)+.1);
    this.pin.position.set(item.x,size.mount==='wall'?item.y+size.h/2+.024:.037,item.z+(size.mount==='wall'?.08:0));
    this.pin.rotation.set(size.mount==='wall'?Math.PI/2:0,item.rotation*Math.PI/180,0);
  }
  lighting(){
    if(!this.state)return;
    const {mode,tone,brightness}=this.state.lighting;
    const dark=mode==='night'||this.openPhase!=null;
    const lit=this.openPhase==null||this.openPhase>=2, signLit=this.openPhase==null||this.openPhase>=1;
    const color=tone==='warm'?warm:neutral;
    this.scene.background.set(dark?night:day);
    this.grid.material.uniforms.tint.value.set(dark?'#9e9b80':'#ad9e87');
    this.grid.material.uniforms.alpha.value=dark?.087:.105;
    this.scene.environmentIntensity=(dark?.075:.18)*brightness;
    this.environment.intensity=(dark?.44:.98)*(brightness*.47+.58);
    this.environment.color.set(dark?'#b6c1ce':'#e5eef8');
    this.environment.groundColor.set(dark?'#635345':'#b0a291');
    this.sun.intensity=(dark?.34:2.21)*(brightness*.52+.56);
    this.sun.color.set(dark?'#bdc8db':'#fff5e5');
    const inside=this.inside(), exterior=this.exterior();
    const lightPosition=inside||exterior?[-19,9,7]:[-10,20,16];
    if(!this.sun.position.equals(new T.Vector3(...lightPosition))){
      this.sun.position.set(...lightPosition);
      this.renderer.shadowMap.needsUpdate=true;
    }
    this.roomLights.forEach(light=>{
      light.color.set(color);
      light.intensity=lit?(inside?dark?6:.40:dark?44:4.8)*brightness:0;
    });
    this.windowLights.forEach((light,i)=>{
      light.intensity=inside&&!dark&&(this.state.window!==3||i===1)?6.8*brightness:0;
    });
    this.walkLights.forEach(light=>{
      light.color.set(color);
      light.intensity=(inside||exterior)&&lit?(dark?107:44)*brightness:0;
    });
    const ceiling=this.shell.walk.material;
    ceiling.emissive.set(color);
    ceiling.emissiveIntensity=lit?(dark?1.9:1.05)*brightness:0;
    if(inside){
      this.scene.background.set(dark?'#293338':this.shell.walk.daylight);
      this.environment.intensity=(dark?.51:.64)*brightness;
      this.environment.groundColor.set(dark?'#958274':'#c4b8a6');
      this.scene.environmentIntensity=(dark?.27:.36)*brightness;
      this.sun.intensity=(dark?.04:2.25)*brightness;
      this.sun.color.set(dark?'#cad6eb':'#fff7ed');
      this.shell.walk.ceiling.emissiveIntensity=(dark&&lit?.055:.075)*brightness;
    }
    this.shell.bulbs.forEach(bulb=>{
      bulb.emissive.set(color);bulb.emissiveIntensity=lit?(dark?1.1:.31)*brightness:0;
    });
    this.shell.exteriorSign.material.emissiveIntensity=signLit&&dark?1.18:dark?0:.28;
    this.shell.frontLamp.intensity=exterior&&dark&&signLit?9*brightness:0;
  }
  view(mode) {
    if(mode==='opening'){
      this.resultInterior=false;
      this.frontYaw=-.14;
      this.zoom=1;
      this.openPhase=0;
    }
    this.presentation=mode;
    if(this.state)this.lighting();
    this.draw();
  }
  draw(){
    if(!this.width||!this.state)return;
    const inside=this.inside(),exterior=this.exterior();
    this.applyViewVisibility(inside,exterior);
    if(inside){
      this.setupInterior();
      this.activeCamera=this.insideCamera;
    }else if(exterior){
      this.setupFront();
      this.activeCamera=this.frontCamera;
    }else{
      this.setupCamera(this.camera,this.width,this.height);
      this.activeCamera=this.camera;
    }
    this.renderFrame(this.activeCamera,inside);
    this.onDraw?.();
  }
  renderFrame(camera,inside){
    if(inside&&this.renderInterior)this.renderInterior(this.scene,camera);
    else this.renderer.render(this.scene,camera);
  }
  applyViewVisibility(inside,exterior){
    const full=inside||exterior;
    const key=inside?'interior':exterior?'exterior':'plan';
    if(this.walkVisibility===key)return;
    this.walkVisibility=key;
    this.shell.walk.group.visible=full;
    this.shell.walk.street.visible=full;
    this.shell.walk.opposite.visible=inside;
    this.shell.floorPlan.visible=!full;
    this.grid.visible=!full;
    this.shadow.visible=!full;
    this.shell.exteriorSign.visible=exterior;
    this.renderer.shadowMap.needsUpdate=true;
  }
  hit(event){
    this.pointRay(event);
    const hits=this.ray.intersectObjects([...this.objects.values()].map(o=>o.group),true);
    const wall=this.inside()?this.ray.intersectObject(this.shell.walk.group,true)[0]?.distance:undefined;
    for(const hit of hits){
      if(wall!==undefined&&hit.distance>=wall-.01)return null;
      let mesh=hit.object;
      while(mesh&&!mesh.userData.item)mesh=mesh.parent;
      if(mesh)return mesh.userData.item;
    }
    return null;
  }
  pointRay(event){
    const r=this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new T.Vector2((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1),this.activeCamera);
  }
  intersect(event,item){
    this.pointRay(event);
    const plane=OBJECTS[item.kind].mount==='wall'?this.wallPlane:this.floorPlane;
    if(plane===this.wallPlane)plane.constant=-item.z;
    return this.ray.ray.intersectPlane(plane,new T.Vector3());
  }
  placementAnchor(item){
    const rect=this.canvas.getBoundingClientRect();
    const height=OBJECTS[item.kind].mount==='wall'?item.y+OBJECTS[item.kind].h/2:.025;
    const point=new T.Vector3(item.x,height,item.z).project(this.activeCamera);
    return {clientX:rect.left+(point.x+1)*rect.width/2,clientY:rect.top+(1-point.y)*rect.height/2};
  }
  objectDropPoint(event,kind){
    if(this.exterior())return null;
    this.pointRay(event);
    const {w,d}=layoutOf(this.state);
    if(OBJECTS[kind].mount==='wall'){
      this.wallPlane.constant=d/2-.18;
      const point=this.ray.ray.intersectPlane(this.wallPlane,new T.Vector3());
      return point&&Math.abs(point.x)<=w/2&&point.y>=.20&&point.y<=3.10?point:null;
    }
    const point=this.ray.ray.intersectPlane(this.floorPlane,new T.Vector3());
    return point&&Math.abs(point.x)<=w/2&&Math.abs(point.z)<=d/2?point:null;
  }
  previewDrop(item,valid=true){
    const guide=this.dropGuide;
    if(!item&&!guide.visible)return;
    if(item){
      const size=OBJECTS[item.kind];
      guide.scale.set(size.w+.045,Math.max(.03,size.h)+.025,size.d+.045);
      guide.rotation.y=item.rotation*Math.PI/180;
      guide.position.set(item.x,item.y+size.h/2+.025,item.z);
      guide.material.color.set(valid?'#436e3c':'#aa483c');
    }
    guide.visible=!!item;this.draw();
  }
  toolbarPosition(item){
    const {h}=OBJECTS[item.kind];
    const projected=new T.Vector3(item.x,item.y+h+.16,item.z).project(this.activeCamera);
    if(this.inside()&&(projected.z>1||projected.z< -1||Math.abs(projected.x)>1.09||Math.abs(projected.y)>1.16))return null;
    return [(projected.x+1)*this.width/2,(1-projected.y)*this.height/2];
  }
  orbit(dx,dy){
    if(this.exterior()){
      this.frontYaw=T.MathUtils.clamp(this.frontYaw+dx*.003,-.46,.46);
      this.draw();
      return;
    }
    if(this.inside()&&this.walkPose){
      this.walkPose.yaw-=dx*.0048;
      this.walkPose.pitch=T.MathUtils.clamp(this.walkPose.pitch-dy*.0041,-.86,.73);
      this.draw();
      return;
    }
    this.angle-=dx*.007;
    this.elevation=Math.max(.18,Math.min(1.28,this.elevation+dy*.006));
    this.draw();
  }
  magnify(multiplier){
    this.zoom=this.inside()?T.MathUtils.clamp(this.zoom*multiplier,.82,1.55):T.MathUtils.clamp(this.zoom*multiplier,.67,2.3);
    this.draw();
  }
  focusArea(zone){
    if(this.exterior()){
      this.setExterior(false);
      this.interiorMode=true;
      this.lighting();
    }
    if(this.inside()){
      this.positionInZone(zone);
      this.draw();
      return;
    }
    const {x0,x1,z0,z1}=zone;
    this.focus.set((x0+x1)/2,.55,(z0+z1)/2);
    const {w,d}=layoutOf(this.state);
    this.zoom=Math.min(2.27,Math.max(1.25,Math.max(w,d)/Math.max(x1-x0,z1-z0)*.87));
    this.draw();
  }
  setExterior(enabled){
    this.frontMode=enabled;
    this.frontYaw=enabled?-.15:0;
    this.zoom=1;
    this.lighting();
    this.draw();
  }
  toggleResultInterior(){
    this.resultInterior=!this.resultInterior;
    this.zoom=1;
    this.lighting();
    this.draw();
  }
  toggleInterior(){
    if(this.frontMode){this.frontMode=false;this.interiorMode=true;}
    else this.interiorMode=!this.interiorMode;
    this.zoom=1;
    this.lighting();
    this.draw();
  }
  reset(){
    this.walkPose=null;this.frontYaw=0;
    this.angle=.69;this.elevation=.65;this.zoom=1;this.focus.set(0,.65,0);this.draw();
  }
  animateOpen(reduced){
    let token={};this.animation=token;
    const start=performance.now();
    return new Promise(resolve=>{
      const frame=(now)=>{
        if(this.animation!==token){resolve(false);return;}
        const ms=reduced?1500:now-start;
        const t=Math.min(1,ms/710),ease=1-(1-t)**3;
        this.frontYaw=-.29+.14*ease;
        this.zoom=.95+.05*ease;
        this.openPhase=ms<410?0:ms<940?1:2;
        this.lighting();this.draw();
        if(ms<1500)requestAnimationFrame(frame);else resolve(true);
      };
      requestAnimationFrame(frame);
    });
  }
  leaveOpening(){
    this.animation=null;this.openPhase=null;this.lighting();this.draw();
  }
  snapshot(width,height,side='exterior'){
    const exterior=side==='exterior';
    const camera=new T.PerspectiveCamera(56,1,.085,110);
    const oldPose=this.walkPose,oldZoom=this.zoom,oldResult=this.resultInterior;
    const wasVisible=this.pin.visible,aspect=this.renderer.getPixelRatio(),canvas=this.canvas;
    try{
      this.zoom=1;
      this.resultInterior=!exterior;
      this.lighting();
      this.applyViewVisibility(!exterior,exterior);
      if(exterior)this.setupFront(camera,width,height,1,-.13);
      else {
        this.placeAtEntrance();
        this.setupInterior(camera,width,height);
      }
      this.pin.visible=false;
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(width,height,false);
      this.renderFrame(camera,!exterior);
      const copy=document.createElement('canvas');copy.width=width;copy.height=height;
      copy.getContext('2d').drawImage(canvas,0,0);
      return copy;
    }finally{
      this.walkPose=oldPose;this.zoom=oldZoom;this.resultInterior=oldResult;this.pin.visible=wasVisible;
      this.renderer.setPixelRatio(aspect);this.measure();this.lighting();this.draw();
    }
  }

}

let thumbRenderer, thumbScene, thumbCamera;
const thumbs=new Map();
watchVisuals(models=>{
  if(models.size)models.forEach(id=>thumbs.delete(id));
  else thumbs.clear();
});
export function objectThumb(id) {
  if(thumbs.has(id))return thumbs.get(id);
  if(!thumbRenderer){
    thumbRenderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    thumbRenderer.setSize(256,144,false);
    thumbRenderer.transmissionResolutionScale=.55;
    thumbRenderer.toneMapping=T.ACESFilmicToneMapping;
    thumbRenderer.toneMappingExposure=1.12;
    thumbCamera=new T.OrthographicCamera(-1.36,1.36,.765,-.765,.01,20);
    thumbScene=new T.Scene();
    studioEnvironment(thumbScene);
    thumbScene.environmentIntensity=.16;
    thumbScene.add(new T.HemisphereLight('#fff5de','#978570',2.35));
    const light=new T.DirectionalLight('#fff2db',2.7);
    light.position.set(-3,6,5);thumbScene.add(light);
  }
  const item=OBJECTS[id],group=makeObject(item);
  const box=new T.Box3().setFromObject(group),size=box.getSize(new T.Vector3()), center=box.getCenter(new T.Vector3());
  group.position.sub(center);
  const zoom=1.19/Math.max(.78,size.x*.69+size.z*.36,size.y);
  thumbCamera.zoom=zoom;thumbCamera.position.set(2.5,1.75,3.3);
  thumbCamera.lookAt(0,.015,0);thumbCamera.updateProjectionMatrix();
  thumbScene.add(group);
  thumbRenderer.render(thumbScene,thumbCamera);
  const image=thumbRenderer.domElement.toDataURL('image/png');
  disposeGroup(group);
  thumbs.set(id,image);return image;
}
