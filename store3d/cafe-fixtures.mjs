// Original commercial cafe fixtures. Dimensions and clearances are expressed in metres.
// All models face +Z. The espresso panel on the service bar faces the barista aisle.
const steel='#a8aead', polished='#c7cdcb', charcoal='#272b29', rubber='#3a3c37';
const oak='#9d7654', porcelain='#efe6d6', stone='#dbd1bd', brass='#967850';

function espresso({b,cy,e,line,tor},paint){
  const axis=[Math.PI/2,0,0];
  const ink='#282c29';
  // The customer side is a continuous enamel body. The open group heads and controls face staff.
  b(.765,.052,.596,0,.075,.016,ink,'matte');
  for(const x of [-.311,.311])for(const z of [-.205,.225])
    cy(.039,.044,x,.028,z,rubber,'matte');
  b(.716,.071,.426,0,.130,-.084,steel,'brushed');
  b(.726,.359,.369,0,.286,-.121,paint,'matte');
  b(.669,.264,.023,0,.287,-.313,paint,'matte');
  b(.688,.035,.025,0,.397,-.313,polished,'polishedSteel');
  b(.680,.021,.022,0,.166,-.308,steel,'brushed');
  b(.072,.018,.010,0,.300,-.327,brass,'metal');
  b(.029,.006,.009,0,.283,-.328,steel,'brushed');

  for(const x of [-.362,.362]){
    b(.055,.333,.429,x,.286,-.075,paint,'matte');
    b(.041,.106,.460,x,.397,-.050,paint,'matte');
    b(.025,.052,.475,x,.133,-.049,steel,'brushed');
    b(.015,.027,.367,x*1.071,.373,-.084,polished,'polishedSteel');
  }

  b(.711,.081,.133,0,.366,.117,steel,'brushed');
  b(.638,.056,.015,0,.376,.187,ink,'matte');
  b(.701,.018,.193,0,.101,.210,polished,'brushed');
  for(let i=0;i<15;i++)
    b(.009,.004,.150,(i-7)*.043,.112,.219,'#687271','brushed');
  b(.706,.019,.388,0,.461,-.063,ink,'matte');
  b(.734,.018,.016,0,.461,-.264,polished,'brushed');
  for(const side of [-1,1]){
    b(.013,.022,.381,side*.356,.466,-.064,polished,'polishedSteel');
    cy(.011,.009,side*.323,.401,-.328,polished,'polishedSteel',1,axis);
  }

  for(const x of [-.22,0,.22])for(const z of [-.173,-.04]){
    const color=z<-.10?porcelain:'#ddd3bc';
    cy(.045,.051,x,.490,z,color,'ceramic',.83);
    cy(.034,.003,x,.517,z,'#baa990','matte');
    tor(.017,x+.047,.491,z,color,'ceramic',undefined,.22);
  }

  for(const side of [-1,1]){
    const x=side*.164;
    cy(.059,.058,x,.290,.145,steel,'brushed');
    cy(.052,.027,x,.251,.158,polished,'polishedSteel');
    cy(.050,.005,x,.238,.158,'#453d36','matte');
    line([x,.247,.172],[x,.237,.321],.016,rubber,'matte');
    e(.017,.017,.024,x,.237,.322,ink,'matte');
    for(const dz of [-1,1])cy(.011,.022,x+dz*.021,.228,.168,steel,'metal');
    for(let i=0;i<4;i++){
      const px=x+(i-1.5)*.031;
      cy(.009,.009,px,.379,.197,i===0?'#99b4a7':polished,'metal',1,axis);
    }
    const tap=side*.302;
    cy(.025,.026,tap,.359,.201,rubber,'matte',1,axis);
    line([tap,.328,.191],[tap+side*.010,.271,.218],.009,polished,'polishedSteel');
    line([tap+side*.010,.271,.218],[tap+side*.017,.157,.247],.007,polished,'polishedSteel');
    cy(.010,.017,tap+side*.017,.155,.247,steel,'metal');
  }
  cy(.030,.014,0,.373,.195,polished,'metal',1,axis);
  cy(.024,.006,0,.373,.205,porcelain,'ceramic',1,axis);
  for(let i=0;i<7;i++){
    const angle=(i/6)*4.3-.56;
    const X=.019*Math.cos(angle),Y=.019*Math.sin(angle);
    line([X*.81,.373+Y*.81,.209],[X,.373+Y,.209],.0009,ink,'matte');
  }
  line([0,.373,.211],[.012,.384,.211],.0015,'#ab533f','matte');
}

export function cafeBookcase({b},item,paint){
  const {w,h,d}=item;
  const back=d*-.435;
  b(w-.027,h-.043,.028,0,h*.504,back,paint);
  for(const side of [-1,1])b(.033,h-.075,d-.018,side*(w/2-.018),h/2-.012,0,paint);
  b(w-.061,.071,d-.075,0,.039,-.010,'#62503f','wood');
  for(const y of [.106,.512,.924,1.337,h-.030])
    b(w-.005,.033,d-.018,0,y,0,paint);
  const covers=['#a65c46','#465758','#d7bf88','#526349','#87715d','#867c8a',
    '#5b4a40','#888d75','#b67e57','#b8ae92','#6f8785','#972f36'];
  const title='#ddbc8d',paper='#e3d8bd';
  for(let row=0;row<4;row++){
    const base=[.124,.530,.942,1.355][row];
    let x=-w/2+.083+row%2*.049;
    for(let i=0;i<12;i++){
      if(i===6)x+=row===1?.093:.059;
      const width=.025+((i*11+row*5)%8)*.0054;
      const height=.187+((i*21+row*11)%10)*.0135;
      const depth=.133+((i*7+row*13)%5)*.014;
      const z=.071+((i*11+row*2)%6)*.007;
      const color=covers[(i*7+row*3)%covers.length];
      if(x+width>w/2-.045)break;
      const X=x+width/2;
      b(width,height,depth,X,base+height/2,z-depth/2,color,'matte');
      b(width*.78,.007,depth*.92,X,base+height-.006,z-depth/2-.003,paper,'matte');
      if((i+row)%4!==0){
        b(width*.65,.004,.004,X,base+height*.23,z+.002,title,'matte');
        if(i%3===0)b(width*.47,height*.21,.004,X,base+height*.63,z+.002,
          i%2?'#c9b99b':'#ddc9a6','matte');
      }
      x+=width+.007+(i%4===0?.005:0);
    }
  }
  for(let i=0;i<3;i++){
    const color=covers[(i*3+1)%covers.length];
    b(.167,.021,.116,.321,.137+i*.025,.004,color,'matte',[0,i*.063,0]);
    b(.150,.012,.103,.321,.137+i*.025,.008,paper,'matte',[0,i*.063,0]);
  }
}

function serviceCabinet({b},item,paint,finish){
  const {w,d}=item,recess='#504238';
  const veneer=finish==='original'?'satinOak':finish;
  b(w-.076,.086,d-.114,0,.049,0,'#40372e','brushed');
  b(w-.047,.810,d-.038,0,.508,0,recess,'matte');
  const panels=3;
  for(let i=0;i<panels;i++){
    const x=(i-1)*w/panels;
    // The small setback gives the veneer a visible shadow joint at eye level.
    b(w/panels-.009,.777,.038,x,.512,d/2-.023,paint,veneer);
    b(w/panels-.01,.747,.023,x,.509,-d/2+.012,paint,veneer);
    b(.101,.013,.027,x,.793,-d/2-.009,brass,'metal');
    b(.008,.032,.013,x-.043,.786,-d/2-.013,brass,'metal');
    b(.008,.032,.013,x+.043,.786,-d/2-.013,brass,'metal');
  }
  for(const sign of [-1,1]){
    b(.028,.795,d-.042,sign*(w/2-.025),.510,0,paint,veneer);
    b(.004,.772,.012,sign*(w/2-.022),.512,d/2-.039,'#9e805c','metal');
  }
  b(w-.026,.012,d-.016,0,.920,0,recess,'matte');
  b(w,.059,d+.003,0,.950,0,'#d7c8ae','honedStone');
}

const screens=new Map();
function orderDisplay(style){
  if(screens.has(style))return screens.get(style);
  const canvas=document.createElement('canvas');
  canvas.width=480;canvas.height=style==='pos'?280:390;
  const c=canvas.getContext('2d');
  c.fillStyle='#252c2b';c.fillRect(0,0,canvas.width,canvas.height);
  c.fillStyle='#e5ede2';c.fillRect(10,10,460,canvas.height-20);
  c.fillStyle='#354c42';c.fillRect(10,10,460,49);
  c.fillStyle='#fff';c.font='700 22px "Store Hangul",sans-serif';
  c.fillText(style==='pos'?'주문 내역':'카드 결제',26,43);
  c.fillStyle='#253d33';c.font='700 28px "Store Hangul",sans-serif';
  c.fillText(style==='pos'?'아메리카노':'카드를 대주세요',29,110);
  c.fillStyle='#809382';c.fillRect(29,149,401,2);
  c.fillStyle='#263830';c.font='500 23px "Store Hangul",sans-serif';
  c.fillText(style==='pos'?'매장 · 1잔':'결제 대기 중',29,200);
  if(style!=='pos'){
    c.strokeStyle='#426c58';c.lineWidth=9;
    for(const r of [33,57,83]){
      c.beginPath();c.arc(227,280,r,-.64,.64);c.stroke();
    }
  }
  screens.set(style,canvas);
  return canvas;
}

function checkout(api,item,paint,finish){
  const {b,cy,line,panel}=api;
  serviceCabinet(api,item,paint,finish);
  const black='#292d2b';
  b(.257,.025,.19,-.278,1.007,-.109,black,'matte');
  line([-.278,1.019,-.132],[-.278,1.163,-.163],.021,black,'metal');
  cy(.025,.105,-.278,1.168,-.161,steel,'brushed',1,[0,0,Math.PI/2]);
  b(.334,.209,.031,-.278,1.203,-.127,black,'matte',[.20,0,0]);
  panel(orderDisplay('pos'),.303,.178,-.278,1.200,-.147,[-.20,Math.PI,0]);
  b(.104,.008,.018,-.278,1.15,-.110,steel,'brushed');
  b(.102,.055,.151,.288,1.033,.080,black,'matte',[-.18,0,0]);
  const tilt=-Math.PI/2+.20;
  panel(orderDisplay('terminal'),.084,.101,.288,1.063,.066,[tilt,0,0]);
  b(.069,.005,.012,.288,1.043,.143,'#9ca795','matte');
  // A low-profile receipt printer leaves the customer sightline open.
  b(.185,.088,.155,.518,1.026,-.058,'#444844','matte');
  b(.124,.004,.019,.518,1.071,-.087,'#161b19','matte');
  b(.101,.013,.060,.518,1.074,-.097,'#ede7d9','paper',[.63,0,0]);
  cy(.006,.003,.584,1.071,-.004,'#94b19a','bulb');
}

function dessertCase(api,item,paint,finish){
  const {b,cy,e,line,stageModel}=api,{w,d}=item;
  const width=w-.023,depth=d-.026,rear=-depth*.482;
  const veneer=finish==='original'?'satinOak':finish;
  b(width-.079,.08,depth-.064,0,.052,0,charcoal,'matte');
  b(width,.765,depth,0,.463,0,paint,veneer);
  b(width-.013,.017,.024,0,.188,depth*.483,'#7d5e43','metal');
  b(width,.037,depth,0,.862,0,'#cabba2','honedStone');
  b(width-.039,.029,depth-.021,0,.891,0,steel,'brushed');

  const bottom=.900,top=1.405,middle=(bottom+top)*.5,height=top-bottom;
  // Low-iron panes with individual gaskets, a transparent lid and rear sliding doors.
  b(width-.025,.009,depth-.028,0,top,0,'#f0f5f2','caseGlass');
  for(const z of [-depth*.487,depth*.487]){
    b(width,.015,.023,0,top,z,charcoal,'metal');
    b(width,.017,.023,0,bottom,z,steel,'brushed');
  }
  for(const x of [-width*.493,width*.493]){
    b(.021,.014,depth, x,top,0,charcoal,'metal');
    b(.009,height-.022,depth-.030,x,middle,0,'#f0f5f2','caseGlass');
    for(const z of [-depth*.487,depth*.487])
      b(.019,height,.024,x,middle,z,charcoal,'metal');
  }
  b(width-.026,height-.020,.008,0,middle,depth*.477,'#f0f5f2','caseGlass');
  for(const side of [-1,1]){
    const x=side*width*.248,z=rear+side*.010;
    b(width*.507,height-.022,.008,x,middle,z,'#f1f6f3','caseGlass');
    b(.009,height-.022,.012,side*.017,middle,z,steel,'brushed');
    line([side*.084,1.118,z-.014],[side*.084,1.206,z-.014],.006,steel,'brushed');
  }
  b(width-.067,.012,.014,0,top-.022,depth*.397,'#f6e5c8','bulb');

  for(const shelf of [0,1]){
    const y=.920+shelf*.226;
    b(width-.075,.011,depth-.120,0,y,0,shelf?'#ebf2ee':steel,shelf?'caseGlass':'brushed');
    for(const x of [-1,1])b(.044,.014,depth-.145,x*(width/2-.035),y-.012,0,steel,'brushed');
    for(const [j,x] of [-.445,0,.445].entries()){
      const z=j===1?-.069:.027;
      if(shelf===0&&j!==1){
        b(.312,.013,.301,x,y+.015,z,'#e6dbca','ceramic');
        for(const [k,dx,dz] of [[0,-.077,-.045],[1,.057,-.039],[2,.006,.046]]){
          if(!stageModel('croissantScan',x+dx,y+.021,z+dz,.109,.088,.047,(j+k)*.51))
            e(.054,.025,.040,x+dx,y+.040,z+dz,'#b87745','matte');
        }
      }else{
        const recipe=j===1?'chocolateCakeScan':'carrotCakeScan';
        const scale=shelf?.216:.246;
        cy(scale*.59,.014,x,y+.019,z,'#e1d7c4','ceramic');
        if(!stageModel(recipe,x,y+.027,z,scale,scale,recipe==='carrotCakeScan'?.091:.081,j*.77+shelf*.41)){
          cy(scale*.49,.058,x,y+.056,z,recipe==='carrotCakeScan'?'#b47f51':'#694538','matte');
          cy(scale*.50,.020,x,y+.092,z,'#e5c9aa','ceramic');
        }
      }
      b(.074,.040,.004,x,y+.042,depth*.388,'#f1e8d9','paper',[-.18,0,0]);
      b(.040,.003,.002,x,y+.046,depth*.391,'#857665','paper',[-.18,0,0]);
    }
  }
  b(width*.64,.13,.010,0,.215,rear,'#524947','brushed');
  for(let i=0;i<16;i++)b(.027,.008,.008,(i-7.5)*.052,.216,rear-.006,charcoal,'matte');
}

export function cafeFixture(kind,api,item,paint,addMachine,finish){
  if(kind==='cafeEspresso')espresso(api,paint);
  if(kind==='cafeOrder')checkout(api,item,paint,finish);
  if(kind==='cafeDisplay')dessertCase(api,item,paint,finish);
  if(kind==='cafeBar'){
    const {b,cy,e,tor}=api;
    serviceCabinet(api,item,paint,finish);
    addMachine(-.38,.981,.015);
    const x=.29,z=-.09;
    b(.225,.042,.245,x,1.01,z,charcoal,'matte');
    cy(.090,.278,x,1.169,z,charcoal,'matte');
    cy(.102,.192,x,1.364,z,'#aff0d9','glass',.78);
    for(let i=0;i<17;i++){
      const angle=i*2.399;
      const r=.066*Math.sqrt((i+.5)/17);
      e(.018,.012,.011,x+Math.cos(angle)*r,1.325+i%3*.021,z+Math.sin(angle)*r,
        i%2?'#513629':'#674634','matte');
    }
    cy(.102,.022,x,1.466,z,charcoal,'matte');
    b(.339,.021,.243,.797,1.0,.118,charcoal,'matte');
    for(let i=0;i<3;i++){
      const x=.69+i*.104;
      cy(.040,.066,x,1.043,.105,porcelain,'ceramic',.8);
      tor(.022,x+.044,1.044,.105,porcelain,'ceramic',undefined,.19);
    }
  }
}
