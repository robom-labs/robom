// 첫 화면: 날씨와 옷차림이 맨 앞(말씀 431, 555). 기록 고르기와 오늘 훈련은 「훈련」에 있다. 계획이 있으면 아래에 이번 주, 그 아래로 대회와 정모와 코스
(()=>{
const P=window.pc_,A=P.api,TR=P.F.train,TD=P.F.today,WR=P.F.wear,ic=A.ic,esc=A.esc,X=P.x,O=P.on,S=()=>P.st.today,first=()=>TR.isFirst()&&!TR.week(T).days.some(d=>d.L.length),done=x=>x.done&&(x.k==='gym'||A.linked); // T: 오늘. 켜 둔 채 밤 12시를 넘기면 바뀐다
let T=A.today;(P.dys=P.dys||[]).push(()=>{T=A.today});
const nm=x=>x.k==='gym'?x.n.replace(/ 기본$/,''):x.n;
/* ── 비와 옷차림 */
// 처음에 보이는 시각은 지금(휴대폰과 같음). 오늘 뛸 시각을 정해 두었으면 그 시각
const hour=()=>{const n=TD.now().h,r=TD.run(),h=r.item&&r.time&&!done(r.item)?+r.time.split(':')[0]:n;return h>=n?h:n};
/* 하늘 카드(말씀 352): 확정된 휴대폰 하늘 그림이 카드 전체, 그 아래 뛸 시각의 사람과 옷. 자리는 그대로 두고 값만 바꾼다 */
const cols=h=>{const n=TD.now().h,w=innerWidth,mx=w>=1700?15:w>=1160||w<1000?11:9;return TD.hours(n,Math.min(n+mx,Math.max(n+8,h+1)))};
const bits=h=>{const q=WR.look(h),x=TD.at(h),n=TD.now().h,wet=x.rain.cm?`${x.rain.cm}cm`:x.rain.mm?`${x.rain.mm}mm`:x.rain.pp+'%';return{
 ps:`<img src="${q.photo}" alt="${esc(q.alt)}">${q.scene}`,
 t:`<span><b>${h===n?'지금':(h>=24?'내일 ':'')+x.H+'시'}</b><b>체감 ${x.feel}°</b></span><b class="x_n">${x.t}°</b>`,
 m:[[x.rain.cm?'눈':'비',wet],['바람',x.wind.v+'m/s'],['습도',x.hum+'%'],['미세먼지',x.pm.n]].map(([a,b])=>`<span><i>${a}</i><b>${b}</b></span>`).join(''),
 o:q.items.filter(z=>!/러닝화/.test(z.n)).slice(0,6).map(z=>`<span><b>${esc(z.n)}</b>${z.how?`<i data-t="${z.thick}"><u></u><u></u><u></u>${z.how}</i>`:''}</span>`).join('')}};
const wx=s=>{if(P.wxOff&&P.wxOff())return P.wxOff();const n=TD.now().h,h=s.h??hour(),L=cols(h),b=bits(h),H=TD.head();return`<div class="hm_wx hm_sk" data-do="hm_w|${h}"><canvas aria-hidden="true"></canvas><div class="hm_ps">${b.ps}</div><div class="hm_wr"><div class="hm_wh"><em>${TR.day(T).name}</em><h2 class="x_d"><button data-do="hm_w|${h}">${esc(H.title)}</button></h2><b>${esc(H.sub)}</b></div><p class="hm_wt_">${b.t}</p><p class="hm_wm">${b.m}</p></div><p class="hm_wo">${b.o}</p><div class="hm_hs" style="--n:${L.length}">${L.map(x=>`<button data-do="hm_h|${x.h}" data-hv="hm_h|${x.h}" aria-pressed="${x.h===h}" aria-label="${x.name} ${x.t}도 비 ${x.rain.pp}%"><b class="x_n">${x.t}°</b><span>${x.rain.pp}%</span><em>${x.h===n?'지금':x.H+'시'}</em></button>`).join('')}</div></div>`};
const paint=e=>{const cv=e.querySelector('.hm_sk canvas');if(!cv)return;const L=cols(S().h??hour()),b=e.querySelector('.hm_hs').offsetHeight,w=cv.clientWidth,h=cv.clientHeight;TD.sky(cv,{from:L[0].h,to:L.at(-1).h,bottom:b,mx:Math.max(50,(h-b)*.42),top:4,sx:w*(w>999?.47:.56),sy:(document.querySelector('#pc .x_top')?.offsetHeight||84)+h*.1/* 해와 달은 위쪽 메뉴 아래에 */})};
/* ── 이번 주 */
const week=()=>{if(first())return'';const w=TR.week(T),un=w.unit||TR.unit();return`<div class="tn_wk hm_wk"><button class="tn_y" data-do="go|train"><span class="tn_nm">이번 주${A.linked?'':'<i class="tn_dv">이 기기에 저장</i>'}</span><b class="x_n">${w.ran&&w.ran<w.value&&w.pl&&A.linked&&un==='km'?`<em class="x_ok">${w.ran}</em><span>/ ${w.value}<small>${un}</small></span>`:`${w.value}<small>${un}</small>`}</b></button>${w.days.map(d=>P.tn.cell(d.k,{k:''},{do:'hm_d',day:d,unit:un})).join('')}</div>`};
/* ── 아래 묶음 셋 */
const h2=(t,d)=>`<div class="x_h2"><h2 class="x_d">${t}</h2><button class="x_ob" data-do="go|${d}">전부</button></div>`;
const races=()=>{const R=P.fn.race,L=(R.near?R.near(4):[]).map(i=>R.info(i));return L.length?`<div class="x_sec">${h2('대회','race')}<div class="hm_g4">${L.map(x=>`<button data-do="hm_rc|${x.id}"><b class="x_n">${x.dday?'D-'+x.dday:'오늘'}</b><b class="hm_t">${pc_.br(x.name)}</b><span>${X.day(x.day,0)} ${A.wn(x.day)}${x.time?' '+X.clock(x.time):''}</span><span class="x_mu hm_gp"><i>${esc(x.place)}</i><i>${x.kinds.slice(0,3).map(k=>esc(k.n)).join(', ')}</i>${x.status==='open'&&x.left!=null&&x.left<8?`<b>${x.statusText}</b>`:''}</span></button>`).join('')}</div></div>`:''};
const meets=()=>{const M=P.fn.meet,q=M.list({}),L=[...q.mine,...q.list].slice(0,3).map(i=>M.info(i));return`<div class="x_sec">${h2('정모','gather')}<div class="hm_g3">${L.length?L.map(x=>`<button data-do="open|gather|${x.id}"><b class="x_n">${x.d>1?P.tn.num(A.md(x.date))+' ':`<small>${x.dayText}</small> `}${P.tn.num(x.timeText)}</b><b class="hm_t">${pc_.br(x.name)}</b><span>${esc(x.place)}</span><span class="x_mu hm_gp"><i>${pc_.x.km(x.kmText)}</i>${x.pace?`<i>${esc(x.pace)}/km</i>`:''}<i>${x.joined?'<b class="x_ok">참가</b>':x.full?'마감':`${x.n}/${x.max}명`}</i></span></button>`).join(''):'<button data-do="go|gather"><b class="hm_t">정모 만들기</b></button>'}</div></div>`};
const courses=()=>{const C=P.fn.place,L=C.list({tab:'near'}).slice(0,5).map(i=>C.info(i));return L.length?`<div class="x_sec">${h2('코스','course')}<div class="hm_g5">${L.map(x=>`<button data-do="open|course|${x.id}">${x.photo?`<img src="${x.photo}" alt="" loading="lazy">`:`<i data-ph="${x.id}"></i>`}<span><b class="x_d">${pc_.br(x.name)}</b><em class="hm_gp"><i>${esc(x.dist||x.where)}</i>${x.lap?`<i>${esc(x.lap.word)} ${x.lap.km}km</i>`:''}</em></span></button>`).join('')}</div></div>`:''};
const more=()=>S().rd?races()+meets()+courses():'<div class="hm_wt"></div>';
/* 사진이 없는 코스는 그 종류의 그림으로 칸을 채운다 */
const fill=e=>e.querySelectorAll('[data-ph]').forEach(q=>{q.innerHTML=P.fn.place.photoHtml(+q.dataset.ph,q.clientWidth,q.clientHeight)});
P.look('today',{m:'today',d:'full',cta:'line',html:()=>'<div class="hm_top"><section data-pn="today.wx"></section></div><section data-pn="today.week"></section><section data-pn="today.more"></section>'});
P.reg('today',{init(s){const F=P.fn;Promise.all([F.place.ready(),F.meet.ready()]).then(()=>{s.rd=1;P.draw('today.more')}).catch(e=>console.warn(e))},enter(s){s.h=null;ask()},resize(){P.draw('today')},
 panes:{wx:{body:wx,after:paint},week:{body:week},more:{body:more,after:fill}}});
Object.assign(O,{hm_d:k=>O.open('train',k),hm_h:h=>{h=+h;S().h=h;const e=document.querySelector('.hm_sk');if(!e)return P.draw('today.wx');show(h);e.dataset.do='hm_w|'+h;e.querySelector('h2 button').dataset.do='hm_w|'+h;e.querySelectorAll('.hm_hs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.do==='hm_h|'+h))},hm_w:h=>{WR.pick(+h);O.open('wear',+h)},hm_rc:i=>O.r_o?O.r_o(+i):O.open('race',+i),
 hm_pk:k=>{P.shut('hm_pl');P.act(k==='phone'?'휴대폰 계획으로 바꿨어요':'PC 계획으로 바꿨어요',()=>A.pickPlan(k)!==false,['today'])}});
/* 휴대폰과 PC에 계획이 둘 다 있을 때(3-17). 닫으면 아무것도 안 부른다 */
let asked=0;const ask=()=>{if(asked||!A.plans)return;const p=A.plans();if(!p||!p.ask)return;asked=1;setTimeout(()=>P.win({id:'hm_pl',w:820,title:'계획 선택',body:()=>{const v=d=>d.race?{n:'대회',g:'c',v:d.race.km}:d.off?{n:'쉬는 중'}:d.first?{n:P.tn.sh(nm(d.first)),g:d.first.g,v:d.first.k==='gym'?d.first.min:d.value,u:d.first.k==='gym'?'분':0}:{n:'휴식'},side=(w,o,t,k)=>`<div><h3>${t} 계획</h3><b class="x_n hm_ps_">${w.value}<small>${w.unit}</small></b><ul>${w.days.map((d,i)=>{const a=v(d),b=v(o.days[i]),e=a.n===b.n&&a.v===b.v;return`<li class="${e?'eq':''}"><span>${A.wn(d.k)}</span><b class="${e?'':a.g?'x_c':''}" data-g="${a.g||''}">${esc(a.n)}</b>${a.v?`<b class="x_n">${a.v}<small>${a.u||w.unit}</small></b>`:''}</li>`}).join('')}</ul><button class="x_ob" data-do="hm_pk|${k}">${t} 계획으로</button></div>`;return`<div class="hm_pl">${side(p.phone,p.pc,'휴대폰','phone')}${side(p.pc,p.phone,'PC','pc')}</div>`}}),0)};
/* 올려놓은 시각의 사람으로. 떠나면 누른 시각이나 훈련 시각으로. 칸은 다시 그리지 않고 사람과 옷만 바꾼다 */
const show=h=>{const e=document.querySelector('.hm_sk');if(!e)return;const b=bits(h);for(const[k,v]of[['.hm_ps',b.ps],['.hm_wt_',b.t],['.hm_wm',b.m],['.hm_wo',b.o]])e.querySelector(k).innerHTML=v};
P.hv.hm_h=h=>{if(P.z&&P.z().touch)return;show(h==null?S().h??hour():+h)};
})();
