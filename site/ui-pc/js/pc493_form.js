// 헬스 핵심 포인트(기획 493). 왼쪽 목록과 몸 위의 번호가 짝이다. 번호는 관절을 따라 움직인다
(()=>{
const P=window.pc_,esc=P.api.esc,NS='http://www.w3.org/2000/svg';
// 순간: 0은 첫 움직임, 1은 돌아올 때. 비우면 내내
// 동작: [숨 둘, 시선, [부위, 말, 붙는 자리, 순간] 셋, 조심 둘]
const DU=['내려가며 들숨','올라오며 날숨'],UD=['올리며 날숨','내리며 들숨'],BD=['숙이며 들숨','일어서며 날숨'],EX=['뻗으며 날숨','돌아오며 들숨'],HO=['버티는 동안 숨 이어 쉬기'],EZ=['숨은 편하게'];
const F={
squat:[DU,'정면 살짝 위',[['허리','곧게 편 채','back'],['무릎','둘째 발가락 쪽','knee',0],['뒤꿈치','바닥을 밀며','heel',1]],['무릎이 안으로 모임','뒤꿈치가 들림']],
lunge:[DU,'정면',[['허리','곧게 편 채','back'],['엉덩이','앞이 아닌 아래로','hip',0],['앞발','바닥을 힘껏 밀기','foot_L',1]],['몸이 옆으로 기욺','앞무릎이 안으로 모임']],
sldl:[BD,'등과 한 줄로 바닥',[['허리','평평하게','back'],['골반','양쪽 높이 같게','hip'],['딛는 무릎','살짝만 굽힌 채','knee_L']],['골반이 옆으로 열림','등이 둥글게 말림']],
goodm:[BD,'등과 한 줄로 바닥',[['허리','평평하게','back'],['엉덩이','뒤로 밀기','hip',0],['무릎','살짝 굽힌 채','knee']],['등이 둥글게 말림','무릎이 앞으로 나감']],
calf:[UD,'정면',[['무릎','편 채로','knee'],['뒤꿈치','끝까지 올리기','heel',0],['발 앞쪽','엄지 쪽에 힘','toe']],['발목이 밖으로 꺾임','뒤꿈치를 툭 내림']],
calfb:[UD,'정면',[['무릎','굽힌 각도 그대로','knee'],['뒤꿈치','끝까지 올리기','heel',0],['발 앞쪽','엄지 쪽에 힘','toe']],['올리면서 무릎이 펴짐','뒤꿈치를 툭 내림']],
toe:[UD,'정면',[['무릎','편 채로','knee'],['발끝','정강이 쪽으로','toe',0],['뒤꿈치','바닥에 붙인 채','heel']],['엉덩이가 뒤로 빠짐','발끝을 툭 내림']],
bridge:[UD,'천장',[['허리','배에 힘, 곧게','back'],['엉덩이','조이며 올리기','hip',0],['뒤꿈치','바닥을 누르기','heel']],['허리를 꺾어 높이 듦','목에 힘이 들어감']],
slbr:[UD,'천장',[['허리','배에 힘, 곧게','back'],['골반','양쪽 높이 같게','hip',0],['뒤꿈치','바닥을 누르기','heel_L']],['한쪽 골반이 처짐','허리가 꺾임']],
deadbug:[EX,'천장',[['허리','바닥에 붙인 채','back'],['배','힘을 풀지 않기','belly'],['뻗는 다리','허리가 붙는 데까지','out',0]],['뻗을 때 허리가 뜸','빠르게 휘두름']],
plank:[HO,'손 사이 바닥',[['허리','머리부터 한 줄','back'],['어깨','팔꿈치 바로 위','sh'],['엉덩이','조여서 버티기','hip']],['허리가 처짐','엉덩이가 솟음']],
sideplank:[HO,'정면',[['골반','처지지 않게 한 줄','hip'],['어깨','손목 바로 위','sh_L'],['발','포개서 버티기','foot_L']],['골반이 처짐','몸이 앞으로 돌아감']],
birddog:[EX,'바닥',[['허리','평평하게','back'],['골반','돌아가지 않게','hip'],['뻗는 다리','몸통 높이까지','oux',0]],['허리가 꺾임','고개를 듦']],
pushup:[['내려가며 들숨','밀며 날숨'],'등과 한 줄로 바닥',[['허리','처지지 않게','back'],['가슴','바닥 가까이','chest',0],['손','바닥을 밀어내기','hand',1]],['허리가 처짐','엉덩이가 솟음']],
sideleg:[UD,'정면',[['허리','몸통을 세운 채','back'],['골반','양쪽 높이 같게','hip'],['드는 발','발끝은 앞으로','foot_L',0]],['몸이 반대로 기욺','다리를 휘두름']],
kneeup:[UD,'정면',[['허리','곧게 편 채','back'],['드는 무릎','골반 높이까지','knee_L',0],['딛는 발','바닥을 밀며 서기','foot_R']],['허리가 뒤로 젖혀짐','골반이 기욺']],
armdrv:[EZ,'정면',[['허리','곧게 편 채','back'],['어깨','내리고 힘 빼기','sh'],['팔꿈치','굽힌 채 뒤로 치기','elb']],['손이 가슴을 넘어감','어깨가 올라감']],
bandw:[EZ,'정면',[['허리','윗몸은 가만히','back'],['무릎','굽힌 채, 발과 한 줄','knee'],['발끝','앞을 보게','toe']],['윗몸이 좌우로 흔들림','발을 끎']],
superm:[['들며 날숨','내리며 들숨'],'등과 한 줄로 바닥',[['허리','꺾지 않고 길게','back'],['배','힘 주기','belly'],['팔과 다리','낮게 함께 들기','foot',0]],['고개를 듦','허리가 꺾임']],
crunch:[['올라오며 날숨','내려가며 들숨'],'비스듬히 위',[['허리','바닥에 붙인 채','back'],['배','갈비뼈를 골반 쪽으로','belly',0],['목','힘 빼고 턱은 살짝','neck']],['손으로 머리를 당김','반동으로 올라옴']]};
// 매트에 눕거나 엎드리는 동작: 바닥 그림자를 매트 밑에 둔다
const LY=/^(bridge|slbr|deadbug|plank|sideplank|birddog|pushup|superm|crunch)/;
const EYE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.200" fill="currentColor"/></svg>',NO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
const kb=k=>k.replace(/_R$/,''),of=k=>F[kb(k)];
const html=k=>{const f=of(k);if(!f)return'';return`<div class="fm_br">${f[0].map((t,i)=>`<span data-ph="${i}">${t}</span>`).join('')}</div><ul><li><i>${EYE}</i><b>시선</b><span>${esc(f[1])}</span></li>${f[2].map((q,i)=>`<li data-q="${i}"><i>${i+1}</i><b>${q[0]}</b><span>${esc(q[1])}</span></li>`).join('')}<li class="fm_no"><i>${NO}</i><b>조심</b><span>${f[3].map(esc).join('<br>')}</span></li></ul>`};
// host: 모델 칸, H: 모델. 목록은 box에 그린다
const on=(host,H,box)=>{let k='',S=[],ph=-1,last={};const sv=document.createElementNS(NS,'svg');sv.setAttribute('class','fm_sv');sv.setAttribute('aria-hidden','true');host.append(sv);
 const el=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const x in a)e.setAttribute(x,a[x]);p.append(e);return e};
 let fy=0,z0=1,nf=0;const make=()=>{nf=0;sv.style.visibility='hidden';z0=+getComputedStyle(host).getPropertyValue('--fm_k')||1;k=H.k;ph=-1;last={};fy=0;host.classList.toggle('fm_ly',LY.test(k));const f=of(k);box.innerHTML=html(k);sv.replaceChildren();S=[];if(!f)return;const g=el('g',{class:'fm_ey'},sv);S.ray=[el('path',{class:'w'},g),el('path',{},g)];const e=el('g',{class:'e'},g);el('circle',{r:13},e);const n=el('svg',{x:-9,y:-9,width:18,height:18,viewBox:'0 0 24 24'},e);n.innerHTML=EYE.replace(/<\/?svg[^>]*>/g,'');S.eye=e;f[2].forEach((q,i)=>{const d=el('g',{class:'fm_d'},sv);el('circle',{r:12},d);const t=el('text',{y:.5},d);t.textContent=i+1;S.push(d)})};
 const c=H.el;if(!c||!c._m)return{off(){sv.remove()}};
 c._m.pts=(at,K)=>{if(H.k!==k)make();const f=of(k);if(!f)return;const w=c.clientWidth,h=c.clientHeight;if(fy!==w+h){fy=w+h;const q=at('floor');if(q)host.style.setProperty('--fy',`${Math.round((1-q[1])*h)}px`)}const R=/_R$/.test(k),fl=a=>R?a.replace(/_([LR])$/,(m,q)=>q==='L'?'_R':'_L'):a;
  // 순간이 바뀔 때만 목록을 고친다
  const p=f[0].length<2?0:K.i%2;if(p!==ph){ph=p;box.querySelectorAll('[data-ph]').forEach(e=>e.classList.toggle('on',f[0].length<2||+e.dataset.ph===p));f[2].forEach((q,i)=>{const y=q[3]===undefined||q[3]===p;S[i].classList.toggle('on',y&&q[3]!==undefined);box.querySelector(`[data-q="${i}"]`).classList.toggle('on',y&&q[3]!==undefined)})}
  const xy=n=>{const v=at(n);return v&&[v[0]*w,v[1]*h,v[2]]};
  const pick=(n,i)=>{if(n==='out'||n==='oux')n=(K.i%4<2)!==(R!==(n==='oux'))?'foot_oL':'foot_oR';if(/_[LR]$/.test(n)||/_o[LR]$/.test(n)||/^(back|hip|belly|chest|neck)$/.test(n))return xy(/_o/.test(n)?n.replace('_o','_'):fl(n));const a=xy(n+'_L'),b=xy(n+'_R'),l=last[i],near=l?(l==='L'?a[2]<b[2]+.004:a[2]<b[2]-.004):a[2]<=b[2];last[i]=near?'L':'R';return near?a:b};
  const D=f[2].map((q,i)=>pick(q[2],i)),a=xy('eye'),b=xy(f[1]==='정면'?'gazef':f[1]==='정면 살짝 위'?'gazeu':'gaze');
  // 겹친 점은 살짝 벌린다
  const G=29*z0;
  for(let t=0;t<4;t++)for(let i=0;i<D.length;i++)for(let j=i+1;j<D.length;j++){const x=D[j][0]-D[i][0],y=D[j][1]-D[i][1],l=Math.hypot(x,y)||1;if(l<G){const m=(G-l)/2;D[i]=[D[i][0]-x/l*m,D[i][1]-y/l*m];D[j]=[D[j][0]+x/l*m,D[j][1]+y/l*m]}}
  D.forEach((q,i)=>{const out=q[1]<4||q[1]>h-4;S[i].style.display=out?'none':'';S[i].setAttribute('transform',`translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})`)});
  const no=a[1]<2||a[1]>h;sv.firstChild.style.display=no?'none':'';if(!no){const u=Math.min(1,...[[a[0],b[0],w],[a[1],b[1],h]].map(([m,n,z])=>n>z-16?(z-16-m)/(n-m):n<16?(m-16)/(m-n):1));if(u<1&&u>0)[0,1].forEach(j=>{b[j]=a[j]+(b[j]-a[j])*u});const s=`M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;S.ray.forEach(r=>r.setAttribute('d',s));S.eye.setAttribute('transform',`translate(${b[0].toFixed(1)} ${b[1].toFixed(1)}) scale(${z0})`)}
  // 처음 두 그림은 자리가 아직 안 잡혀 번호가 엉뚱한 데 뜬다. 자리를 잡은 뒤에 보인다
  if(++nf===3)sv.style.visibility='';
 };make();return{off(){if(c._m)c._m.pts=null;sv.remove()}}};
P.form={on,of,all:F};
})();
