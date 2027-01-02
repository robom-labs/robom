// PC와 태블릿의 기능 한 벌. 모양은 하나도 없다: 메뉴도 자리도 색도 모른다. 디자인은 pc_.skin으로 붙는다(pc241_약속.md 3절)
(()=>{
const pc_=window.pc_,api=pc_.api,ic=api.ic,esc=api.esc,D=document,Q=new URLSearchParams(location.search);
let root=D.body;const q1=(s,r=root)=>r.querySelector(s),qa=(s,r=root)=>[...r.querySelectorAll(s)];
Object.assign(pc_,{st:{},on:{},hv:{},drag:{},S:{},win_:[],hold:null,skin:null});
/* ── 디자인이 주는 것. 안 주면 이것을 쓴다 */
const SK={root:'#pc',home:'today',menu:[],
 size:z=>z,                       // 창 크기에 디자인의 폭 이름을 더함
 off:()=>false,                   // true면 PC를 끈다(좁은 창)
 frame(){},                       // (화면, z, 앞 화면) 그 화면의 틀을 놓는다. 칸은 data-pn="화면.칸"
 chrome(){},                      // (화면, z) 메뉴, 동네, 얼굴처럼 늘 있는 것
 pane:(h,b,f)=>(h?`<div data-ph>${h}</div>`:'')+(b!=null?`<div data-y tabindex="-1">${b}</div>`:'')+(f?`<div data-pf>${f}</div>`:''),
 win:o=>(o.title?`<header><h2>${esc(o.title)}</h2><button data-do="shut" aria-label="닫기">${ic('x',22)}</button></header>`:'')+`<div data-wy>${o.html}</div>`+(o.fhtml?`<footer>${o.fhtml}</footer>`:''),
 say:(t,un)=>`<span>${esc(t)}</span>${un?'<button data-do="undo">실행 취소</button>':''}`,
 tip:(n,t)=>`<b>${esc(n)}</b>${String(t).split('\n').map(q=>`<span>${esc(q)}</span>`).join('')}`,
 to:z=>12};                       // 창을 버튼 옆에 띄울 때 화면 끝에서 띄우는 칸
let sk=SK;
/* ── 창 크기와 기기 */
const coarse=()=>matchMedia('(pointer:coarse)').matches,fold=false;
const Z=()=>sk.size({vw:innerWidth,vh:innerHeight,big:api.big(),th:api.th(),touch:coarse(),fold});
let z=null,cur='';pc_.z=()=>z;pc_.cur=()=>cur;pc_.phone='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.500 3h9a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2"/></svg>';
/* ── 색: 휴대폰 화면의 이름과 값을 그대로 옮겨 온다. pc_.own에 맞는 이름은 디자인의 것이라 안 덮는다 */
pc_.own=/^--(x_|pc|t[1-7]$|gap$|pad2?$|g$|s$|r2?$|un$|onun$|run$|onrun$|sel$|onsel$)/;let VN=null,tk='';const tst=D.createElement('style');
const names=()=>{const N=new Set,w=R=>{for(const r of R){if(r.style)for(const n of r.style)if(n[0]==='-'&&n[1]==='-')N.add(n);if(r.cssRules&&r.cssRules.length)w(r.cssRules)}};for(const h of D.styleSheets)try{w(h.cssRules)}catch(e){}return[...N]};
const tone=()=>{const k=api.th();root.dataset.th=k;if(k===tk)return;tk=k;VN=VN||names();const c=getComputedStyle(D.getElementById('app'));tst.textContent='[data-pcroot]{'+VN.filter(n=>!pc_.own.test(n)).map(n=>{const v=c.getPropertyValue(n).trim();return v?n+':'+v:''}).filter(Boolean).join(';')+'}'};
pc_.tone=()=>{tk='';tone()};
/* ── 등록과 그리기. 칸이 화면 어디에 있든 data-pn만 있으면 그린다(다른 화면의 칸을 첫 화면에 놓아도 됨) */
pc_.reg=(n,o)=>{pc_.S[n]=o;const s=pc_.st[n]=pc_.st[n]||{};o.init&&o.init(s);if(window.pc_ready){live.delete(n);if(n===cur)show(n);else{wake_();pc_.draw(n)}}};
const at=x=>qa(`[data-pn="${CSS.escape(x)}"]`);
const fkey=e=>{const a=D.activeElement;if(!a||!e.contains(a))return null;return a.id?'#'+CSS.escape(a.id):a.dataset.do?`[data-do="${CSS.escape(a.dataset.do)}"]`:a.dataset.grab?`[data-grab="${CSS.escape(a.dataset.grab)}"]`:''};
const refocus=(e,f)=>{if(f==null)return;const t=f&&q1(f,e)||q1('[data-y]',e);t&&t.focus({preventScroll:true})};
const paint=e=>{const[n,p]=e.dataset.pn.split('.'),o=pc_.S[n],P=o&&o.panes&&o.panes[p];if(!P)return;const s=pc_.st[n]=pc_.st[n]||{},Y=qa('[data-y]',e).map(b=>[b.scrollTop,b.scrollLeft]),f=fkey(e),r=k=>{if(!P[k])return null;try{return P[k](s,z,e)||''}catch(x){reportError(x);return''}}; // 한 칸이 틀려도 나머지는 선다
  e.innerHTML=sk.pane(r('head'),r('body'),r('foot'),e.dataset.pn);qa('[data-y]',e).forEach((b,i)=>{if(Y[i]){b.scrollTop=Y[i][0];b.scrollLeft=Y[i][1]}});e.dataset.ok=1;P.after&&P.after(e,s,z);refocus(e,f);if(pc_.hold)mark()};
pc_.draw=(...a)=>{for(const x of a)x.includes('.')?at(x).forEach(paint):qa(`[data-pn^="${x}."]`).forEach(paint)};
pc_.mount=(e=root)=>{wake_();qa('[data-pn]:not([data-ok])',e).forEach(paint);if(e.matches('[data-pn]:not([data-ok])'))paint(e)}; // 새로 놓은 칸만
pc_.part=(x,s,h)=>{let r=null;at(x).forEach(e=>{const t=q1(s,e);if(t){t.innerHTML=h;r=t}});return r};
// 칸의 폭과 높이. 디자인이 정해 주지 않으면 화면에 놓인 칸을 재서 준다: names 칸 이름, c 폭, h 높이, n 줄 수, row 하루 줄, mr 월간 줄, hd 한 주 머리
const meas=n=>{const E=qa(`[data-pn^="${n}."]`),h=E.map(e=>e.clientHeight),H=Math.max(...h,0);return{names:E.map(e=>e.dataset.pn.split('.')[1]),c:E.map(e=>e.clientWidth),r:[H],h,H,W:E.reduce((t,e)=>t+e.clientWidth,0),n:2,hd:140,row:Math.max(46,Math.min(80,Math.floor((H-180)/7))),mr:Math.max(48,Math.floor((H-120)/6))}};
pc_.lay=n=>{const o=sk.lay&&sk.lay(n,z);return o||meas(n)};
pc_.has=(p,n=cur)=>!!at(n+'.'+p).length;
pc_.size=(p,n=cur)=>{const e=at(n+'.'+p)[0];return e?{w:e.clientWidth,h:e.clientHeight}:null};
/* ── 화면 바꾸기 */
// 지금 화면에 칸이 하나라도 있는 화면은 모두 살아 있는 것: 새로 생기면 enter, 다 없어지면 leave(시계, 3D, 지도 멈춤)
const live=new Set,wake_=again=>{const N=new Set(qa('[data-pn]').map(e=>e.dataset.pn.split('.')[0]));N.add(cur);for(const n of[...live])if(!N.has(n)||again===n){live.delete(n);const o=pc_.S[n];o&&o.leave&&o.leave(pc_.st[n])}for(const n of N)if(!live.has(n)){live.add(n);const o=pc_.S[n],s=pc_.st[n]=pc_.st[n]||{};o&&o.enter&&o.enter(s,z)}};
/* 옛 주소와 휴대폰 주소로 온 사람도 같은 자리로 */
pc_.at=h=>({meet:'gather',me:'rec',find:'race',board:'talk'})[h]||h;
const show=pc_.show=n=>{if(!pc_.S[n]&&!(sk.screens||[]).includes(n))n=sk.home;const was=cur;if(was&&was!==n){shutAll();unpick();if(sayE&&Date.now()-sayAt>500)sayE.classList.remove('on')}
  cur=n;z=Z();tone();pc_.st[n]=pc_.st[n]||{};sk.frame(n,z,was);wake_(n);qa('[data-pn]').forEach(paint);sk.chrome(n,z);if(location.hash!=='#'+n)history.replaceState(null,'','#'+n);root.dispatchEvent(new CustomEvent('pc:show',{detail:{n,was}}))};
const relay=pc_.relay=()=>{const n=Z();if(sk.off(n)){z=n;return}z=n;tone();sk.frame(cur,z,cur);sk.chrome(cur,z);const o=pc_.S[cur];wake_();pc_.mount();o&&o.resize?o.resize(pc_.st[cur],z):pc_.draw(cur);pc_.win_.forEach(wide)};
/* ── 창 */
const wide=w=>{q1('[data-wb]',w.e).style.width=Math.min(w.w||480,innerWidth-32)+'px'};
pc_.win=o=>{const id=o.id;if(pc_.win_.some(w=>w.id===id))pc_.shut(id);const a=o.at||'mid',by=D.activeElement!==D.body?D.activeElement:null,e=D.createElement('div');e.className=typeof a==='string'?a:'by';e.dataset.win=id;e.innerHTML=`<div data-dim></div><section data-wb role="dialog" aria-modal="true" ${o.title?`aria-label="${esc(o.title)}"`:''} tabindex="-1"></section>`;root.append(e);const w={...o,e,by};pc_.win_.push(w);wide(w);winDraw(w);
  if(typeof a!=='string'){const r=a.getBoundingClientRect(),b=q1('[data-wb]',e),W=b.offsetWidth,H=b.offsetHeight,g=sk.to(z);let x=Math.min(r.right-W,innerWidth-W-g),y=r.bottom+8;if(x<g)x=Math.min(r.left,innerWidth-W-g);if(y+H>innerHeight-g)y=Math.max(g,r.top-H-8);b.style.left=Math.max(g,x)+'px';b.style.top=y+'px'}
  (q1('[autofocus]',e)||q1('[data-wb]',e)).focus({preventScroll:true});return w};
const winDraw=w=>{const b=q1('[data-wb]',w.e),c=q1('[data-wy]',b),y=c?c.scrollTop:0,f=fkey(b),s=pc_.st[cur];b.innerHTML=sk.win({...w,html:w.body?w.body(s,z)||'':'',fhtml:w.foot?w.foot(s,z)||'':''});const d=q1('[data-wy]',b);if(d)d.scrollTop=y;w.after&&w.after(b,s,z);if(f){const t=q1(f,b);t&&t.focus({preventScroll:true})}};
pc_.redraw=id=>{const w=pc_.win_.find(w=>w.id===id);w&&winDraw(w)};
pc_.shut=id=>{const i=id?pc_.win_.findIndex(w=>w.id===id):pc_.win_.length-1;if(i<0)return;const w=pc_.win_.splice(i,1)[0];w.e.remove();w.close&&w.close();if(w.by&&w.by.isConnected)w.by.focus({preventScroll:true})};
const shutAll=()=>{while(pc_.win_.length)pc_.shut()};
/* ── 알림과 실행 취소 */
let sT,sayE=null,sayAt=0;const UN=[];pc_.say=(t,un)=>{sayAt=Date.now();if(!sayE){sayE=D.createElement('div');sayE.dataset.say='';sayE.setAttribute('role','status');root.append(sayE);sayE.offsetWidth}clearTimeout(sT);sayE.innerHTML=sk.say(t,un);sayE.classList.add('on');sT=setTimeout(()=>sayE.classList.remove('on'),un?7000:3000)};
// 일을 하고 알린다. t는 글, 또는 일이 끝난 뒤에 부르는 함수(그 일이 준 값을 받음). f가 false를 주면 없던 일
pc_.act=(t,f,P=[])=>{const x=api.tx(f);if(!x){const w=api.said();if(w)pc_.say(w);return false}const n=Object.keys(x.d).length;if(n){UN.push({x,P});if(UN.length>50)UN.shift()}pc_.draw(...P);const w=typeof t==='function'?t(x.r):t;if(w)pc_.say(w,n>0);return true};
pc_.undo=()=>{const u=UN.pop();if(!u)return false;const t=api.th(),b=api.big();api.undo(u.x);if(api.th()!==t||api.big()!==b){api.setTh(api.th());relay()}pc_.draw(...new Set([...u.P,cur]));sk.chrome(cur,z);pc_.say('되돌렸어요');return true};
/* ── 누르기 */
const run=(v,ev)=>{const a=v.split('|'),f=pc_.on[a.shift()];if(f)f(...a,ev)};
Object.assign(pc_.on,{go:n=>show(n),shut:()=>pc_.shut(),undo:()=>pc_.undo(),
 th:k=>{pc_.act({poster:'포스터',neon:'네온',track:'트랙',band:'색 띠'}[k]+' 테마로 변경했어요',()=>api.setTh(k));relay()},big:v=>{api.setBig(+v);relay()},
 // 검색과 알림에서 하나를 열기: 화면을 바꾸고 그 화면이 등록한 open에 넘긴다
 open:(n,i)=>{shutAll();show(n);const o=pc_.S[n];o&&o.open&&o.open(i,pc_.st[n])},
 setplace:v=>{const p=api.places.g(v);if(p)pc_.act(p.n+' 변경했어요',()=>api.places.set(p),Object.keys(pc_.S))&&(pc_.shut(),sk.chrome(cur,z))}});
let nok=0;
const click=e=>{if(nok){nok=0;e.preventDefault();e.stopPropagation();return}
 if(pc_.hold){const t=e.target.closest('[data-drop]');if(t&&t.classList.contains('dz')){e.preventDefault();e.stopPropagation();const h=pc_.hold,to=t.dataset.drop.split('|');unpick();pc_.drag[h[0]].do(h,to);return}if(t&&!e.target.closest('[data-pass]')){e.stopPropagation();return}}
 if(e.target.hasAttribute('data-dim')){pc_.shut();return}
 const b=e.target.closest('[data-do]');if(b&&!b.disabled&&b.getAttribute('aria-disabled')!=='true')run(b.dataset.do,e)};
/* ── 올려놓기, 뜻 보기 */
let hv=null,mT,mE=null,tE;const hvEnd=()=>{if(hv){const f=pc_.hv[hv.dataset.hv.split('|')[0]];hv=null;f&&f(null)}};
const tip=m=>{tE&&tE.remove();tE=null;if(!m)return;const t=api.mean(m.dataset.mean);if(!t)return;tE=D.createElement('div');tE.dataset.tip='';tE.innerHTML=sk.tip(m.dataset.mean,t);root.append(tE);const r=m.getBoundingClientRect(),y=r.bottom+8;tE.style.left=Math.min(innerWidth-252,Math.max(12,r.left))+'px';tE.style.top=(y+tE.offsetHeight>innerHeight-8?r.top-tE.offsetHeight-8:y)+'px'};
const over=e=>{if(e.pointerType==='touch')return;const h=e.target.closest('[data-hv]');if(h!==hv){hvEnd();if(h){hv=h;const a=h.dataset.hv.split('|'),f=pc_.hv[a.shift()];f&&f(...a,h)}}const m=e.target.closest('[data-mean]');if(m!==mE){clearTimeout(mT);tip();mE=m;if(m)mT=setTimeout(()=>tip(m),500)}};
/* ── 끌기(마우스는 바로, 손가락은 0.3초 누른 뒤)와 집고 놓기 */
let g=null;const canDo=(h,t)=>{const d=pc_.drag[h[0]];return d&&(d.can?d.can(h,t.dataset.drop.split('|'))||'':' ')};
const clean=()=>qa('.dz,.ov').forEach(e=>{e.classList.remove('dz','ov');delete e.dataset.w});
const mark=()=>{const h=pc_.hold||g&&g.on&&g.h;qa('[data-drop]').forEach(t=>{const w=h?canDo(h,t):'';t.classList.toggle('dz',!!w);if(w)t.dataset.w=w;else delete t.dataset.w})};
const unpick=pc_.unpick=()=>{pc_.hold=null;root.classList.remove('pk');qa('.held').forEach(e=>e.classList.remove('held'));clean()};
pc_.pick=v=>{const h=v.split('|');if(pc_.hold&&pc_.hold.join('|')===v){unpick();return}unpick();pc_.hold=h;root.classList.add('pk');qa(`[data-grab="${CSS.escape(v)}"],[data-pick="${CSS.escape(v)}"]`).forEach(e=>e.classList.add('held'));mark()};
const gStart=()=>{g.on=1;const s=g.el.closest('[data-item]')||g.el.closest('[data-drop]')||g.el,r=s.getBoundingClientRect();g.src=s;g.dx=g.x-r.left;g.dy=g.y-r.top;const c=g.gh=s.cloneNode(true);c.removeAttribute('data-drop');qa('[id]',c).forEach(e=>e.removeAttribute('id'));c.classList.add('pc_gh');c.style.width=r.width+'px';c.style.height=r.height+'px';(s.closest('[data-pn]')||root).append(c);s.classList.add('from');root.classList.add('dg');mark();gMove(g.x,g.y)};
const gMove=(x,y)=>{g.x=x;g.y=y;g.gh.style.transform='none';const o=g.gh.getBoundingClientRect();g.gh.style.transform=`translate(${x-g.dx-o.left}px,${y-g.dy-o.top}px)`;const e=D.elementFromPoint(x,y),t=e&&e.closest('[data-drop].dz');if(t!==g.t){g.t&&g.t.classList.remove('ov');g.t=t||null;t&&t.classList.add('ov')}
 const b=e&&e.closest('[data-y],[data-wy]');clearInterval(g.sc);if(b&&b.scrollHeight>b.clientHeight){const r=b.getBoundingClientRect(),v=y<r.top+40?-10:y>r.bottom-40?10:0;if(v)g.sc=setInterval(()=>b.scrollTop+=v,16)}};
const gEnd=ok=>{if(!g)return;clearTimeout(g.w);clearInterval(g.sc);const o=g;g=null;if(o.on){o.gh.remove();o.src.classList.remove('from');root.classList.remove('dg');nok=1;setTimeout(()=>nok=0,0);clean();if(ok&&o.t)pc_.drag[o.h[0]].do(o.h,o.t.dataset.drop.split('|'))}};
const down=e=>{if(e.button||pc_.hold)return;const el=e.target.closest('[data-grab]');if(!el)return;g={el,h:el.dataset.grab.split('|'),x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,id:e.pointerId,tc:e.pointerType==='touch'};if(g.tc)g.w=setTimeout(()=>{if(g&&!g.on)gStart()},300);else if(el.hasAttribute('data-handle'))e.preventDefault()};
const move=e=>{if(!g||e.pointerId!==g.id)return;if(!g.on){const d=Math.hypot(e.clientX-g.x0,e.clientY-g.y0);if(g.tc){if(d>8){clearTimeout(g.w);g=null}return}if(d<5)return;gStart()}gMove(e.clientX,e.clientY)};
/* ── 글쇠 */
const typing=e=>{const t=e.target;return t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&!/^(range|checkbox|radio|button)$/.test(t.type)};
pc_.enter=(i,f)=>i.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&!e.shiftKey){e.preventDefault();f(i.value,e)}});
pc_.KEYS=[['1 ~ 6','메뉴'],['/','검색'],['↑ ↓','옮겨 다니기'],['Enter','열기'],['Esc','닫기'],['⌘Z, Ctrl+Z','실행 취소'],['Alt+↑ ↓','훈련 하루 옮기기'],['Alt+Shift+↑ ↓','훈련 한 주 옮기기']];
const key=e=>{if(!z||sk.off(z))return;const W=pc_.win_.at(-1),kk=(pc_.S[cur]||{}).keys||{};
 if(e.key==='Escape'){if(e.isComposing)return;e.stopImmediatePropagation();if(g)gEnd(0);else if(pc_.hold)unpick();else if(W)pc_.shut();else if(typing(e))e.target.blur();else kk.Escape&&kk.Escape(e);return}
 if(W&&e.key==='Tab'){const F=qa('button:not([disabled]),input,textarea,select,a[href],[tabindex="0"]',W.e).filter(x=>x.offsetParent);if(F.length){const i=F.indexOf(D.activeElement),n=e.shiftKey?i<=0?F.length-1:-1:i===F.length-1||i<0?0:-1;if(n>=0){e.preventDefault();F[n].focus()}}return}
 if(typing(e)&&!(/^Arrow(Up|Down)$/.test(e.key)&&e.target.hasAttribute('data-find')))return;
 if((e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='z'){e.preventDefault();pc_.undo();return}
 if(e.metaKey||e.ctrlKey||!keysOn())return;
 if(e.altKey){const k='Alt+'+(e.shiftKey?'Shift+':'')+e.key;if(!W&&kk[k]){e.preventDefault();kk[k](e)}return}
 if(/^Arrow(Up|Down)$/.test(e.key)){const S0=W?W.e:root,A=D.activeElement,li=A&&A.closest('[data-list]')||q1('[data-list]',S0);if(li&&(!A||A.type!=='range')){const R=qa('.pc_row,[data-row]',li).filter(x=>x.offsetParent);if(R.length){const i=R.findIndex(x=>x===A||x.contains(A)),j=i<0?Math.max(0,R.findIndex(x=>x.matches('.on,[aria-selected=true]'))):Math.max(0,Math.min(R.length-1,i+(e.key==='ArrowDown'?1:-1))),t=R[j].matches('button,a,[tabindex]')?R[j]:q1('button,a',R[j]);if(t){e.preventDefault();t.focus({preventScroll:true});t.scrollIntoView({block:'nearest'})}return}}}
 if(W)return;if(kk[e.key]){e.preventDefault();kk[e.key](e);return}
 if(/^[1-9]$/.test(e.key)&&sk.menu[e.key-1]){show(sk.menu[e.key-1]);return}if(e.key==='/'&&pc_.on.search){e.preventDefault();pc_.on.search()}else if(e.key==='?'&&pc_.on.keys)pc_.on.keys()};
const keysOn=()=>{try{return pc_.keep('keys')!==0}catch(e){return true}};pc_.keysOn=v=>{if(v==null)return keysOn();try{pc_.keep('keys',v?1:0)}catch(e){}};
/* ── 켜기: 디자인을 붙인다 */
pc_.boot=o=>{if(root.dataset.pcroot!=null)return;sk={...SK,...(o||pc_.skin||{})};pc_.skin=sk;root=typeof sk.root==='string'?D.querySelector(sk.root):sk.root;root.dataset.pcroot='';D.head.append(tst);
 root.addEventListener('click',click,true);root.addEventListener('pointerover',over);root.addEventListener('pointerleave',()=>{hvEnd();clearTimeout(mT);tip();mE=null});root.addEventListener('pointerdown',down);root.addEventListener('touchmove',e=>{if(g&&g.on)e.preventDefault()},{passive:false});root.addEventListener('dragstart',e=>e.preventDefault());
 addEventListener('pointermove',move);addEventListener('pointerup',()=>gEnd(1));addEventListener('pointercancel',()=>gEnd(0));addEventListener('keydown',key,true);
 let rT;addEventListener('resize',()=>{cancelAnimationFrame(rT);rT=requestAnimationFrame(relay)});addEventListener('hashchange',()=>{const n=pc_.at(location.hash.slice(1));if(n&&n!==cur&&(pc_.S[n]||(sk.screens||[]).includes(n)))show(n)});
 api.wake();sk.init&&sk.init(root);show(pc_.at(location.hash.slice(1))||sk.home);window.pc_ready=true};
})();
