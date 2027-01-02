// 코스(기획 3-9)와 내 코스 만들기. 기능은 pc_.fn.place, 지도에 얹는 것은 pc_.fn.mapPlaces
(()=>{
const pc_=window.pc_,api=pc_.api,ic=api.ic,esc=api.esc,X=pc_.x,O=pc_.on,P=()=>pc_.fn.place,L_=()=>pc_.fn.mapPlaces,S=()=>pc_.st.course,D=document;
const TB=[['near','주변'],['fav','저장'],['my','내 코스']],KS=[['','전체'],['강변','강변'],['공원','공원'],['트랙','트랙'],['트레일','트레일']];
const q=(s=S())=>({tab:s.rv!=null||s.from?'near':s.tab,kind:s.k,river:s.rv,region:s.rg,race:s.at,from:s.from,pick:s.o??s.sel,open:s.o!=null,draft:s.mk}),inf=i=>P().info(i,q()),ls=()=>P().list({...q(),pick:null,open:false});
const small=t=>esc(t).replace(/(km|m)$/,'<small>$1</small>'),chev=(r)=>`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${r?'M9 5l7 7-7 7':'M15 5l-7 7 7 7'}"/></svg>`;
const back=(d,n='목록')=>`<button class="x_ib" data-do="${d}" aria-label="${n}">${chev()}</button>`;
/* ── 목록 */
const TW=()=>{const w=innerWidth,l=innerHeight<800;return w<1000?[96,78]:w<1400||l?[92,74]:w>=1700&&innerHeight>=940?[120,96]:[104,84]};
const pic=(x,w,h)=>x.hasPhoto&&!(x.riverId!=null&&S().rv!=null)?(h0=>{const m=/width:([\d.]+)px;height:([\d.]+)px/.exec(h0);return m&&!x.keep?h0.replace('style="',`style="transform:scale(${Math.max(w/m[1],h/m[2]).toFixed(3)});border-radius:0;`):h0})(P().photoHtml(x.id,w,h)):`<canvas data-th="${x.id}" width="1" height="1"></canvas>`;
// 사진은 칸을 채운다. 다만 고치면 안 되는 허락(제3유형)의 사진은 자르지 않고 통째로
const lap=x=>x.lap?`${x.lap.word} ${x.lap.km}km`:x.sub||x.kind;
const row=i=>{const x=inf(i),w=x.river,s=S();return`<div class="cs_r" data-row data-i="${i}"><button data-do="${w?'cs_rv':'cs_o'}|${i}" aria-pressed="${i===s.sel}"><i class="cs_t">${pic(x,...TW())}</i><span><b class="x_1">${esc(x.name)}</b><small class="x_1 ${x.blocked?'bad':''}">${esc(x.blocked||(w?x.kind:lap(x)))}</small><em class="x_1">${esc(w?'강 전체':x.where)}</em></span>${x.saved?`<s class="cs_hr" aria-label="저장함">${ic('heart',16)}</s>`:''}</button>${w||!x.nav?'':`<a class="x_ob cs_nv" href="${esc(x.nav)}" target="_blank" rel="noopener" aria-label="${esc(x.name)} 길찾기">${X.dir}길찾기</a>`}${x.mine?`<button class="x_ib" data-do="cs_mm|${i}" aria-label="${esc(x.name)} 더 보기">${ic('more',22)}</button>`:''}</div>`};
const none=s=>s.tab==='fav'&&s.rv==null?X.empty('저장한 곳이 없어요','<button class="x_ob" data-do="cs_t|near">주변 코스 보기</button>'):s.tab==='my'&&s.rv==null?X.empty('만든 코스가 없어요','<button class="x_ob" data-do="cs_mk">코스 만들기</button>'):X.empty('코스가 없어요',s.k?'<button class="x_ob" data-do="cs_k|">모든 종류 보기</button>':'');
const list=s=>{const L=ls();return`<div class="cs_h">${s.rv!=null||s.at!=null?`${back('cs_rx','뒤로')}<h1 class="x_d x_1">${esc(s.rv!=null?inf(s.rv).name:'대회장 근처')}</h1>`:`<div class="cs_tb" role="tablist">${TB.map(t=>`<button role="tab" data-do="cs_t|${t[0]}" aria-selected="${s.tab===t[0]}">${t[1]}</button>`).join('')}</div>${s.tab!=='near'&&!api.linked?'<span class="x_mu cs_dv">이 기기에 저장</span>':''}`}</div><div class="cs_l" data-list data-y tabindex="-1">${P().isReady()?L.map(row).join('')||none(s):P().late&&P().late()?X.empty('인터넷 연결 없음','<button class="x_ob" data-do="cs_ag">다시 시도</button>'):'<i class="cs_w"></i>'.repeat(5)}</div>`};
/* ── 장소 하나 */
const one=s=>{const x=inf(s.o),i=s.o,F=[[x.from||(x.dist?'여기서':''),x.dist&&small(x.dist)],[x.lap&&x.lap.word,x.lap&&x.lap.km+'<small>km</small>'],['화장실',x.toilets&&x.toilets+'<small>곳</small>'],['오르막',x.hills&&x.hills+'<small>m</small>']].filter(f=>f[0]&&f[1]),ph=x.photo;
 return`<div class="cs_o" data-y tabindex="-1"><div class="cs_ph">${ph?`<img class="${x.keep?'kp':''}" src="${esc(ph)}" alt="${esc(x.name)}">`:`<canvas data-th="${i}" data-big width="1" height="1"></canvas>`}${back('cs_bk')}${x.mine?`<button class="x_ib r" data-do="cs_mm|${i}" aria-label="더 보기">${ic('more',22)}</button>`:''}${x.credit?`<small>사진 ${esc(x.credit)}</small>`:''}</div>
<div class="cs_b"><div><h1 class="x_d" title="${esc(x.name)}">${esc(x.name)}</h1><p class="x_1 x_mu">${x.blocked?`<b class="bad">${esc(x.blocked)}</b> `:''}${esc([x.riverId!=null?x.sub:x.kind,x.region].filter(Boolean).join(', '))}</p></div>
<div class="cs_dl"><dl style="--c:${F.length}">${F.map(f=>`<div><dt>${esc(f[0])}</dt><dd class="x_n">${f[1]}</dd></div>`).join('')}</dl>${x.riverId!=null&&s.rv==null?`<button class="x_ob cs_ot" data-do="cs_rv|${x.riverId}">${esc(inf(x.riverId).name)}의 다른 곳${chev(1)}</button>`:''}</div>
<div class="cs_g"><a class="x_cta" data-cta href="${esc(x.nav)}" target="_blank" rel="noopener">${X.dir}길찾기</a></div>
<div class="cs_a">${x.mine?'':`<button class="x_ob" data-do="cs_s|${i}" aria-pressed="${x.saved}">${x.saved?'저장됨':'저장'}</button>`}<button class="x_ob" data-do="meethere|${i}">정모 만들기</button>${x.blocked?`<button class="x_ob" data-do="cs_bu|${i}">신고 취소</button>`:''}</div>
<div class="cs_n">${P().around(i,3).map(j=>{const y=P().info(j);return`<button data-do="cs_o|${j}" aria-label="${esc(y.name+', '+y.where)}"><i class="cs_t">${pic(y,innerWidth<1000?166:innerWidth<1700?112:134,74)}</i><b class="x_1">${esc(y.name).replace(/([가-힣]{4,}?)(근린공원|생태공원|체육공원|공원|고분군)$/,'$1<wbr>$2')}</b></button>`}).join('')}</div></div></div>`};
/* ── 내 코스 만들기 */
const kmt=m=>{const v=P().draftKm(m);if(!m.p.length)return'<span class="cs_st">지도를 눌러 시작</span>';return(!v?0:v<10?v.toFixed(1):Math.round(v))+'<small>km</small>'};
const make=s=>{const m=s.mk;return`<div class="cs_h">${back('cs_mx','뒤로')}<h2 class="x_d">내 코스 만들기</h2></div><div class="cs_mk"><p class="x_n">${kmt(m)}</p><div class="x_ch" style="--c:2"><button data-do="cs_ml|0" aria-pressed="${!m.l}">왕복</button><button data-do="cs_ml|1" aria-pressed="${!!m.l}">한 바퀴</button></div><input class="x_ip" maxlength="20" value="${esc(m.n)}" aria-label="코스 이름" autocomplete="off"><div class="x_ch" style="--c:2"><button data-do="cs_mu" ${m.h.length?'':'disabled'}>실행 취소</button><button data-do="cs_mc" ${m.p.length?'':'disabled'}>모두 지우기</button></div><button class="x_cta" data-do="cs_ms" ${m.p.length>1?'':'disabled'}>저장</button></div>`};
/* ── 작은 지도: 하나씩 차례로 */
let TN=0;const thumbs=e=>{const A=[...e.querySelectorAll('canvas[data-th]')],n=++TN,f=()=>{const c=A.shift();if(!c||n!==TN)return;if(c.isConnected){const b=c.parentNode.getBoundingClientRect();pc_.fn.mapThumb(c,+c.dataset.th,Math.round(b.width),Math.round(b.height),null,c.dataset.big!=null?14.4:13)}setTimeout(f,30)};f()};
/* ── 지도 */
let M=null;const LK=(W,H)=>{const e=D.querySelector('#pc .cs_p');if(!e||!M)return[70,80,60,60];const m=M.el.getBoundingClientRect(),p=e.getBoundingClientRect();return m.bottom-p.top<20||p.width>W*.8?[70,80,60,60]:[80,90,90,p.right-m.left+50]};
const ui=(W,H)=>{const e=D.querySelector('#pc .cs_p'),l=LK(W,H)[3]-50;return[...(l>20?[[0,0,l+6,H]]:[]),[W-80,H-200,W,H],[W-290,H-80,W,H],[W-180,0,W,32],[l>20?l:0,H-30,(l>20?l:0)+190,H]]};
const pin=p=>`<button class="cs_n_ ${p.on?'on':''} ${p.dot?'d':''} ${p.named?'n':''} ${p.side}" style="--c:${p.color}" data-do="cs_o|${p.i}" data-p="${p.i}" aria-label="${esc(p.name+(p.sub?', '+p.sub:''))}">${p.dot?'<i></i>':'<svg viewBox="-17 -43 34 46" aria-hidden="true"><path d="M0 0C-4-9-14-14-14-26A14 14 0 0 1 14-26C14-14 4-9 0 0z"/><circle cy="-26" r="5.200"/></svg>'}<span><b>${esc(p.name)}</b>${p.sub?`<small>${esc(p.sub)}</small>`:''}</span></button>`;
let PS=[];const pins=(m,W,H,sx,sy)=>{const s=S();PS=L_().pins(q(),m,W,H,sx,sy,ui(W,H));const R=PS.map(p=>({id:p.id,x:p.x,y:p.y,b:p.b,h:pin(p)}));if(s.at!=null){const v=pc_.fn.race.point(s.at);if(v)R.push({id:'v',x:v.x,y:v.y,b:[-34,-44,34,4],h:`<span class="x_dp vn"><b><span>${esc(pc_.fn.race.gu(s.at)||'대회장')}</span></b></span>`})}return R};
const home=()=>{const s=S();if(!M||!P().isReady())return;M.fly(M.fit(L_().box({...q(),open:false}),s.rv!=null||s.rg?13.5:14,LK(M.W(),M.H())))};
// 고른 곳이 판에 가렸거나 밖일 때만 옮긴다
const show=i=>{const p=L_().point(i,q()),g=LK(M.W(),M.H()),x=M.sx(p[0]),y=M.sy(p[1]);if(M.m.z>=11.4&&x>g[3]-10&&x<M.W()-60&&y>60&&y<M.H()-40)return M.ask();M.fly(M.fit([p[0],p[1],p[0],p[1]],Math.max(13.4,M.m.z),g))};
const here=()=>{const s=S(),b=D.querySelector('#pc .cs_fd');if(b)b.hidden=!s.dg||!!s.mk};
const mapIn=(e,s)=>{const el=e.querySelector('.x_mp');M=pc_.fn.map(el,{v:s.v,ui,pins,plan:(...z)=>L_().layer(q(),()=>PS.filter(p=>p.named).map(p=>p.c.R||p.c))(...z),
 first(){if(!s.v.ok&&P().isReady()){s.v.ok=1;const b=M||0;setTimeout(()=>{home()},0)}else if(!s.v.x){const p=L_().me();if(p){s.v.x=p.x;s.v.y=p.y}}},
 moved(m){L_().loadIn(m,M.W(),M.H()).then(n=>n&&M.ask())},
 tap(x,y,r){if(s.mk){P().draftAdd(s.mk,x,y);md();return}const i=L_().hit(q(),M.m.z,x,y,r);if(i!=null){if(inf(i).river)O.cs_rv(i);else O.cs_o(i)}},
 grab(x,y,r){if(!s.mk)return null;const f=P().draftGrab(s.mk,x,y,r);return f&&((a,b)=>{if(a==null){md();return}f(a,b);const n=D.querySelector('#pc .cs_mk p');if(n)n.innerHTML=kmt(s.mk)})}});
 if(!el._dg){el._dg=1;const f=()=>{const s=S();if(!s.mk&&s.o==null&&s.rv==null){s.dg=1;here()}};let dn=null;el.addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY]});el.addEventListener('pointerup',e=>{if(dn&&Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>24)f();dn=null});el.addEventListener('wheel',f,{passive:true})}here()};
const go0=()=>{const s=S(),L=ls();if(s.o==null&&!L.includes(s.sel))s.sel=s.rv!=null?null:P().first({...q(),pick:null,open:false})};
const upd=fit=>{const s=S();s.dg=0;go0();pc_.draw('course.list');here();if(fit)home();else M&&M.ask()};
const md=()=>{pc_.draw('course.list');M.ask()};
const hot=i=>{D.querySelectorAll('#pc .cs_n_.hv').forEach(e=>e.classList.remove('hv'));if(i){const e=D.querySelector(`#pc .cs_n_[data-p="${i}"]`);e&&e.classList.add('hv')}};
/* ── 화면 */
const tool=s=>{const T=P().marks;return`<button class="x_ob" data-do="cs_rg" aria-pressed="${!!s.rg}">${esc(s.rg?P().regionName(s.rg):'내 주변')}${ic('down',18)}</button><button class="x_ob cs_kb" data-do="cs_kw" aria-pressed="${!!s.k}">${s.k||'종류'}${ic('down',18)}</button><button class="x_ob" data-do="cs_m|toilet" aria-pressed="${T.on('toilet')}">화장실</button><button class="x_ob" data-do="cs_m|hill" aria-pressed="${T.on('hill')}">오르막</button>`};
pc_.look('course',{m:'race',d:'thin',foot:0,tool:'course.tool',shut:s=>s.o!=null&&(O.cs_bk0(),true),put:(s,i)=>{s.o=s.sel=+i;s.want=1},html:()=>'<section class="cs"><div data-pn="course.map" class="cs_M"></div><aside data-pn="course.list" class="cs_p"></aside></section>'});
pc_.reg('course',{init(s){Object.assign(s,{tab:'near',k:'',rv:null,rg:null,at:null,o:s.o??null,sel:s.sel??null,mk:null,v:{x:0,y:0,z:13}})},
 enter(s){if(!P().isReady())P().ready().then(()=>{if(pc_.cur()!=='course')return;s.v.ok=1;go0();pc_.draw('course.list','course.tool');if(s.o!=null){home();setTimeout(()=>show(s.o),60)}else home()});else go0()},
 open(i){const s=S();Object.assign(s,{mk:null,rv:null,at:null,from:null,rg:null,k:'',tab:'near'});const g=()=>{if(inf(+i).river)O.cs_rv(i);else O.cs_o(i)};P().isReady()&&M?g():P().ready().then(()=>setTimeout(g,80))},
 resize(){pc_.draw('course.list')},
 panes:{tool:{body:tool},list:{body:s=>s.mk?make(s):s.o!=null&&P().isReady()?one(s):list(s),after(e,s){thumbs(e);e.querySelectorAll('.cs_r').forEach(r=>{const b=r.querySelector('button>span>b');if(b&&b.scrollWidth>b.clientWidth+1)r.classList.add('ln')});const h=e.querySelector('.cs_b h1');if(h)X.fit(h);const n=e.querySelector('.cs_mk input');if(n)n.oninput=()=>{s.mk.n=n.value};e.onmouseover=v=>{const r=v.target.closest('.cs_r');hot(r&&r.dataset.i)};e.onmouseleave=()=>hot();e.onfocusin=v=>{const r=v.target.closest('.cs_r');hot(r&&v.target.matches(':focus-visible')?r.dataset.i:null)}}},
  map:{body:()=>`<div class="x_mp cs_mp"><button class="cs_fd" data-nomap data-do="cs_fd" hidden>이 지도에서 찾기</button><button class="cs_nw" data-nomap data-do="cs_mk">내 코스 만들기</button>${X.zoom()}<span class="x_os">© OpenStreetMap</span></div>`,after:mapIn}},
 keys:{'+':()=>M&&M.zoom(1),'=':()=>M&&M.zoom(1),'-':()=>M&&M.zoom(-1),Escape(){const s=S();if(s.mk)O.cs_mx();else if(s.o!=null)O.cs_bk();else if(s.rv!=null||s.at!=null)O.cs_rx()}}});
// 만드는 동안의 실행 취소는 점 하나씩
addEventListener('keydown',e=>{const s=S();if(pc_.cur&&pc_.cur()==='course'&&s&&s.mk&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!e.target.matches('input')){e.preventDefault();e.stopImmediatePropagation();O.cs_mu()}},true);
const top0=()=>{const l=D.querySelector('#pc .cs_l,#pc .cs_o');if(l)l.scrollTop=0},str=v=>typeof v==='string'?v:'';
Object.assign(O,{
 cs_t:t=>{Object.assign(S(),{tab:t,rv:null,o:null,sel:null,from:null,at:null});if(t==='my')S().k='';pc_.draw('course.tool');upd(1);top0()},
 cs_o:i=>{const s=S(),l=D.querySelector('#pc .cs_l');if(s.o==null&&l)s.sy=l.scrollTop;if(s.o==null)history.pushState({y:scrollY,cs:1},'',location.hash||'#course');s.o=s.sel=+i;s.dg=0;pc_.draw('course.list');here();top0();if(M)show(+i)},
 cs_bk:()=>{if((history.state||{}).cs)return history.back();O.cs_bk0()},
 cs_bk0:()=>{const s=S();s.o=null;go0();pc_.draw('course.list');const l=D.querySelector('#pc .cs_l');if(l)l.scrollTop=s.sy||0;M&&M.ask()},
 cs_rv:i=>P().river(+i).then(()=>{Object.assign(S(),{rv:+i,o:null,sel:null,k:'',from:null});pc_.draw('course.tool');upd(1);top0()}),
 cs_rx:()=>{const s=S();if(s.rv!=null)s.rv=null;else s.at=null;s.sel=null;upd(1);top0()},
 cs_rg:ev=>X.region(S().rg,ev.target.closest('button'),r=>P().region(r).then(()=>{Object.assign(S(),{rg:r,rv:null,at:null,o:null,sel:null,from:null,tab:'near'});pc_.draw('course.tool');upd(1);top0()})),
 cs_kw:ev=>pc_.win({id:'ck',w:240,at:ev.target.closest('button'),body:()=>`<div class="x_ch" style="--c:1">${KS.map(([v,n])=>`<button data-do="cs_k|${v}" aria-pressed="${S().k===v}">${n}</button>`).join('')}</div>`}),
 cs_k:k=>{const s=S();s.k=str(k);s.sel=null;s.o=null;if(s.tab==='my')s.tab='near';pc_.shut('ck');pc_.draw('course.tool');upd();if(s.sel!=null&&M)show(s.sel);top0()},
 cs_m:k=>{P().marks.toggle(k);pc_.draw('course.tool');M&&M.ask()},
 cs_fd:()=>{const s=S(),g=LK(M.W(),M.H()),K=2**(M.m.z-15);s.from=[M.m.x+(g[3]-g[1])/2/K,M.m.y+(g[0]-g[2])/2/K];Object.assign(s,{tab:'near',sel:null,at:null,rg:null});pc_.draw('course.tool');upd();top0()},
 cs_s:i=>{const on=inf(+i).saved;pc_.act(on?'저장을 취소했어요':'저장했어요',()=>P().save(+i),['course.list'])},
 cs_bl:i=>pc_.win({id:'cb',w:400,title:'길 막힘',body:()=>`<div class="x_ch" style="--c:2">${P().reasons.map(r=>`<button data-do="cs_bs|${i}|${r}">${r}</button>`).join('')}</div>`}),
 cs_bs:(i,r)=>{pc_.shut('cb');pc_.act('신고했어요',()=>P().block(+i,r),['course.list'])},cs_bu:i=>pc_.act('신고를 취소했어요',()=>P().unblock(+i),['course.list']),
 cs_mm:(i,ev)=>pc_.win({id:'cm',w:220,at:ev.target.closest('button'),body:()=>`<button class="x_wr" data-do="cs_rn|${i}"><b>이름 변경</b></button><button class="x_wr" data-do="cs_rd|${i}"><b>삭제</b></button>`}),
 cs_rn:i=>{pc_.shut('cm');const x=inf(+i);O.cs_ro=()=>{const v=D.querySelector('#cs_v').value.trim();if(!v)return;pc_.shut('cn');pc_.act('이름을 변경했어요',()=>P().rename(+i,v),['course.list']);M&&M.ask()};pc_.win({id:'cn',w:440,title:'이름 변경',body:()=>`<input class="x_ip" id="cs_v" autofocus maxlength="20" value="${esc(x.name)}" aria-label="코스 이름">`,foot:()=>'<button class="x_cta" data-do="cs_ro">저장</button>',after:b=>pc_.enter(b.querySelector('input'),O.cs_ro)})},
 cs_rd:i=>{pc_.shut('cm');const s=S();s.o=s.sel=null;pc_.act('코스를 삭제했어요',()=>P().remove(+i),['course.list']);M&&M.ask()},
 cs_mk:()=>{const s=S(),p=L_().me();s.mk=P().draft();s.o=null;s.dg=0;pc_.draw('course.list');here();D.querySelector('#pc .cs_nw').style.visibility='hidden';M.fly(M.fit([p.x,p.y,p.x,p.y],14.4,LK(M.W(),M.H())))},
 cs_mx:()=>{S().mk=null;D.querySelector('#pc .cs_nw').style.visibility='';pc_.draw('course.list');M.ask()},
 cs_ml:v=>{S().mk.l=+v;md()},cs_mu:()=>{P().draftUndo(S().mk);md()},cs_mc:()=>{P().draftClear(S().mk);md()},
 cs_ms:()=>{const s=S(),m=s.mk;let id;pc_.act('코스를 저장했어요',()=>{id=P().draftSave(m)},[]);O.cs_mx();s.tab='my';s.sel=id;upd(1)}
});
O.course_race=i=>{const s=pc_.st.course=pc_.st.course||{};pc_.show('course');Object.assign(S(),{at:+i,rv:null,o:null,sel:null,rg:null,from:null,tab:'near'});P().ready().then(()=>upd(1))};
})();
