// 전국 톡방의 지역 묶음(말씀 488). 큰 시와 광역시 구는 한 곳에 한 방, 군과 작은 시는 가까운 시와 한 방.
// 맨 앞 이름이 그 방의 자리(서버 join_dong_room 의 지역 이름). 시도가 다른 곳끼리는 묶지 않는다.
const RAW = {
  "서울": "종로구|중구|용산구|성동구|광진구|동대문구|중랑구|성북구|강북구|도봉구|노원구|은평구|서대문구|마포구|양천구|강서구|구로구|금천구|영등포구|동작구|관악구|서초구|강남구|송파구|강동구",
  "경기": "수원시|용인시|고양시|화성시|성남시|부천시|남양주시 구리시|안산시|평택시|안양시 과천시|시흥시|파주시|김포시|의정부시|광주시|광명시|하남시|군포시 의왕시|오산시|이천시 여주시|안성시|양주시 동두천시 연천군|포천시|양평군 가평군",
  "인천": "제물포구 영종구 옹진군|미추홀구|연수구|남동구|부평구|계양구|서해구|검단구 강화군",
  "부산": "중구 서구 동구 영도구|부산진구|동래구|남구|북구|해운대구 기장군|사하구|금정구|강서구|연제구|수영구|사상구",
  "대구": "수성구|달서구|북구|동구 군위군|중구 남구|서구|달성군",
  "전남광주": "광산구|북구|서구|동구 남구|여수시|순천시 구례군 보성군 고흥군|광양시|목포시 무안군 신안군 영암군|나주시 화순군|해남군 완도군 진도군 강진군 장흥군|담양군 장성군 곡성군|영광군 함평군",
  "대전": "유성구|서구|중구|동구|대덕구",
  "울산": "남구|중구|북구|동구|울주군",
  "세종": "세종시",
  "강원": "춘천시 홍천군 화천군 양구군 철원군|원주시 횡성군|강릉시|속초시 고성군 양양군 인제군|동해시 삼척시 태백시|평창군 영월군 정선군",
  "충북": "청주시|충주시|제천시 단양군|진천군 음성군 증평군 괴산군|옥천군 영동군 보은군",
  "충남": "천안시|아산시|당진시|서산시 태안군|공주시 부여군 청양군|논산시 계룡시 금산군|보령시 서천군|홍성군 예산군",
  "전북": "전주시 완주군|익산시 김제시|군산시|정읍시 고창군 부안군|남원시 임실군 순창군|무주군 진안군 장수군",
  "경북": "포항시 울릉군|영덕군 울진군|구미시|경주시|경산시 청도군 영천시|안동시 예천군 의성군 청송군 영양군|김천시|칠곡군 성주군 고령군|영주시 봉화군|상주시 문경시",
  "경남": "창원시 함안군|김해시|진주시 산청군 의령군|양산시|거제시 통영시 고성군|밀양시 창녕군|사천시 남해군 하동군|거창군 함양군 합천군",
  "제주": "제주시 애월읍|서귀포시"
};
/** 화면의 시도 칸 차례. */
export const SIDO = ["서울", "경기", "인천", "부산", "대구", "광주", "대전", "울산", "세종", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"];
const METRO = new Set(["광산구", "북구", "서구", "동구", "남구"]); // 전남광주 가운데 광주
const cut = (n) => (n.length > 2 ? n.replace(/[시군구읍]$/, "") : n);
const title = (L) => (L[0] === "중구" && L.length > 3 ? "원도심" : L.length === 1 || L[1] === "애월읍" ? L[0] : L.length < 4 ? L.map(cut).join(" ") : `${cut(L[0])}권`);
/** 묶음 144곳: { sd 시도, code 방의 자리, gu 맨 앞 이름, names 든 곳, name 화면 이름, sub 여러 곳이면 그 이름들 } */
export const AREAS = Object.entries(RAW).flatMap(([s, t]) => t.split("|").map((g) => {
  const names = g.split(" "), sd = s === "전남광주" ? (METRO.has(names[0]) ? "광주" : "전남") : s, name = title(names);
  return { sd, code: `${s} ${names[0]}`, codes: names.map((n) => `${s} ${n}`), gu: names[0], names, name, sub: names.length > 3 ? names.map(cut).join(" ") : "" };
}));
const BY = new Map(AREAS.flatMap((x) => x.codes.map((c) => [c, x])));
/** 시군구 이름(「경북 의성군」)이 든 묶음. */
export const areaOf = (code) => BY.get(code) || null;
/** 찾는 말이 묶음 이름이나 그 안의 시군구 이름에 들었는지. */
export const areaHas = (x, q) => [x.name, x.sd, `${x.sd}${x.name}`, ...x.names, ...x.names.map((n) => x.sd + n)].some((n) => n.replace(/\s/g, "").includes(q));
/**
 * 내 방과 전국의 방을 한 목록으로. mine = 서버가 준 내 방과 둘레 방, far = 전국의 지역, 대회, 크루 방(null 이면 못 받음 → mine 그대로).
 * 지역 방은 묶음마다 하나만. 아직 아무도 없는 곳은 빈 줄(들어가면 서버가 만든다).
 */
export const joinRooms = (mine, far, midOf = () => null) => {
  if (!far) return mine;
  const on = mine.filter((r) => r.joined), ids = new Set(on.map((r) => r.id)), dong = new Map(far.filter((r) => r.kind === "dong").map((r) => [r.region, r]));
  const add = (r) => { if (ids.has(r.id)) return false; ids.add(r.id); return true; };
  const rest = mine.filter((r) => !r.joined && !(r.kind === "dong" && areaOf(r.region)) && add(r));
  const areas = AREAS.filter((x) => !on.some((r) => r.kind === "dong" && r.region === x.code)).map((x) => {
    const r = dong.get(x.code);
    return { unread: 0, last: "", who: "", when: "", at: 0, meet: null, race: null, waiting: true, mode: "all", ...r, id: r?.id || `dong:${x.code}`, title: `${x.name} 러너`, kind: "dong", count: r?.count || 0, joined: false, region: x.code, sd: x.sd, gu: x.gu, mid: midOf(x.code), names: x.names, sub: [x.sd, x.sub].filter(Boolean).join(", ") };
  }).filter(add);
  return [...on, ...areas, ...rest, ...far.filter((r) => r.kind !== "dong" && add(r))];
};
