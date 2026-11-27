export function drawSurface(material, wide=480, high=300) {
  const c=document.createElement('canvas');c.width=wide;c.height=high;
  const ctx=c.getContext('2d'), {color,pattern}=material;
  let seed=381945;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const shade=(light,opacity) => light ? 'rgba(255,249,230,'+opacity+')' : 'rgba(56,33,25,'+opacity+')';
  ctx.fillStyle=color;ctx.fillRect(0,0,wide,high);
  const noise=(count,length=2)=>{
    for(let i=0;i<count;i++){
      ctx.fillStyle=shade(rand()>.58,.023+rand()*.105);
      ctx.fillRect(rand()*wide,rand()*high,.6+rand()*length,.55+rand()*1.3);
    }
  };
  const tile=(x,y,w,h,index,wood)=> {
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
    ctx.fillStyle=shade(index%4===1, .035+(index%7)*.022);
    ctx.fillRect(x,y,w,h);
    ctx.lineWidth=wood?1.7:2.5;
    ctx.strokeStyle=wood?'#4e302557':'#fff7eb63';ctx.strokeRect(x,y,w,h);
    ctx.strokeStyle='#f9d7a536';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(x+2,y+h-1);ctx.lineTo(x+2,y+2);ctx.lineTo(x+w,y+2);ctx.stroke();
    if(wood)for(let j=0;j<7;j++){
      ctx.strokeStyle=shade(rand()>.5,.045+rand()*.1);
      const Y=y+4+rand()*(h-7);
      ctx.beginPath();ctx.moveTo(x+rand()*w*.28,Y);ctx.bezierCurveTo(x+w*.42,Y+2,x+w*.53,Y-2,x+w-3-rand()*w*.16,Y+1);ctx.stroke();
    }
  };
  if(pattern==='paint'){
    for(let i=0;i<4600;i++){
      ctx.fillStyle=shade(rand()>.52,.025+rand()*.03);
      ctx.fillRect(rand()*wide,rand()*high,.24+rand()*.76,.24+rand()*.76);
    }
    return c;
  }
  if(pattern==='glazed'){
    const cols=6, rows=6, w=wide/cols,h=high/rows;
    ctx.fillStyle='#c9c0b1';ctx.fillRect(0,0,wide,high);
    for(let row=0;row<rows;row++)for(let col=-1;col<cols;col++){
      const x=(col+row%2*.5)*w+1,y=row*h+1;
      ctx.beginPath();ctx.roundRect(x,y,w-2.4,h-2.4,2.1);
      ctx.fillStyle=color;ctx.fill();
      ctx.fillStyle=shade((row+col+1)%3===0,.016+((row*7+col+1)%4)*.018);ctx.fill();
      ctx.strokeStyle='#fff7ea58';ctx.lineWidth=1;ctx.stroke();
    }
    return c;
  }
  if(pattern==='plank'||pattern==='running'||pattern==='brick'){
    const wood=pattern==='plank', w=wood?wide/4:wide/8, h=wood?high/10:high/11;
    for(let i=0;i<12;i++)for(let j=-1;j<(wood?5:9);j++)tile(j*w+(i%2)*w*.5,i*h,w,h,i*73+(j+1)*39,wood);
  } else if(pattern==='herringbone'){
    const size=wide/22;
    ctx.save();ctx.translate(wide/2,high/2);ctx.rotate(-Math.PI/4);
    for(let i=-26;i<26;i+=2){
      for(let j=-24;j<24;j+=6){
        tile((i+j)*size,i*size,size*4,size*2,(i+26)*19+(j+24)*31,true);
        ctx.save();ctx.translate((i+j+4)*size,i*size);ctx.rotate(Math.PI/2);
        tile(0,-2*size,4*size,2*size,(i+26)*17+(j+24)*23,true);ctx.restore();
      }
    }
    ctx.restore();
  } else if(['tile','checker','mosaic'].includes(pattern)){
    const cells=pattern==='mosaic'?26:pattern==='checker'?11:10;
    const w=wide/cells,h=high/Math.round(cells*high/wide);
    for(let j=0;j<=high/h;j++)for(let i=0;i<cells;i++){
      tile(i*w,j*h,w,h,i*29+j*13,false);
      if(pattern==='checker' && (i+j)%2){
        ctx.fillStyle='#494943b8';ctx.fillRect(i*w+1,j*h+1,w-2,h-2);
      }
    }
  } else if(pattern==='hex'){
    const r=wide/25;
    for(let i=-1;i<20;i++)for(let j=-1;j<19;j++) {
      const x=i*r*1.5,y=(j+i%2/2)*r*Math.sqrt(3);
      ctx.beginPath();
      for(let k=0;k<6;k++){
        const angle=k*Math.PI/3, X=x+Math.cos(angle)*r,Y=y+Math.sin(angle)*r;
        if(k===0)ctx.moveTo(X,Y);else ctx.lineTo(X,Y);
      }
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
      ctx.fillStyle=shade(rand()>.55,rand()*.18);ctx.fill();ctx.strokeStyle='#f3f1db90';ctx.lineWidth=2;ctx.stroke();
    }
  } else if(pattern==='slat'||pattern==='panel'){
    const step=wide/(pattern==='slat'?41:12);
    for(let i=0;i<wide/step;i++) {
      ctx.fillStyle=shade(i%3===0,.1+rand()*.14);ctx.fillRect(i*step,0,step,high);
      ctx.fillStyle='#4a382a59';ctx.fillRect(i*step,0,2,high);
      ctx.fillStyle='#ffeac040';ctx.fillRect(i*step+2,0,1,high);
    }
    noise(1800,1);
  } else if(pattern==='speckle'||pattern==='fleck'){
    for(let i=0;i<(pattern==='fleck'?5400:950);i++) {
      ctx.fillStyle=shade(rand()>.46,.12+rand()*.41);const x=rand()*wide,y=rand()*high,r=.4+rand()*2.5;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+r*1.35,y+r*.27);ctx.lineTo(x+r*.2,y+r*1.2);ctx.fill();
    }
  } else if(pattern==='vein'){
    for(let i=0;i<30;i++){
      const x=rand()*wide*1.5,y=rand()*high;
      ctx.strokeStyle=shade(i%3===0,.075+rand()*.17);ctx.lineWidth=.5+rand()*1.9;
      ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x-130,y+40,x-42,y+74,x-270,y+200);ctx.stroke();
    }
  } else if(pattern==='linen'||pattern==='fiber'){
    for(let i=0;i<220;i++){
      const x=rand()*wide,y=rand()*high;
      ctx.fillStyle=shade(rand()>.5,.047+rand()*.12);ctx.fillRect(x,y,pattern==='fiber'?22:70,1);ctx.fillRect(x,y,1,pattern==='fiber'?14:45);
    }
  } else {
    for(let i=0;i<270;i++){
      const x=rand()*wide,y=rand()*high,r=5+rand()*(pattern==='wash'?43:22);
      const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
      gradient.addColorStop(0,shade(rand()>.5,.025+rand()*.10));gradient.addColorStop(1,shade(true,0));
      ctx.fillStyle=gradient;ctx.fillRect(x-r,y-r,r*2,r*2);
    }
  }
  noise(2500);
  return c;
}
