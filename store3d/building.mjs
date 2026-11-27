import * as T from './vendor/three.module.min.js';
import {areasFor,dividerSegments} from './spatial.mjs';
import {box,cyl,rod,ell} from './models.mjs';

const ceilingY=3.085;
const neutral='#dedbd1';
const daylight='#e9edf0';
const metal='#3c3b36';

function cutoutWalls(group,areas,space,material,trim,surface){
  const wall=material.color;
  const height=ceilingY;
  const segments=dividerSegments(areas,space);
  const frames=new Map();
  for(const {axis,at,start,end,door} of segments){
    const span=end-start;
    if(span<=.012)continue;
    const across=axis==='z', middle=(start+end)/2;
    const x=across?middle:at,z=across?at:middle;
    box(group,across?span:.15,height,across?.15:span,x,height/2,z,wall);
    for(const side of [-1,1]){
      const offset=.076*side;
      const yaw=across?(side===1?0:Math.PI):Math.PI/2*side;
      surface(group,material,span,height,[0,yaw,0],x+(across?0:offset),height/2,z+(across?offset:0));
      box(group,across?span:.022,.106,across?.022:span,x+(across?0:offset),.058,z+(across?offset:0),trim);
    }
    if(door!=null){
      const key=at.toFixed(5)+':'+door.toFixed(5);
      const edge=Math.abs(start-door)<Math.abs(end-door)?start:end;
      if(!frames.has(key))frames.set(key,{at,door,edges:[]});
      frames.get(key).edges.push(edge);
    }
  }
  for(const {at,door,edges} of frames.values()){
    if(edges.length!==2)continue;
    const width=Math.abs(edges[1]-edges[0]);
    const doorHeight=2.16;
    box(group,width,height-doorHeight,.15,door,(height+doorHeight)/2,at,wall);
    for(const sign of [-1,1])surface(group,material,width,height-doorHeight,
      [0,sign===1?0:Math.PI,0],door,(height+doorHeight)/2,at+.076*sign);
    for(const e of edges)box(group,.061,doorHeight+.035,.236,e,doorHeight/2,at,trim);
    box(group,width+.092,.067,.228,door,doorHeight,at,trim);
    box(group,width,.016,.23,door,.031,at,'#aaa297');
  }
  for(const region of areas.filter(a=>a.closed)){
    const x=region.x0+(region.x1-region.x0)*region.door;
    const forward=region.z0>0?-1:1;
    const z=(forward===1?region.z1:region.z0)+.084*forward;
    const c=document.createElement('canvas');c.width=512;c.height=142;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#ece7db';ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle='#383f3a';ctx.font='600 78px "Store Hangul", sans-serif';
    ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(region.name,256,74,470);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const plaque=new T.Mesh(new T.PlaneGeometry(.68,.188),new T.MeshBasicMaterial({map}));
    plaque.position.set(x,2.32,z);plaque.rotation.y=forward===1?0:Math.PI;
    plaque.userData.privateMaterial=true;plaque.userData.privateMap=true;
    group.add(plaque);
  }
}

function ambientStreet(street,opposite,{w,d},surface){
  const facade=-w/2, sidewalkWidth=3.4, roadWidth=6.4, farSidewalkWidth=2.5;
  const curb=facade-sidewalkWidth, farCurb=curb-roadWidth;
  const buildingLine=farCurb-farSidewalkWidth;
  const length=d+44;
  const road={id:'street-asphalt',color:'#6b6865',pattern:'grain'};
  const paving={id:'street-paving',color:'#b5ad9d',pattern:'tile'};

  box(street,roadWidth,.10,length,curb-roadWidth/2,-.155,0,'#656362');
  surface(street,road,roadWidth,length,[-Math.PI/2,0,0],curb-roadWidth/2,-.104,0,true);
  for(const [edge,width] of [[facade,sidewalkWidth],[farCurb,farSidewalkWidth]]){
    const center=edge-width/2;
    box(street,width,.18,length,center,-.16,0,'#b5ad9d');
    surface(street,paving,width,length,[-Math.PI/2,0,0],center,-.069,0,true);
  }
  for(const x of [curb+.075,farCurb-.075]){
    box(street,.15,.2,length,x,-.155,0,'#c2bbae');
  }
  for(const x of [facade-.39,buildingLine+.44]){
    box(street,.16,.012,length,x,-.061,0,'#9d978c');
  }
  for(let z=-length/2+1.6;z<length/2-1;z+=4.25){
    box(street,.095,.006,1.65,curb-roadWidth/2,-.100,z,'#cbcbc4','matte');
  }

  // The opposite row begins behind its own sidewalk so the road reads as a separate band.
  const bay=3.65,count=Math.ceil(length/bay);
  for(let i=0;i<count;i++){
    const z=(i-(count-1)/2)*bay;
    const height=5.8+[0,.68,1.31,.19][i%4];
    const facadeColor=['#bab0a2','#c7b7a6','#a9afab','#c8baa7'][i%4];
    const lowerColor=['#53594e','#6d6255','#555d5d','#756554'][i%4];
    box(opposite,5.2,height,bay-.018,buildingLine-2.6,height/2-.08,z,facadeColor,'matte');
    box(opposite,.055,2.75,bay-.42,buildingLine+.02,1.35,z,lowerColor,'matte');
    box(opposite,.032,1.52,bay-1.01,buildingLine+.059,1.31,z,i%3?'#57676a':'#5e635e','matte');
    box(opposite,.046,1.56,.048,buildingLine+.083,1.29,z,'#373a36','metal');
    box(opposite,.22,.085,bay-.59,buildingLine+.08,.54,z,'#9e9486','matte');
    box(opposite,.17,.20,bay-.32,buildingLine+.085,2.84,z,lowerColor,'matte');
    for(const offset of [-.78,.78]){
      box(opposite,.045,1.32,1.02,buildingLine+.032,4.18,z+offset,'#5e6e72','matte');
      box(opposite,.055,1.38,.040,buildingLine+.059,4.16,z+offset,'#d6cbbd','matte');
      box(opposite,.12,.083,1.13,buildingLine+.075,3.47,z+offset,'#c9bdac','matte');
    }
    box(opposite,.16,.16,bay-.035,buildingLine+.06,height-.37,z,'#b1a89d','matte');
  }
  for(const z of [-d*.37,d*.17,d*.64]){
    const x=farCurb-.67;
    box(opposite,.77,.025,.84,x,-.054,z,'#736f66');
    rod(opposite,[x,-.045,z],[x+.07,3.22,z-.09],.095,'#65574a','wood');
    for(let i=0;i<13;i++){
      const angle=i*2.399;
      ell(opposite,.45+i%3*.092,.36+i%3*.079,.43,x+Math.cos(angle)*.62,2.89+i%5*.20,z+Math.sin(angle)*.69,
        ['#6f7855','#818861','#687756','#73805f'][i%4],'matte');
    }
  }
}

function luminaires(group,space){
  const {w,d}=space;
  const points=[[-w*.28,-d*.27],[w*.23,-d*.27],[-w*.28,d*.07],[w*.23,d*.07],[-w*.28,d*.34],[w*.23,d*.34]];
  // Real fittings remain visible from walking height. Illumination is updated by the scene.
  const material=new T.MeshStandardMaterial({color:'#f4eee0',emissive:'#fff6e5',emissiveIntensity:.0,roughness:.51});
  const lamps=[];
  for(let i=0;i<points.length;i++){
    const [x,z]=points[i];
    const pendant=i>=2;
    if(pendant){
      cyl(group,.085,.032,x,ceilingY-.016,z,metal,'metal');
      cyl(group,.012,.47,x,ceilingY-.25,z,metal,'metal');
      cyl(group,.206,.105,x,ceilingY-.51,z,metal,'metal',1.39);
      cyl(group,.283,.037,x,ceilingY-.583,z,metal,'metal',1.06);
      cyl(group,.245,.012,x,ceilingY-.604,z,'#f9e8cd').material=material;
    }else{
      box(group,.64,.035,.31,x,ceilingY-.025,z,metal);
      box(group,.57,.009,.249,x,ceilingY-.048,z,'#fff1d7').material=material;
    }
    lamps.push({x,z,y:pendant?2.40:2.87});
  }
  // Ceiling track, three directional housings and the visible lens over the bar.
  const railX=-w*.256, railZ=-d*.269;
  box(group,3.05,.033,.067,railX,ceilingY-.023,railZ,'#393b35','matte');
  for(const offset of [-1.15,0,1.15]){
    const x=railX+offset;
    box(group,.11,.041,.057,x,ceilingY-.058,railZ,'#353633','matte');
    rod(group,[x,ceilingY-.081,railZ],[x,ceilingY-.145,railZ+.031],.014,metal,'brushed');
    const aim=[.38,0,0];
    cyl(group,.046,.123,x,ceilingY-.179,railZ+.046,metal,'matte',1.1,24,aim);
    cyl(group,.037,.009,x,ceilingY-.237,railZ+.024,'#f4dca6','bulb',1,24,aim);
  }
  for(const [x,z] of [[0,d*.25],[w*.01,-d*.24]]){
    box(group,.62,.023,.255,x,ceilingY-.017,z,'#a9a9a0');
    for(let j=0;j<8;j++)box(group,.48,.015,.011,x,ceilingY-.034,z+(j-3.5)*.021,'#676c66');
  }
  return {material,lamps};
}

export function walkableBuilding(state,space,material,trim,surface){
  const group=new T.Group(),street=new T.Group(),opposite=new T.Group();
  street.add(opposite);
  const {w,d}=space;
  const wall=material.color;
  const ceiling=box(group,w,.108,d,0,ceilingY+.055,0,neutral);
  ceiling.material=new T.MeshStandardMaterial({
    color:'#eae5d9',roughness:.94,emissive:'#aca99c',emissiveIntensity:.34,
  });
  ceiling.userData.privateMaterial=true;
  box(group,.16,ceilingY,d,w/2,ceilingY/2,0,wall);
  surface(group,material,d,ceilingY,[0,-Math.PI/2,0],w/2-.082,ceilingY/2,0);
  box(group,w,ceilingY,.16,0,ceilingY/2,d/2,wall);
  surface(group,material,w,ceilingY,[0,Math.PI,0],0,ceilingY/2,d/2-.082);
  box(group,.03,.102,d,w/2-.101,.058,0,trim);
  box(group,w,.102,.03,0,.058,d/2-.102,trim);
  // A wood dado continues the lounge finish along both interior perimeter walls.
  const panels={id:'cafe-side-panel',color:'#b38f6b',pattern:'joinery'};
  surface(group,panels,d-.10,.83,[0,-Math.PI/2,0],w/2-.110,.475,0);
  surface(group,panels,w-.10,.83,[0,Math.PI,0],0,.475,d/2-.110);
  for(let z=-d/2+.62;z<d/2-.15;z+=.61)
    box(group,.024,.834,.010,w/2-.113,.471,z,'#8b6d54','satinOak');
  for(let x=-w/2+.62;x<w/2-.15;x+=.61)
    box(group,.010,.834,.024,x,.471,d/2-.113,'#8b6d54','satinOak');
  const handrail='#937454';
  box(group,.069,.046,d-.087,w/2-.117,.915,0,handrail,'wood');
  box(group,w-.087,.046,.069,0,.915,d/2-.117,handrail,'wood');
  const areas=areasFor(state,space);
  cutoutWalls(group,areas,space,material,trim,surface);
  ambientStreet(street,opposite,space,surface);
  const structure=new Set(group.children.filter(node=>node.isMesh&&node.geometry.type==='BoxGeometry'&&
    (node.scale.y>1.1||node===ceiling)));
  const fixed=luminaires(group,space);
  group.traverse(node=>{if(node.isMesh)node.castShadow=structure.has(node);});
  // Structural walls and ceiling occlude the sun. Street scenery is too distant
  // to contribute to the interior shadow map.
  street.traverse(node=>{if(node.isMesh)node.castShadow=false;});
  return {...fixed,group,street,opposite,daylight,ceiling:ceiling.material};
}
