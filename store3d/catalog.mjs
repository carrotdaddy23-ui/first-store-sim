export const BRAND = {
  name: '유플릿',
  campaign: '내 가게의 첫 장면',
  message: '당신의 가게가 시작되는 순간, 유플릿.',
  logo: '',
  accent: '#565d43',
};

export const LAYOUTS = [
  ['standard', '기본형', 16.4, 13.2, 7.6, 6.1],
  ['square', '정사각형', 14.4, 14.4, 6.4, 6.4],
  ['wide', '가로형', 19.6, 10.8, 9.2, 5.3],
  ['deep', '깊은형', 12.4, 17.5, 6, 8.3],
  ['compact', '아담한형', 14.6, 12.8, 5.5, 4.8],
  ['studio', '넓은 스튜디오', 19.2, 16.4, 9.2, 7.8],
].map(([id, name, w, d, previousW, previousD]) => ({id, name, w, d, previousW, previousD}));

export const FLOORS = [
  ['oak', '오크 플랭크', '#ad8059', 'plank'], ['walnut', '월넛 헤링본', '#966c50', 'herringbone'],
  ['pine', '화이트 파인', '#d4b394', 'plank'], ['check', '체커보드 타일', '#bcae8c', 'checker'],
  ['concrete', '노출 콘크리트', '#a9a59b', 'grain'], ['terrazzo', '테라초', '#c4b8a7', 'speckle'],
  ['terracotta', '테라코타 타일', '#ab664f', 'tile'], ['hex', '육각 타일', '#b4b7a9', 'hex'],
  ['slate', '슬레이트 석판', '#6a6d68', 'running'], ['mosaic', '모자이크', '#9caaa0', 'mosaic'],
  ['marble', '대리석', '#ded8ca', 'vein'], ['cork', '코르크', '#b68b61', 'fleck'],
].map(([id,name,color,pattern])=>({id,name,color,pattern}));

export const WALLS = [
  ['plaster', '웜 아이보리 도장', '#e3d2b8', 'paint'], ['linen', '리넨 벽지', '#e4ddcc', 'linen'],
  ['lime', '크림색 도장', '#ece2cf', 'paint'], ['brick', '붉은 벽돌', '#a96c56', 'brick'],
  ['whitebrick', '백색 벽돌', '#dfd9cb', 'brick'], ['subway', '유광 서브웨이 타일', '#e4decd', 'glazed'],
  ['sage', '세이지 판넬', '#9da88b', 'panel'], ['wood', '우드 슬랫', '#a17c58', 'slat'],
  ['concrete', '웜 그레이 도장', '#bdb5a8', 'paint'], ['granite', '화강 석재', '#b9aca0', 'speckle'],
  ['paper', '한지 마감', '#ddd2b3', 'fiber'], ['navy', '잉크앤 석회', '#4d5559', 'wash'],
].map(([id,name,color,pattern])=>({id,name,color,pattern}));

export const DOORS = ['목재 프레임','아치 입구','이중 유리문','금속 프레임','반 유리문','미닫이 스타일'];
export const WINDOWS = ['격자 쇼윈도','아치 쇼윈도','통유리창','원형창','세로 루버','삼분할 쇼윈도'];
export const SIGNS = ['골드 프레임','클래식 타원','아치형','둥근 사각','방패형','원형','깃발형','육각형','물결형','모서리 컷','행잉 보드','채널 레터'];

export const SERVICE_FIXTURES=['cafe-kiosk','cafe-blender','cafe-pickup','cafe-self','cafe-return'];
const catalog = [];
function group(category, rows, industry = '') {
  for (const [id,name,kind,color,w,d,h,mount] of rows) {
    catalog.push({id,name,kind,color,w,d,h,mount:mount || 'floor',category,industry});
  }
}
group('table', [
  ['round','라운드 테이블','tableRound','#b18563',0.94,0.94,.76],
  ['bistro','원목 비스트로','tableBistro','#855d43',.88,.88,.75],
  ['dining','클래식 다이닝','tableDining','#af8864',1.55,.82,.74],
  ['trestle','트레슬 테이블','tableTrestle','#ad8a5c',1.56,.8,.75],
  ['coffee','낮은 티 테이블','tableLow','#b9a187',1.04,.76,.44],
  ['fold','접이식 테이블','tableFold','#9c6350',1.22,.75,.73],
  ['communal','커뮤니티 테이블','tableLong','#926d4c',1.95,.86,.78],
  ['industrial','인더스트리얼 테이블','tableIndustrial','#73776e',1.2,.8,.75],
]);
group('chair', [
  ['bent','벤트우드 의자','chairBent','#785840',.48,.53,.93],
  ['stool','원형 스툴','chairStool','#a07550',.43,.43,.52],
  ['bench','쿠션 벤치','chairBench','#a28e69',1.3,.58,.83],
  ['sling','캔버스 체어','chairSling','#d0ad83',.56,.62,.86],
  ['barstool','바 스툴','chairBar','#6e714c',.43,.45,.86],
  ['armchair','라운지 체어','chairArm','#9f6d59',.83,.77,.79],
  ['stack','스태킹 체어','chairStack','#6f7e63',.49,.55,.85],
  ['windsor','윈저 체어','chairSpindle','#9e7657',.49,.55,.92],
  ['stitched-chair','스티치 가죽 다이닝 체어','chairUpholstered','#92715a',.47,.56,.94],
]);
group('counter', [
  ['fluted','슬랫 카운터','counterSlats','#a87d53',1.92,.67,1.08],
  ['checkout','클래식 계산대','counterRegister','#737958',1.56,.69,1.04],
  ['curve','라운드 카운터','counterRound','#b38568',1.72,.72,1.02],
  ['display','유리 쇼케이스','counterGlass','#95745d',1.62,.71,1.19],
  ['steel','스테인리스 작업대','counterSteel','#a3aba6',1.74,.74,.92],
  ['kitchen-sink','업소용 스테인리스 세척대','workSink','#c3c9c9',1.46,.71,1.37],
  ['island','아일랜드 카운터','counterIsland','#9c825d',1.66,.82,1.02],
]);
group('shelf', [
  ['ladder','사다리 선반','shelfLadder','#987553',.9,.41,1.62],
  ['bookcase','책을 채운 원목 책장','cafeBookcase','#a2805c',1.05,.43,1.8],
  ['cube','큐브 진열대','shelfCube','#b09370',1.18,.4,1.2],
  ['rack','오픈 철제 선반','shelfSteel','#647061',1.07,.45,1.62],
  ['console','낮은 콘솔','shelfConsole','#9c7656',1.25,.39,.81],
  ['peg','페그보드 진열대','shelfPeg','#a58e70',.96,.25,1.32,'wall'],
]);
group('decor', [
  ['fiddle','떡갈고무나무','plantTall','#68754a',.62,.61,1.67],
  ['cactus','선인장 화분','plantCactus','#6e8355',.44,.44,.92],
  ['olive','큰 잎 실내 화분','plantOlive','#798252',.75,.69,1.7],
  ['fern','고사리 화분','plantFern','#637752',.56,.58,.73],
  ['grass','그라스 화분','plantGrass','#a09b64',.45,.45,.83],
  ['vase','드라이 플라워','vase','#ac705b',.4,.4,.77],
  ['rug','직사각 러그','rug','#aa8465',1.66,1.02,.024],
  ['ovalrug','타원형 러그','rugOval','#9d685a',1.42,1.03,.023],
  ['runner','줄무늬 러너','rugStripe','#8c9373',.67,1.85,.023],
  ['art','포스터 액자','frameArt','#ae855e',.77,.06,.87,'wall'],
  ['gallery','갤러리 액자','framePair','#765744',1.18,.05,.61,'wall'],
  ['mirror','벽 거울','mirror','#ac9b75',.7,.07,.88,'wall'],
  ['clock','벽시계','clock','#b39971',.53,.08,.53,'wall'],
  ['menu','벽걸이 메뉴판','board','#343b32',3.65,.09,1.02,'wall'],
  ['sandwich','입간판','aFrame','#987253',.61,.55,.95],
  ['traffic','플로어 램프','floorLamp','#ad9260',.51,.54,1.56],
  ['sconce','벽 조명','sconce','#a38254',.34,.15,.34,'wall'],
  ['umbrella','우산꽂이','umbrella','#9c775e',.41,.42,.95],
  ['coat','코트 스탠드','coat','#9b7955',.61,.59,1.67],
  ['basket','라탄 바구니','basket','#a68161',.53,.52,.47],
  ['partition','격자 파티션','partition','#9f795b',.96,.25,1.44],
  ['bin','페달 휴지통','bin','#8c9488',.37,.37,.52],
  ['screen','벽 스크린','displayScreen','#696d65',1.03,.09,.61,'wall'],
  ['bookpile','책 더미','bookPile','#a57a65',.42,.31,.29],
]);

group('decor', [
  ['boxes-stock','적재 상자','boxes','#ac8765',.76,.53,.98],
]);
const cafeDecorRows=[
  ['linen-sconce','리넨 갓 벽 조명','linenSconce','#c8b492',.32,.29,.40,'wall'],
  ['opal-sconce','황동 오팔 유리 벽 조명','opalSconce','#ad8b61',.26,.29,.32,'wall'],
  ['swing-sconce','각도 조절 벽 조명','swingSconce','#444542',.48,.37,.38,'wall'],
  ['apron-rail','캔버스 앞치마 걸이','apronRail','#838e75',.71,.14,.87,'wall'],
  ['print-ledge','나무 선반과 포스터','printLedge','#956d46',.95,.19,.68,'wall'],
  ['origin-print','액자형 원두 산지 안내','originPrint','#87664a',.70,.057,.92,'wall'],
  ['brass-oval','타원형 황동 벽 거울','brassOval','#ac8c5b',.59,.052,.88,'wall'],
  ['herb-ledge','화분이 놓인 벽 선반','herbLedge','#936f51',.78,.28,.48,'wall'],
  ['coffee-retail','원두 봉투 진열장','coffeeRetail','#7a583c',.91,.39,1.57],
  ['record-console','턴테이블과 음반장','recordConsole','#745441',1.06,.44,.94],
  ['linen-reading','리넨 갓 플로어 램프','linenReading','#cbb48c',.47,.47,1.62],
  ['tripod-reading','스틸 삼각대 스탠드','tripodReading','#5a5d55',.65,.63,1.58],
  ['branch-urn','가지 꽂은 생활 도자기','branchUrn','#a3856d',.77,.63,1.52],
  ['ceramic-plinth','도자기 전시 받침대','ceramicPlinth','#aa8b67',.41,.40,1.11],
  ['water-station','물병과 컵을 놓은 선반장','waterStation','#8e6a48',.84,.44,1.24],
  ['tea-trolley','찻잔을 담은 2단 카트','teaTrolley','#7d7f71',.60,.43,.89],
  ['cane-hamper','뚜껑 달린 라탄 바구니','caneHamper','#a98a58',.42,.36,.49],
  ['umbrella-rail','접은 우산을 꽂은 스탠드','umbrellaRail','#515a57',.43,.29,.92],
  ['magazine-rack','카페 잡지 스탠드','magazineRack','#8f6e51',.57,.43,.96],
  ['pourover-console','핸드드립 도구 선반장','pouroverConsole','#88715b',.78,.37,1.16],
];

group('decor',cafeDecorRows,'cafe');
export const CAFE_DECOR = new Set(cafeDecorRows.map(([id])=>id));
group('prop', [
  ['coffee-backbar','커피 바 백바와 컵 진열장','coffeeBackbar','#896b50',2.65,.55,1.68],
], 'cafe');
group('prop', [
  ['cafe-feature','2그룹 에스프레소 바','cafeBar','#986747',2.65,.90,1.62],
  ['espresso','2그룹 에스프레소 머신','cafeEspresso','#e2d5bf',.80,.68,.55],
  ['cafe-case','냉장 디저트 쇼케이스','cafeDisplay','#9c7958',1.44,.76,1.43],
  ['cafe-checkout','주문·결제 카운터','cafeOrder','#986747',1.68,.83,1.32],
  ['cafe-kiosk','셀프 주문 키오스크','cafeKiosk','#686860',.59,.52,1.61],
  ['cafe-blender','스무디 블렌더 작업대','cafeBlender','#8c6951',1.03,.61,1.40],
  ['cafe-pickup','픽업·서빙 테이블','cafePickup','#977156',1.53,.61,1.08],
  ['cafe-self','시럽·빨대·설탕 셀프바','cafeSelfService','#8c6951',1.01,.54,1.24],
  ['cafe-return','컵·트레이 퇴식구','cafeReturns','#8c6951',1.17,.62,1.15],
  ['grinder','원두 그라인더','grinder','#535751',.32,.30,.55],
  ['cups','머그 컵 세트','cups','#c58f69',.60,.29,.27],
  ['pastry','소형 디저트 진열장','foodCase','#ad8060',.95,.51,.52],
  ['cbean','원두 자루','sacks','#ac8d60',.56,.48,.53],
  ['teaSet','찻잔과 주전자','teaSet','#ad755b',.56,.44,.28],
], 'cafe');

export const CAFE = {id:'cafe',name:'카페',floor:'oak',wall:'lime'};
export const OBJECTS = Object.fromEntries(catalog.map(item=>[item.id,item]));
export const CATALOG = catalog;
export const MATERIALS = [
  ['original','기본'],['matte','무광'],['wood','우드'],['fabric','패브릭'],['metal','금속'],['ceramic','도자기'],
  ['leather','가죽'],['stone','석재'],['glass','유리'],
];
export const MOODS = [
  {id:'warm',name:'따뜻한 빈티지',floor:'oak',wall:'plaster',light:'warm',colors:['#ad8059','#e3d2b8']},
  {id:'natural',name:'내추럴',floor:'pine',wall:'sage',light:'warm',colors:['#d4b394','#9da88b']},
  {id:'modern',name:'모던',floor:'concrete',wall:'linen',light:'neutral',colors:['#a9a59b','#e4ddcc']},
  {id:'classic',name:'클래식',floor:'check',wall:'navy',light:'warm',colors:['#bcae8c','#4d5559']},
];
