// 달력(말씀 392). 훈련, 대회, 기록이 함께 쓴다: 요일 줄, 칸 선, 일요일과 공휴일 빨강, 토요일 파랑, 지난 날 회색, 오늘 동그라미
// 공휴일: 우주항공청 2027년 월력요항(2026-06-29)과 천문연구원 달력자료 2026, 2028. 해마다 다음 해 것을 더한다
(()=>{
const P=window.pc_,A=P.api,esc=A.esc,ic=A.ic; // T: 오늘. 켜 둔 채 밤 12시를 넘기면 바뀐다
let T=A.today;(P.dys=P.dys||[]).push(()=>{T=A.today});
const HOL={
 2026:'0101신정 0216설 연휴 0217설날 0218설 연휴 0301삼일절 0302대체공휴일 0501노동절 0505어린이날 0524부처님오신날 0525대체공휴일 0603지방선거 0606현충일 0717제헌절 0815광복절 0817대체공휴일 0924추석 연휴 0925추석 0926추석 연휴 1003개천절 1005대체공휴일 1009한글날 1225성탄절',
 2027:'0101신정 0206설 연휴 0207설날 0208설 연휴 0209대체공휴일 0301삼일절 0501노동절 0503대체공휴일 0505어린이날 0513부처님오신날 0606현충일 0717제헌절 0719대체공휴일 0815광복절 0816대체공휴일 0914추석 연휴 0915추석 0916추석 연휴 1003개천절 1004대체공휴일 1009한글날 1011대체공휴일 1225성탄절 1227대체공휴일',
 2028:'0101신정 0126설 연휴 0127설날 0128설 연휴 0301삼일절 0412국회의원 선거 0501노동절 0502부처님오신날 0505어린이날 0606현충일 0717제헌절 0815광복절 1002추석 연휴 1003추석 1004추석 연휴 1005대체공휴일 1009한글날 1225성탄절'};
const D={};for(const y in HOL)for(const m of HOL[y].matchAll(/(\d\d)(\d\d)([^\d]+)/g))D[`${y}-${m[1]}-${m[2]}`]=m[3].trim();
const W=['일','월','화','수','목','금','토'],pad=n=>String(n).padStart(2,'0');
const weeks=(y,m)=>{const a=new Date(y,m-1,1),f=1-a.getDay(),n=new Date(y,m,0).getDate(),L=[];for(let i=f;i<=n;i+=7)L.push(W.map((_,j)=>{const d=new Date(y,m-1,i+j);return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`}));return L};
/** 칸의 이름표: 요일 색, 공휴일, 지난 날, 다른 달 */
const cls=(k,j,m)=>`${j===0||D[k]?'su':j===6?'sa':''} ${k<T?'past':k===T?'now':''} ${+k.slice(5,7)!==m?'out':''}`;
const num=k=>`<span class="c7_n">${+k.slice(8)}</span>${D[k]?`<em class="c7_o">${D[k]}</em>`:''}`;
/** o: {y, m, cell(k)=>{do, attr, body, cls, label}, sum(week)=>글, sumName} */
const grid=o=>`<div class="c7_b ${o.sum?'sm':''} ${o.c||''}" data-n="${(o.w||weeks(o.y,o.m)).length}"><div class="c7_w hd">${W.map((d,j)=>`<span class="${j===0?'su':j===6?'sa':''}">${d}</span>`).join('')}${o.sum?`<span>${o.sumName||'한 주'}</span>`:''}</div>${(o.w||weeks(o.y,o.m)).map(w=>`<div class="c7_w">${w.map((k,j)=>{const c=o.cell(k)||{},n=`${+k.slice(5,7)}월 ${+k.slice(8)}일 ${W[j]}요일${D[k]?', '+D[k]:''}`,t=c.do?'button':'div';return`<${t} class="c7_c ${cls(k,j,o.w?+k.slice(5,7):o.m)} ${c.cls||''}" ${c.do?`data-do="${c.do}"`:''} ${c.attr||''} ${t==='button'?`aria-label="${n}${c.label?', '+esc(c.label):''}"`:''}><span class="c7_t">${num(k)}${c.top||''}</span>${c.body||''}</${t}>`}).join('')}${o.sum?o.sum(w):''}</div>`).join('')}</div>`;
/** 달 이름과 앞뒤. go: 누를 일의 이름(-1, 0, 1이 붙는다) */
const head=(y,m,go,o={})=>`<div class="c7_v"><button class="x_ib" data-do="${go}|-1" aria-label="지난달" ${o.a===0?'disabled':''}>${ic('back',22)}</button><h2 class="x_d">${y}년 ${m}월</h2><button class="x_ib" data-do="${go}|1" aria-label="다음 달" ${o.b===0?'disabled':''}>${ic('right',22)}</button>${o.now==null?'':`<button class="x_ob c7_td" data-do="${go}|0" ${o.now?'disabled':''}>오늘</button>`}</div>`;
/** 뛴 날의 동그라미. 많이 뛸수록 크다(3km 34px, 30km부터 가장 큼). p면 아직 안 뛴 계획: 테두리만 */
const dot=(km,p)=>`<span class="c7_o1"><i class="${p?'pl':''}" style="--d:${(.52+.48*Math.min(1,Math.sqrt(Math.max(0,km-2)/28))).toFixed(3)}"><b class="x_n">${km>=10?Math.round(km):Math.round(km*10)/10}</b></i></span>`;
/** PB(개인 최고 기록): 뛴 적이 있는 거리만 한 줄씩. 가장 긴 러닝은 PB 가 아니라서 아래에 따로(말씀 394) */
P.pb=()=>{const L=P.fn.rec.best(),dy=k=>`${k.slice(0,4)===T.slice(0,4)?'':k.slice(0,4)+'년 '}${A.md(k)}`,b=L.filter(x=>!x.l),l=L.find(x=>x.l);return(b.length?`<section class="pb"><h2 class="x_d">PB</h2>${b.map(x=>`<button data-do="rb_o|${x.id}" aria-label="PB ${x.n} ${x.v}, ${dy(x.day)}"><b>${x.n}</b><b class="x_n">${x.v}</b><i>${dy(x.day)}</i></button>`).join('')}</section>`:'')+(l?`<button class="pf_c" data-do="rb_o|${l.id}"><span>${l.n}</span><b class="x_n">${l.v}</b><i>${dy(l.day)}</i></button>`:'')};
P.cal={dot,HOL:D,weeks,grid,head,cls,num};
})();
