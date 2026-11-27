import * as T from './vendor/three.module.min.js';

const profiles={
  bowl:[[0,0],[.49,0],[.62,.08],[.86,.44],[1,.92],[.94,1],[.88,.93],[.77,.47],[.51,.14],[0,.14]],
  cup:[[0,0],[.69,0],[.76,.08],[.95,.76],[1,.98],[.90,1],[.85,.86],[.69,.17],[0,.13]],
  urn:[[0,0],[.53,0],[.61,.06],[.77,.20],[1,.49],[.96,.67],[.73,.78],[.42,.86],[.38,1],[.29,1],[.29,.86],[.58,.75],[.85,.57],[.77,.30],[.50,.08],[0,.08]],
  carafe:[[0,0],[.82,0],[.97,.06],[1,.29],[.90,.57],[.62,.83],[.58,.99],[.51,1],[.49,.91],[.54,.79],[.82,.53],[.89,.22],[.80,.05],[0,.05]],
  shade:[[1,0],[.99,.022],[.72,1],[.68,1],[.94,.018],[.96,0],[1,0]],
};
const profileGeometry=new Map();
function vessel(group,mat,shape,radius,height,x,y,z,color,finish){
  if(!profileGeometry.has(shape)){
    const points=profiles[shape].map(([r,h])=>new T.Vector2(r,h));
    profileGeometry.set(shape,new T.LatheGeometry(points,24));
  }
  const mesh=new T.Mesh(profileGeometry.get(shape),mat(color,finish));
  mesh.position.set(x,y,z);mesh.scale.set(radius,height,radius);
  mesh.castShadow=finish!=='glass';mesh.receiveShadow=true;
  group.add(mesh);
}
const textures=new Map();
function artwork(group,type,w,h,x,y,z){
  if(!textures.has(type)){
    const canvas=document.createElement('canvas');canvas.width=320;canvas.height=400;
    const c=canvas.getContext('2d');
    c.fillStyle=type===3?'#d1a279':'#e5dbc5';c.fillRect(0,0,320,400);
    c.fillStyle='#443c33';
    if(type===0){
      c.font='700 28px "Store Hangul", sans-serif';
      c.fillText('원두의 산지',30,52);
      c.strokeStyle='#a99b81';c.lineWidth=1;
      for(let point=26;point<300;point+=24){
        c.beginPath();c.moveTo(point,84);c.lineTo(point,303);c.stroke();
      }
      for(let point=84;point<310;point+=24){
        c.beginPath();c.moveTo(26,point);c.lineTo(294,point);c.stroke();
      }
      c.fillStyle='#778576';
      for(const land of [[44,104,67,107,90,137,125,135,139,171,112,191,121,216,99,277,86,248,82,210,62,179],[154,113,185,99,218,122,270,120,280,150,250,181,214,173,194,232,173,243,154,218,147,171]]){
        c.beginPath();c.moveTo(land[0],land[1]);
        for(let i=2;i<land.length;i+=2)c.lineTo(land[i],land[i+1]);
        c.closePath();c.fill();
      }
      c.fillStyle='#a4513e';
      for(const [x,y] of [[85,159],[88,183],[111,219],[175,182],[226,167]]){
        c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill();
      }
      c.fillStyle='#676356';c.font='500 15px "Store Hangul", sans-serif';
      c.fillText('적도를 따라 자라는 커피',32,350);
    }else{
      c.fillStyle=['','#75634f','#4c655c','#6d433a'][type];c.fillRect(25,33,270,253);
      c.strokeStyle='#eee1bf';
      for(let i=0;i<9;i++){
        c.beginPath();c.ellipse(157,157,22+i*11,92-i*5,-.67+i*.11,0,Math.PI*2);c.stroke();
      }
      c.fillStyle='#393831';c.font='700 26px "Store Hangul", sans-serif';
      c.fillText(['','계절의 기록','커피와 식물','오후의 음반'][type],26,337);
      c.fillStyle='#7e7668';c.fillRect(27,357,141,2);
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=6;
    textures.set(type,new T.MeshStandardMaterial({map,roughness:.85}));
  }
  const plate=new T.Mesh(new T.PlaneGeometry(w,h),textures.get(type));
  plate.position.set(x,y,z);plate.userData.privateGeometry=true;group.add(plate);
  return plate;
}

export function buildCafeDecor(api,item,paint,selectedFinish){
  const {g,b,cy,e,line,tor,mat}=api;
  const {kind,w,d,h}=item;
  const main=base=>selectedFinish==='original'?base:selectedFinish;
  const oak=main('satinOak'),metal=main('brushed'),cloth=main('fabric');
  const cream='#e1d3bb',steel='#777975',black='#343633',copper='#ad8b58',glass='#d7e8e3';
  const at=(shape,r,h,x,y,z,c,f)=>vessel(g,mat,shape,r,h,x,y,z,c,f);
  const shelf=(y)=>b(w*.97,.035,d*.96,0,y,0,paint,oak);
  const glassCup=(x,y,z)=>at('cup',.036,.082,x,y,z,glass,'glass');
  const mug=(x,y,z,color)=>{
    at('cup',.043,.085,x,y,z,color,'ceramic');
    tor(.028,x+.045,y+.046,z,color,'ceramic',undefined,.16);
  };
  const lowCabinet=(y=.72)=>{
    b(w,.033,d,0,y,0,paint,oak);
    b(w*.96,y-.09,d*.90,0,(y+.039)/2,0,paint,oak);
    for(const x of [-1,1]){
      b(w*.46,y-.14,.026,x*w*.238,y*.51,d*.465,paint,oak);
      b(.047,.014,.019,x*.029,y*.73,d*.493,copper,'metal');
      for(const z of [-1,1])b(.048,.081,.052,x*w*.401,.043,z*d*.38,black,'metal');
    }
  };
  const shade=(r,y,x=0,z=0)=>{
    at('shade',r,.217,x,y,z,paint,cloth);
    for(const [level,frac] of [[y+.008,.985],[y+.211,.71]])tor(r*frac,x,level,z,cream,'fabric',[Math.PI/2,0,0],.009);
    e(.046,.041,.046,x,y+.061,z,'#f4d9a5','bulb');
  };

  if(kind==='linenSconce'){
    cy(.066,.024,0,.198,-.107,copper,'metal',1,[Math.PI/2,0,0]);
    line([0,.198,-.100],[0,.195,.032],.013,copper,'metal');
    cy(.025,.095,0,.161,.044,copper,'metal');
    shade(.121,.169,0,.026);
  }else if(kind==='opalSconce'){
    cy(.073,.023,0,.19,-.110,paint,metal,1,[Math.PI/2,0,0]);
    line([0,.166,-.104],[0,.13,.028],.014,paint,metal);
    cy(.048,.035,0,.102,.031,paint,metal);
    e(.10,.102,.10,0,.201,.031,'#f2ead6','opalGlass');
  }else if(kind==='swingSconce'){
    b(.065,.15,.029,-.178,.238,-.15,paint,metal);
    line([-.16,.243,-.14],[-.077,.269,.025],.012,paint,metal);
    line([-.077,.269,.025],[.107,.305,.037],.01,paint,metal);
    cy(.023,.054,-.077,.269,.024,copper,'metal');
    const head=cy(.080,.127,.128,.237,.054,paint,metal,1.30,[.29,0,.43]);
    e(.055,.021,.054,head.position.x+.028,.183,.064,'#e9dacc','bulb');
  }else if(kind==='apronRail'){
    b(w*.94,.064,.034,0,.827,-.046,'#8e6948','satinOak');
    for(const x of [-.24,.03,.23]){
      line([x,.817,-.045],[x,.817,.039],.009,copper,'metal');
      tor(.012,x,.81,.036,copper,'metal',[0,Math.PI/2,0],.27);
    }
    const shape=new T.Shape();
    [[-.19,.08],[.18,.072],[.175,.55],[.13,.56],[.064,.735],[-.088,.738],[-.135,.548],[-.178,.54]]
      .forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
    shape.closePath();
    const material=mat(paint,cloth).clone();material.side=T.DoubleSide;
    const canvas=new T.Mesh(new T.ShapeGeometry(shape),material);
    canvas.position.set(.015,0,.033);canvas.userData.privateGeometry=canvas.userData.privateMaterial=true;
    g.add(canvas);
    b(.15,.109,.009,.035,.289,.039,paint,cloth);
    b(.146,.006,.011,.035,.344,.044,'#b1a183','fabric');
    line([-.071,.728,.031],[.028,.813,.038],.006,paint,cloth);
    line([.082,.726,.031],[.028,.813,.039],.006,paint,cloth);
    line([.181,.52,.033],[.254,.36,.019],.007,paint,cloth);
  }else if(kind==='printLedge'||kind==='originPrint'){
    function frame(W,H,X,Y,Z,type){
      b(W,H,.016,X,Y,Z,'#4e4134','paper');
      for(const x of [-1,1])b(.018,H,.026,X+x*(W-.018)/2,Y,Z+.010,paint,oak);
      for(const y of [-1,1])b(W,.019,.026,X,Y+y*(H-.019)/2,Z+.010,paint,oak);
      artwork(g,type,W-.039,H-.042,X,Y,Z+.021);
    }
    if(kind==='originPrint')frame(w,h,0,h/2,.003,0);
    else{
      b(w,.030,d,0,.035,.002,paint,oak);
      b(w,.029,.019,0,.058,d*.46,paint,oak);
      frame(.38,.56,-.20,.325,-.035,1);
      frame(.29,.38,.20,.238,.017,2);
    }
  }else if(kind==='brassOval'){
    const trim=cy(w/2,.033,0,h/2,0,paint,metal,1,[Math.PI/2,0,0]);
    trim.scale.z=h/2;
    const face=cy(w/2-.019,.008,0,h/2,.020,'#cad5ce','ovalMirrorGlass',1,[Math.PI/2,0,0]);
    face.scale.z=h/2-.019;
  }else if(kind==='herbLedge'){
    b(w,.029,d,0,.077,0,paint,oak);
    for(const x of [-.25,.25])line([x,0,-.116],[x,.071,.091],.012,black,'metal');
    for(const [index,x] of [-.24,0,.23].entries()){
      at('cup',.081,.106,x,.092,.015,index===1?'#9e775e':'#c7baa3','ceramic');
      cy(.064,.011,x,.184,.015,'#554a3b','matte');
      for(let i=0;i<7;i++){
        const a=i*2.399,len=.092+i%3*.021,Y=.244+i%4*.050;
        const X=x+Math.cos(a)*len,Z=.015+Math.sin(a)*len*.61;
        line([x,.184,.015],[X,Y,Z],.002,'#646744','matte');
        e(.038,.015,.026,X,Y,Z,['#74865e','#67774c','#8b9868'][i%3],'foliage',[a*.26,0,.44]);
      }
    }
  }else if(kind==='coffeeRetail'){
    for(const x of [-1,1])for(const z of [-1,1])b(.031,h,.032,x*w*.46,h/2,z*d*.43,paint,oak);
    for(const [row,y] of [.22,.58,.95,1.34].entries()){
      shelf(y);
      if(row===3)continue;
      for(let i=0;i<4;i++){
        const x=(i-1.5)*w*.188,z=.035+((i+row)%2)*.035;
        const color=['#bda282','#c8b9a1','#62716a','#9f745e'][((i+row)%4)];
        b(.122,.185,.064,x,y+.111,z,color,'paper');
        b(.120,.008,.027,x,y+.207,z,color,'paper');
        b(.077,.060,.002,x,y+.111,z+.034,'#e6d7bc','paper');
        for(let j=0;j<3;j++)b(.046-j*.009,.003,.002,x,y+.125-j*.012,z+.036,'#655749','paper');
      }
    }
    b(w*.89,.071,.023,0,h-.038,-d*.42,paint,oak);
  }else if(kind==='recordConsole'){
    lowCabinet(.64);
    b(w*.91,.035,d*.92,0,.773,0,paint,oak);
    for(const x of [-.45,.45])b(.026,.140,d*.85,x,.709,0,paint,oak);
    for(let i=0;i<18;i++){
      const x=-.374+i*.024;
      b(.015,.104,.105,x,.70,.093,['#bca994','#a58770','#747b67','#9d7b54'][i%4],'paper',[0,0,.05]);
    }
    b(.46,.046,.30,.043,.817,0,black,'matte');
    cy(.119,.010,-.022,.846,.018,black,'matte');
    for(const r of [.066,.083,.098,.112])tor(r,-.022,.852,.018,'#4c4d44','matte',[Math.PI/2,0,0],.008);
    cy(.029,.004,-.022,.851,.018,'#b27859','paper');
    const a=[.234,.855,-.068],bb=[.192,.852,.070],end=[.145,.85,.081];
    line(a,bb,.006,steel,'metal');line(bb,end,.005,steel,'metal');
    b(.028,.017,.016,.143,.852,.081,black,'matte');
    b(.144,.107,.116,-.336,.847,0,'#69503d','satinOak');
    b(.13,.092,.007,-.336,.85,.059,'#5b564d','fabric');
  }else if(kind==='linenReading'){
    cy(.192,.032,0,.020,0,'#6e695a','stone');
    line([0,.036,0],[0,1.48,0],.014,copper,'metal');
    shade(.221,1.39);
    b(.093,.011,.009,0,1.60,0,copper,'metal');
  }else if(kind==='tripodReading'){
    for(let i=0;i<3;i++){
      const a=i*2.094+.59,x=Math.cos(a)*.292,z=Math.sin(a)*.278;
      line([x,.019,z],[x*.08,1.265,z*.08],.016,paint,metal);
      cy(.023,.013,x,.009,z,black,'matte');
    }
    cy(.046,.12,0,1.325,0,copper,'metal');
    at('shade',.173,.214,0,1.368,0,paint,metal);
    e(.067,.022,.067,0,1.373,0,'#ecd6af','bulb');
  }else if(kind==='branchUrn'){
    at('urn',.209,.464,0,0,0,paint,main('ceramic'));
    const branches=[[-.22,-.08,1.22],[.17,.11,1.44],[-.08,.17,1.41],[.29,-.11,1.23],[-.28,.09,1.06],[.045,-.21,1.32]];
    for(const [i,[x,z,y]] of branches.entries()){
      const joint=[x*.34,y*.63,z*.42],tip=[x,y,z];
      line([0,.325,0],joint,.007,'#766049','wood');
      line(joint,tip,.005,'#867153','wood');
      for(const t of [.43,.65,.83]){
        const mid=joint.map((v,k)=>v+(tip[k]-v)*t);
        const off=i%2?.09:-.09;
        const end=[mid[0]+off,mid[1]+.109,mid[2]+.036];
        line(mid,end,.0026,'#8b7453','wood');
        e(.022,.033,.017,...end,'#b39a72','matte');
      }
    }
  }else if(kind==='ceramicPlinth'){
    b(w*.96,.85,d*.96,0,.425,0,paint,main('stone'));
    b(w,.028,d,0,.858,0,paint,main('stone'));
    at('urn',.092,.219,-.077,.876,.021,'#c8ad92','ceramic');
    at('bowl',.093,.052,.076,.876,.073,'#8d8f79','ceramic');
    at('cup',.034,.078,.093,.879,-.079,'#b97959','ceramic');
  }else if(kind==='waterStation'){
    lowCabinet(.82);
    b(.67,.026,.34,0,.848,.02,'#796147','satinOak');
    for(const x of [-.333,.333])b(.022,.032,.355,x,.875,.020,copper,'metal');
    for(const x of [-.196,.004]){
      at('carafe',.079,.329,x,.861,.001,glass,'glass');
      cy(.048,.023,x,1.195,.001,'#997b56','wood');
      cy(.067,.132,x,.94,.001,'#708b83','caseGlass');
    }
    for(const x of [.145,.234,.294])glassCup(x,.864,.111);
  }else if(kind==='teaTrolley'){
    for(const x of [-1,1])for(const z of [-1,1]){
      const X=x*.249,Z=z*.169;
      cy(.043,.022,X,.050,Z,black,'matte',1,[0,0,Math.PI/2]);
      line([X,.049,Z],[X,.756,Z],.011,paint,metal);
    }
    for(const y of [.23,.64]){
      b(w*.88,.018,d*.84,0,y,0,'#a78159','satinOak');
      for(const x of [-.255,.255])b(.013,.049,d*.86,x,y+.022,0,paint,metal);
      for(const z of [-.18,.18])b(w*.87,.047,.013,0,y+.021,z,paint,metal);
    }
    line([-.25,.756,-.169],[-.286,.819,-.169],.011,paint,metal);
    line([-.25,.756,.169],[-.286,.819,.169],.011,paint,metal);
    line([-.286,.819,-.169],[-.286,.819,.169],.013,paint,metal);
    at('bowl',.083,.054,.13,.241,.035,cream,'ceramic');
    at('bowl',.079,.048,.13,.258,.035,'#a9a185','ceramic');
    for(const x of [.118,.216])mug(x,.649,.072,cream);
    e(.084,.078,.084,-.08,.727,0,'#a98c73','ceramic');
    tor(.046,-.169,.741,0,'#a98c73','ceramic',undefined,.12);
    line([-.020,.719,.014],[.026,.777,.027],.014,'#a98c73','ceramic');
    cy(.046,.013,-.08,.800,0,'#a98c73','ceramic');
    e(.015,.014,.015,-.08,.813,0,'#806851','ceramic');
  }else if(kind==='caneHamper'){
    const basket=cy(.180,.414,0,.217,0,paint,main('wicker'),.83);
    basket.scale.x=.204;
    const cap=cy(.182,.029,0,.439,0,paint,main('wicker'));cap.scale.x=.209;
    for(const y of [.038,.414,.451]){
      const edge=tor(.175,0,y,0,'#937345','wicker',[Math.PI/2,0,0],.038);edge.scale.x=.20;
    }
    line([-.04,.47,0],[.04,.47,0],.010,'#755e40','leather');
  }else if(kind==='umbrellaRail'){
    for(const x of [-1,1])for(const z of [-1,1])line([x*.198,.025,z*.122],[x*.198,.602,z*.122],.009,paint,metal);
    for(const y of [.054,.591]){
      for(const x of [-.198,.198])line([x,y,-.122],[x,y,.122],.009,paint,metal);
      for(const z of [-.122,.122])line([-.198,y,z],[.198,y,z],.009,paint,metal);
    }
    b(.398,.022,.25,0,.072,0,black,'matte');
    for(const [i,x] of [-.118,.018,.132].entries()){
      const H=[.81,.68,.85][i],z=[.043,-.05,.062][i],color=['#58665f','#b09a7f','#44494a'][i];
      cy(.039,.414,x,.355,z,color,'fabric',.15,[-.11,0,.10-i*.08]);
      cy(.006,H-.144,x,(H+.144)/2,z,steel,'metal');
      tor(.041,x+.03,H,z,'#5d4939','wood',undefined,.19);
      b(.083,.020,.007,x,.477,z+.03,'#645e56','fabric');
    }
  }else if(kind==='magazineRack'){
    for(const x of [-.246,.246]){
      line([x,.016,-.168],[x,.88,-.133],.014,paint,oak);
      line([x,.018,.161],[x,.64,-.058],.013,paint,oak);
    }
    for(const [row,y] of [.25,.53,.80].entries()){
      const z=.104-row*.081;
      b(w*.89,.028,.19,0,y,z,paint,oak,[.24,0,0]);
      b(w*.91,.021,.018,0,y+.047,z+.102,copper,'metal');
      for(const [i,x] of [-.111,.111].entries()){
        b(.17,.21,.012,x,y+.112,z-.013,cream,'paper',[-.36,0,0]);
        const cover=artwork(g,1+(i+row)%3,.166,.205,x,y+.113,z+.002);
        cover.rotation.x=-.36;
      }
    }
  }else if(kind==='pouroverConsole'){
    lowCabinet(.75);
    for(const x of [-.23,.02]){
      cy(.077,.018,x,.776,.015,black,'matte');
      at('carafe',.058,.157,x,.786,.015,glass,'glass');
      tor(.036,x+.061,.898,.015,black,'matte',undefined,.14);
      at('bowl',.071,.071,x,1.005,.015,'#c8ad8b','ceramic');
      cy(.016,.089,x,.968,.015,steel,'metal');
      tor(.071,x,1.065,.015,'#e0cdab','ceramic',[Math.PI/2,0,0],.028);
    }
    cy(.062,.09,.25,.816,.018,'#555751','metal',.86);
    cy(.043,.016,.25,.867,.018,'#585955','metal');
    tor(.041,.305,.825,.018,black,'matte',undefined,.13);
    const start=[.199,.815,.02],end=[.159,.89,.020];
    line(start,end,.008,'#555751','metal');
  }
}
