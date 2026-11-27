import {planner,seats} from './preset-layout.mjs';
import {PREVIOUS_PICKUP} from './presets.mjs';

// All tables and seats remain individually editable. Coordinates are relative to each zone.
const hallTables=[
  ['communal','bent','communal',.26,.14,90],['round','bent','pair',.30,.43],
  ['bistro','bent','pair',.35,.63],['round','bent','pair',.72,.19],
  ['coffee','armchair','pair',.84,.54],['round','bent','pair',.68,.79],
  ['bistro','bent','pair',.91,.23,90],['bistro','bent','pair',.89,.45,90],
  ['round','bent','pair',.36,.83],['bistro','bent','pair',.63,.54],
  ['bistro','bent','pair',.90,.93],
];

const servicePositions={
  bar:[['cafe-blender',.84,.15,0]],
  cafe:[['cafe-self',.65,.27,270]],
};

// Face the doorway aisle from the wall on its front side, outside the clear landing.
export function placeExitReturn(zone,place){
  return place('cafe-return',3.18/(zone.x1-zone.x0),1-.43/(zone.z1-zone.z0),180,{frontClearance:1.03,flex:.5});
}

export function placeKiosk(place){
  const options={frontClearance:1.23,flex:2};
  return place('cafe-kiosk',.081,.32,90,options)||place('cafe-kiosk',.12,.21,90,options);
}

function addZoneFixtures(zone,place,items){
  if(zone.key==='cafe'){
    if(!items.some(item=>item.kind==='cafe-return'))placeExitReturn(zone,place);
    if(!items.some(item=>item.kind==='cafe-kiosk'))placeKiosk(place);
  }
  for(const [kind,u,v,angle,frontClearance=.83] of servicePositions[zone.key]??[]){
    if(!items.some(item=>item.kind===kind))place(kind,u,v,angle,{frontClearance,flex:2});
  }
}

export function furnish(areas,create,space,items,limit,hasMain=true){
  const plan=planner(areas,space,items,create,hasMain,limit);
  for(const zone of areas){
    const {place,group,keepClear}=plan(zone);
    if(zone.key==='bar'){
      // Serve over one continuous counter, and keep the rear work aisle and the central entry clear.
      const serviceRun=[['cafe-checkout',-2.11,0],['cafe-case',-.46,0],['cafe-feature',1.70,0]];
      if(!group(serviceRun,.51,.63,0)){
        place('cafe-checkout',.20,.59);
        place('cafe-case',.46,.59);
        place('cafe-feature',.78,.60);
      }
      place('coffee-backbar',.49,.16);
      place('kitchen-sink',.17,.16);
      addZoneFixtures(zone,place,items);
      place('bin',.90,.31);
      place('console',.12,.52,90);
    }else if(zone.key==='nook'){
      group(seats('communal','windsor','communal'),.30,.32,zone.closed?0:90);
      group(seats('coffee','armchair','pair'),.72,.32);
      group(seats('round','bent','pair'),.75,.72,90);
      place('bookcase',.91,.48,270);
      place('olive',.16,.17);
    }else{
      addZoneFixtures(zone,place,items);
      if(zone.key==='cafe'){
        // Keep the former pickup footprint open instead of filling it with seats.
        const [x,openZ,enclosedZ]=PREVIOUS_PICKUP[space.id];
        const z=areas.some(area=>area.closed)?enclosedZ:openZ;
        keepClear({kind:'cafe-pickup',x,z,rotation:0},.83);
      }
      for(const [table,chair,style,u,v,angle] of hallTables)group(seats(table,chair,style),u,v,angle??0);
      place('olive',.91,.77);
    }
  }
}
