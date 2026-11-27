import * as T from './vendor/three.module.min.js';

const stainless='#bac2c2';
const chrome='#d9e2e2';

function roundedRing(width,depth,radius,x,z,y){
  const ring=[];
  const centers=[[x+width/2-radius,z+depth/2-radius],[x-width/2+radius,z+depth/2-radius],
    [x-width/2+radius,z-depth/2+radius],[x+width/2-radius,z-depth/2+radius]];
  for(let corner=0;corner<4;corner++){
    const angle=corner*Math.PI/2;
    // Traverse from +X toward +Z, with tangents along the sides of the rectangle.
    const center=centers[corner];
    for(let i=0;i<=5;i++){
      const a=angle+i*Math.PI/10;
      ring.push([center[0]+Math.cos(a)*radius,y,center[1]+Math.sin(a)*radius]);
    }
  }
  return ring;
}

function bowlGeometry(item,bowlX,bowlZ,exterior=false){
  const {w,d}=item;
  const openingW=.545,openingD=.466;
  const loop=(width,depth,radius,y,x=bowlX,z=bowlZ)=>roundedRing(width,depth,radius,x,z,y);
  const rings=exterior?[
    loop(openingW+.018,openingD+.018,.052,.908),
    loop(openingW+.018,openingD+.018,.050,.887),
    loop(.496,.418,.047,.715),
    loop(.463,.382,.056,.668),
    loop(.409,.323,.071,.652),
  ]:[
    loop(w,d,.023,.917,0,0),
    loop(openingW+.034,openingD+.034,.063,.917),
    loop(openingW+.014,openingD+.014,.052,.911),
    loop(openingW,openingD,.048,.898),
    loop(.478,.401,.044,.735),
    loop(.453,.373,.055,.695),
    loop(.413,.334,.068,.672),
  ];
  const count=rings[0].length,indices=[];
  for(let row=0;row<rings.length-1;row++)for(let i=0;i<count;i++){
    const a=row*count+i,b=row*count+(i+1)%count,c=a+count,e=b+count;
    indices.push(...(exterior?[a,b,c,b,e,c]:[a,c,b,b,c,e]));
  }
  const vertices=rings.flat(),center=vertices.length;
  vertices.push([bowlX,exterior?.65:.666,bowlZ]);
  for(let i=0;i<count;i++){
    const a=center-count+i,b=center-count+(i+1)%count;
    indices.push(...(exterior?[a,b,center]:[a,center,b]));
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
  mesh.setAttribute('uv',new T.Float32BufferAttribute(vertices.flatMap(([x,y,z])=>[x,z+y*.35]),2));
  mesh.setIndex(indices);mesh.computeVertexNormals();
  return mesh;
}

export function commercialSink({b,cy,line,pipe,mesh},item,color,finish){
  const {w,d}=item;
  const x=-.367,z=.016;
  const metal=finish==='original'?'brushed':finish;
  mesh('sink-bowl',()=>bowlGeometry(item,x,z),color,metal);
  mesh('sink-bowl-exterior',()=>bowlGeometry(item,x,z,true),stainless,'brushed');

  // Rolled front rim, side returns, and a welded splash guard at the wall.
  b(w-.035,.043,.025,0,.892,d/2-.019,color,metal);
  for(const side of [-1,1])b(.031,.044,d-.068,side*(w/2-.021),.890,0,color,metal);
  b(w-.014,.145,.030,0,.977,-d/2+.024,color,metal);
  b(w-.009,.014,.039,0,1.052,-d/2+.023,chrome,'metal');
  b(w-.034,.027,.058,0,.918,-d/2+.06,stainless,'brushed');

  // The draining area slopes toward the washing well; raised ribs keep cups off the wet surface.
  const slope=[0,0,.020];
  b(.606,.016,.479,.341,.919,.012,color,metal,slope);
  for(let i=0;i<11;i++){
    const X=.067+i*.050;
    b(.009,.007,.375,X,.932+(X-.341)*.020,.009,stainless,'brushed',slope);
  }
  const drainX=x-.015,drainZ=z-.017;
  cy(.038,.013,drainX,.674,drainZ,chrome,'metal');
  cy(.029,.005,drainX,.682,drainZ,'#616d6d','brushed');
  for(let i=0;i<7;i++){
    const a=i*2*Math.PI/7;
    cy(.0035,.003,drainX+.019*Math.cos(a),.685,drainZ+.019*Math.sin(a),'#303837','matte');
  }
  cy(.0035,.003,drainX,.686,drainZ,'#303837','matte');

  // Deck-mounted high-arc faucet and quarter-turn handles.
  const back=-.281,front=.019;
  cy(.041,.021,x,.940,back,chrome,'metal');
  cy(.026,.105,x,.997,back,stainless,'brushed');
  const arc=[[x,1.048,back],[x,1.163,back],[x,1.247,back]];
  for(let i=1;i<=12;i++){
    const a=Math.PI*i/12;
    arc.push([x,1.247+Math.sin(a)*.110,(front+back)/2-Math.cos(a)*(front-back)/2]);
  }
  arc.push([x,1.211,front]);
  pipe(arc,.013,chrome,'brushed');
  cy(.016,.025,x,1.209,front,stainless,'brushed');
  for(const side of [-1,1]){
    const X=x+side*.101;
    cy(.026,.022,X,.942,back,stainless,'brushed');
    cy(.016,.037,X,.965,back,chrome,'metal');
    line([X,.986,back],[X+side*.047,.992,back+.019],.008,chrome,'metal');
    cy(.009,.004,X,.987,back,side===1?'#3e6782':'#a8594d','matte');
  }

  // Tubular legs, adjustable feet, and braces under the drainboard.
  const legX=w*.422,legZ=d*.364;
  for(const sideX of [-1,1])for(const sideZ of [-1,1]){
    const X=sideX*legX,Z=sideZ*legZ;
    cy(.024,.809,X,.458,Z,stainless,'brushed');
    cy(.014,.054,X,.040,Z,chrome,'metal');
    cy(.030,.017,X,.012,Z,'#373a36','matte');
  }
  for(const X of [-legX,legX])line([X,.253,-legZ],[X,.253,legZ],.017,stainless,'brushed');
  line([-legX,.253,-legZ],[legX,.253,-legZ],.017,stainless,'brushed');
  b(w*.852,.027,legZ*2,.0,.309,0,color,metal);
  for(const Z of [-legZ,legZ])b(w*.849,.048,.020,0,.291,Z,stainless,'brushed');
  for(const X of [-legX,legX])b(.027,.040,legZ*2,X,.293,0,stainless,'brushed');
  cy(.032,.048,drainX,.632,drainZ,chrome,'metal');
  pipe([[drainX,.618,drainZ],[drainX,.490,drainZ],[drainX,.446,drainZ-.040],
    [drainX,.448,drainZ-.091],[drainX,.506,drainZ-.129],[drainX,.510,-.333]],.020,stainless,'brushed');
}
