import {OBJECTS} from './catalog.mjs';

// All distances in the placement model are metres.
function bounds(item){
  const data=OBJECTS[item.kind], bearing=item.rotation*Math.PI/180;
  const c=Math.abs(Math.cos(bearing)),s=Math.abs(Math.sin(bearing));
  const halfX=(data.w*c+data.d*s)/2,halfZ=(data.w*s+data.d*c)/2;
  return {x0:item.x-halfX,z0:item.z-halfZ,x1:item.x+halfX,z1:item.z+halfZ};
}
function overlaps(a,b,margin=0){
  return a.x1+margin>b.x0&&a.x0-margin<b.x1&&a.z1+margin>b.z0&&a.z0-margin<b.z1;
}
function frontSpace(item,depth,extraWidth=0){
  const {w,d}=OBJECTS[item.kind],bearing=item.rotation*Math.PI/180;
  const xAxis=Math.sin(bearing),zAxis=Math.cos(bearing),offset=d/2+depth/2+.018;
  const x=item.x+xAxis*offset,z=item.z+zAxis*offset;
  const halfX=((w+extraWidth)*Math.abs(zAxis)+depth*Math.abs(xAxis))/2;
  const halfZ=((w+extraWidth)*Math.abs(xAxis)+depth*Math.abs(zAxis))/2;
  return {x0:x-halfX,x1:x+halfX,z0:z-halfZ,z1:z+halfZ};
}
const physical=item=>OBJECTS[item.kind].mount==='floor'&&OBJECTS[item.kind].h>.09;
const chair=item=>OBJECTS[item.kind].category==='chair'&&item.kind!=='bench';
const seatAccess=item=>frontSpace({...item,rotation:item.rotation+180},.73,.24);
const smallDecor=new Set(['grinder','cups','pastry','cbean','teaSet']);
export function blocksSeatAccess(item,items,space,areas){
  if(!physical(item)||(OBJECTS[item.kind].category!=='decor'&&!smallDecor.has(item.kind)))return false;
  const rect=bounds(item);
  const hasRearRooms=areas.some(area=>area.closed&&area.z0<0);
  return items.some(other=>chair(other)&&overlaps(rect,seatAccess(other),.04))||
    areas.some(area=>routesFor(area,{...space,main:area.key==='cafe',hasRearRooms}).some(route=>overlaps(rect,route)));
}
const offsets=[0,.25,-.25,.50,-.50,.75,-.75,1,-1,1.25,-1.25,1.5,-1.5,1.75,-1.75,2,-2];
const candidates=offsets.flatMap(dx=>offsets.map(dz=>[dx,dz])).sort((a,b)=>
  a[0]**2+a[1]**2-b[0]**2-b[1]**2);

function routesFor(zone,scope){
  const {w,d,main,hasRearRooms}=scope;
  const {x0,x1,z0,z1,key}=zone;
  if(zone.closed){
    const x=x0+(x1-x0)*zone.door;
    const depth=Math.min(1.56,(z1-z0)*.33);
    return [{x0:x-.67,x1:x+.67,z0:z0>0?z0:z1-depth,z1:z0>0?z0+depth:z1}];
  }
  if(!main||['bar','stock','baking'].includes(key))return [];
  const spine=0,entryZ=d*.377,landingEnd=-w/2+2.35;
  const routes=[{x0:spine-.70,x1:spine+.70,z0,z1},
    {x0:landingEnd,x1:spine+.68,z0:entryZ-1.01,z1:entryZ+.51},
    {x0:-w/2,x1:landingEnd,z0:entryZ-1.11,z1:entryZ+1.11}];
  if(hasRearRooms)routes.push({x0,x1,z0,z1:z0+1.28});
  return routes;
}

export function planner(areas,space,items,create,hasMain,limit){
  const occupied=items.filter(physical).map(bounds);
  const reserved=items.filter(chair).map(seatAccess);
  const hasRearRooms=areas.some(a=>a.closed&&a.z0<0);
  return function forZone(zone){
    const routes=routesFor(zone,{...space,main:hasMain && zone===areas.at(-1),hasRearRooms});
    const width=zone.x1-zone.x0,depth=zone.z1-zone.z0;
    const arrival={x0:-space.w/2,x1:-space.w/2+4.05,z0:space.d*.145,z1:space.d/2};
    function group(parts,u,v,angle=0,{flex=1.5,frontClearance=0}={}){
      const anchorX=zone.x0+u*width,anchorZ=zone.z0+v*depth;
      const yaw=angle*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
      const physicalParts=parts.filter(([kind])=>OBJECTS[kind].mount==='floor');
      if(!physicalParts.length||items.length+physicalParts.length>limit)return false;
      for(const [dx,dz] of candidates){
        if(Math.hypot(dx,dz)>flex+.001)break;
        const arranged=physicalParts.map(([kind,lx,lz,rotation=0])=>create(kind,anchorX+dx+lx*c+lz*s,anchorZ+dz+lz*c-lx*s,((rotation+angle)%360+360)%360));
        const shapes=arranged.filter(physical).map(bounds);
        const fits=b=>b.x0>=zone.x0+.08&&b.x1<=zone.x1-.08&&b.z0>=zone.z0+.08&&b.z1<=zone.z1-.08;
        if(!shapes.every(fits))continue;
        const dining=zone.key==='cafe'&&physicalParts.some(([kind])=>['table','chair'].includes(OBJECTS[kind].category));
        if(dining&&shapes.some(b=>overlaps(b,arrival)))continue;
        const approaches=frontClearance?arranged.map(item=>frontSpace(item,frontClearance)):[];
        if(approaches.some(b=>!fits(b)||occupied.some(o=>overlaps(b,o,.015))))continue;
        const seatApproaches=arranged.filter(chair).map(seatAccess);
        if(seatApproaches.some(b=>!fits(b)||occupied.some(o=>overlaps(b,o,.03))))continue;
        if(shapes.some((b,i)=>routes.some(r=>overlaps(b,r))||occupied.some(o=>overlaps(b,o,.105))||reserved.some(o=>overlaps(b,o,.015))||
          shapes.slice(0,i).some(o=>overlaps(b,o,.005))))continue;
        items.push(...arranged);
        occupied.push(...shapes);
        reserved.push(...approaches,...seatApproaches);
        return true;
      }
      return false;
    }
    return {
      place:(kind,u,v,angle=0,options)=>group([[kind,0,0,0]],u,v,angle,options),
      keepClear(item,depth){
        occupied.push(bounds(item));
        reserved.push(frontSpace(item,depth));
      },
      group,
    };
  };
}

export function seats(table,chair,style){
  const {w,d}=OBJECTS[table], seat=OBJECTS[chair];
  const x=w/2+seat.d/2+.18,z=d/2+seat.d/2+.18;
  const parts=[[table,0,0,0]];
  if(style==='solo'){
    parts.push([chair,0,z,180]);
  } else if(style==='banquette') {
    parts.push(['bench',0,-z,0],[chair,0,z,180]);
  } else if(style==='communal'){
    const spacing=Math.min(w*.28,.63);
    for(const row of [-1,1]){
      parts.push([chair,-spacing,row*z,row>0?180:0],[chair,spacing,row*z,row>0?180:0]);
    }
  } else {
    parts.push([chair,-x,0,90],[chair,x,0,270]);
    if(style==='four')parts.push([chair,0,-z,0],[chair,0,z,180]);
  }
  return parts;
}
