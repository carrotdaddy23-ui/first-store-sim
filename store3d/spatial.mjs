// The front edge is positive Z. Bounds are fractions of the overall floor.
export const ROOM_MODES = [
  {id:'auto',label:'개방형'}, {id:'rooms',label:'독립 라운지'},
];
export function areasFor(state,{w,d}){
  const privateLounge=state.roomMode==='rooms';
  return [
    {key:'bar',name:'제조·픽업 바',tint:'#99745a',closed:false,door:.54,x0:-.5*w,x1:-.04*w,z0:-.5*d,z1:-.05*d},
    {key:'nook',name:privateLounge?'독립 라운지':'라운지',tint:'#a9987f',closed:privateLounge,door:.46,
      x0:(privateLounge?.207:.025)*w,x1:.5*w,z0:-.5*d,z1:-.075*d},
    {key:'cafe',name:'카페 홀',tint:'#ad8d69',closed:false,door:.54,x0:-.5*w,x1:.5*w,z0:-.045*d,z1:.5*d},
  ];
}
export function dividerSegments(areas, space, includeExterior=false) {
  const segments=new Map();
  const add=(axis,at,start,end,door=null)=>{
    const limit=axis==='x'?space.w/2:space.d/2;
    const exterior=Math.abs(at-limit)<.001;
    if(Math.abs(at+limit)<.001||exterior&&!includeExterior)return;
    const id=[axis,at,start,end].map(value=>typeof value==='number'?value.toFixed(6):value).join(':');
    if(!segments.has(id)||door!=null)segments.set(id,{axis,at,start,end,door,exterior});
  };
  for(const room of areas.filter(a=>a.closed)){
    const {x0,x1,z0,z1,door}=room;
    add('x',x0,z0,z1);add('x',x1,z0,z1);
    if(z0>0){
      add('z',z0,x0,x1,x0+(x1-x0)*door);
      add('z',z1,x0,x1);
    }else{
      add('z',z0,x0,x1);
      add('z',z1,x0,x1,x0+(x1-x0)*door);
    }
  }
  return [...segments.values()].flatMap(seg=>{
    if(seg.door==null)return [seg];
    const half=Math.min(.76,(seg.end-seg.start)*.22);
    return [{...seg,end:seg.door-half},{...seg,start:seg.door+half}];
  });
}
