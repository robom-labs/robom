// 대회, 대회 하나 (기획 3-6, 3-7). 기능은 pc_.fn.race, 지도는 pc_.fn.map. 여기는 놓는 자리와 누르기만
(()=>{
const pc_=window.pc_,api=pc_.api,ic=api.ic,esc=api.esc,X=pc_.x,O=pc_.on,R=()=>pc_.fn.race,info=i=>R().info(i),S=()=>pc_.st.race;
const KD=['풀코스','하프','10km','5km','트레일','그 밖'];
const q0=(s=S())=>({region:s.rg||null,kind:s.kd||null}),q=(s=S())=>({...q0(s),status:s.sf||null});
// 긴 이름은 「마라톤」 앞에서 줄을 바꾼다
const br=n=>esc(n).replace(/([가-힣])(마라톤|트레일|로드레이스|방송|완주대회|걷기대회|달리기대회|\()/g,'$1<wbr>$2');pc_.br=br;
// 접수: 글과 모양으로 가른다. 접수 중은 꽉 찬 표와 남은 날, 접수 전은 테두리 표와 시작일, 미정은 글만, 마감은 줄이 옅다
const TG={open:'접수 중',soon:'접수 전',tbd:'접수일 미정',end:'접수 마감'},gap_=k=>Math.round((Date.parse(k)-Date.parse(api.today))/864e5);
const tag=x=>`<b class="rc_tg ${x.status}">${TG[x.status]||esc(x.statusText)}</b>`,dn=n=>n<1?'오늘':n===1?'내일':`${n}<small>일</small>`;
const st_=x=>{const o=x.status==='open'&&x.left!=null,b=x.status==='soon'&&x.opens;return`<span class="rc_z ${x.status}">${tag(x)}${o?`<span><b class="x_n">${dn(x.left)}</b>${x.left>1?' 남음':' 마감'}</span><small>접수 ${api.md(x.closes)}까지</small>`:b?`<span>접수 <b class="x_n">${X.num(api.md(x.opens))}</b>부터</span><small>${(n=>n<1?'오늘':n===1?'내일':n+'일 뒤')(gap_(x.opens))}</small>`:''}</span>`};
pc_.x.rtag=tag;pc_.x.rst=st_;
const kn=x=>x.kinds.map(k=>k.n).join(' ').replace(/트레일 (?=\S+ 트레일|\S+$)/g,(m,i)=>i?'':m)||'';
const sub=x=>[x.place,kn(x)].filter(Boolean).join(', ');
const months=()=>{const A=R().months().filter(m=>m.n),F=R().months(q0());return A.map(m=>({...m,all:m.n,n:(F.find(f=>f.month===m.month)||{n:0}).n}))};
const row=i=>{const x=info(i),w=api.wd(x.day);return`<button class="x_li ${x.status==='end'?'of':''}" data-row data-do="r_o|${i}">${x.nd?'<b class="rc_nd">날짜<br>미정</b>':`<b class="rc_dt"><small class="rc_k6">대회일</small><span class="x_n">${+x.day.slice(8)}<small>일</small></span><i class="${w===0||w===6||w==='일'||w==='토'?'we':''}">${api.wn(x.day)}요일</i></b>`}<span><b class="x_1">${br(x.name)}</b><small class="x_mu x_1">${esc(sub(x))}</small></span>${st_(x)}</button>`};
/* ── 큰 것: 이름과 D-day, 신청. 대회와 대회 하나가 함께 쓴다 */
const act_=x=>x.status==='open'?x.apply?`<button class="x_cta" data-do="r_go|${x.id}">참가 신청</button>`:'':x.status==='tbd'?'':x.status==='end'?`<span class="x_ob b" aria-disabled="true">접수 마감</span>`:`<button class="x_ob b" data-do="r_al|${x.id}" aria-pressed="${!!x.alarm}">${x.alarm?'알림 켬':'알림'}</button>`;
const wh=x=>x.nd?x.when:X.day(x.day)+(x.time?' '+X.clock(x.time):'');
const dd=x=>x.nd||x.past?`<b class="x_d rc_dd nd">${x.past?'지난 대회':'날짜 미정'}</b>`:`<b class="x_n rc_dd">${x.dday?'D-'+x.dday:'오늘'}</b>`;
/* 낮은 화면에서 지도와 달력을 고르면 큰 대회를 접어 지도와 달력이 바로 보이게 */
const low=()=>innerHeight<900;
// 대회를 아직 못 받음: 0개로 읽히지 않게 달과 접수 줄을 두지 않는다
const off=()=>!R().months().some(m=>m.n)&&!!pc_.raceState&&pc_.raceState()!=='ok';
const hero=x=>x?`<div class="rc_h"><div><span class="rc_wy">${x.status==='open'?'가까운 접수 중 대회':'가까운 대회'}</span><h1 class="x_d"><button data-do="r_o|${x.id}">${br(x.name)}</button></h1></div><div class="rc_b">${act_(x)}<span class="rc_wn">${x.nd?'':`<span><small class="rc_k5">대회일</small>${wh(x)}</span>`}${dd(x)}${x.nd?`<span>${wh(x)}</span>`:''}</span><i class="rc_vl"></i><span>${esc(x.place)}</span>${x.status==='end'?'':`<i class="rc_vl"></i>${/\d|오늘/.test(x.statusText)?`<b>${x.statusText}</b>`:tag(x)}`}</div></div>`:off()?(pc_.raceState()==='err'?`<div class="rc_h"><h1 class="x_d">인터넷 연결 없음</h1><div class="rc_b"><button class="x_ob b" data-do="r_ag">다시 시도</button></div></div>`:`<div class="rc_h"><h1 class="x_d" role="status">불러오는 중</h1></div>`):`<div class="rc_h"><h1 class="x_d">대회 없음</h1><div class="rc_b"><button class="x_ob b" data-do="r_x">초기화</button></div></div>`;
/* ── 목록, 달력, 지도 */
const none=()=>!S().mo?'':X.empty(`${+S().mo.slice(5)}월 대회 없음`,S().big==null?'':'<button class="x_ob" data-do="r_x">초기화</button>');
const VW={
 list:s=>{const L=R().list({...q(s),month:s.mo});return L.length?`<div class="x_ls rc_l" data-list>${L.map(row).join('')}</div>`:none()},
 // 달력(말씀 392): 하루에 셋까지. 접수 중이 먼저 오고 왼쪽에 굵은 줄. 하나면 그 대회, 둘부터 그날의 창
 cal:s=>{const D={},[y,m]=s.mo.split('-').map(Number),nd=R().list({...q(s),month:s.mo}).filter(i=>info(i).nd);R().calendar(s.mo,q(s)).flat().forEach(d=>{if(d.in)D[d.day]=[...d.races].sort((a,b)=>(info(b).status==='open')-(info(a).status==='open'))});const N=R().months(q(s)).map(x=>x.month),k=N.indexOf(s.mo);
  return`<div class="c7_h">${pc_.cal.head(y,m,'r_cm',{a:k>0?1:0,b:k<N.length-1?1:0})}</div>${pc_.cal.grid({y,m,c:'rc',cell:d=>{const L=D[d]||[],n=L.length,z=n>4?3:4;return n?{do:n>1?'r_d|'+d:'r_o|'+L[0],label:L.map(i=>info(i).name).join(', '),attr:`title="${esc(L.map(i=>info(i).name).join(', '))}"`,cls:'has',body:`<span class="c7_l">${L.slice(0,z).map(i=>{const x=info(i);return`<b class="${x.status==='open'?'op':''}">${br(x.name)}</b>`}).join('')}${n>z?`<i>${n-z}개 더</i>`:''}</span>`}:{}}})}${nd.length?`<h3 class="x_d c7_nd">날짜 미정 <b class="x_n">${nd.length}<small>개</small></b></h3><div class="x_ls rc_l" data-list>${nd.map(row).join('')}</div>`:''}`},
 map:()=>`<div class="x_mp rc_m"><div class="rc_mc" data-nomap hidden></div>${X.zoom()}<span class="x_os">© OpenStreetMap</span></div>`
};
let M=null;
const mapIn=(e,s)=>{const el=e.querySelector('.rc_m');if(!el)return;const L=R().list({...q(s),month:s.mo}),box=()=>{const P=R().pins(L,1e-9,0),A=P.length?P:null;return A?[Math.min(...A.map(p=>p.x)),Math.min(...A.map(p=>p.y)),Math.max(...A.map(p=>p.x)),Math.max(...A.map(p=>p.y))]:null},k=[s.mo,s.rg,s.kd].join();
 if(s.mk!==k){s.mk=k;s.mv=null;s.sel=null}
 const v=s.mv||{x:0,y:0,z:7};M=pc_.fn.map(el,{v,first:m=>{if(!s.mv){const b=box();s.mv=v;if(b)Object.assign(v,m.fit(b,12,[70,90,60,90]));m.ask()}},ui:(W,H)=>[[0,H-34,170,H],[W-76,H-190,W,H]],
  pins:m=>R().pins(L,2**(m.z-15),62).map(g=>{const one=s.sel!=null&&g.ids.includes(s.sel),x=info(one?s.sel:g.ids[0]);return{id:g.ids.join(),x:g.x,y:g.y,b:[-38,-46,38,4],h:X.pin(g.ids,one?{on:1,do:'r_o|'+s.sel,label:R().lb(s.sel),name:x.name}:{do:'r_p|'+g.ids.join('.'),label:g.label,say:g.ids.length>1?`대회 ${g.ids.length}개`:x.name+' '+g.label})}}),
  tap:()=>{if(s.sel!=null||s.gr){s.sel=null;s.gr=null;card();M.ask()}}});card()};
const card=()=>{const s=S(),c=document.querySelector('#pc .rc_mc');if(!c)return;const L=s.gr||(s.sel!=null?[s.sel]:[]);c.hidden=!L.length;const p0=L.length&&M&&R().pins([L[0]],1e-9,0)[0];c.classList.toggle('rt',!!p0&&M.sx(p0.x)<M.W()/2);c.innerHTML=L.map(i=>{const x=info(i);return`<button data-do="r_o|${i}"><b class="x_1">${br(x.name)}</b><small>${R().md(i)}${x.nd?'':' '+api.wn(x.day)}, ${esc(sub(x))}</small><span class="rc_zl">${tag(x)}<small>${x.status==='open'&&x.closes?'접수 '+api.md(x.closes)+'까지':x.status==='soon'&&x.opens?'접수 '+api.md(x.opens)+'부터':''}</small></span></button>`}).join('')};
/* ── 접수로 거르기: 그 달의 개수. 다시 누르면 전체 */
const stat=s=>{const L=R().list({...q0(s),month:s.mo}).map(i=>info(i).status),n=k=>L.filter(x=>x===k).length;return`<div class="rc_sf" role="group" aria-label="접수">${[['','전체',L.length],['open','접수 중',n('open')],['soon','접수 전',n('soon')],['tbd','접수일 미정',n('tbd')],['end','접수 마감',n('end')]].map(([k,t,c])=>`<button data-do="r_sf|${k}" aria-pressed="${(s.sf||'')===k}" ${c||(s.sf||'')===k?'':'disabled'}>${t}<b class="x_n">${c}</b></button>`).join('')}</div>`};
/* ── 화면 */
const mrow=(s,L=months())=>`<div class="x_row${L.length>10?' m11':''}" style="--n:${L.length}" role="group" aria-label="달">${L.map(m=>`<button data-do="r_m|${m.month}" aria-pressed="${m.month===s.mo}" ${m.n?'':'disabled'}><span class="x_d">${L.some(z=>z!==m&&z.m===m.m&&z.y<m.y)?'내년 ':''}${m.m}월</span><b class="x_n">${m.n}<small>개</small></b></button>`).join('')}</div>`;
// 거르면 큰 것도 그 안에서. 그 달이 비면 큰 대회의 달로
const pick=s=>{s.big=R().near(1,q0(s))[0]??null;if(s.big!=null&&!R().list({...q0(s),month:s.mo}).length)s.mo=info(s.big).day.slice(0,7)};
const fill=()=>{pick(S());pc_.draw('race.tool','race.big','race.row','race.stat','race.view')};
pc_.look('race',{m:'race',d:'head',tool:'race.tool',html:()=>'<section data-pn="race.big"></section><section data-pn="race.row"></section><section data-pn="race.stat"></section><section data-pn="race.view" class="rc_v"></section>'});
pc_.reg('race',{init(s){s.vw=s.vw||'list'},enter(s){first(s);R().ready().then(()=>{if(pc_.cur()==='race'&&s.vw==='map')pc_.draw('race.view')})},
 open(i){O.r_o(i)},resize(){pc_.draw('race.big')},
 panes:{
  big:{body:s=>(first(s),low()&&s.vw!=='list'&&!off()?'':hero(s.big!=null?info(s.big):null)),after:e=>{const h=e.querySelector('h1');h&&X.fit(h)}},
  tool:{body:s=>`<button class="x_ob rc_x" data-do="r_x" ${(s.rg||s.kd||s.sf)&&s.big!=null?'':'style="visibility:hidden"'}>초기화</button><button class="x_ob rc_f" data-do="r_rg" aria-pressed="${!!s.rg}">${s.rg?R().regionLabel(s.rg):'지역'}${ic('down',18)}</button><button class="x_ob rc_f" data-do="r_kd" aria-pressed="${!!s.kd}">${s.kd||'종목'}${ic('down',18)}</button>${X.seg([['list','목록'],['cal','달력'],['map','지도']],s.vw,'r_v')}`},
  row:{body:s=>(first(s),off()?'':mrow(s))},stat:{body:s=>(first(s),off()?'':stat(s))},view:{body:s=>(first(s),s.mo?VW[s.vw](s):''),after:(e,s)=>mapIn(e,s)}},
 keys:{ArrowLeft:()=>step(-1),ArrowRight:()=>step(1)}});
// 큰 대회와 달. 대회 자료가 화면보다 늦게 오면 비어 있다가, 다시 그릴 때 채운다(거른 결과가 없는 것과 다름)
function first(s){if(s.rg===undefined)s.rg=R().regionNow();if(s.big==null&&!s.rg&&!s.kd)s.big=R().near(1,q(s))[0]??R().first()??null;if(!s.mo)s.mo=s.big!=null?info(s.big).day.slice(0,7):(R().months().find(m=>m.n)||{}).month}
const step=d=>{const L=months().filter(m=>m.n),i=L.findIndex(m=>m.month===S().mo)+d;if(L[i])O.r_m(L[i].month)};
/* ── 대회 하나 */
const C=()=>pc_.st.race1;
// 주소의 표로 그 대회를 찾는다. 자료가 아직이거나 없는 대회면 null: 다른 대회를 대신 열지 않는다
const I1=s=>{if(s.key!=null)s.id=R().at(s.key);return s.id!=null&&info(s.id)||null},un1=s=>{const t=pc_.raceState?pc_.raceState():'ok';return t==='err'?'<div class="r1_h"><h1 class="x_d">인터넷 연결 없음</h1><button class="x_ob b" data-do="r_ag">다시 시도</button></div>':t==='ok'?'<div class="r1_h"><h1 class="x_d">대회 없음</h1><button class="x_ob b" data-do="go|race">대회 보기</button></div>':'<div class="r1_h"><h1 class="x_d" role="status">불러오는 중</h1></div>'};
const rdy=()=>pc_.fn.place.isReady();
pc_.look('race1',{m:'race',tab:'race',d:'thin',id:s=>s.key==null?null:encodeURIComponent(s.key),put:(s,k)=>{s.key=k},tool:'race1.tool',html:()=>'<section data-pn="race1.map" class="r1_M"></section><section data-pn="race1.name"></section><section data-pn="race1.info"></section><section data-pn="race1.fee"></section><section data-pn="race1.more"></section>'});
pc_.skin.screens.push('race1');
pc_.reg('race1',{enter(s){if(s.key==null&&s.id==null)s.id=R().near(1)[0]??null;s.w=0;R().ready().then(()=>{if(pc_.cur()==='race1')pc_.draw('race1.map')})},resize(){pc_.draw('race1.name')},open(i){O.r_o(i)},
 panes:{
  tool:{body:()=>`<button class="x_ob" data-do="r_bk">${ic('back',18)}목록</button>`},
  name:{body:s=>`<div class="r1_h"><h1 class="x_d">${br(info(s.id).name)}</h1></div>`,after:e=>X.fit(e.querySelector('h1'))},
  info:{body:s=>{const x=info(s.id);return`<div class="r1_i">${dd(x)}<div><b class="r1_d">${x.nd?x.when:X.day(x.day)}${x.time?`<span>${X.clock(x.time)} 출발</span>`:x.old&&x.old.time?`<span>${x.old.y.replace(/ 대회$/,'')} 출발 ${X.clock(x.old.time)}</span>`:''}</b><span class="r1_v"><span class="x_1">${esc([...new Set([x.place,x.venue||x.old&&x.old.venue])].filter(Boolean).join(', '))}</span>${!x.venue&&x.old&&x.old.venue?`<small class="x_mu">${x.old.y} 장소</small>`:''}${x.status==='end'||x.nd&&x.status==='tbd'?'':/\d|오늘/.test(x.statusText)?`<b>${x.statusText}</b>`:tag(x)}</span></div><div class="r1_b">${act_(x)}${x.mine&&!x.nd?`<button class="x_ob b r1_a" data-do="open|train|${x.day}">계획 보기</button>`:x.nd?(x.url?`<a class="x_ob b r1_a" href="${esc(x.url)}" target="_blank" rel="noopener">공식 사이트</a>`:''):x.past&&!x.mine?'':`<button class="x_ob b r1_a" data-do="r_ad|${x.id}">내 대회에 추가</button>`}<button class="x_ib r1_o" data-do="r_mo|${x.id}" aria-label="더 보기" ${x.mine?'':'disabled'}>${ic('more',24)}</button></div></div>`}},
  fee:{body:s=>{const x=info(s.id),O_=!x.kinds.length&&x.old,K=O_?O_.kinds:x.kinds,L_=K.some(k=>k.limit);return K.length?`<div class="r1_k" style="--n:${K.length>4?3:Math.max(K.length,2)}">${K.map(k=>`<div class="${x.mine&&k.raw===x.myKind&&K.length>1?'x_on':''}"><span class="x_1">${esc(k.n)}${k.limit?`<small class="x_mu r1_lm">제한 ${k.limit}</small>`:''}</span>${k.fee?`<b class="x_n">${X.num(X.won(k.fee))}</b>`:''}</div>`).join('')}</div>${O_||L_&&x.limitY?`<p class="x_mu x_t6 r1_oy">${O_?O_.y+' 종목'+(L_?'과 제한 시간':''):'제한 시간은 '+x.limitY}</p>`:''}`:''}},
  map:{body:s=>{const x=info(s.id),W=rdy()?R().courses(s.id):[],c=W[Math.min(s.w||0,W.length-1)],u=rdy()?R().venueNav(s.id,c):'';return`<div class="x_mp r1_m">${W.length>1?`<div class="r1_w" data-nomap>${W.map((c,j)=>`<button class="x_mb" data-do="r_w|${j}" aria-pressed="${j===(s.w||0)}">${esc(c.name)}</button>`).join('')}</div>`:''}<div class="r1_n" data-nomap>${u?`<a class="x_mb" href="${esc(u)}" target="_blank" rel="noopener">${X.dir}${c&&c.go?'출발점 길찾기':x.exact?'대회장 길찾기':'네이버 지도로 보기'}</a>`:''}</div>${c&&c.y&&c.y!==+x.day.slice(0,4)?`<b class="r1_y${W.length>1?' b':''}">${c.y}년 코스</b>`:''}${X.zoom()}<span class="x_os">© OpenStreetMap</span></div>`},after:(e,s)=>map1(e,s)},
  more:{body:s=>{const x=info(s.id),L=R().list({month:x.day.slice(0,7)}).filter(i=>i!==x.id).map(info).sort((a,b)=>(b.status==='open')-(a.status==='open')||(a.nd-b.nd)||Math.abs(a.dday-x.dday)-Math.abs(b.dday-x.dday)).slice(0,4).sort((a,b)=>(a.nd-b.nd)||a.dday-b.dday);return L.length?`<div class="x_sec"><h2 class="x_d x_h2">${+x.day.slice(5,7)}월의 다른 대회</h2><div class="rc_4">${L.map(r4).join('')}</div></div>`:''}}
 }});
for(const[k,p]of Object.entries(pc_.S.race1.panes))if(k!=='tool'){const b=p.body;p.body=s=>I1(s)?b(s):k==='name'?un1(s):''}
const r4=pc_.x.race4=x=>`<button data-do="r_o|${x.id}">${x.nd?'<b class="x_d rc_n4">날짜 미정</b>':`<b class="x_n">${x.dday?'D-'+x.dday:'오늘'}</b>`}<b class="x_t4 rc_2">${br(x.name)}</b><span>${x.nd?x.when:`${X.day(x.day,0)} ${api.wn(x.day)}${x.time?' '+X.clock(x.time):''}`}</span><span class="x_mu">${esc(sub(x))}</span></button>`;
const map1=(e,s)=>{const el=e.querySelector('.r1_m');if(!el||!rdy())return;const W=R().courses(s.id),c=W[Math.min(s.w||0,W.length-1)],P=R().point(s.id),p=P&&[P.x,P.y],u=c?c.path:[];if(!p&&!u.length){el.classList.add('no');return}
 const B=u.length?u:[p],b=[Math.min(...B.map(q=>q[0])),Math.min(...B.map(q=>q[1])),Math.max(...B.map(q=>q[0])),Math.max(...B.map(q=>q[1]))],v={x:B[0][0],y:B[0][1],z:14},px=parseFloat(getComputedStyle(document.querySelector('.x_pg')).paddingLeft);
 pc_.fn.map(el,{v,me:0,first:m=>{Object.assign(v,m.fit(b,15,el.clientHeight<270?[52,px+90,22,px+60]:[70,px+90,60,px+60]));m.ask()},ui:(W_,H)=>[...(W.length>1?[[px-8,12,px+W.length*150,72]]:[]),[0,H-34,170,H],[W_-px-60,H-170,W_,H],[W_-px-250,H-76,W_,H]],
  plan:u.length?(SX,SY)=>({B:[],paint:g=>{const L=(w,co)=>{g.lineWidth=w;g.strokeStyle=co;g.beginPath();u.forEach((q,i)=>i?g.lineTo(SX(q[0]),SY(q[1])):g.moveTo(SX(q[0]),SY(q[1])));g.stroke()};g.lineJoin=g.lineCap='round';L(9,'#fff');L(5.5,'#e0189a')}}):()=>({B:[],paint(){}}),
  pins:()=>p&&(u.length||info(s.id).exact)?[{id:'v',x:u.length?u[0][0]:p[0],y:u.length?u[0][1]:p[1],b:[-40,-46,40,4],h:'<span class="x_dp vn"><b><span>'+(u.length?'출발':'대회장')+'</span></b></span>'}]:[]})};
/* ── 누르기 */
const kw=(i,at)=>{const x=info(i);pc_.win({id:'pk',w:380,at,title:'종목',body:()=>`<div class="x_ch" style="--c:2">${x.kinds.map(k=>`<button data-do="r_a2|${i}|${esc(k.raw)}" ${x.mine?`aria-pressed="${k.raw===x.myKind}"`:''}>${esc(k.n)}</button>`).join('')}</div>`})};
Object.assign(O,{
 r_cm:n=>{const N=R().months(q()).map(x=>x.month),m=N[N.indexOf(S().mo)+ +n];m&&O.r_m(m)},r_m:m=>{S().mo=m;pc_.draw('race.row','race.stat','race.view')},r_sf:k=>{const s=S();s.sf=typeof k==='string'&&k!==s.sf?k:'';pc_.draw('race.tool','race.stat','race.view')},r_v:v=>{S().vw=v;pc_.draw('race.tool',...(low()?['race.big']:[]),'race.view')},
 r_o:i=>{const s=pc_.st.race1=pc_.st.race1||{};s.id=+i;s.key=R().key(+i);s.w=0;pc_.show('race1')},r_bk:()=>{const x=I1(C());if(x&&!x.past)(pc_.st.race=pc_.st.race||{}).mo=x.day.slice(0,7);pc_.show('race')},
 r_go:i=>{const x=info(i);if(x.url)open(x.url,'_blank','noopener');else pc_.say('참가 신청 페이지로 이동해요')},
 r_al:i=>pc_.act(()=>info(i).alarm?'알림을 켰어요':'알림을 껐어요',()=>R().alarm(i),['race.big','race1.info']),
 r_x:()=>{S().sf='';const s=S();s.rg=s.kd=null;R().regionKeep(null);fill()},
 // 시도는 여러 곳을 함께 고른다. 누를 때마다 바로 목록, 달력, 지도에 반영
 r_rg:ev=>{const O_=['서울','경기','인천','부산','대구','광주','대전','울산','세종','강원','충북','충남','전북','전남','경북','경남','제주'],CG=['서울','경기','인천'];pc_.win({id:'rg',w:480,at:ev.target.closest('button'),body:()=>{const s=S(),C=s.rg?s.rg.split(','):[],n=r=>R().list({region:r,kind:s.kd,dated:1}).length,cg=C.length===3&&CG.every(x=>C.includes(x)),b=(v,t,on,k,w)=>`<button ${w?'class="w2"':''} data-do="r_r|${v}" aria-pressed="${on}" ${k||on?'':'disabled'}>${t}<small>${k}</small></button>`;return`<div class="rg5p" role="group" aria-label="시도, 여러 곳 선택">${b('','전국',!C.length,n(null),1)}${b('cg','수도권',cg,n(CG.join()),1)}${O_.map(r=>b(r,r,C.includes(r),n(r))).join('')}</div><div class="rg5f"><button class="x_ob" data-do="r_rx">대회 ${n(s.rg||null)}개 보기</button></div>`}})},
 r_r:r=>{const s=S(),C=s.rg?s.rg.split(','):[];s.rg=!r?null:r==='cg'?'서울,경기,인천':(C.includes(r)?C.filter(x=>x!==r):[...C,r]).join()||null;R().regionKeep(s.rg);fill();pc_.redraw('rg')},r_rx:()=>pc_.shut('rg'),
 r_kd:ev=>{const s=S();pc_.win({id:'kd',w:380,at:ev.target.closest('button'),body:()=>`<div class="x_ch" style="--c:2;padding-top:18px"><button style="grid-column:1/3" data-do="r_k|" aria-pressed="${!s.kd}">전체</button>${KD.map(k=>`<button data-do="r_k|${k}" aria-pressed="${s.kd===k}" ${R().list({kind:k,region:s.rg}).length?'':'disabled'}>${k}</button>`).join('')}</div>`})},
 r_k:k=>{S().kd=k||null;pc_.shut('kd');fill()},
 r_d:(d,ev)=>{const L=R().list({...q(),day:d});pc_.win({id:'day',w:460,at:ev.target.closest('button'),title:X.day(d),body:()=>`<div data-list>${L.map(i=>{const x=info(i);return`<button class="x_wr" data-do="r_o|${i}"><span style="display:grid;gap:2px;min-width:0"><b class="x_1">${esc(x.name)}</b><span class="x_mu x_t6 x_1">${esc(sub(x))}</span></span><small>${x.statusText}</small></button>`}).join('')}</div>`})},
 r_p:v=>{const L=v.split('.').map(Number),s=S();if(L.length===1){s.sel=L[0];s.gr=null}else{const P=R().pins(L,1e-9,0),A=[Math.min(...P.map(p=>p.x)),Math.min(...P.map(p=>p.y)),Math.max(...P.map(p=>p.x)),Math.max(...P.map(p=>p.y))],f=M.fit(A,14.5,[90,110,90,110]);s.sel=null;if(P.length>1&&f.z>M.m.z+.4){s.gr=null;M.fly(f)}else s.gr=L}card();M.ask()},
 r_w:j=>{C().w=+j;pc_.draw('race1.map')},
 r_ad:(i,ev)=>{const x=info(i);if(x.kinds.length>1)kw(i,ev.target.closest('button'));else O.r_a2(i,(x.kinds[0]||{}).raw||'')},
 r_a2:(i,raw)=>{pc_.shut('pk');pc_.act(info(i).mine?'종목을 변경했어요':'내 대회에 추가했어요',()=>R().add(i,raw),['race1.info','race1.fee','myrace.hero','myrace.list','myrace.tool'])},r_rm:i=>{pc_.shut('mo');pc_.act('내 대회에서 삭제했어요',()=>R().remove(i),['race1.info','race1.fee','myrace.hero','myrace.list','myrace.tool'])},
 r_mo:(i,ev)=>{const x=info(i);pc_.win({id:'mo',w:300,at:ev.target.closest('button'),body:()=>`<div style="padding-top:10px">${x.kinds.length>1?`<button class="x_wr" data-do="r_ck|${i}"><b>종목 바꾸기</b><small>${esc((x.kinds.find(k=>k.raw===x.myKind)||{}).n||'')}</small></button>`:''}<button class="x_wr" data-do="r_rm|${i}"><b>내 대회에서 삭제</b></button></div>`})},
 r_ck:(i,ev)=>{pc_.shut('mo');kw(i,document.querySelector('#pc :is(.r1_o,.my_o)'))}
});
})();
