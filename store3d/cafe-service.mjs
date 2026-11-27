// Customer-side fittings face +Z. The blender sits on its own staff worktop.
const cream='#ddd1b8', ink='#343938', rubber='#262927', metal='#c3cac8', paper='#f0e6d1';

function cabinet({b},w,d,paint){
  b(w-.038,.754,d-.055,0,.469,0,paint);
  b(w-.106,.072,d-.117,0,.061,0,ink,'matte');
  b(w,.042,d,0,.896,0,cream,'stone');
  for(const side of [-1,1]){
    b(w*.455,.703,.032,side*w*.247,.458,d*.473,paint);
    b(.096,.015,.020,side*w*.112,.751,d*.499,ink,'metal');
  }
}
function tray({b},x,y,z,w,d,color){
  b(w,.014,d,x,y,z,color);
  for(const side of [-1,1]){
    b(w,.027,.016,x,y+.012,z+side*(d/2-.008),color);
    b(.016,.027,d-.032,x+side*(w/2-.008),y+.012,z,color);
  }
}
function cup({cy,tor},x,y,z,shade){
  cy(.052,.104,x,y+.054,z,shade,'matte',.72);
  cy(.047,.063,x,y+.051,z,'#b8a384','matte',.83);
  cy(.056,.015,x,y+.108,z,paper,'matte');
  tor(.042,x,y+.116,z,paper,'matte',[Math.PI/2,0,0],.081);
}
function blender(api,item,paint){
  const {b,cy,e,tor,label}=api,{w,d}=item;
  cabinet(api,w,d,paint);
  const x=-.202,z=-.018;
  // Rubber dampers, a tapered motor base, and a lidded clear square jar.
  b(.300,.026,.290,x,.932,z,ink,'matte');
  b(.285,.147,.278,x,1.013,z,rubber,'matte');
  b(.245,.062,.027,x,1.033,z+.136,ink,'matte',[-.10,0,0]);
  cy(.024,.014,x+.062,1.035,z+.156,metal,'brushed',1,[Math.PI/2,0,0]);
  for(const i of [0,1,2])b(.012,.016,.010,x-.073+i*.025,1.032,z+.153,i===0?'#9a6956':'#a8aca0','matte');
  b(.206,.025,.202,x,1.099,z,ink,'matte');
  const jar='#c0d8d4';
  for(const side of [-1,1]){
    b(.007,.247,.156,x+side*.079,1.226,z,jar,'glass',[0,0,side*-.10]);
    b(.157,.247,.007,x,1.226,z+side*.077,jar,'glass',[side*.13,0,0]);
  }
  b(.132,.022,.128,x,1.111,z,jar,'glass');
  b(.193,.035,.190,x,1.357,z,ink,'matte');
  cy(.020,.022,x,1.379,z,rubber,'matte');
  b(.020,.174,.031,x+.112,1.231,z-.02,ink,'matte');
  for(const y of [1.155,1.305])b(.056,.024,.034,x+.097,y,z-.015,ink,'matte');
  cy(.026,.015,x,1.128,z,metal,'brushed');
  b(.094,.006,.016,x,1.138,z,metal,'brushed',[0,.39,.20]);
  for(let i=0;i<5;i++)b(.025-i%2*.009,.004,.004,x-.048,1.168+i*.035,z+.077+i*.004,paper,'matte');
  cy(.077,.013,.197,.927,-.028,metal,'brushed');
  cy(.073,.143,.197,.998,-.028,'#849791','glass',.81);
  tor(.071,.197,1.069,-.028,'#acb9ae','glass',[Math.PI/2,0,0],.063);
  b(.27,.027,.179,.315,.932,.115,'#b99072','wood');
  for(let i=0;i<3;i++)e(.035,.027,.030,.246+i*.067,.961,.125,i%2?'#a76542':'#ab7560','matte');
  label('스무디',.170,.039,0,.807,d/2+.002);
}
function pickup(api,item,paint){
  const {b,label}=api,{w,d}=item;
  b(w,.048,d,0,.905,0,paint);
  for(const side of [-1,1]){
    b(.043,.851,.049,side*w*.443,.442,-d*.365,ink,'metal');
    b(.043,.851,.049,side*w*.443,.442,d*.365,ink,'metal');
    b(.043,.075,d*.82,side*w*.443,.821,0,ink,'metal');
  }
  b(w*.92,.058,.043,0,.818,d*.386,ink,'metal');
  b(w*.92,.046,.043,0,.223,-d*.367,ink,'metal');
  tray(api,-.369,.940,-.024,.498,.342,'#876e54');
  tray(api,.272,.940,-.024,.577,.342,'#695c49');
  cup(api,-.415,.946,-.037,paper);cup(api,-.251,.946,-.039,'#dbd2bc');
  label('픽업',.221,.058,0,.819,d*.386+.023);
}
function syrup({b,cy,e},x,z,color){
  cy(.044,.149,x,.997,z,'#c2d0bb','glass',.98);
  cy(.039,.116,x,.983,z,color,'matte',.97);
  e(.043,.032,.041,x,1.068,z,'#9b8b63','glass');
  cy(.026,.036,x,1.101,z,ink,'matte');
  cy(.011,.045,x,1.134,z,metal,'brushed');
  b(.046,.017,.064,x,1.162,z+.021,ink,'matte');
  b(.026,.024,.017,x,1.151,z+.047,ink,'matte');
  b(.062,.049,.007,x,1.023,z+.043,paper,'matte');
}
function selfService(api,item,paint){
  const {b,cy,tor,label}=api,{w,d}=item;
  cabinet(api,w,d,paint);
  syrup(api,-.325,-.033,'#ac7543');
  syrup(api,-.184,-.033,'#c7a45d');
  cy(.062,.119,.054,.978,-.035,'#a39c85','matte',.84);
  tor(.056,.054,1.039,-.035,'#d1bc94','metal',[Math.PI/2,0,0],.10);
  for(let i=0;i<12;i++){
    const a=i*2.399,r=.038*Math.sqrt((i+.5)/12);
    cy(.004,.179,.054+Math.cos(a)*r,1.066+i%3*.010,-.039+Math.sin(a)*r,i%4===0?'#b8865a':'#dcbf8f','matte',1,[.065,0,(i%3-1)*.065]);
  }
  tray(api,.282,.926,-.008,.279,.255,'#9a8163');
  for(let i=0;i<12;i++)b(.042,.008,.087,.203+(i%4)*.052,.945+Math.floor(i/4)*.010,-.015+(i%3)*.014,
    i%4===0?'#c6b397':paper,'matte',[0,(i%3-1)*.13,0]);
  for(const [text,x] of [['시럽',-.252],['빨대',.054],['설탕',.282]])label(text,.096,.032,x,.953,.157);
  label('셀프바',.234,.055,0,.807,d/2+.001);
}
function returns(api,item,paint){
  const {b,cy,tor,label}=api,{w,d}=item;
  for(const side of [-1,1])b(.041,.878,d-.021,side*(w/2-.022),.450,0,paint);
  b(w-.071,.877,.035,0,.451,-d/2+.023,paint);
  b(w-.048,.063,d-.05,0,.083,0,ink,'matte');
  b(w,.044,d,0,.911,0,cream,'stone');
  b(w-.061,.049,d-.036,0,.401,0,paint);
  b(w-.061,.047,.039,0,.381,d/2-.022,ink,'matte');
  b(w-.070,.132,.035,0,.838,d/2-.029,paint);
  tray(api,.011,.950,0,w*.89,d*.86,ink);
  for(let i=0;i<5;i++)b(w*.79,.009,.012,0,.965,(i-2)*.070,metal,'brushed');
  for(let i=0;i<4;i++)cy(.087,.013,-.258,.976+i*.012,.032,paper,'ceramic');
  for(const x of [.061,.241]){
    cy(.052,.096,x,1.014,.030,paper,'ceramic',.79);
    cy(.043,.066,x,1.034,.030,'#a79b83','matte',.71);
    tor(.026,x+.056,1.016,.030,paper,'ceramic',null,.20);
  }
  b(w*.62,.222,d*.72,0,.245,0,'#696b63','matte');
  b(w*.55,.086,.017,0,.302,d*.362,ink,'matte');
  label('퇴식구',.235,.062,0,.841,d/2-.010);
}

let kioskMap;
function kioskScreen(){
  if(kioskMap)return kioskMap;
  const canvas=document.createElement('canvas');
  canvas.width=416;canvas.height=584;
  const c=canvas.getContext('2d');
  c.fillStyle='#efe9de';c.fillRect(0,0,416,584);
  c.fillStyle='#303d34';c.fillRect(0,0,416,118);
  const text=(value,x,y,size,color,weight=600)=>{
    c.fillStyle=color;c.font=weight+' '+size+'px "Store Hangul", sans-serif';
    c.textAlign='left';c.textBaseline='middle';c.fillText(value,x,y,366);
  };
  text('셀프 주문',30,53,37,'#fffaee',700);
  text('매장 이용 또는 포장을 선택하세요',31,89,18,'#e3dac6',500);
  for(const [x,title,color] of [[29,'매장에서','#415346'],[216,'포장','#755542']]){
    c.fillStyle=color;c.beginPath();c.roundRect(x,146,171,69,13);c.fill();
    text(title,x+21,179,24,'#fff6e8',700);
  }
  text('커피 · 음료',29,267,28,'#373d33',700);
  for(const [i,name,price,color] of [[0,'아메리카노','4,500','#7a573b'],
    [1,'카페라테','5,300','#bab496'],[2,'과일 스무디','6,000','#ac7760']]){
    const y=313+i*78;
    c.fillStyle='#f9f4e9';c.beginPath();c.roundRect(28,y,360,65,11);c.fill();
    c.fillStyle=color;c.beginPath();c.arc(65,y+32,18,0,Math.PI*2);c.fill();
    text(name,103,y+24,22,'#34392f');
    text(price,103,y+48,15,'#686257',500);
  }
  kioskMap=canvas;
  return canvas;
}
function kiosk({b,label,panel},item,paint){
  const {w,d}=item;
  b(w,.041,d,0,.034,0,'#414641','matte');
  b(w*.86,.012,d*.81,0,.011,0,'#31332f','matte');
  b(w*.43,1.277,d*.42,0,.682,-.072,paint,'metal');
  b(w*.36,.498,.018,0,.428,d*.076,paint,'metal');
  b(.036,.009,.007,.068,.573,d*.098,ink,'matte');
  b(w*.885,.527,.076,0,1.323,.016,ink,'matte',[-.125,0,0]);
  panel(kioskScreen(),w*.825,.486,0,1.328,.058,[-.125,0,0]);
  b(w*.75,.12,.085,0,1.028,.025,paint,'metal');
  b(.183,.016,.010,-.058,1.033,.071,rubber,'matte');
  b(.252,.017,.017,-.055,1.019,.085,metal,'brushed');
  b(.102,.119,.058,.126,1.014,.116,rubber,'matte',[-.28,0,0]);
  b(.069,.038,.008,.126,1.041,.150,'#83a494','matte',[-.28,0,0]);
  b(.065,.010,.015,.126,.974,.152,ink,'matte');
  label('주문',.137,.050,0,.762,.048);
}

export const serviceModelBuilders={cafeKiosk:kiosk,cafeBlender:blender,cafePickup:pickup,cafeSelfService:selfService,cafeReturns:returns};
