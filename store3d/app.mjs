import {areasFor,ROOM_MODES} from './spatial.mjs';
import {BRAND,LAYOUTS,FLOORS,WALLS,DOORS,WINDOWS,SIGNS,OBJECTS,CATALOG,CAFE_DECOR,MATERIALS,MOODS,SERVICE_FIXTURES} from './catalog.mjs';
import {STORAGE,LEGACY_STORAGE,MAX_ITEMS,GRID,newStore,layoutOf,itemPosition,makeItem,refurnishStore,changeRooms,validate,normalizeName,shareUrl,readShare} from './state.mjs';
import {drawSurface} from './surfaces.mjs';
import {setIcons,icon} from './icons.mjs';
import {blocksSeatAccess} from './preset-layout.mjs';

const $ = selector=>document.querySelector(selector);
const $$ = selector=>[...document.querySelectorAll(selector)];
const workspace=$('#workspace'), stage=$('#stage'), panel=$('.panel'), region=$('#catalog-region');
const nameInput=$('#store-name'), floating=$('#selection-float'), dialog=$('#dialog');
const statusMessage=$('#save-status span');
const fixtureViews=[
  ['menu','메뉴판 보기'],['cafe-kiosk','키오스크 보기'],
  ['cafe-blender','블렌더 보기'],['cafe-pickup','픽업대 보기'],['cafe-self','셀프바 보기'],['cafe-return','퇴식구 보기'],
  ['cafe-case','쇼케이스 보기'],['cafe-checkout','주문대 보기'],['coffee-backbar','컵 진열장 보기'],
  ['kitchen-sink','세척대 보기'],['bookcase','책장 보기'],['cafe-feature','에스프레소 바 보기'],
];
const cafeEquipment=[...SERVICE_FIXTURES,'cafe-feature','cafe-case','cafe-checkout','espresso','coffee-backbar','kitchen-sink'];
const tabs = [
  ['cafe','카페','store'],['space','공간','layout'],['furniture','가구','chair'],
  ['decor','장식','plant'],['sign','간판','sign'],['lighting','조명','bulb'],
];
const subgroups = {
  space:[['layout','평면'],['zones','구역·룸'],['floor','바닥'],['wall','벽'],['door','문'],['window','창문']],
  furniture:[['table','테이블'],['chair','의자'],['counter','카운터'],['shelf','진열대']],
};
const palette = [
  ['아이보리','#e5d9c1'],['샌드','#ba976c'],['호두나무','#805b45'],
  ['테라코타','#a86757'],['세이지','#78856c'],['딥그린','#4e6057'],
  ['슬레이트','#626671'],['차콜','#434742'],
];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const thumbCache=new Map();
let view,sceneKit, state=newStore(), phase='intro',tab='cafe',spaceGroup='layout',furnitureGroup='table';
let selected=null,moveControls=false,cameraMode=false,sound=false,audioContext,showSharedNotice=false,sharedUrl;
let nameBaseline, composing=false;
let past=[],future=[],firstEdit=false,started=false;
let thumbObserver, pointer, pinch, toastTimer;
let catalogPress, carrying, lastDropPointer, dropFrame;
const dropCursor=document.createElement('div');
dropCursor.className='drop-cursor';dropCursor.hidden=true;document.body.append(dropCursor);
const pointers=new Map();

function setupBrand(){
  for(const node of $$('[data-brand]')){
    if(BRAND.logo){
      const image=new Image();image.src=BRAND.logo;image.alt=BRAND.name;node.replaceChildren(image);
    }else node.textContent=BRAND.name;
  }
  $$('[data-campaign]').forEach(node=>node.textContent=BRAND.campaign);
  $$('[data-brand-message]').forEach(node=>node.textContent=BRAND.message);
  document.title=BRAND.name+', '+BRAND.campaign;
  document.documentElement.style.setProperty('--accent',BRAND.accent);
}
const escape = value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

function event(name, data={}) {
  window.dispatchEvent(new CustomEvent('ufleet:experience',{detail:{name, ...data}}));
}
function save(){
  if(phase==='intro')return;
  try{
    localStorage.setItem(STORAGE,JSON.stringify(state));
    statusMessage.textContent='이 브라우저에 자동 저장';
    statusMessage.parentElement.title=statusMessage.textContent;
  } catch {
    statusMessage.textContent='자동 저장을 사용할 수 없어요';
    statusMessage.parentElement.title=statusMessage.textContent;
  }
}
function say(message){
  const toast=$('#toast');toast.textContent=message;toast.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,3000);
}
function setPhase(next){
  phase=next;workspace.dataset.mode=next;
  const finished=next==='opening'||next==='result';
  document.body.classList.toggle('in-result',finished);
  $('#result').hidden=next!=='result';
  if(next==='opening'){$('#toast').hidden=true;clearTimeout(toastTimer);}
  $('#open').disabled=!view;
  if(next!=='edit'){clearWalkInputs();cancelDrop();}
  view?.view(next);
}
function start(){
  if(phase!=='intro')return;
  setPhase('edit');
  if(!started){event('experience_start');event('industry_select',{industry:'cafe'});started=true;}
  save();
}
function record(next,{render=true,edit=true}={}){
  if(next===state)return;
  if(phase==='intro')start();
  past.push(state);
  if(past.length>80)past.shift();
  state=next;future=[];
  if(edit&&!firstEdit){firstEdit=true;event('first_edit');}
  save();sync(render);
}
function restore(direction){
  finishName();
  const from=direction==='undo'?past:future,to=direction==='undo'?future:past;
  if(!from.length||phase!=='edit')return;
  to.push(state);state=from.pop();
  if(!state.items.some(o=>o.id===selected))selected=null;
  save();sync();
}
function sync(render=true){
  $('#scene-title').textContent=state.name.trim()||'카페';
  const layout=layoutOf(state);
  $('#dimensions').textContent=layout.w+' × '+layout.d+' m';
  $('#area-size').textContent=' · '+(layout.w*layout.d).toFixed(1)+' m²';
  $('#object-count').textContent='오브젝트 '+state.items.length+'개';
  if(document.activeElement!==nameInput && nameInput.value!==state.name)nameInput.value=state.name;
  $('#name-count').textContent=[...state.name].length+'/22';
  $('#undo').disabled=!past.length;
  $('#redo').disabled=!future.length;
  stage.classList.toggle('night',state.lighting.mode==='night'||phase==='opening'||phase==='result');
  $$('[data-theme]').forEach(button=>{
    const match=state.lighting.mode===button.dataset.theme;
    button.classList.toggle('active',match);button.setAttribute('aria-pressed',match);
  });
  view?.apply(state,selected);
  if(render)renderPanel();
  renderFloating();
}

function tabBar(){
  $('#tabs').innerHTML=tabs.map(([id,label,mark])=>'<button type="button" class="tab'+(tab===id?' active':'')+'" data-tab="'+id+'" aria-pressed="'+(tab===id)+'"><i data-icon="'+mark+'"></i>'+label+'</button>').join('');
  setIcons($('#tabs'));
}
function cards(entries){
  return '<div class="cards">'+entries.map(({id,label,thumb,type,active,action})=>
    '<button class="card" type="button" data-action="'+action+'" data-value="'+id+'" title="'+escape(label)+'"'+
    (active===undefined?'':' aria-pressed="'+active+'"')+'>'+
    (action==='add'?'<span class="drag-grip" aria-hidden="true">⠿</span>':'')+'<span class="card-visual is-'+type+'"><img alt="" draggable="false" data-thumb="'+thumb+'"></span><span class="card-label">'+escape(label)+'</span></button>').join('')+'</div>';
}
function heading(title,desc=''){
  return '<div class="catalog-head"><h3>'+title+'</h3>'+(desc?'<p>'+desc+'</p>':'')+'</div>';
}
function segments(labels,active,action){
  return '<div class="segmented">'+labels.map(([id,label])=>'<button type="button" data-action="'+action+'" data-value="'+id+'" aria-pressed="'+(id===active)+'" class="'+(id===active?'active':'')+'">'+label+'</button>').join('')+'</div>';
}
function swatches(value,target){
  return '<div class="swatches">'+palette.map(([label,hex])=>
    '<button type="button" class="swatch" data-action="color" data-target="'+target+'" data-value="'+hex+'" aria-label="'+label+'" aria-pressed="'+(value===hex)+'" style="background:'+hex+'"></button>').join('')+
    '<input type="color" class="color-input" data-color="'+target+'" value="'+value+'" aria-label="직접 색 선택"></div>';
}
function materialChips(active){
  return '<div class="finish-options">'+MATERIALS.map(([id,label])=>'<button class="chip" type="button" data-action="material" data-value="'+id+'" aria-pressed="'+(active===id)+'">'+label+'</button>').join('')+'</div>';
}
function inspector(item){
  const mount=OBJECTS[item.kind].mount;
  const label=mount==='wall'?'벽 부착 · 0.25 m 격자':'바닥 배치 · 0.25 m 격자';
  const directions=mount==='wall'?'위로|아래로|왼쪽|오른쪽':'뒤쪽|앞쪽|왼쪽|오른쪽';
  return '<div class="inspector"><div class="inspector-head"><strong>'+escape(OBJECTS[item.kind].name)+'</strong>'+
    '<button type="button" class="icon-button" data-action="deselect" aria-label="선택 해제"><i data-icon="close"></i></button></div>'+
    '<p class="catalog-note">'+label+'</p>'+
    (moveControls?'<div class="move-grid">'+directions.split('|').map((label,i)=>'<button type="button" class="chip" data-action="nudge" data-value="'+i+'">'+label+'</button>').join('')+'</div>':'')+
    '<div class="text-row"><span>오브젝트 재질</span></div>'+materialChips(item.material)+
    '<div class="text-row"><span>오브젝트 색상</span></div>'+swatches(item.color,'item')+'</div>';
}
function renderPanel(){
  const scrolled=region.scrollTop;
  const oldGroups=[...region.querySelectorAll('.cards')].map(el=>el.scrollLeft);
  const targetId=document.activeElement?.closest('#catalog-region button')?.dataset;
  const item=state.items.find(o=>o.id===selected);
  let html=item&&(tab==='furniture'||tab==='decor')?inspector(item):'';
  if(!item&&['furniture','decor'].includes(tab)){
    html+='<p class="catalog-note">매장의 오브젝트를 선택하면 색상과 재질을 바꿀 수 있어요.</p>';
  }
  if(tab==='cafe'){
    html+=heading('카페 분위기','바닥과 벽, 조명을 함께 바꿔보세요.');
    html+=cards(MOODS.map(m=>({id:m.id,label:m.name,thumb:'mood:'+m.id,type:'surface',
      active:state.floor===m.floor&&state.wall===m.wall&&state.lighting.tone===m.light,action:'mood'})));
    const present=fixtureViews.filter(([kind])=>state.items.some(item=>item.kind===kind));
    if(present.length)html+='<div class="fixture-views" aria-label="실내 둘러보기">'+present.map(([kind,label])=>
      '<button type="button" class="chip" data-action="focus-fixture" data-value="'+kind+'">'+label+'</button>').join('')+'</div>';
    html+='<h4 class="section-title">카페 설비</h4>'+cards(cafeEquipment.map(id=>({id,label:OBJECTS[id].name,thumb:'object:'+id,type:'object',action:'add'})));
  }
  if(tab==='space'){
    html+=heading('가게의 공간','평면과 바닥, 벽, 문과 창문을 바꿔보세요.');
    html+=segments(subgroups.space,spaceGroup,'space-group');
    if(state.industry&&['layout','zones'].includes(spaceGroup)){
      html+='<button type="button" class="chip plan-apply" data-action="refurnish">가구를 기본 위치로 되돌리기</button>';
    }
    if(spaceGroup==='zones'){
      const areas=areasFor(state,layoutOf(state));
      html+=segments(ROOM_MODES.map(o=>[o.id,o.label]),state.roomMode,'room-mode');
      html+='<p class="catalog-note">구역을 눌러 이동하거나 확대하세요.</p>';
      html+='<div class="area-list">'+areas.map(a=>
        '<button class="area-row" type="button" data-action="focus-zone" data-value="'+a.key+'"><span class="area-color" style="background:'+a.tint+'"></span><strong>'+escape(a.name)+'</strong><span>'+(a.closed?'독립실':'개방형')+'</span></button>').join('')+'</div>';
    } else {
    const lists={layout:LAYOUTS,floor:FLOORS,wall:WALLS,
      door:DOORS.map((name,id)=>({id,name})),window:WINDOWS.map((name,id)=>({id,name}))};
    html+=cards(lists[spaceGroup].map(option=>({id:option.id,label:option.name,
      thumb:spaceGroup+':'+option.id,type:['floor','wall'].includes(spaceGroup)?'surface':'form',
      active:state[spaceGroup]===option.id,action:spaceGroup})));
    }
  }
  if(tab==='furniture'){
    html+=heading('가구 놓기','썸네일을 원하는 위치로 끌어 놓으세요.');
    html+=segments(subgroups.furniture,furnitureGroup,'furniture-group');
    html+=cards(CATALOG.filter(o=>o.category===furnitureGroup).map(o=>({id:o.id,label:o.name,thumb:'object:'+o.id,type:'object',action:'add'})));
  }
  if(tab==='decor'){
    html+=heading('카페 소품','소품과 장식을 원하는 위치로 끌어 놓으세요.');
    html+=cards(CATALOG.filter(o=>CAFE_DECOR.has(o.id)).map(o=>({id:o.id,label:o.name,thumb:'object:'+o.id,type:'object',action:'add'})));
    html+='<h4 class="section-title">추가 카페 소품</h4>';
    html+=cards(CATALOG.filter(o=>o.category==='prop'&&!cafeEquipment.includes(o.id))
      .map(o=>({id:o.id,label:o.name,thumb:'object:'+o.id,type:'object',action:'add'})));
    html+='<h4 class="section-title">공용 장식</h4>';
    html+=cards(CATALOG.filter(o=>o.category==='decor'&&!CAFE_DECOR.has(o.id)).map(o=>({id:o.id,label:o.name,thumb:'object:'+o.id,type:'object',action:'add'})));
  }
  if(tab==='sign'){
    html+=heading('간판 만들기','가게 이름을 출입구 위 외부 간판에 표시해요.');
    html+=cards(SIGNS.map((name,index)=>({id:index,label:name,thumb:'sign:'+index+':'+state.signage.foreground+':'+state.signage.background,type:'sign',active:state.signage.shape===index,action:'sign'})));
    html+='<h4 class="section-title">간판 배경색</h4>'+swatches(state.signage.background,'background');
    html+='<h4 class="section-title">간판 글자색</h4>'+swatches(state.signage.foreground,'foreground');
  }
  if(tab==='lighting'){
    html+=heading('가게에 빛 더하기','시간대와 조명 밝기를 바꿔보세요.');
    html+='<h4 class="section-title">시간대</h4>'+segments([['day','낮'],['night','밤']],state.lighting.mode,'time');
    html+='<h4 class="section-title">빛의 색</h4>'+segments([['warm','따뜻한 빛'],['neutral','중립적인 빛']],state.lighting.tone,'tone');
    html+='<div class="text-row"><label for="brightness">밝기</label><span id="brightness-value">'+Math.round(state.lighting.brightness*100)+'%</span></div>'+
      '<input class="slider" id="brightness" type="range" min="15" max="135" value="'+Math.round(state.lighting.brightness*100)+'">';
  }
  region.innerHTML=html;
  setIcons(region);
  region.scrollTop=scrolled;
  region.querySelectorAll('.cards').forEach((el,i)=>el.scrollLeft=oldGroups[i]||0);
  if(targetId?.action){
    const again=[...region.querySelectorAll('button[data-action]')].find(button=>
      button.dataset.action===targetId.action&&button.dataset.value===targetId.value&&button.dataset.target===targetId.target);
    again?.focus({preventScroll:true});
  }
  lazyThumbnails();
}
function formThumb(type,value){
  const c=document.createElement('canvas');c.width=150;c.height=78;
  const p=c.getContext('2d');
  p.strokeStyle='#796044';p.fillStyle='#bc9b79';p.lineWidth=3;p.lineJoin='round';
  if(type==='layout'){
    const layout=LAYOUTS.find(x=>x.id===value), k=5;
    const w=layout.w*k/2,h=layout.d*k/2,x=(150-w)/2,y=(78-h)/2;
    p.fillRect(x,y,w,h);p.strokeRect(x,y,w,h);
    p.strokeStyle='#f1dec3';p.lineWidth=1.3;
    for(let j=1;j<=3;j++){p.beginPath();p.moveTo(x,y+h*j/4);p.lineTo(x+w,y+h*j/4);p.stroke();}
  }else{
    const i=Number(value),isDoor=type==='door',w=isDoor?33:53,h=isDoor?55:37,x=75-w/2,y=isDoor?12:20;
    p.fillStyle='#c8c6a9';
    p.beginPath();
    if(i===3&&!isDoor)p.ellipse(75,39,20,20,0,0,Math.PI*2);
    else if(i===1){p.moveTo(x,y+h);p.lineTo(x,y+13);p.quadraticCurveTo(75,y-15,x+w,y+13);p.lineTo(x+w,y+h);p.closePath();}
    else p.rect(x,y,w,h);
    p.fill();p.stroke();
    p.lineWidth=2;
    const bars=i===4&&!isDoor?5:i===5?2:i===2&&!isDoor?0:1;
    for(let j=1;j<=bars;j++){
      const a=x+w*j/(bars+1);p.beginPath();p.moveTo(a,y+1);p.lineTo(a,y+h-1);p.stroke();
    }
    if((i===0||i===1||i===3)&&!isDoor || i===4&&isDoor){
      p.beginPath();p.moveTo(x+5,y+h*.54);p.lineTo(x+w-5,y+h*.54);p.stroke();
    }
  }
  return c.toDataURL();
}
function getThumb(key) {
  if(thumbCache.has(key))return thumbCache.get(key);
  const [type,id,foreground,background]=key.split(':');
  let image;
  if(type==='object')image=sceneKit.objectThumb(id);
  if(type==='floor'||type==='wall') image=drawSurface((type==='floor'?FLOORS:WALLS).find(x=>x.id===id),190,90).toDataURL();
  if(type==='sign')image=sceneKit.drawSign({foreground,background,shape:Number(id)},'Aa',true).toDataURL();
  if(type==='layout'||type==='door'||type==='window')image=formThumb(type,id);
  if(type==='mood'){
    const m=MOODS.find(x=>x.id===id),c=document.createElement('canvas');
    c.width=150;c.height=70;
    const ctx=c.getContext('2d');ctx.fillStyle=m.colors[1];ctx.fillRect(0,0,150,70);
    ctx.fillStyle=m.colors[0];ctx.beginPath();ctx.moveTo(0,57);ctx.lineTo(150,21);ctx.lineTo(150,70);ctx.lineTo(0,70);ctx.fill();
    ctx.strokeStyle='#fff8e86b';ctx.lineWidth=2;
    for(let j=-1;j<7;j++){
      ctx.beginPath();ctx.moveTo(12+j*25,110);ctx.lineTo(32+j*23,53-j*5);ctx.stroke();
    }
    image=c.toDataURL();
  }
  if(image)thumbCache.set(key,image);
  return image;
}
function lazyThumbnails(){
  thumbObserver?.disconnect();
  if(!sceneKit)return;
  thumbObserver=new IntersectionObserver(entries=>{
    const visible=entries.filter(e=>e.isIntersecting);
    function next(){
      if(!visible.length)return;
      for(const {target} of visible.splice(0,3)){
        if(!target.isConnected)continue;
        try{target.src=getThumb(target.dataset.thumb);}
        catch{target.closest('.card-visual').classList.add('thumb-failed');}
        thumbObserver.unobserve(target);
      }
      if(visible.length)requestAnimationFrame(next);
    }
    requestAnimationFrame(next);
  },{root:region,rootMargin:'45px'});
  region.querySelectorAll('img[data-thumb]').forEach(img=>{
    const src=thumbCache.get(img.dataset.thumb);
    if(src)img.src=src;else thumbObserver.observe(img);
  });
}

function renderFloating(){
  const item=state.items.find(o=>o.id===selected);
  floating.hidden=!item||phase!=='edit';
  if(floating.hidden)return;
  const wall=OBJECTS[item.kind].mount==='wall';
  const actions=[
    ['move','이동','move'],...(!wall?[['rotate','회전','rotate']]:[]),['finish','색상과 재질','palette'],
    ['duplicate','복제','copy'],['delete','삭제','trash'],
  ];
  const floatingKey=selected+':'+moveControls;
  if(floating.dataset.key!==floatingKey){
    floating.innerHTML=actions.map(([id,label,mark])=>'<button type="button" class="icon-button" data-act="'+id+
      '" title="'+label+'" aria-label="'+label+'"'+(id==='move'?' aria-pressed="'+moveControls+'"':'')+'><i data-icon="'+mark+'"></i></button>').join('');
    setIcons(floating);floating.dataset.key=floatingKey;floating.setAttribute('aria-label',OBJECTS[item.kind].name+' 편집');
  }
  placeFloating(item);
}
function placeFloating(item){
  if(floating.hidden||!view||!item)return;
  const position=view.toolbarPosition(item);
  floating.style.visibility=position?'':'hidden';
  if(!position)return;
  const [x,y]=position,w=floating.offsetWidth,h=floating.offsetHeight;
  floating.style.left=Math.max(7, Math.min(view.width-w-7,x-w/2))+'px';
  floating.style.top=Math.max(48, Math.min(view.height-h-53,y-h))+'px';
}
function select(id,render=true){
  selected=id;moveControls=false;
  view?.select(id);
  if(render&&id){
    const type=OBJECTS[state.items.find(o=>o.id===id).kind].category;
    if(!['furniture','decor'].includes(tab)){
      tab=['prop','decor'].includes(type)?'decor':'furniture';
      if(tab==='furniture')furnitureGroup=type;
      tabBar();
    }
  }
  if(render)renderPanel();
  renderFloating();
}
function openPanel(){
  panel.classList.remove('collapsed');
  $('#collapse').setAttribute('aria-expanded','true');
  $('#collapse').setAttribute('aria-label','선택 패널 접기');
}
function updateItem(changes){
  const item=state.items.find(o=>o.id===selected);
  if(!item)return;
  const changesPosition=['x','y','z','rotation'].some(key=>Object.hasOwn(changes,key));
  const updated={...item,...changes};
  if(changesPosition)Object.assign(updated,itemPosition(updated,state));
  if(JSON.stringify(item)===JSON.stringify(updated))return;
  if((updated.x!==item.x||updated.z!==item.z||updated.rotation!==item.rotation)&&blocksWalkway(updated)){
    say('좌석으로 가는 길을 비워 주세요.');return;
  }
  record({...state,items:state.items.map(o=>o.id===item.id?updated:o)});
}
function removeItem(){
  if(!selected)return;
  const items=state.items.filter(o=>o.id!==selected);selected=null;moveControls=false;
  record({...state,items});
}
function nudge(i){
  const item=state.items.find(o=>o.id===selected);
  if(!item)return;
  const wall=OBJECTS[item.kind].mount==='wall';
  const dx=[0,0,-GRID,GRID][i], dz=[-GRID,GRID,0,0][i];
  updateItem({x:item.x+dx,z:item.z+(wall?0:dz),y:item.y-(wall?dz:0)});
}
function getDialog(title,body,actions){
  $('#dialog-body').innerHTML='<h2 id="dialog-title">'+escape(title)+'</h2><p>'+body+'</p><div class="dialog-actions">'+
    actions.map(([id,label,primary,mark])=>'<button type="button" class="button '+(primary?'primary':'secondary')+
      '" data-dialog="'+id+'">'+(mark?'<i data-icon="'+mark+'"></i>':'')+escape(label)+'</button>').join('')+'</div>';
  dialog.setAttribute('aria-labelledby','dialog-title');setIcons(dialog);
  if(!dialog.open)dialog.showModal();
}
function confirm(title,text,label,action){
  getDialog(title,escape(text),[['cancel','취소'],['confirm',label,true]]);
  dialog.querySelector('[data-dialog="cancel"]').onclick=()=>dialog.close();
  dialog.querySelector('[data-dialog="confirm"]').onclick=()=>{dialog.close();action();};
}
function changeColor(target,value){
  if(target==='item')updateItem({color:value});
  else{
    if(view&&!view.exterior())view.setExterior(true);
    if(value!==state.signage[target])record({...state,signage:{...state.signage,[target]:value}});
  }
}

function optionFrom(button){
  return {kind:button.dataset.value,label:button.querySelector('.card-label').textContent};
}
function carryOption(option){
  if(!view)return;
  if(state.items.length>=MAX_ITEMS){
    say('오브젝트는 최대 '+MAX_ITEMS+'개까지 배치할 수 있어요.');return;
  }
  start();clearWalkInputs();cancelDrop();
  if(view.exterior())view.setExterior(false);
  if(view.inside())view.toggleInterior();
  carrying=option;
  workspace.classList.add('is-carrying');
  return option;
}
function pickUpOption(option){
  if(!carryOption(option))return;
  const rect=view.canvas.getBoundingClientRect();
  carrying.cursor={clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2};
  view.canvas.focus({preventScroll:true});showDrop(carrying.cursor);
  say('놓을 위치를 누르세요. 키보드는 방향키로 이동하고 Enter로 놓을 수 있어요.');
}
function cancelDrop(){
  carrying=null;dropCursor.hidden=true;
  workspace.classList.remove('is-carrying');
  view?.previewDrop(null);
}
function blocksWalkway(item){
  const space=layoutOf(state);
  return blocksSeatAccess(item,state.items,space,areasFor(state,space));
}
function evaluateDrop(option,e){
  if(document.elementFromPoint(e.clientX,e.clientY)!==view.canvas)return null;
  const point=view.objectDropPoint(e,option.kind);
  if(!point)return null;
  const {kind,source}=option;
  const item=itemPosition({kind,rotation:source?.rotation??0,x:point.x,z:point.z,y:point.y-OBJECTS[kind].h/2},state);
  return {item,blocked:blocksWalkway(item)};
}
function showDrop(e){
  if(!carrying)return;
  const match=evaluateDrop(carrying,e);
  const valid=!!match&&!match.blocked;
  const guide=match?.item;
  const guideKey=guide?JSON.stringify([guide.kind,guide.rotation,guide.x,guide.y,guide.z,valid]):'';
  if(carrying.guideKey!==guideKey){
    view.previewDrop(guide,valid);
    carrying.guideKey=guideKey;
  }
  dropCursor.hidden=false;
  dropCursor.dataset.status=valid?'valid':'invalid';
  dropCursor.style.left=Math.min(innerWidth-72,Math.max(72,e.clientX))+'px';
  dropCursor.style.top=Math.max(39,e.clientY-14)+'px';
  dropCursor.textContent=match?.blocked?'좌석으로 가는 길을 비워 주세요':valid?carrying.label+' 놓기':carrying.label+' · 놓을 위치를 선택하세요';
}
function finishDrop(e){
  const option=carrying,match=evaluateDrop(option,e);
  cancelDrop();
  if(!match||match.blocked){
    say(match?.blocked?'좌석으로 가는 길을 비워 주세요.':'맞는 위치에 놓으면 적용돼요.');
    return;
  }
  const {kind,source}=option,{x,z,y,rotation}=match.item;
  const item=makeItem(kind,state,x,z,rotation,y);
  if(source){item.color=source.color;item.material=source.material;}
  selected=item.id;moveControls=false;
  record({...state,items:[...state.items,item]});
}
region.addEventListener('pointerdown',e=>{
  const button=e.target.closest('button[data-action=add]');
  if(!view||!button||e.button!==0||!e.isPrimary)return;
  if(e.pointerType==='touch'&&button.matches('.card')&&!e.target.closest('.drag-grip'))return;
  catalogPress={id:e.pointerId,x:e.clientX,y:e.clientY,option:optionFrom(button),button};
  button.setPointerCapture(e.pointerId);
});
document.addEventListener('pointermove',e=>{
  if(catalogPress?.id===e.pointerId&&!catalogPress.dragged&&Math.hypot(e.clientX-catalogPress.x,e.clientY-catalogPress.y)>7){
    catalogPress.dragged=true;carryOption(catalogPress.option);
  }
  if(carrying&&(!catalogPress||catalogPress.dragged&&catalogPress.id===e.pointerId)){
    lastDropPointer=e;
    dropFrame??=requestAnimationFrame(()=>{dropFrame=null;showDrop(lastDropPointer);});
  }
});
document.addEventListener('pointerup',e=>{
  if(catalogPress?.id!==e.pointerId)return;
  if(catalogPress.dragged){
    const button=catalogPress.button;
    const suppress=event=>{event.preventDefault();event.stopImmediatePropagation();};
    button.addEventListener('click',suppress,{capture:true,once:true});
    setTimeout(()=>button.removeEventListener('click',suppress,true),0);
    if(carrying)finishDrop(e);
  }
  catalogPress=null;
});
document.addEventListener('pointercancel',e=>{
  if(catalogPress?.id!==e.pointerId)return;
  catalogPress=null;cancelDrop();
});
window.addEventListener('blur',()=>{catalogPress=null;cancelDrop();});

function collapsePanel(){
  panel.classList.add('collapsed');
  $('#collapse').setAttribute('aria-expanded','false');
  $('#collapse').setAttribute('aria-label','선택 패널 펼치기');
}
$('#tabs').addEventListener('click',e=>{
  const button=e.target.closest('[data-tab]');if(!button)return;
  const previous=tab;
  cancelDrop();start();tab=button.dataset.tab;
  if(view&&tab!==previous&&(tab==='sign'||previous==='sign')){
    select(null);clearWalkInputs();view.setExterior(tab==='sign');
  }
  openPanel();tabBar();renderPanel();
  if(tab!==previous){region.scrollTop=0;region.querySelectorAll('.cards').forEach(el=>el.scrollLeft=0);}
  $('#tabs').querySelector('.active')?.focus();
});
$('#collapse').onclick=()=>{
  const collapsed=panel.classList.toggle('collapsed');
  $('#collapse').setAttribute('aria-expanded',!collapsed);
  $('#collapse').setAttribute('aria-label',collapsed?'선택 패널 펼치기':'선택 패널 접기');
};
region.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-action]');if(!btn)return;
  const {action,value,target}=btn.dataset;
  if(action==='add'){
    pickUpOption(optionFrom(btn));
    return;
  }
  cancelDrop();
  if(!view&&action!=='deselect')return;
  if(action==='focus-fixture'){
    clearWalkInputs();select(null);
    if(view.focusFixture(value)){
      if(window.matchMedia('(max-width:760px)').matches)collapsePanel();
    }else say('가구 배치를 조정하면 가까이에서 볼 수 있어요.');
  }else if(action==='space-group'||action==='furniture-group'){
    if(action==='space-group')spaceGroup=value;
    if(action==='furniture-group')furnitureGroup=value;
    renderPanel();region.querySelector('.cards')?.scrollTo(0,0);
  }else if(action==='room-mode'){
    if(state.roomMode===value)return;
    record(changeRooms(state,value));
  }else if(action==='focus-zone'){
    const area=areasFor(state,layoutOf(state)).find(a=>a.key===value);
    if(area){view.focusArea(area);if(view.inside() && window.matchMedia('(max-width:760px)').matches)collapsePanel();}
  }else if(action==='refurnish'){
    confirm('현재 평면에 기본 배치를 적용할까요?',
      '가구와 장식이 기본 구성으로 바뀌어요. 바닥, 벽, 가게 이름과 간판은 그대로예요.',
      '기본 배치 적용',()=>{
        selected=null;moveControls=false;
        view.reset();
        record(refurnishStore(state));
        say('현재 평면에 기본 배치를 적용했어요.');
      });
  }else if(action==='layout'){
    if(state.layout===value)return;
    if(view.exterior())view.setExterior(false);
    if(view.inside())view.toggleInterior();
    const oldSpace=layoutOf(state),next={...state,layout:value},newSpace=layoutOf(next);
    next.items=state.items.map(o=>itemPosition({...o,x:o.x*newSpace.w/oldSpace.w,z:o.z*newSpace.d/oldSpace.d},next));
    view.reset();record(next);
  }else if(action==='mood'){
    if(btn.getAttribute('aria-pressed')==='true')return;
    const mood=MOODS.find(m=>m.id===value);
    if(view.exterior())view.setExterior(false);
    record({...state,floor:mood.floor,wall:mood.wall,lighting:{...state.lighting,tone:mood.light}});
  }else if(['floor','wall','door','window'].includes(action)){
    const facade=action==='door'||action==='window';
    if(view.exterior()!==facade)view.setExterior(facade);
    const setting=facade?Number(value):value;
    if(setting!==state[action])record({...state,[action]:setting});
  }else if(action==='sign'){
    if(!view.exterior())view.setExterior(true);
    if(state.signage.shape!==Number(value))record({...state,signage:{...state.signage,shape:Number(value)}});
  }else if(action==='color')changeColor(target,value);
  else if(action==='material')updateItem({material:value});
  else if(action==='deselect')select(null);
  else if(action==='nudge')nudge(Number(value));
  else if(action==='time')setTime(value);
  else if(action==='tone')record({...state,lighting:{...state.lighting,tone:value}});
});
let lightBaseline;
region.addEventListener('input',e=>{
  if(e.target.id!=='brightness')return;
  if(!lightBaseline)lightBaseline=state;
  const value=Number(e.target.value);
  state={...state,lighting:{...state.lighting,brightness:value/100}};
  $('#brightness-value').textContent=value+'%';
  view?.apply(state,selected);save();
});
region.addEventListener('change',e=>{
  if(e.target.dataset.color)changeColor(e.target.dataset.color,e.target.value);
  if(e.target.id==='brightness'&&lightBaseline){
    const current=state;state=lightBaseline;lightBaseline=null;record(current);
  }
});
floating.addEventListener('click',e=>{
  const action=e.target.closest('[data-act]')?.dataset.act;
  const item=state.items.find(o=>o.id===selected);
  if(!item)return;
  if(action==='delete')removeItem();
  if(action==='rotate')updateItem({rotation:(item.rotation+45)%360});
  if(action==='duplicate')pickUpOption({kind:item.kind,label:OBJECTS[item.kind].name+' 복제',source:item});
  if(action==='move'||action==='finish'){
    moveControls=action==='move'?!moveControls:false;
    const type=OBJECTS[item.kind].category;
    tab=['prop','decor'].includes(type)?'decor':'furniture';
    openPanel();tabBar();renderPanel();region.scrollTop=0;renderFloating();
    if(action==='move'&&moveControls)say('오브젝트를 드래그하거나 방향 버튼으로 옮겨보세요.');
    if(action==='finish')region.querySelector('[data-action=material]')?.focus();
  }
});
function setTime(value){
  if(value!==state.lighting.mode)record({...state,lighting:{...state.lighting,mode:value}});
}
$$('[data-theme]').forEach(btn=>btn.onclick=()=>setTime(btn.dataset.theme));
$('#undo').onclick=()=>restore('undo');$('#redo').onclick=()=>restore('redo');
$('#start').onclick=()=>{start();openPanel();$('#tabs button').focus();};
$('#camera-mode').onclick=()=>{
  cameraMode=!cameraMode;$('#camera-mode').setAttribute('aria-pressed',cameraMode);
  $('#drag-hint').textContent=cameraMode?'카메라 모드 · 드래그해서 회전':'배경 드래그로 회전 · 오브젝트 드래그로 이동';
};
$('#zoom-in').onclick=()=>view?.magnify(1.17);
$('#zoom-out').onclick=()=>view?.magnify(1/1.17);
$('#view-reset').onclick=()=>view?.reset();
$('#interior-view').onclick=()=>{
  if(!view)return;
  start();cameraMode=false;$('#camera-mode').setAttribute('aria-pressed','false');
  clearWalkInputs();view.toggleInterior();
};
$('#front-view').onclick=()=>{
  if(!view)return;
  start();select(null);clearWalkInputs();view.setExterior(!view.exterior());
  if(view.exterior()&&window.matchMedia('(max-width:760px)').matches)collapsePanel();
};
$('#result-view').onclick=()=>view?.toggleResultInterior();

$('#retry').onclick=()=>location.reload();

function updateName(){
  const name=normalizeName(nameInput.value);
  if(nameInput.value!==name)nameInput.value=name;
  if(name===state.name)return;
  if(!nameBaseline)nameBaseline=state;
  start();state={...state,name};save();sync(false);
}
function finishName(){
  if(!nameBaseline)return;
  const current=state,baseline=nameBaseline;nameBaseline=null;
  if(current.name!==baseline.name){
    state=baseline;record(current,{render:false});
  }
}
nameInput.addEventListener('compositionstart',()=>composing=true);
nameInput.addEventListener('compositionend',()=>{composing=false;updateName();});
nameInput.addEventListener('input',()=>{if(!composing)updateName();});
nameInput.addEventListener('blur',()=>{if(composing){composing=false;updateName();}finishName();});
nameInput.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing){e.preventDefault();nameInput.blur();}
});
const walkKeys=new Map(Object.entries({w:'w',arrowup:'w',a:'a',arrowleft:'a',s:'s',arrowdown:'s',d:'d',arrowright:'d'}));
const walkInputs=new Map();
let walkingFrame=null,lastWalk=null;
function walkVector(){
  const keys=new Set(walkInputs.values());
  return [Number(keys.has('w'))-Number(keys.has('s')),Number(keys.has('d'))-Number(keys.has('a'))];
}
function advanceWalk(now){
  walkingFrame=null;
  if(!walkInputs.size||phase!=='edit'||!view?.inside()||dialog.open){clearWalkInputs();return;}
  const elapsed=lastWalk===null?0:Math.min(.055,(now-lastWalk)/1000);
  lastWalk=now;
  const [forward,side]=walkVector();
  if(forward||side)view.walk(forward,side,elapsed*2.45);
  walkingFrame=requestAnimationFrame(advanceWalk);
}
function beginWalk(input,key){
  if(!walkInputs.has(input)){
    const [forward,side]=[key==='w'?1:key==='s'?-1:0,key==='d'?1:key==='a'?-1:0];
    view.walk(forward,side,.19);
  }
  walkInputs.set(input,key);
  if(walkingFrame===null)walkingFrame=requestAnimationFrame(advanceWalk);
}
function clearWalkInputs(){
  walkInputs.clear();lastWalk=null;
  if(walkingFrame!==null){cancelAnimationFrame(walkingFrame);walkingFrame=null;}
}
document.addEventListener('keyup',e=>walkInputs.delete(e.code||e.key));
window.addEventListener('blur',clearWalkInputs);
for(const button of $$('[data-walk]')){
  button.addEventListener('pointerdown',e=>{
    if(!view?.inside()||phase!=='edit')return;
    button.setPointerCapture(e.pointerId);
    beginWalk('pointer'+e.pointerId,button.dataset.walk);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    button.addEventListener(name,e=>walkInputs.delete('pointer'+e.pointerId));
  }
  button.addEventListener('click',e=>{
    if(e.detail!==0||!view?.inside()||phase!=='edit')return;
    const key=button.dataset.walk;
    view.walk(key==='w'?1:key==='s'?-1:0,key==='d'?1:key==='a'?-1:0,.48);
  });
}
document.addEventListener('keydown',e=>{
  if(dialog.open||phase!=='edit'||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
  if(carrying&&e.key==='Escape'){e.preventDefault();catalogPress=null;cancelDrop();return;}
  if(carrying&&e.target===view.canvas){
    if(e.key==='Enter'||e.key===' '){
      e.preventDefault();if(carrying.cursor)finishDrop(carrying.cursor);return;
    }
    const shift={ArrowUp:[0,-26],ArrowDown:[0,26],ArrowLeft:[-26,0],ArrowRight:[26,0]}[e.key];
    if(shift&&carrying.cursor){
      e.preventDefault();
      const rect=view.canvas.getBoundingClientRect(),{clientX,clientY}=carrying.cursor;
      carrying.cursor={clientX:Math.max(rect.left+2,Math.min(rect.right-2,clientX+shift[0])),
        clientY:Math.max(rect.top+2,Math.min(rect.bottom-2,clientY+shift[1]))};
      showDrop(carrying.cursor);
      return;
    }
  }

  const key=walkKeys.get(e.key.toLowerCase());
  if(key&&view?.inside()&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!(moveControls&&e.key.startsWith('Arrow'))){
    e.preventDefault();
    beginWalk(e.code||e.key,key);
    return;
  }
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();restore(e.shiftKey?'redo':'undo');}
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();restore('redo');}
  else if(e.key==='Escape'&&selected)select(null);
  else if(['Delete','Backspace'].includes(e.key)&&selected){e.preventDefault();removeItem();}
  else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)&&selected&&e.target===view?.canvas){
    e.preventDefault();nudge(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(e.key));
  }
});

function bindCanvas(){
  const canvas=view.canvas;
  canvas.tabIndex=0;
  canvas.addEventListener('click',e=>{if(carrying&&e.detail)finishDrop(e);});
  canvas.addEventListener('pointerdown',e=>{
    if(phase==='result'||phase==='opening'||e.button>1||carrying)return;
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pointers.size===2){
      if(pointer?.draft){view.previewDrop(null);view.position(pointer.item);view.positionSelection(pointer.item);view.draw();}
      pointer=null;
      const [a,b]=[...pointers.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);return;
    }
    if(pointers.size!==1)return;
    const id=cameraMode||e.button===1||view.exterior()?null:view.hit(e);
    const item=state.items.find(o=>o.id===id);
    if(phase==='edit')canvas.focus({preventScroll:true});
    const canDrag=item&&phase==='edit';
    const anchor=canDrag?view.placementAnchor(item):null;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,item,
      anchor,origin:anchor?view.intersect(anchor,item):null,moved:false};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pinch&&pointers.size===2){
      const [a,b]=[...pointers.values()];const distance=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if(distance>14)view.magnify(distance/pinch);
      pinch=distance;return;
    }
    if(!pointer||pointer.id!==e.pointerId)return;
    const p=pointer;
    if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>4)p.moved=true;
    if(p.moved){
      if(p.item&&p.origin){
        if(selected!==p.item.id)select(p.item.id);
        const point=view.intersect({clientX:p.anchor.clientX+e.clientX-p.x,clientY:p.anchor.clientY+e.clientY-p.y},p.item);
        if(point){
          const wall=OBJECTS[p.item.kind].mount==='wall';
          p.draft=itemPosition({...p.item,x:p.item.x+point.x-p.origin.x,
            z:p.item.z+(wall?0:point.z-p.origin.z),y:p.item.y+(wall?point.y-p.origin.y:0)},state);
          p.invalid=blocksWalkway(p.draft);
          view.position(p.draft);view.positionSelection(p.draft);
          if(p.invalid||view.dropGuide.visible)view.previewDrop(p.draft,!p.invalid);else view.draw();
          placeFloating(p.draft);
        }
      }else view.orbit(e.clientX-p.lastX,e.clientY-p.lastY);
    }
    p.lastX=e.clientX;p.lastY=e.clientY;
  });
  function finish(e,cancel=false){
    pointers.delete(e.pointerId);
    if(pointers.size<2)pinch=0;
    if(!pointer||pointer.id!==e.pointerId)return;
    const p=pointer;pointer=null;
    if(p.draft){
      view.previewDrop(null);
      const inside=document.elementFromPoint(e.clientX,e.clientY)===canvas;
      if(cancel||p.invalid||!inside){
        view.apply(state,selected);
        if(p.invalid&&!cancel)say('좌석으로 가는 길을 비워 주세요.');
      }else updateItem(p.draft);
      return;
    }
    if(cancel)return;
    else if(!p.moved&&phase==='edit'&&!cameraMode)select(p.item?.id||null);
  }
  canvas.addEventListener('pointerup',e=>finish(e));
  canvas.addEventListener('pointercancel',e=>finish(e,true));
  canvas.addEventListener('wheel',e=>{
    if(phase==='opening'||phase==='result')return;
    e.preventDefault();view.magnify(Math.exp(-e.deltaY*.00125));
  },{passive:false});
}

function playOpening(){
  if(!sound||!audioContext)return;
  const t=audioContext.currentTime;
  [392,493.88,587.33,783.99].forEach((hz,i)=>{
    const osc=audioContext.createOscillator(),gain=audioContext.createGain();
    const then=t+i*.13;osc.type='sine';osc.frequency.value=hz;
    gain.gain.setValueAtTime(0,then);gain.gain.linearRampToValueAtTime(.075,then+.025);
    gain.gain.exponentialRampToValueAtTime(.001,then+.44);
    osc.connect(gain).connect(audioContext.destination);osc.start(then);osc.stop(then+.47);
  });
}
$('#sound').onclick=async()=>{
  const button=$('#sound');
  if(!sound){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio){say('이 브라우저에서는 사운드를 재생할 수 없어요.');return;}
    try{audioContext??=new Audio();await audioContext.resume();}
    catch{say('사운드를 켜지 못했어요.');return;}
  }else await audioContext.suspend();
  sound=!sound;
  button.setAttribute('aria-pressed',sound);
  button.querySelector('span').textContent=sound?'사운드 켬':'사운드 끔';
  button.querySelector('i').dataset.icon=sound?'sound':'mute';
  setIcons(button);
};
$('#open').onclick=async()=>{
  if(!view||!['intro','edit'].includes(phase))return;
  start();finishName();
  if(!state.name.trim()){
    openPanel();nameInput.focus();say('오픈하기 전에 가게 이름을 지어주세요.');return;
  }
  select(null,false);setPhase('opening');
  $('#opening-name').textContent=state.name;
  $('#opening').hidden=false;
  const opened=await view.animateOpen(reduced.matches);
  if(!opened)return;
  $('#opening').hidden=true;
  $('#result-name').textContent=state.name;
  setPhase('result');sync(false);playOpening();
  sharedUrl=shareUrl(state).catch(()=>null);
  event('opening_complete',{industry:state.industry||null});
};
$('#reedit').onclick=()=>{
  view.leaveOpening();setPhase('edit');sync();
  event('reedit');$('#open').focus();
};
function resetStore(fresh){
  const title=fresh?'다른 가게를 만들까요?':'매장을 초기화할까요?';
  const body=fresh?'새 카페 기본 배치에서 다시 시작해요.':'현재 매장의 이름과 꾸미기 설정이 초기화돼요.';
  confirm(title,body,fresh?'새 가게 만들기':'초기화',()=>{
    finishName();
    view?.leaveOpening();selected=null;moveControls=false;cameraMode=false;
    $('#camera-mode').setAttribute('aria-pressed','false');
    $('#drag-hint').textContent='배경 드래그로 회전 · 오브젝트 드래그로 이동';
    setPhase('edit');
    if(fresh){
      state=newStore();past=[];future=[];firstEdit=false;save();
      event('experience_start');started=true;
    }else record(newStore(),{render:false,edit:false});
    tab='cafe';openPanel();view?.setExterior(false);view?.reset();tabBar();sync();region.scrollTop=0;
  });
}
$('#reset').onclick=()=>resetStore(false);
$('#new-store').onclick=()=>resetStore(true);

const FONT='"Store Hangul", sans-serif';
function exportText(ctx,text,x,y, max, start, weight=700){
  let size=start;
  ctx.font=weight+' '+size+'px '+FONT;
  const measured=ctx.measureText(text).width;
  if(measured>max)size*=max/measured;
  ctx.font=weight+' '+size+'px '+FONT;
  ctx.fillText(text,x,y);
}
async function exportImage(format){
  await sceneKit.awaitVisuals();
  await document.fonts.load('700 22px '+FONT);
  const width=1200,height=format==='portrait'?1500:1200;
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#faf5e9';ctx.fillRect(0,0,width,height);
  ctx.strokeStyle='#d8cbb6';ctx.lineWidth=2;ctx.strokeRect(33,33,width-66,height-66);
  ctx.textAlign='center';ctx.textBaseline='middle';
  if(BRAND.logo){
    const logo=new Image();logo.src=BRAND.logo;
    try{
      await logo.decode();
      const ratio=Math.min(300/logo.naturalWidth,55/logo.naturalHeight);
      ctx.drawImage(logo,width/2-logo.naturalWidth*ratio/2,104-logo.naturalHeight*ratio/2,logo.naturalWidth*ratio,logo.naturalHeight*ratio);
    }catch{ctx.fillStyle=BRAND.accent;exportText(ctx,BRAND.name,width/2,104,850,38,900);}
  }else{ctx.fillStyle=BRAND.accent;exportText(ctx,BRAND.name,width/2,104,850,38,900);}
  ctx.fillStyle='#75634e';exportText(ctx,BRAND.campaign,width/2,151,850,23,500);
  ctx.fillStyle='#2a2e22';exportText(ctx,state.name,width/2,224,1000,67,900);
  const imageWidth=width-110,imageHeight=height-405;
  const facadeHeight=Math.round(imageHeight*.58);
  ctx.drawImage(view.snapshot(imageWidth,facadeHeight),55,285);
  ctx.drawImage(view.snapshot(imageWidth,imageHeight-facadeHeight-8,'interior'),55,285+facadeHeight+8);
  ctx.fillStyle='#474739';exportText(ctx,BRAND.message,width/2,height-72,1020,27,700);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw new Error('Could not create PNG');
  return blob;
}
async function download(format){
  const button=$('#download');button.disabled=true;
  try{
    const blob=await exportImage(format),url=URL.createObjectURL(blob),anchor=document.createElement('a');
    anchor.href=url;anchor.download=(state.name.replace(/[<>:"/\\|?*]/g,'-')||'내 가게')+' - '+BRAND.name+'.png';
    anchor.click();setTimeout(()=>URL.revokeObjectURL(url),20000);
    event('image_save',{format});say('가게 이미지를 저장했어요.');
  }catch{say('이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요.');}
  finally{button.disabled=false;}
}
function downloadDialog(){
  getDialog('어떤 이미지로 저장할까요?','카페 외관과 실내, 가게 이름을 담은 PNG 이미지예요.',
    [['cancel','취소'],['square','정사각형',false,'download'],['portrait','세로형',true,'download']]);
  dialog.querySelectorAll('[data-dialog]').forEach(button=>button.onclick=()=>{
    dialog.close();if(button.dataset.dialog!=='cancel')download(button.dataset.dialog);
  });
}
$('#download').onclick=downloadDialog;
async function copyLink(url){
  try{
    if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(url);
    else{
      const field=$('#share-url');field.focus();field.select();
      if(!document.execCommand('copy'))throw new Error('Copy failed');
    }
    event('share',{method:'link_copy'});say('매장 구성이 담긴 링크를 복사했어요.');
  }catch{
    $('#share-url')?.select();say('선택된 링크를 복사해 주세요.');
  }
}
$('#share').onclick=async()=>{
  const url=await sharedUrl;
  if(!url){
    say('복원 링크를 만들지 못했어요. 이미지로 저장할 수 있어요.');downloadDialog();return;
  }
  const payload={title:state.name+' · '+BRAND.name,text:'내가 만든 가게를 열어보세요.',url};
  if(navigator.share&&(!navigator.canShare||navigator.canShare(payload))){
    try{await navigator.share(payload);event('share',{method:'native'});return;}
    catch(error){if(error.name==='AbortError')return;}
  }
  getDialog('내 가게 공유','복사한 링크를 카카오톡에 붙여넣거나, PNG 이미지를 저장해 보내세요.',
    [['download','이미지 저장',false,'download'],['copy','구성 링크 복사',true,'link']]);
  const field=document.createElement('input');
  field.id='share-url';field.className='share-link';field.readOnly=true;field.value=url;field.setAttribute('aria-label','가게 구성 복원 링크');
  dialog.querySelector('.dialog-actions').before(field);
  dialog.querySelector('[data-dialog="copy"]').onclick=()=>copyLink(url);
  dialog.querySelector('[data-dialog="download"]').onclick=downloadDialog;
};

async function init(){
  setupBrand();setIcons();tabBar();$('#open').disabled=true;
  try{
    const shared=await readShare(location.hash);
    if(shared){
      state=shared;showSharedNotice=true;
      history.replaceState(null,'',location.pathname+location.search);
      setPhase('edit');
    }
  }catch{say('이 공유 링크의 매장을 열 수 없어요.');}
  if(!showSharedNotice){
    try{
      const stored=localStorage.getItem(STORAGE);
      const legacy=stored?null:JSON.parse(localStorage.getItem(LEGACY_STORAGE));
      const local=validate(stored?JSON.parse(stored):legacy?.industry==='cafe'?legacy:null);
      if(local){state=local;setPhase('edit');}
    }catch{}
  }
  nameInput.value=state.name;
  renderPanel();sync(false);
  try{
    const [lib]=await Promise.all([import('./scene.mjs'),document.fonts.load('700 20px '+FONT)]);
    sceneKit=lib;
    lib.watchVisuals(ids=>{
      if(ids.size){
        for(const id of ids)thumbCache.delete('object:'+id);
      }else{
        for(const key of thumbCache.keys()){
          if(key.startsWith('object:'))thumbCache.delete(key);
        }
      }
      lazyThumbnails();
    });
    view=new lib.StoreView($('#viewport'),()=>{
      $('#stage-error').hidden=false;$('#open').disabled=true;
    });
    view.onDraw=()=>{
      const inside=view.inside(),exterior=view.exterior(),toggle=$('#interior-view');
      stage.classList.toggle('walk-view',inside);
      stage.classList.toggle('front-view',exterior);
      $('#walk-pad').hidden=!inside||phase!=='edit';
      $('#front-view').setAttribute('aria-pressed',exterior);
      $('#result-view').textContent=inside?'외관 보기':'실내 보기';
      const label=inside?'전체 배치':'실내 보기';
      if(toggle.textContent!==label){toggle.textContent=label;toggle.title=label;}
      const hint=exterior?'외관 보기 · 드래그해서 시점 조정':
        inside?(phase==='intro'?'드래그해서 둘러보기':'WASD 이동 · 오브젝트 드래그로 배치'):
          (cameraMode?'카메라 모드 · 드래그해서 회전':'배경 드래그로 회전 · 오브젝트 드래그로 이동');
      if($('#drag-hint').textContent!==hint)$('#drag-hint').textContent=hint;
      placeFloating(state.items.find(o=>o.id===selected));
    };
    bindCanvas();setPhase(phase);sync(false);lazyThumbnails();
    await lib.awaitVisuals(1650);
    $('#stage-status').hidden=true;
    if(phase==='edit'){started=true;save();}
    if(showSharedNotice)say('공유된 매장 구성을 불러왔어요.');
  }catch(error){
    console.error(error);
    $('#stage-status').hidden=true;$('#stage-error').hidden=false;$('#open').disabled=true;
  }
}
init();
