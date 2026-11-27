import {areasFor,dividerSegments,ROOM_MODES} from './spatial.mjs';
import {furnish,placeKiosk,placeExitReturn} from './zone-furniture.mjs';
import {blocksSeatAccess,planner} from './preset-layout.mjs';
import {CAFE_DESIGN,PREVIOUS_PICKUP} from './presets.mjs';
import {LAYOUTS, FLOORS, WALLS, DOORS, WINDOWS, SIGNS, MATERIALS, CAFE, OBJECTS} from './catalog.mjs';

export const STORAGE = 'ufleet.cafe.v1';
export const LEGACY_STORAGE = 'ufleet.first-store.v1';
export const GRID = .25;
export const MAX_ITEMS = 100;
const PLAN_VERSION = 8;
const hex = /^#[a-f\d]{6}$/i;
const pick = (options, id, fallback) => options.some(o=>o.id===id) ? id : fallback;
const integer = (value, count) => Number.isInteger(value) && value >= 0 && value < count ? value : 0;
const number = (value, fallback=0) => Number.isFinite(value) ? value : fallback;
const clamp = (n, min, max) => Math.min(max,Math.max(min,n));
export const normalizeName = value => [...String(value ?? '').replace(/[\r\n\t]/g,' ')].slice(0,22).join('');

export function newStore() {
  return refurnishStore(initialState());
}
function initialState(){
  return {
    version:1, spaceRevision:2, planVersion:PLAN_VERSION, roomMode:'auto', styleVersion:2, industry:CAFE.id, layout:'standard', floor:CAFE.floor, wall:CAFE.wall, door:CAFE_DESIGN.door, window:CAFE_DESIGN.window,
    name:'', signage:{shape:0,foreground:'#f1e3c9',background:'#695341'},
    lighting:{mode:'day',tone:'warm',brightness:.84}, items:[],
  };
}
export function layoutOf(state) {
  return LAYOUTS.find(layout=>layout.id===state.layout) ?? LAYOUTS[0];
}
const wallCache = new Map();
function interiorWalls(state,space){
  const key=[state.industry,state.layout,state.roomMode].join(':');
  if(!wallCache.has(key))wallCache.set(key,dividerSegments(areasFor(state,space),space));
  return wallCache.get(key);
}
function clearDividers(x,z,halfW,halfD,walls,placeX,placeZ,snap){
  const clear=(X,Z)=>!walls.some(({axis,at,start,end})=>{
    if(axis==='x')return Math.abs(X-at)<halfW+.076 && Z+halfD>start-.035 && Z-halfD<end+.035;
    return Math.abs(Z-at)<halfD+.076 && X+halfW>start-.035 && X-halfW<end+.035;
  });
  if(clear(x,z))return [x,z];
  const possibleX=[x],possibleZ=[z];
  const margin=snap?GRID+.10:.10;
  for(const {axis,at,start,end} of walls){
    if(axis==='x'){
      possibleX.push(placeX(at-halfW-margin),placeX(at+halfW+margin));
      possibleZ.push(placeZ(start-halfD-margin),placeZ(end+halfD+margin));
    }else{
      possibleZ.push(placeZ(at-halfD-margin),placeZ(at+halfD+margin));
      possibleX.push(placeX(start-halfW-margin),placeX(end+halfW+margin));
    }
  }
  let chosen=[x,z],nearest=Infinity;
  for(const X of new Set(possibleX))for(const Z of new Set(possibleZ)){
    const distance=(X-x)**2+(Z-z)**2;
    if(distance<nearest&&clear(X,Z)){chosen=[X,Z];nearest=distance;}
  }
  return chosen;
}
export function itemPosition(item, state, snap = true) {
  const {w,d,mount} = OBJECTS[item.kind], space=layoutOf(state);
  if (mount === 'wall') {
    return {...item,x:clamp(snap?Math.round(item.x/GRID)*GRID:item.x,-space.w/2+w/2+.14,space.w/2-w/2-.14),
      z:-space.d/2+.16+d*.47, rotation:0,
      y:clamp(snap?Math.round(item.y/GRID)*GRID:item.y,.36,3.04-OBJECTS[item.kind].h)};
  }
  const angle = item.rotation * Math.PI / 180;
  const halfW=(Math.abs(Math.cos(angle))*w + Math.abs(Math.sin(angle))*d)/2+.07;
  const halfD=(Math.abs(Math.sin(angle))*w + Math.abs(Math.cos(angle))*d)/2+.07;
  const place = (n, half, size) => {
    const limit = size/2-half;
    return snap ? clamp(Math.round(n/GRID)*GRID,Math.ceil(-limit/GRID)*GRID,Math.floor(limit/GRID)*GRID) :
      clamp(n,-limit,limit);
  };
  const placeX = x=>place(x,halfW,space.w);
  const placeZ = z=>place(z,halfD,space.d);
  const [x,z]=clearDividers(placeX(item.x),placeZ(item.z),halfW,halfD,interiorWalls(state,space),placeX,placeZ,snap);
  return {...item,x,z,y:0};
}
let sequence = 0;
export const makeItem = (kind, state, x=0, z=.75, rotation=0, y=1.5) =>
  itemPosition({id:globalThis.crypto?.randomUUID?.() ?? 'item-'+Date.now().toString(36)+'-'+(++sequence),kind,x,z,y,rotation,
    color:OBJECTS[kind].color,material:'original'},state);

export function refurnishStore(old) {
  const state={...old,planVersion:PLAN_VERSION,items:[]};
  const space=layoutOf(state);
  const {walls}=CAFE_DESIGN;
  const spawn=(kind,x,z,rotation,y)=>makeItem(kind,state,x,z,rotation,y);
  furnish(areasFor(state,space),spawn,space,state.items,MAX_ITEMS-walls.length);
  for(const [kind,x,y] of walls)state.items.push(spawn(kind,x*space.w,0,0,y));
  return state;
}

function moveReturnToExit(state,space,areas,hall){
  const current=state.items.find(item=>item.kind==='cafe-return');
  if(!current)return state;
  const items=state.items.filter(item=>item!==current);
  const position=(_kind,x,z,rotation)=>itemPosition({...current,x,z,rotation},state);
  const {place}=planner(areas,space,items,position,true,MAX_ITEMS)(hall);
  if(!placeExitReturn(hall,place))return state;
  const moved=items.at(-1);
  if(moved.x===current.x&&moved.z===current.z&&moved.rotation===current.rotation)return state;
  return {...state,items:state.items.map(item=>item===current?moved:item)};
}

function upgradePlan(state,space,previousVersion){
  if(previousVersion>=4&&previousVersion<8){
    const [x,openZ,enclosedZ]=PREVIOUS_PICKUP[space.id];
    const pickup=state.items.find(item=>item.kind==='cafe-pickup'&&item.x===x&&(item.z===openZ||item.z===enclosedZ)&&
      item.rotation===0&&item.color===OBJECTS['cafe-pickup'].color&&item.material==='original');
    if(pickup)state.items=state.items.filter(item=>item!==pickup);
  }
  if(previousVersion>=7)return state;
  const areas=areasFor(state,space),hall=areas.at(-1);
  if(previousVersion>=6)return clearDecorPaths(state,space,areas);
  const next=moveReturnToExit(state,space,areas,hall);
  const [kind,menuX,menuY]=CAFE_DESIGN.walls[0];
  const oldMenuX=Math.round(-.355*space.w/GRID)*GRID;
  next.items=next.items.map(item=>item.kind===kind&&Math.abs(item.x-oldMenuX)<.15&&Math.abs(item.y-2)<.1
    ?itemPosition({...item,x:menuX*space.w,y:menuY},next):item);
  if(previousVersion<5&&!next.items.some(item=>item.kind==='cafe-kiosk')){
    const spawn=(id,x,z,rotation)=>makeItem(id,next,x,z,rotation);
    placeKiosk(planner(areas,space,next.items,spawn,true,MAX_ITEMS)(hall).place);
  }
  return clearDecorPaths(next,space,areas);
}

function clearDecorPaths(state,space,areas){
  let items=state.items;
  for(const item of state.items){
    if(!blocksSeatAccess(item,items,space,areas))continue;
    const zone=areas.find(a=>item.x>=a.x0&&item.x<=a.x1&&item.z>=a.z0&&item.z<=a.z1)??areas.at(-1);
    const others=items.filter(other=>other.id!==item.id);
    const place=planner(areas,space,others,(_kind,x,z,rotation)=>itemPosition({...item,x,z,rotation},state),true,MAX_ITEMS)(zone).place;
    if(place(item.kind,(item.x-zone.x0)/(zone.x1-zone.x0),(item.z-zone.z0)/(zone.z1-zone.z0),item.rotation,{flex:2})){
      const moved=others.at(-1);
      items=items.map(other=>other.id===item.id?moved:other);
    }
  }
  return items===state.items?state:{...state,items};
}

export function changeRooms(old,roomMode){
  const next={...old,roomMode};
  const space=layoutOf(next);
  next.items=old.items.map(item=>itemPosition(item,next,false));
  const previous=new Set(areasFor(old,space).filter(a=>a.closed).map(a=>a.key));
  for(const area of areasFor(next,space).filter(a=>a.closed&&!previous.has(a.key))){
    const occupants=next.items.filter(({kind,x,z})=>OBJECTS[kind].mount!=='wall'&&
      x>area.x0+.22&&x<area.x1-.22&&z>area.z0+.22&&z<area.z1-.22).length;
    if(occupants>1)continue;
    furnish([area],(kind,x,z,rotation,y)=>makeItem(kind,next,x,z,rotation,y),space,next.items,MAX_ITEMS,false);
  }
  return next;
}

export function validate(candidate) {
  if (!candidate || candidate.version!==1 || !Array.isArray(candidate.items) || (candidate.industry&&candidate.industry!==CAFE.id)) return null;
  const base = initialState();
  const oldDimensions = candidate.spaceRevision!==2;
  const state = {
    ...base,roomMode:pick(ROOM_MODES,candidate.roomMode,'auto'),
    layout:pick(LAYOUTS,candidate.layout,base.layout),floor:pick(FLOORS,candidate.floor,base.floor),
    wall:pick(WALLS,candidate.wall,base.wall),door:integer(candidate.door,DOORS.length),window:integer(candidate.window,WINDOWS.length),
    name:normalizeName(candidate.name),
    signage:{
      shape:integer(candidate.signage?.shape,SIGNS.length),
      foreground:hex.test(candidate.signage?.foreground)?candidate.signage.foreground:base.signage.foreground,
      background:hex.test(candidate.signage?.background)?candidate.signage.background:base.signage.background,
    },
    lighting:{
      mode:candidate.lighting?.mode==='night'?'night':'day',
      tone:candidate.lighting?.tone==='neutral'?'neutral':'warm',
      brightness:clamp(number(candidate.lighting?.brightness,.84),.15,1.35),
    },
  };
  const space=layoutOf(state);
  const scaleX=oldDimensions?space.w/space.previousW:1, scaleZ=oldDimensions?space.d/space.previousD:1;
  const ids = new Set();
  state.items = candidate.items.slice(0,MAX_ITEMS).filter(o=>o&&Object.hasOwn(OBJECTS,o.kind)).map(o=>{
    const fallback=makeItem(o.kind,state);
    const id=typeof o.id==='string' && /^[a-z0-9-]{1,65}$/i.test(o.id) && !ids.has(o.id)?o.id:fallback.id;
    ids.add(id);
    return itemPosition({
      ...fallback,id,x:number(o.x)*scaleX,z:number(o.z)*scaleZ,y:number(o.y,1.5),
      rotation:number(o.rotation)%360,color:hex.test(o.color)?o.color:fallback.color,
      material:MATERIALS.some(([id])=>id===o.material)?o.material:'original',
    },state,false);
  });
  return candidate.planVersion===PLAN_VERSION?state:upgradePlan(state,space,number(candidate.planVersion));
}

function compact(state) {
  return {...state,items:state.items.map(({kind,x,z,y,rotation,color,material})=>
    [kind,+x.toFixed(8),+z.toFixed(8),+y.toFixed(8),rotation,color===OBJECTS[kind].color?'':color,material==='original'?'':material])};
}
export async function shareUrl(state, url=location.href) {
  const destination=new URL(url);
  const blob = new Blob([JSON.stringify(compact(state))]);
  let stream=blob.stream(), compressed=false;
  if('CompressionStream' in globalThis){
    try{stream=stream.pipeThrough(new CompressionStream('deflate'));compressed=true;}
    catch{}
  }
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let binary = '';
  for(let i=0;i<bytes.length;i+=4096) binary += String.fromCharCode(...bytes.subarray(i,i+4096));
  destination.hash = 'store='+(compressed?'z':'j')+btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  destination.search='';
  return destination.href;
}
export async function readShare(hash) {
  if (!hash.startsWith('#store=')) return null;
  const payload=hash.slice(7);
  if(payload.length>40000 || !/^[jz][a-z\d_-]+$/i.test(payload)) throw new Error('Invalid store link');
  const raw=Uint8Array.from(atob(payload.slice(1).replace(/-/g,'+').replace(/_/g,'/')),ch=>ch.charCodeAt(0));
  const blob = new Blob([raw]);
  const reader = (payload[0]==='z' ? blob.stream().pipeThrough(new DecompressionStream('deflate')) : blob.stream()).getReader();
  let result='', size=0;
  const decoder = new TextDecoder();
  try{
    for(let {done,value}=await reader.read(); !done; {done,value}=await reader.read()){
      size+=value.byteLength;
      if(size>65000) throw new Error('Store data exceeds expected size');
      result+=decoder.decode(value,{stream:true});
    }
    result+=decoder.decode();
  } catch (error) {
    await reader.cancel().catch(()=>{});
    throw error;
  }
  const state=JSON.parse(result);
  if (!Array.isArray(state.items)) throw new Error('Invalid items');
  state.items=state.items.filter(item=>Array.isArray(item)&&Object.hasOwn(OBJECTS,item[0])).map(([kind,x,z,y,rotation,color,material])=>({
    kind,x,z,y,rotation,color:color||OBJECTS[kind].color,material:material||'original',
  }));
  const normalized=validate(state);
  if (!normalized) throw new Error('Invalid store state');
  return normalized;
}
