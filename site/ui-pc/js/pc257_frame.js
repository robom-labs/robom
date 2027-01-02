// 「가」의 틀: 바탕 그림, 위쪽 메뉴, 탭, 주소와 뒤로, 창의 꼴, 부품. 기능은 pc241_core.js와 pc241_fn.js에 있다. 쓰는 법은 W/pc241_완료_ㄴ.md의 「공통 겉모습」
(()=>{
const pc_=window.pc_,api=pc_.api,ic=api.ic,esc=api.esc,D=document;let root;const q1=(s,r=root)=>r.querySelector(s),qa=(s,r=root)=>[...r.querySelectorAll(s)];
/* ── 화면이 적는 것. d 그림의 깊이(full big sky head band thin), m 메뉴, tab 켜질 탭, cta 「휴대폰으로」(fill 꽉 찬, line 테두리, hide 큰 버튼 data-cta가 안 보일 때만), tool 탭 줄 오른쪽 칸, html 놓을 것 */
const LOOK={};pc_.look=(n,o)=>{LOOK[n]={d:'head',cta:'line',...o}};
const MENU=[['today','오늘','today'],['train','훈련','train'],['gym','헬스','gym'],['race','대회 코스','race'],['meet','모임','gather'],['rec','기록','rec']];
const TABS=pc_.TABS={race:[['race','대회'],['course','코스'],['myrace','내 대회']],meet:[['gather','정모'],['talk','톡'],['feed','피드']],rec:[['rec','기록'],['badge','배지']]};
const OF={wear:'today',set:''};MENU.forEach(m=>OF[m[2]]=m[0]);for(const m in TABS)TABS[m].forEach(t=>OF[t[0]]=m);
const NAME={today:'오늘',wear:'날씨와 옷차림',set:'내 정보'};
const lk=n=>LOOK[n]||{d:'head',cta:'line',html:()=>`<h1 class="x_d x_so">${NAME[n]||(TABS[OF[n]]||[]).filter(t=>t[0]===n).map(t=>t[1])[0]||(MENU.find(m=>m[2]===n)||[])[1]||''}</h1>`};
const size=b=>({...b,k:b.vw<1000?'p':b.vw<1280?'l':b.vw<1400||b.vh<800?'s':b.vw>=1700&&b.vh>=940?'x':'w',low:b.vw>=1280&&(b.vw<1400||b.vh<800)});
// 주소를 바꾸는 일은 이 틀만. load가 엔진의 history 부르기를 막아 두어 원래의 함수를 직접 부른다
const HS=(k,...a)=>History.prototype[k].apply(history,a);
/* ── 주소와 뒤로: 화면마다 #이름, 하나를 연 페이지는 #이름/번호. 뒤로 가면 보던 자리로 */
let key='',pop=0;const kof=n=>{const o=LOOK[n],i=o&&o.id&&o.id(pc_.st[n]||{});return i==null||i===false?n:n+'/'+i};
const setId=h=>{const[n0,i]=h.split('/'),n=pc_.at(n0);if(i!=null&&LOOK[n]&&LOOK[n].put)LOOK[n].put(pc_.st[n]=pc_.st[n]||{},decodeURIComponent(i));return n};
const push=n=>{const k=kof(n);if(k===key)return;if(key&&!pop){HS('replaceState',{y:scrollY},'');HS('pushState',{y:0},'','#'+n)}key=k};
addEventListener('popstate',e=>{if(!root)return;const o9=LOOK[key];/* 한 화면 안에서 하나를 연 것(코스)은 뒤로 가면 그것만 닫는다(566) */if(o9&&o9.shut&&location.hash.slice(1).split('/')[0]===key&&o9.shut(pc_.st[key]||{}))return;const n=setId(location.hash.slice(1)||'today'),y=(e.state||{}).y||0;pop=1;try{pc_.show(n)}finally{pop=0}scrollTo(0,y);requestAnimationFrame(()=>scrollTo(0,y))});
/* ── 그리기 */
const frame=(n,z,was)=>{const o=lk(n);push(n);const m=o.m||OF[n]||'';
  root.className=[...root.classList].filter(c=>/^(dg|pk)$/.test(c)).join(' ')+' k_'+z.k+(z.big?' big':'')+(z.touch?' touch':'')+(z.low?' low':'')+(z.fold?' fold':'');
  Object.assign(root.dataset,{s:n,m,d:o.d,cta:z.fold?'fill':o.cta,ft:o.foot===0?0:1});D.body.classList.toggle('pc_m',z.k==='m');
  if(TABS[m]&&!o.notab){root.dataset.tb='';if(root.dataset.tm!==m){root.dataset.tm=m;q1('.x_tb').innerHTML=TABS[m].map(t=>`<button class="x_d" role="tab" data-do="go|${t[0]}">${t[1]}${t[0]==='talk'?'<b class="x_n"></b>':''}</button>`).join('')}qa('.x_tb button').forEach(b=>b.setAttribute('aria-selected',b.dataset.do==='go|'+(o.tab||n)))}else{delete root.dataset.tb;delete root.dataset.tm}
  const T=q1('.x_tool'),I=q1('.x_in'),k=kof(n)+(o.by?o.by(z):'');
  if(I.dataset.k!==k){T.innerHTML=o.tool?`<div data-pn="${o.tool}"></div>`:'';I.innerHTML=o.html?o.html(z,pc_.st[n]):'';I.dataset.k=k;I.className='x_in s_'+n;if(!pop&&was)scrollTo(0,0)}
  scr()};
const scr=()=>{if(!root)return;root.classList.toggle('sc',scrollY>40);const c=root.dataset.cta==='hide'&&q1('[data-cta]:not(#pc)',q1('.x_pg'));root.classList.toggle('ct',!!c&&c.getBoundingClientRect().bottom<q1('.x_top').offsetHeight)};addEventListener('scroll',scr,{passive:true});
// 어느 화면에서나 동네와 지금 날씨. 앞은 동네 바꾸기, 뒤는 날씨 화면
const wxc=()=>{let w='';try{if(!(pc_.wxOff&&pc_.wxOff())){const TD=pc_.F.today,q=TD.now(),n=q.rain.cm?'눈':q.rain.mm?'비':q.storm?'번개':q.dark?'밤':q.rain.pp>=30?'흐림':'맑음';w=`<button data-do="go|wear" aria-label="지금 ${n} ${q.t}도, 날씨 보기">${n==='밤'&&q.rain.pp<30?'<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><path d="M22.5 17.6A9.6 9.6 0 1 1 11.2 5a7.8 7.8 0 0 0 11.3 12.6z" fill="#ffbe2e"/></svg>':TD.icon(q.rain.cm?'n':q.rain.mm?'r':q.storm?'l':q.rain.pp>=30?'c':'s',28)}<b class="x_n">${q.t}°</b></button>`}}catch(e){}const p=api.place();return`<button class="x_lp" data-do="place" aria-label="${pc_.nameHere&&pc_.nameHere()?'현재 위치':'동네'} ${esc(p)}, 바꾸기">${ic(pc_.nameHere&&pc_.nameHere()?'locate':'pin',18)}<span class="x_1">${esc(p)}</span></button>${w}`};
let LZ=null;const chrome=(n,z)=>{LZ=z||LZ;z=LZ;const m=lk(n).m||OF[n];qa('.x_nv button').forEach(b=>b.dataset.m===m?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  const me=api.me(),f=q1('.x_fc'),out=!pc_.fn.login.on();f.classList.toggle('x_lo',out);f.dataset.do=out?'login':'go|prof';f.setAttribute('aria-label',out?'로그인':'프로필');f.innerHTML=out?'로그인':me.photo?`<img src="${esc(me.photo)}" alt="">`:me.n?esc(me.n.slice(0,1)):'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.6-4 3.700-6 7.500-6s6.900 2 7.500 6"/></svg>';
  q1('.x_lw').innerHTML=wxc();const b=q1('.x_ph0');b.innerHTML=z.fold?ic('play',20,1)+'시작':pc_.phone+'훈련을 휴대폰으로';b.classList.toggle('run',z.fold);const u=api.news().reduce((a,x)=>a+(x.u||0),0);q1('.x_bell').innerHTML=ic('bell',22)+(u?`<em>${u>99?'99+':u}</em>`:'');const tn=q1('.x_tb .x_n'),un=tn?pc_.fn.talk.unread():0;if(tn)tn.textContent=un||'';D.title=(D.querySelector('#pc h1')||{}).textContent?'로봄':'로봄'};
// 맨 아래 한 줄. 지도와 대화로 꽉 차는 화면은 look에 foot:0
const FOOT=[['문의하기','/support/'],['이용약관','/terms'],['개인정보 처리방침','/privacy'],['위치기반서비스 약관','/terms/location/'],['사진 출처','/places/photo-credits/'],['오픈소스','/licenses/']];
const init=r=>{root=r;history.scrollRestoration='manual';
 r.innerHTML=`<div class="x_bg" aria-hidden="true"></div><header class="x_top"><button class="x_lg x_d" data-do="go|today" aria-label="로봄, 첫 화면"><img src="img/pc257_logo.webp" alt="">로봄</button><div class="x_lw"></div><nav class="x_nv" aria-label="메뉴">${MENU.map((m,i)=>`<button data-do="go|${m[2]}" data-m="${m[0]}" aria-keyshortcuts="${i+1}">${m[1]}</button>`).join('')}</nav><div class="x_rt"><button class="x_ph0" data-do="send"></button><button class="x_ib" data-do="search" aria-label="검색">${ic('search',22)}</button><button class="x_ib x_bell" data-do="bell" aria-label="알림"></button><button class="x_ib x_st" data-do="go|set" aria-label="설정"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.24 5.12L10.49 2.32L13.51 2.32L13.76 5.12L15.62 5.89L17.78 4.08L19.92 6.22L18.11 8.38L18.88 10.24L21.68 10.49L21.68 13.51L18.88 13.76L18.11 15.62L19.92 17.78L17.78 19.92L15.62 18.11L13.76 18.88L13.51 21.68L10.49 21.68L10.24 18.88L8.38 18.11L6.22 19.92L4.08 17.78L5.89 15.62L5.12 13.76L2.32 13.51L2.32 10.49L5.12 10.24L5.89 8.38L4.08 6.22L6.22 4.08L8.38 5.89z"/><circle cx="12" cy="12" r="3.100"/></svg></button><button class="x_fc" data-do="go|prof" aria-label="프로필"></button></div></header><main class="x_pg"><div class="x_tl"><div class="x_tb" role="tablist"></div><div class="x_tool"></div></div><div class="x_in"></div><footer class="x_ft"><b class="x_d">로봄</b>${FOOT.map(f=>`<a href="https://robom.kr${f[1]}" target="_blank" rel="noopener">${f[0]}</a>`).join('')}</footer></main>`;
 const h=location.hash.slice(1);if(h.includes('/')){const n=setId(h);HS('replaceState',null,'','#'+n)}
 r.addEventListener('pc:show',e=>{const k=kof(e.detail.n);if(location.hash!=='#'+k)HS('replaceState',history.state,'','#'+k)})};
/* ── 글자와 숫자 */
const X=pc_.x={
 // 「1월 9일 토요일」, 「9시」, 「30,500원」. 숫자 뒤의 말을 작게: num('3월 6일')
 day:(k,w=1)=>api.md(k)+(w?' '+api.wn(k)+'요일':''),won:n=>(+n).toLocaleString('ko')+'원',num:t=>esc(t).replace(/(월|일|시|분|개|km|원|회|명|주|년)/g,'<small>$1</small>'),
 clock:t=>{if(!t)return'';const[h,m]=t.split(':').map(Number);return h+'시'+(m?' '+m+'분':'')},
 // 큰 이름: 한 줄에 안 들어가면 작은 글자로 두 줄. 두 줄의 높이는 늘 비워 둔다
 fit(e){if(!e)return;const f=()=>{e.classList.remove('lo');if(e.scrollWidth>e.clientWidth+1)e.classList.add('lo')};f();D.fonts&&D.fonts.status!=='loaded'&&D.fonts.ready.then(()=>e.isConnected&&f())},
 empty:(t,b='')=>`<div class="x_em"><b class="x_d">${t}</b>${b}</div>`,
 seg:(L,v,on)=>`<div class="x_sg" role="group">${L.map(([k,n])=>`<button data-do="${on}|${k}" aria-pressed="${k===v}">${n}</button>`).join('')}</div>`,
 zoom:()=>`<div class="x_mz" data-nomap><button class="x_mb o" data-do="x_me" aria-label="현재 위치">${ic('locate',22)}</button><div><button class="x_mb o" data-do="x_zm|1" aria-label="확대">${ic('plus',22)}</button><button class="x_mb o" data-do="x_zm|-1" aria-label="축소">${ic('minus',22)}</button></div></div>`,
 pin:(ids,o={})=>`<button class="x_dp ${o.on?'on':''}" data-do="${o.do||''}" aria-label="${esc(o.say||o.label)}"><b><span>${X.num(o.label)}</span>${o.on&&o.name?`<u>${esc(o.name)}</u>`:''}</b></button>`,
 // 네이버 지도를 휴대폰에서: QR 창
 phone:(url,title)=>{const S=pc_.F.send,g=S.svg(S.qr(url),280);pc_.win({id:'qr',w:400,title,body:()=>`<div style="display:grid;place-items:center;background:#fff;border-radius:24px;padding:16px">${g.svg}</div>`})}
};
X.re=()=>{LZ&&chrome(pc_.cur())};
const mapOf=ev=>{const e=(ev&&ev.target||D.activeElement).closest('.x_mp');return e&&e._m};
/* ── 메뉴에서 여는 창. 다른 사람이 자기 것을 만들면 그것이 이긴다 */
const O=pc_.on;Object.assign(O,{x_zm:(d,ev)=>{const m=mapOf(ev);m&&m.zoom(+d)},x_me:ev=>{const m=mapOf(ev),p=pc_.fn.mapPlaces.me();m&&p&&m.fly({x:p.x,y:p.y,z:Math.max(m.m.z,16)})},
 keys:()=>pc_.win({id:'keys',w:480,title:'글쇠',body:()=>pc_.KEYS.map(x=>`<div class="x_wr"><b>${x[1]}</b><small>${x[0]}</small></div>`).join('')}),
 place:()=>{let q='';const R=()=>api.places.find(q).map(x=>`<button class="x_wr" data-do="setplace|${x.i}"><b class="x_1">${esc(x.n)}</b><small class="x_1">${esc(x.s)}</small></button>`).join('')||(q?X.empty('검색 결과 없음'):'');
  pc_.win({id:'place',w:440,title:'동네',body:()=>`<input class="x_ip" data-find autofocus placeholder="동네 이름" aria-label="동네 검색" autocomplete="off">${pc_.canHere&&pc_.canHere()?`<div class="x_he"><button class="x_ob b" data-do="here">${ic('locate',20)}현재 위치</button><a href="${esc(pc_.hereTerms)}" target="_blank" rel="noopener">위치 약관</a></div>`:''}<div data-list class="x_rs" style="min-height:290px;padding-top:12px"></div>`,after:b=>{const i=q1('input',b),go=()=>{q1('.x_rs',b).innerHTML=R()};i.value=q;i.oninput=()=>{q=i.value;go()};go();api.places.load().then(go);pc_.enter(i,()=>{const t=q1('.x_rs button',b);t&&t.click()})}})},
 bell:()=>pc_.win({id:'bell',w:420,at:q1('.x_bell'),title:'알림',body:()=>`<div data-list>${api.news().map(x=>`<button class="x_wr" data-do="${x.open}"><span style="min-width:0;display:grid;gap:2px"><b class="x_1">${esc(x.t)}</b><span class="x_mu x_t6 x_1">${esc(String(x.s).replace(/^\[이모티콘\] /,''))}</span></span>${x.u?`<i class="x_now">${x.u>99?'99+':x.u}</i>`:''}</button>`).join('')||X.empty('새 알림 없음')}</div>`}),
 search:()=>{let q='';const R=()=>api.find(q).map(g=>`<h3 class="x_gh">${g.n}</h3>${g.L.map(x=>`<button class="x_wr" data-do="${x.open}"><b class="x_1">${esc(x.t)}</b><small class="x_1">${esc(x.s)}</small></button>`).join('')}`).join('')||(q?X.empty('검색 결과 없음'):'');
  pc_.win({id:'search',w:720,at:'up',body:()=>`<div style="padding-top:20px"><input class="x_ip" data-find autofocus placeholder="장소, 대회, 정모, 톡방" aria-label="검색" autocomplete="off"></div><div data-list class="x_rs" style="min-height:340px"></div>`,after:b=>{const i=q1('input',b),go=()=>{q1('.x_rs',b).innerHTML=R()};i.value=q;i.oninput=()=>{q=i.value;go()};go();api.crs&&api.crs.load&&api.crs.load().then(go);pc_.enter(i,()=>{const t=q1('.x_rs button',b);t&&t.click()})}})}});
O.login=O.login||(()=>pc_.win({id:'login',w:400,title:'로그인',body:()=>pc_.fn.login.ways().map(w=>`<button class="x_ob b" style="width:100%;margin-top:10px" data-do="x_in1|${w.k}">${w.n}</button>`).join('')}));O.x_in1=k=>pc_.fn.login.start(k).then(ok=>{if(ok){pc_.shut('login');pc_.relay()}});
O.send=O.send||(()=>{const S=pc_.F.send,f=S&&S.first();pc_.win({id:'send',w:460,title:'훈련을 휴대폰으로',body:()=>f?`<div style="display:grid;place-items:center;background:#fff;border-radius:24px;padding:16px">${S.make({pick:f}).svg}</div>`:X.empty('보낼 훈련 없음')})});
pc_.skin={root:'#pc',home:'today',screens:[...new Set([...MENU.map(m=>m[2]),'wear','set','prof',...Object.values(TABS).flat().map(t=>t[0])])],menu:MENU.map(m=>m[2]),size,off:z=>z.k==='m',frame,chrome,init,to:z=>z.k==='p'?16:24,
 pane:(h,b,f)=>h!=null||f!=null?(h!=null?`<div class="x_ph">${h}</div>`:'')+`<div class="x_pb" data-y tabindex="-1">${b||''}</div>`+(f!=null?`<div class="x_pf">${f}</div>`:''):b||'',
 win:o=>(o.title?`<div class="x_wh"><h2 class="x_d">${esc(o.title)}</h2><button class="x_ib" data-do="shut" aria-label="닫기">${ic('x',24)}</button></div>`:'')+`<div class="x_wy" data-wy>${o.html}</div>`+(o.fhtml?`<div class="x_wf">${o.fhtml}</div>`:'')};
})();
