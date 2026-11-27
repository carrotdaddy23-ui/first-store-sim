import * as T from './vendor/three.module.min.js';

// Decorative props are hollow or assembled where it matters in a close view.
export function ceramicSet(item,paint,finish,{lathe,ring}){
  const {w,d,h,kind}=item;
  const clay=finish==='original'?'ceramic':finish;
  const plate=(x,z,r)=>lathe(
    [[0,.009],[r*.58,.009],[r*.60,.002],[r*.88,.007],[r,.020],[r,.027],
      [r*.93,.027],[r*.72,.017],[0,.017]],x,0,z,'#eee0ca','ceramic');
  const cup=(x,y,z,r,H)=>{
    lathe([[0,.005],[r*.64,.005],[r*.70,.015],[r*.94,H*.66],[r,H*.93],
      [r*.99,H],[r*.90,H],[r*.88,H*.93],[r*.77,H*.42],[r*.61,H*.19],[0,H*.16]],x,y,z,paint,clay);
    ring(H*.29,x+r*1.01,y+H*.51,z,paint,clay,undefined,.19);
  };
  if(kind==='teaSet'){
    const x=-w*.19,z=-d*.08,r=d*.30,H=h*.70;
    lathe([[0,.012],[r*.55,.012],[r*.78,.028],[r*.98,H*.39],[r,H*.63],
      [r*.83,H*.85],[r*.61,H*.96],[0,H*.96]],x,0,z,paint,clay);
    lathe([[0,H*.96],[r*.61,H*.96],[r*.57,H*1.01],[r*.35,H*1.05],
      [r*.16,H*1.06],[r*.12,H*1.14],[0,H*1.15]],x,0,z,paint,clay);
    ring(r*.55,x-r*.94,H*.58,z,paint,clay,undefined,.18);
    // Narrow ceramic spout with a visible opening.
    const spout=lathe([[0,0],[r*.28,0],[r*.26,.055],[r*.20,.097],[r*.14,.134],
      [r*.10,.134],[r*.094,.100],[0,.100]],x+r*.68,H*.38,z,paint,clay);
    spout.rotation.z=-.84;
    for(const [X,Z] of [[w*.22,-d*.18],[w*.18,d*.24]]){
      plate(X,Z,d*.176);
      cup(X,.022,Z,d*.108,h*.235);
    }
  }else{
    for(let i=0;i<3;i++){
      const x=(i-1)*w*.26,z=(i%2-.5)*d*.26,r=Math.min(w*.12,d*.23);
      plate(x,z,r*1.30);
      cup(x,.020,z,r,h*(i===1?.52:.44));
    }
  }
}

const shade=['#708052','#68754e','#7b8758','#5c6f45','#819168'];
export function foliageGeometry(length,width,curl){
  const vertices=[],coords=[],indices=[];
  for(let row=0;row<=8;row++){
    const t=row/8,outline=Math.pow(Math.sin(Math.PI*t),.83);
    for(let col=-1;col<=1;col++){
      const x=col*width*.5*outline, y=length*t;
      vertices.push(x,y,(t*t*.88-.39*t)*curl-Math.abs(x)*.32);
      coords.push(col*.5+.5,t);
    }
  }
  for(let row=0;row<8;row++)for(let col=0;col<2;col++){
    const i=row*3+col;
    indices.push(i,i+1,i+3,i+1,i+4,i+3);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

export function botanical(item,paint,finish,{cylinder,ring,line,leaf}){
  const {w,d,h,kind}=item,r=Math.min(w,d)*.35,potH=h*.29;
  const tone=finish==='original'?paint:'#788357';
  cylinder(r,potH,0,potH/2,0,'#b98165','ceramic',.77);
  ring(r*.96,0,potH-.005,0,'#c39174','ceramic',[Math.PI/2,0,0],.055);
  cylinder(r*.86,.020,0,potH-.012,0,'#514034','matte');
  for(let j=0;j<27;j++){
    const a=j*2.399,radius=r*.8*Math.sqrt((j+.5)/27);
    cylinder(.005+j%4*.001,.004,Math.cos(a)*radius,potH+.002,Math.sin(a)*radius,
      j%2?'#6c5844':'#8d745a','stone');
  }
  const type=kind==='plantFern'?'fern':kind==='plantGrass'?'grass':kind==='plantCactus'?'cactus':'broad';
  if(type==='cactus'){
    for(const [x,height,lean] of [[0,h*.67,0],[r*.43,h*.45,-.36],[-r*.39,h*.38,.46]]){
      cylinder(r*.38,height,x,potH+height*.50,0,tone,'foliage',.73,[0,0,lean]);
      for(let i=0;i<8;i++){
        const a=i*Math.PI*.25;
        line([x+Math.cos(a)*r*.30,potH+.023,Math.sin(a)*r*.28],
          [x+Math.cos(a)*r*.33-Math.sin(lean)*height*.42,potH+height*.91,Math.sin(a)*r*.31],
          .006,shade[i%shade.length],'foliage');
      }
    }
    return;
  }
  const bunch=type==='grass'?23:type==='fern'?10:13;
  for(let i=0;i<bunch;i++){
    const angle=i*2.399,spread=(.23+(i%5)*.036)*w,stem=(.30+(i%6)*.061)*h;
    const from=new T.Vector3(Math.cos(angle)*r*.16,potH-.003,Math.sin(angle)*r*.16);
    const tip=from.clone().add(new T.Vector3(Math.cos(angle)*spread,stem,Math.sin(angle)*spread));
    line(from.toArray(),tip.toArray(),type==='grass'?.0025:.004,shade[i%5],'foliage');
    const count=type==='fern'?11:type==='grass'?1:3;
    for(let j=0;j<count;j++){
      const along=(j+1)/(count+1),side=j%2===0?1:-1;
      const base=from.clone().lerp(tip,along);
      const dir=new T.Vector3(Math.cos(angle+side*.84),type==='grass'?1.10:.40+along*.36,Math.sin(angle+side*.84)).normalize();
      const len=type==='grass'?h*.31:type==='fern'?w*(.31-.20*along):w*(.31+.08*along);
      leaf(base,dir,len,type==='grass'?.011:len*(type==='fern'?.30:.48),len*.29,shade[(i+j)%5]);
    }
  }
}
