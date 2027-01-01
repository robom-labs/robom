// 휴대폰으로 보내기: 기능만(겉모습 없음). 바깥 서비스도 서버도 쓰지 않는다. 쓰는 법은 W/pc241_완료_ㄱ.md
(()=>{
const P=window.pc_,X=P.api,F=P.F=P.F||{};
/* ── 휴대폰 이름은 이 묶음에서만 */
Object.assign(X,{
 sdDay:k=>(Plan.d[k]||[]).filter(x=>(x.k==='run'||x.k==='str')&&!x.sk&&x.jm==null&&!x.race).map(x=>({u:x.u,k:x.k,id:x.id,n:x.n,g:x.g||'',lg:x.lg?1:0,m:x.m,i:typeof x.i==='number'?x.i:0,rd:x.rd||0,t:x.tu?x.t||'':'',done:!!x.done})),
 sdLib:()=>GO222.LS,sdLx:(id,m)=>GO222.lx(id,m),sdM0:id=>GO222.m0(id),sdName:id=>{for(const g of GO222.LS)for(const x of g[2])if(x[0]===id)return x[1];return id},sdLim:x=>GO222.lim(x),sdFree:()=>FREE_,sdWalk:()=>P9.LID.w,sdLid:()=>({...P9.LID}),sdNm:()=>({...P9.NM}),sdRun:()=>{const p=T9.on9();return p&&p.p.nv?p.p.run||1.5:0},
 sdKm:x=>{try{return x.k==='run'?Math.round(PG5.kv(x)):0}catch(e){return 0}},
 gyMakeG:(by,g,m)=>xmk(m,by,g),sdHas:id=>{try{return LIB.some(x=>x.n===id)}catch(e){return false}}
});
/* ── 번호표. 한 번 정한 번호는 바꾸지도, 지우지도, 다시 쓰지도 않는다. 새 훈련은 맨 뒤에만 붙인다 */
const KD=['e','l','t','f','h','r','w'],// 1~7: 갈래 훈련(계획이 짜 주는 것). 그 주의 긴 훈련(lg)이면 LN 번호
LN={l:8,e:9,w:10},
LB=["이지런","회복주","롱런","느린 롱런","걷뛰기","쉐이크아웃 런","트레드밀 이지","VO2max 인터벌","1km 반복","800m 반복","400m 반복","야소 800","200m 반복","1600m 반복","피라미드 인터벌","사다리 인터벌","30-30 인터벌","타바타 런","스트라이드","기록 측정","파틀렉","모나 파틀렉","가로등 런","템포런","크루즈 인터벌","역치런","빌드업","프로그레션런","네거티브 스플릿 런","레이스 페이스런","마라톤 페이스런","패스트 피니시 롱런","스테디 스테이트 런","노르웨이식 역치","오버언더 인터벌","언덕 스프린트","언덕 반복","언덕 롱런","계단 오르기","트레일 런","울트라 걷고 달리기","짧은 걷뛰기","짧은 이지런","짧게 힘껏 두 번","10-20-30","짧은 템포","짧은 빌드업","언덕 8초 질주","짧은 계단","짧은 파틀렉","자세 달리기","처음 걷뛰기","2분씩 걷뛰기","5분씩 걷뛰기","10분씩 걷뛰기","15분씩 걷뛰기","존 2 런","느낌대로 런","출퇴근런","호흡 연습런","발걸음 연습런","잔디런","9분 뛰고 1분 걷기","이지런 끝에 질주","긴 템포","3km 템포","5km 템포","10분 템포 반복","15분 템포 반복","6분 템포 반복","2km 숨차게 반복","3km 숨차게 반복","번갈아 달리기","풀코스 번갈아","하프 속도런","10km 속도런","계단식 템포","템포 사이 질주","점점 빠른 5km","100m 질주","300m 반복","500m 반복","600m 반복","1200m 반복","2km 반복","1분 반복","2분 반복","4분 반복","5분 반복","45-15 인터벌","15-15 인터벌","5-4-3-2-1","내림 인터벌","200과 400 섞기","400과 800 섞기","직선 빠르게 곡선 천천히","트랙과 길 섞기","빠른 400 이어 달리기","1km 기록 재기","3km 기록 재기","달리기 체력 시험","30초 언덕","3분 언덕","언덕 파틀렉","이어 오르내리기","내리막 연습","언덕 뒤 평지 질주","러닝머신 언덕","산길 달리기와 걷기","롱런 파틀렉","롱런 끝에 질주","이틀째 롱런","새벽 롱런","물과 젤 연습 롱런","5km 편하게","5km 걷고 달리기","5km 대회처럼","10km 편하게","10km 후반 빠르게","10km 걷고 달리기","10km 대회처럼","15km 롱런","15km 후반 빠르게","15km 대회 페이스","15km 5km마다 빠르게","하프 롱런","하프 후반 빠르게","하프 대회 페이스","하프 걷고 달리기","하프 5km마다 빠르게","하프 대회처럼","25km 롱런","25km 후반 빠르게","25km 대회 페이스","25km 5km마다 빠르게","30km 롱런","30km 후반 빠르게","30km 대회 페이스","30km 5km마다 빠르게","32km 롱런","32km 후반 빠르게","32km 대회 페이스","32km 걷고 달리기","35km 롱런","풀코스 완주런","풀코스 걷고 달리기","풀코스 대회처럼"],// 11부터: 훈련 목록
GY=[['p','rn'],['p','glute+thigh'],['p','glute'],['p','calf'],['p','core'],['p','up'],['u','safe'],['p','up+core']],GC=909,GB=910,GS5=920,GBP=['all','low','glu','clf','cor','up','saf'],// 900부터: 헬스 부위, 910부터: 부위마다 「기본」(목록과 같은 운동), 920부터: 그 「서서만」
MV=["squat","lunge","sldl","calf","bridge","deadbug","plank","sideplank","birddog","pushup","sideleg","toe","calfb","slbr","kneeup","armdrv","goodm","superm","bandw","crunch"],// 1부터: 헬스 동작
FR0=1200,FRD=1201,FRT=1202,FRW=1203,RACE=1290;
const B='https://robom.kr/m/',MX=1295,DS={5:1,10:2,21:3,42:4},c36=(n,w)=>{n=Math.round(n);if(!(n>=0)||n>=36**w)throw Error('담을 수 없는 값 '+n);return n.toString(36).padStart(w,'0')},n36=s=>/^[0-9a-z]+$/.test(s)?parseInt(s,36):-1;
const tm=t=>/^\d\d:\d\d$/.test(t||'')?c36(Math.floor((+t.slice(0,2)*60+ +t.slice(3))/5),2):'--',mt=s=>{if(s==='--')return'';const n=n36(s);if(n<0||n>287)return null;return String(Math.floor(n/12)).padStart(2,'0')+':'+String(n%12*5).padStart(2,'0')};
// 맞는지 보는 두 글자(36진수). 한 글자만 틀리거나 자리가 바뀌어도 달라진다
const chk=s=>{let a=7,b=11;for(const c of s){a=(a*31+c.charCodeAt(0))%1291;b=(b+a)%1291}return c36((a*5+b)%1296,2)},h4=s=>{let h=2166136261;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,16777619)>>>0}return c36(h%1679616,4)};
const dc=k=>c36(+(k.slice(2,4)+k.slice(5,7)+k.slice(8)),4),cd=s=>{const n=String(n36(s)).padStart(6,'0');const k=`20${n.slice(0,2)}-${n.slice(2,4)}-${n.slice(4)}`,d=new Date(k+'T12:00:00');return n.length===6&&!isNaN(d)&&d.getDate()===+n.slice(4)?k:null};
// 롱런의 값은 (분, 갈래 1~3)이라 넷씩 묶는다. 그대로면 긴 롱런에서 1295를 넘는다
const li=i=>i?(i>>4)*4+(i&3):0,il=v=>v?(v>>2)<<4|v&3:0;
// 직접 정한 세트와 휴식(말씀 519): 순서 1, 처음 분 2, 처음 세트 1, 동작마다 세트 1, 세트 사이 2, 동작 사이 2, 처음 횟수 2
const gsE=(id,L)=>{const g=X.gyGs(),c=g.of(id),i=g.home(id),h=/^x\d/.test(i)?X.gyPar(i):{m:0,vs:{}};return(c.o==='s'?'1':'0')+c36(h.m,2)+c36(h.vs.rd||0,1)+L.map(k=>{const z=c.L.find(y=>y.k===k);return c36(z.n,1)+c36(z.s,2)+c36(z.m,2)+c36(h.vs[k]||0,2)}).join('')};
const gsD=(s,L)=>{const a=s.slice(0,4+7*L.length);if(!/^[01][0-9a-z]+$/.test(a)||a.length<4+7*L.length)return'';return[a[0]==='1'?'s':'c',n36(a.slice(1,3)),n36(a[3]),...L.map((k,i)=>{const t=a.slice(4+7*i,11+7*i);return[k,n36(t[0]),n36(t.slice(1,3)),n36(t.slice(3,5)),n36(t.slice(5,7))].join('-')})].join('_')};
/* ── 훈련 하나 = 여덟 글자(번호 2, 분 2, 값 2, 시각 2) */
const enc=x=>{let no,v=0,ex='';if(x.k==='race'){no=RACE;v=Math.round(x.km*10);ex=h4(x.n)}
 else if(x.k==='str'){const z=X.gyPar(x.id),q=GY.findIndex(g=>g[0]===z.by&&g[1]===z.g),rd=x.rd||z.vs.rd||0,gf=k=>x.rd&&x.rd!==z.vs.rd?-1:GBP.findIndex(p=>X.gyFix(p,z.m,k)===x.id),gb=gf(1),g5=gb<0?gf(2):-1;if(gb>=0||g5>=0)return c36(gb>=0?GB+gb:GS5+g5,2)+c36(x.m||0,2)+c36(0,2)+tm(x.t);no=q<0?GC:900+q;if(q<0||rd||x.id!==X.gyMakeG(z.by,z.g,z.m)){const L=(z.mv.length?z.mv:X.gySet(x.id).mv).filter(k=>MV.includes(k)).slice(0,8),n=L.some(k=>z.vs[k]),gs=z.vs.gs?gsE(x.id,L):'';v=L.length+(n?10:0)+(rd?20:0)+(gs?40:0);ex=L.map(k=>c36(MV.indexOf(k)+1,2)+(n?c36(z.vs[k]||0,2):'')).join('')+(rd?c36(rd,2):'')+gs}}
 else if(x.id===X.sdFree()){const f=x.fg||[];no=x.wk0?FRW:f[1]?FRD:f[2]?FRT:FR0;v=f[1]?Math.round(f[1]*10):0}
 else if(x.g&&KD.includes(x.g)&&X.sdLid()[x.g]===x.id){no=x.lg&&LN[x.g]||KD.indexOf(x.g)+1;v=x.g==='l'?li(x.i||0):Math.min(MX,x.i||0)}
 else{const q=LB.indexOf(x.id);if(q<0)return null;no=11+q;v=Math.min(MX,x.i||0)}
 return c36(no,2)+c36(x.m||0,2)+c36(v,2)+tm(x.t)+ex};
// 되읽기 한 개: [훈련, 쓴 글자 수] 또는 까닭 글
const dec=s=>{if(s.length<8)return'짧음';const no=n36(s.slice(0,2)),m=n36(s.slice(2,4)),v=n36(s.slice(4,6)),t=mt(s.slice(6,8));if(no<0||m<0||v<0||t===null)return'글자';const x={m,t};
 if(no===RACE){if(!/^[0-9a-z]{4}$/.test(s.slice(8,12)))return'대회';return[{...x,k:'race',km:v/10,key:s.slice(8,12)},12]}
 if(m>360||m<5&&![FR0,FRD,FRW].includes(no)&&!(m&&no>=900&&(no<900+GY.length||no===GC)))return'분';
 if(no>=GB&&no<GB+GBP.length||no>=GS5&&no<GS5+GBP.length){if(m>60||v)return'헬스';const id=no<GS5?X.gyFix(GBP[no-GB],m,1):X.gyFix(GBP[no-GS5],m,2);return[{...x,k:'str',id,n:F.gym?F.gym.nameOf(id):'헬스',by:X.gyPar(id).by,part:X.gyPar(id).g,mv:[],vs:{}},8]}
 if(no>=900&&no<900+GY.length||no===GC){const g=GY[no-900]||['c','all'];const c=v%10,cn=v%20>9,cg=v>39,cr=v%40>19;if(c>8||v>78||m>60&&!cg||(no===GC||v)&&!c)return'헬스';const L=[],vs={},nm=F.gym?F.gym.nameOf(`x${m}.${g[0]}.${g[1]}~`):'헬스';let p=8;for(let i=0;i<c;i++){const k=MV[n36(s.slice(p,p+2))-1];if(!k||L.includes(k))return'동작';L.push(k);p+=2;if(cn){const r=n36(s.slice(p,p+2));if(r<0||r>100||s.length<p+2)return'횟수';if(r)vs[k]=r;p+=2}}if(cr){const r=n36(s.slice(p,p+2));if(r<1||r>12||s.length<p+2)return'세트';vs.rd=r;p+=2}if(cg){const r=gsD(s.slice(p),L);if(!r)return'휴식';vs.gs=r;p+=4+7*c}return[{...x,k:'str',n:nm,by:g[0],part:g[1],mv:L,vs,id:L.length?X.gyStr(m,g[0],g[1],L,vs):X.gyMakeG(g[0],g[1],m)},p]}
 if(no>=FR0&&no<=FRW)return[{...x,k:'run',id:X.sdFree(),free:no===FRD?'km':no===FRT?'min':no===FRW?'walk':'open',km:no===FRD?v/10:0,n:no===FRD?v/10+'km':no===FRT?m+'분':no===FRW?'걷기':X.sdFree()},8];
 const lg=Object.keys(LN).find(g=>LN[g]===no);if(lg||no>=1&&no<=KD.length){const g=lg||KD[no-1];return[{...x,k:'run',g,lg:lg?1:0,id:X.sdLid()[g],n:X.sdNm()[g],i:g==='l'?il(v):v},8]}
 const id=LB[no-11];return no>10&&id?[{...x,k:'run',id,n:X.sdName(id),i:v},8]:'번호'};
/* ── QR: 글을 점으로(바이트, 오류 고침 M, 판 1~15). 우리 코드 */
const EC=[10,16,26,18,24,16,18,22,22,26,30,22,22,24,24],BK=[1,1,1,2,2,4,4,4,5,5,5,8,9,9,10],EX=[],LG=[];{let x=1;for(let i=0;i<255;i++){EX[i]=x;LG[x]=i;x<<=1;if(x>255)x^=285}for(let i=255;i<512;i++)EX[i]=EX[i-255]}
const mul=(a,b)=>a&&b?EX[LG[a]+LG[b]]:0,raw=v=>{let r=(16*v+128)*v+64;if(v>1){const a=Math.floor(v/7)+2;r-=(25*a-10)*a-55;if(v>6)r-=36}return r>>3},cap=v=>raw(v)-EC[v-1]*BK[v-1],ali=v=>{if(v<2)return[];const n=Math.floor(v/7)+2,s=Math.ceil((v*4+4)/(n*2-2))*2,o=[6];for(let p=v*4+10;o.length<n;p-=s)o.splice(1,0,p);return o};
const gen=n=>{const g=Array(n).fill(0);g[n-1]=1;let r=1;for(let i=0;i<n;i++){for(let j=0;j<n;j++){g[j]=mul(g[j],r);if(j+1<n)g[j]^=g[j+1]}r=mul(r,2)}return g},rem=(d,g)=>{const r=Array(g.length).fill(0);for(const b of d){const f=b^r.shift();r.push(0);g.forEach((c,i)=>r[i]^=mul(c,f))}return r};
function qr(text){const by=[...new TextEncoder().encode(text)];let v=1;while(v<=15&&4+(v<10?8:16)+by.length*8>cap(v)*8)v++;if(v>15)throw Error('글이 너무 길어요');
 const bits=[],put=(x,n)=>{for(let i=n-1;i>=0;i--)bits.push(x>>>i&1)};put(4,4);put(by.length,v<10?8:16);by.forEach(b=>put(b,8));const C=cap(v)*8;put(0,Math.min(4,C-bits.length));while(bits.length%8)bits.push(0);for(let p=236;bits.length<C;p^=253)put(p,8);
 const D=[];for(let i=0;i<bits.length;i+=8)D.push(parseInt(bits.slice(i,i+8).join(''),2));
 const nb=BK[v-1],e=EC[v-1],tot=raw(v),sh=nb-tot%nb,sl=Math.floor(tot/nb),g=gen(e),bl=[];let k=0;for(let i=0;i<nb;i++){const d=D.slice(k,k+sl-e+(i<sh?0:1));k+=d.length;bl.push([d,rem(d,g)])}
 const O=[];for(let i=0;i<=sl-e;i++)bl.forEach(b=>{if(i<b[0].length)O.push(b[0][i])});for(let i=0;i<e;i++)bl.forEach(b=>O.push(b[1][i]));
 const n=v*4+17,M=Array.from({length:n},()=>Array(n).fill(0)),Z=Array.from({length:n},()=>Array(n).fill(0)),set=(x,y,b)=>{M[y][x]=b?1:0;Z[y][x]=1};
 for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 const fin=(X0,Y0)=>{for(let y=-4;y<5;y++)for(let x=-4;x<5;x++){const a=X0+x,b=Y0+y,d=Math.max(Math.abs(x),Math.abs(y));if(a>=0&&a<n&&b>=0&&b<n)set(a,b,d!==2&&d!==4)}};fin(3,3);fin(n-4,3);fin(3,n-4);
 const A=ali(v),al=A.length;A.forEach((a,i)=>A.forEach((b,j)=>{if(i===0&&j===0||i===0&&j===al-1||i===al-1&&j===0)return;for(let y=-2;y<3;y++)for(let x=-2;x<3;x++)set(a+x,b+y,Math.max(Math.abs(x),Math.abs(y))!==1)}));
 const fmt=m=>{let d=m,r=d;for(let i=0;i<10;i++)r=r<<1^(r>>>9)*1335;const b=(d<<10|r)^21522,q=i=>b>>>i&1;for(let i=0;i<6;i++)set(8,i,q(i));set(8,7,q(6));set(8,8,q(7));set(7,8,q(8));for(let i=9;i<15;i++)set(14-i,8,q(i));for(let i=0;i<8;i++)set(n-1-i,8,q(i));for(let i=8;i<15;i++)set(8,n-15+i,q(i));set(8,n-8,1)};
 fmt(0);if(v>6){let r=v;for(let i=0;i<12;i++)r=r<<1^(r>>>11)*7973;const b=v<<12|r;for(let i=0;i<18;i++){const a=n-11+i%3,c=Math.floor(i/3);set(a,c,b>>>i&1);set(c,a,b>>>i&1)}}
 let i=0;for(let r=n-1;r>=1;r-=2){if(r===6)r=5;for(let w=0;w<n;w++)for(let j=0;j<2;j++){const x=r-j,up=(r+1&2)===0,y=up?n-1-w:w;if(!Z[y][x]&&i<O.length*8){M[y][x]=O[i>>3]>>>7-(i&7)&1;i++}}}
 const mk=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2],ap=m=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!Z[y][x]&&mk[m](x,y)===0)M[y][x]^=1};
 const pen=()=>{let s=0,dk=0;const ln=L=>{let c=1;for(let i=1;i<=n;i++){if(i<n&&L[i]===L[i-1])c++;else{if(c>4)s+=c-2;c=1}}const t=L.join('');for(let p=0;p+11<=n;p++){const w=t.slice(p,p+11);if(w==='10111010000'||w==='00001011101')s+=40}};for(let y=0;y<n;y++){ln(M[y]);ln(M.map(r=>r[y]));for(let x=0;x<n;x++){dk+=M[y][x];if(x&&y&&M[y][x]===M[y-1][x]&&M[y][x]===M[y][x-1]&&M[y][x]===M[y-1][x-1])s+=3}}return s+Math.floor(Math.abs(dk*20-n*n*10)/(n*n))*10};
 let bm=0,bp=1e9;for(let m=0;m<8;m++){ap(m);fmt(m);const s=pen();if(s<bp){bp=s;bm=m}ap(m)}ap(bm);fmt(bm);return{n,version:v,mask:bm,rows:M}}
/* ── 화면이 쓰는 문 */
const SD=F.send={
 qr,
 // 흰 바탕에 검정 svg. 점 하나는 4px 이상(box 안에서 가장 크게), 둘레 빈칸 넷
 svg:(q,box=288)=>{const s=q.n+8,px=Math.max(4,Math.floor(box/s)),w=s*px;let d='';q.rows.forEach((r,y)=>{for(let x=0;x<q.n;x++)if(r[x]){let e=x;while(r[e+1])e++;d+=`M${x+4} ${y+4}h${e-x+1}v1h-${e-x+1}z`;x=e}});return{size:w,px,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges" role="img" aria-label="휴대폰으로 여는 QR"><path fill="#fff" d="M0 0h${s}v${s}H0z"/><path fill="#000" d="${d}"/></svg>`}},
 // 창의 첫 목록: 그 주 일곱 날에 있는 것
 week:k=>X.week(k||X.today).days.map(d=>{const D=F.train.day(d),r=D.race;return{k:d,wd:X.wn(d),name:D.name,today:D.today,past:D.past,items:X.sdDay(d).map((x,i)=>({...x,at:i,km:(D.L.find(y=>y.u===x.u)||{}).km||0})),race:r}}),
 // 처음 골라져 있을 것: 오늘의 남은 첫 훈련, 없으면 그 주의 다음 것
 first:k=>{const W=SD.week(k),L=W.flatMap(d=>d.items.filter(x=>!x.done&&!d.past).map(x=>({k:d.k,at:x.at})));return L.find(x=>x.k===X.today)||L[0]||null},
 free:(by,v)=>by==='km'?{k:'run',id:X.sdFree(),n:v+'km',m:0,fg:['',+v]}:by==='min'?{k:'run',id:X.sdFree(),n:v+'분',m:+v,fg:['',0,+v]}:{k:'run',id:X.sdFree(),n:X.sdFree(),m:0,fg:['']},
 groups:()=>X.sdLib().map(([g,n,L])=>({g,n,items:L.map(([id,nm,how])=>({id,n:nm,how,m:X.sdM0(id),km:X.sdKm(X.sdLx(id))}))})),
 fromList:(id,m)=>{const x=X.sdLx(id,m);return{k:x.k||'run',id:x.id,n:x.n,g:x.g||'',m:x.m,i:x.i||0,km:X.sdKm(x),fg:x.fg,wk0:x.wk0,lim:X.sdLim(x)}},
 gym:id=>({k:'str',id,n:F.gym.nameOf(id),m:X.gySet(id).m}),
 // 글 만들기. {week:그 주의 아무 날, pick:{k,at}|{k,all:true}|{item}, prep:{w,c}}
 encode:({week,pick,prep}={})=>{const w=X.week(week||X.today),g=X.goal(),pr=prep||X.prep();let n=0,cut=0;
  const lv=X.nv()?'00'+c36(X.sdRun()*10,3):(g?(g.aim?'2':'1')+(DS[Math.floor(g.d)]||0)+c36(Math.min(46655,g.t||0),3):'10000'),days=w.days.map(k=>{const r=X.race(k),L=[...(r?[{k:'race',n:r.n,km:r.km,m:0,t:''}]:[]),...X.sdDay(k)];return L.map((x,i)=>{if(i>2||n>11){cut++;return''}const s=enc(x);if(!s){cut++;return''}n++;return s}).join('')});
  let p='00';if(pick){const f=(pr.w?4:0)+(pr.c?8:0);if(pick.item){const s=enc(pick.item);if(!s)throw Error('번호가 없는 훈련');p='z'+c36(f,1)+s}else{const i=w.days.indexOf(pick.k);p=i<0?'y'+c36(f,1):i+c36((pick.all?3:Math.min(2,pick.at||0)+(X.race(pick.k)?1:0))+f,1)}}else p='y'+c36((pr.w?4:0)+(pr.c?8:0),1);
  const s=`w1.${dc(w.d0)}.${lv}${c36(Math.min(MX,Math.round(w.km)),2)}.${days.join('_')}.${p}`;return{code:s+chk(s),count:n,cut}},
 // 되읽기. 하나라도 이상하면 통째로 버린다. today는 읽는 날
 decode:(url,today)=>{const s=String(url).includes('#')?String(url).split('#')[1]:String(url),no=why=>({ok:false,why});if(!/^w1\.[0-9a-z_.-]+$/.test(s)||s.length>400)return no('로봄 QR이 아니에요');if(chk(s.slice(0,-2))!==s.slice(-2))return no('맞지 않는 글자');const q=s.slice(0,-2).split('.');if(q.length!==5)return no('꼴');const d0=cd(q[1]);if(!d0||X.wd(d0)!==0)return no('날짜');if(!/^[0-2][0-4][0-9a-z]{5}$/.test(q[2]))return no('수준');const D=q[3].split('_');if(D.length!==7)return no('일곱 날');
  const days=[];let n=0;for(let i=0;i<7;i++){let r=D[i];const L=[];while(r){const z=dec(r);if(typeof z==='string')return no(z);L.push(z[0]);r=r.slice(z[1])}if(L.length>3)return no('하루 셋');n+=L.length;days.push({k:X.d(d0,i),items:L})}if(n>12)return no('한 주 열둘');
  const a=q[4][0],f=n36(q[4][1]||'-');if(f<0||f>15)return no('고른 것');let pick=null;if(a==='z'){const z=dec(q[4].slice(2));if(typeof z==='string'||z[1]!==q[4].length-2)return no('고른 것');pick={item:z[0]}}else if(q[4].length!==2)return no('고른 것');else if(a!=='y'){const d=days[+a];if(!d||f%4<3&&!d.items[f%4])return no('고른 것');pick=f%4===3?{k:d.k,all:true,items:d.items}:{k:d.k,item:d.items[f%4]}}
  const L=q[2],past=X.d(d0,6)<(today||X.today);return{ok:!past,why:past?'지난 주':'',past,d0,level:L[0]==='0'?{nv:true,run:n36(L.slice(2,5))/10}:{nv:false,aim:L[0]==='2',d:[0,5,10,21.0975,42.195][+L[1]],sec:n36(L.slice(2,5))},km:n36(L.slice(5)),days,count:n,pick,prep:{w:!!(f&4),c:!!(f&8)}}},
 // 한 번에: 주소, QR, 상태 글. mode 'week' 이어지기 전, 'linked' 이미 휴대폰에 있음, 'open' 휴대폰 판이 나가기 전
 make:(o={})=>{const mode=o.mode||'week';if(mode==='open'){const q=qr(B);return{url:B,mode,count:0,cut:0,qr:q,...SD.svg(q,o.box),text:'로봄 열기'}}const e=SD.encode(o),url=B+'#'+e.code,q=qr(url);return{url,mode,count:e.count,cut:e.cut,qr:q,...SD.svg(q,o.box),text:mode==='linked'?'휴대폰에 있음':`${F.train.weekName(o.week||X.today)} ${e.count}개`}},
 // 길찾기, 기록처럼 다른 주소를 여는 QR. 로봄과 네이버 지도의 https만
 link:(url,box)=>{const h=new URL(url);if(h.protocol!=='https:'||!/^(robom\.kr|map\.naver\.com|naver\.me)$/.test(h.hostname))throw Error('쓸 수 없는 주소');const q=qr(h.href);return{url:h.href,qr:q,...SD.svg(q,box)}}
};
})();
