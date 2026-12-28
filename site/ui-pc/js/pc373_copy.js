/* 여러 날 고르기, 통째로 옮기기, 복사와 붙여넣기(372~374)
   훈련 글자를 끌면 옮기기, 칸의 빈 곳을 끌면 여러 날 고르기. 고르는 중에는 누를 때마다 더하고 뺀다. 고른 것 하나를 끌면 모두 같이 간다 */
(()=>{
const P=pc_,D=document,TR=P.F.train,A=P.api,S=()=>P.st.train,CELL='#pc :is(.tn_wk .tn_d,.tn_c)[data-drop^="day|"]',ROW='#pc .tn_x li[data-day]';
let CL=null,SRC=[],AN='',NEW=0,AT='',MODE=0,BAR=null,skip=0;const SEL=new Set;
const here=()=>{const w=P.win_.at(-1);return P.cur()==='train'&&S()&&(!w||w.id==='tn_fx')},dk=e=>e.dataset.day||e.dataset.drop.split('|')[1],root=()=>D.querySelector('#pc');
const multi=()=>MODE&&SEL.size>0||SEL.size>1,live=()=>{if(SEL.size&&AT!==S().k)drop()},drop=()=>{SEL.clear();AN='';MODE=0};
const all=()=>live()||multi()?[...SEL].sort():[S().k],L_=()=>[...SEL].sort();
/* ── 그리기 */
const paint=()=>{const on=P.cur()==='train'&&S();if(on){live();const m=multi();D.querySelectorAll(CELL+','+ROW).forEach(e=>{const k=dk(e),s=m&&SEL.has(k);e.classList.toggle('tn_ms',s);e.classList.toggle('tn_cy',!!CL&&SRC.includes(k));e.setAttribute('aria-selected',s);
  if(e.tagName!=='LI'){if(s&&NM7.has(k)&&TR.movable(k,{})){if(!('g0'in e.dataset))e.dataset.g0=e.dataset.grab||'';e.dataset.grab='day|'+k;e.dataset.n=SEL.size+'일'}else if('g0'in e.dataset){e.dataset.g0?e.dataset.grab=e.dataset.g0:delete e.dataset.grab;delete e.dataset.g0;delete e.dataset.n}}});root().classList.toggle('tn_sel',!!MODE||m)}bar(on)};
const bar=on=>{const n=SEL.size,m=multi(),show=on&&!P.win_.length&&(MODE||m||CL&&NEW&&!P.hold);root().classList.toggle('tn_bo',!!show);if(!show){if(BAR)BAR.hidden=true;return}if(!BAR){BAR=D.createElement('div');BAR.className='tn_bar';BAR.setAttribute('role','toolbar');BAR.setAttribute('aria-label','고른 훈련');root().append(BAR)}BAR.hidden=false;
 const has=m&&L_().some(k=>NM7.has(k)),b=(d,t,ok,c='')=>`<button class="x_ob ${c}" data-do="tn_b|${d}" ${ok?'':'disabled'}>${t}</button>`;
 BAR.innerHTML=`<b>${m?n+'일 고름':MODE?'날짜 고르기':CL.length+'일 복사함'}</b>${MODE||m?b('mv','옮기기',has)+b('cp','복사',has)+(CL?b('ps','붙여넣기',m&&n===1||m):'')+b('rm','삭제',has):b('ps','붙여넣기',TR.pasteTo(CL,S().k).length>0&&!SRC.includes(S().k))}${b('no','취소',1)}`};
for(const n of ['draw','redraw','relay','unpick','pick','win','shut','show']){const f=P[n];if(f)P[n]=(...a)=>{const r=f(...a);paint();return r}}
const redo=()=>{P.draw('train.hero');paint()};
/* ── 하는 일 */
const run=p=>{const r=P.act(p.say,p.run,['train.hero','train.week','train.month']);P.win_.filter(w=>/^tn_/.test(w.id)).forEach(w=>P.redraw(w.id));return r};
const copy=cut=>{const K=all(),C=TR.clip(K);if(!C.length){P.say('복사할 훈련이 없어요');return}CL=C;SRC=K.slice();NEW=1;const n=C.length;drop();if(cut){const p=TR.wipe(K);SRC=[];if(p)run(p);P.say(n>1?n+'일 잘라냈어요':'훈련을 잘라냈어요',1)}else P.say(n>1?n+'일 복사했어요':`${TR.where(K[0])} 훈련을 복사했어요`);redo()};
const paste=()=>{if(!CL)return;const k=all()[0],p=TR.paste(CL,k);if(!p){P.say('여기에는 붙여넣을 수 없어요');return}run(p);SRC=[];NEW=0;drop();S().k=k;P.draw('train')};
const wipe=()=>{const p=TR.wipe(all());if(p){run(p);drop();redo()}};
const PST=k=>!!CL&&!SRC.includes(k)&&(!!NEW||!TR.day(k).L.length);
P.cp={on:PST,ok:k=>PST(k)?TR.pasteTo(CL,k).length>0:TR.clip([k]).length>0};
/* 고른 것 하나를 끌면 모두 같은 만큼 */
{const d0=P.drag.day,grp=a=>multi()&&SEL.has(a),gap=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
P.drag.day={can:(a,b)=>b[0]!=='day'?'':grp(a[1])?TR.canMoveMany(L_().filter(k=>NM7.has(k)),gap(a[1],b[1]))?'이동':'':TR.canDrop(a,b),
 do:(a,b)=>{if(!grp(a[1]))return d0.do(a,b);const K=L_().filter(k=>NM7.has(k)),n=gap(a[1],b[1]),p=TR.moveMany(K,n);if(p&&run(p)){const z=K.map(k=>A.d(k,n));SEL.clear();z.forEach(k=>SEL.add(k));S().u='';AT=S().k;AN='';P.draw('train')}}}}
Object.assign(P.on,{tn_cc:()=>P.cp.on(S().k)?paste():copy(),tn_sl:()=>{if(MODE||multi())drop();else{SEL.clear();MODE=1;AT=S().k}redo()},
 tn_b:v=>{if(v==='cp')copy();else if(v==='ps')paste();else if(v==='rm')wipe();else if(v==='mv'){const k=L_().find(q=>NM7.has(q));if(k)P.pick('day|'+k)}else{drop();CL=null;SRC=[];P.unpick();redo()}}});
/* ── 누르기 */
const tog=k=>{live();AT=S().k;SEL.has(k)?SEL.delete(k):SEL.add(k);AN=k;if(!SEL.size&&!MODE)drop();paint()};
const span=(a,b)=>{const[x,y]=a<b?[a,b]:[b,a];SEL.clear();AT=S().k;for(let q=x,n=0;q<=y&&n<62;q=A.d(q,1),n++)SEL.add(q);paint()};
addEventListener('click',e=>{if(skip){skip=0;if(e.target.closest&&e.target.closest('#pc')){e.preventDefault();e.stopImmediatePropagation()}return}if(!here()||P.hold)return;const c=e.target.closest&&e.target.closest(CELL+','+ROW+' .tn_xd');if(!c)return;const k=dk(c.closest('[data-day]')||c);
 const stop=()=>{e.preventDefault();e.stopImmediatePropagation()};
 if(e.ctrlKey||e.metaKey){stop();live();if(!SEL.size&&S().k!==k)SEL.add(S().k);tog(k)}
 else if(e.shiftKey){stop();const a=AN||S().k;span(a,k);AN=a}
 else if(MODE||multi()){stop();tog(k)}},true);
/* ── 빈 곳을 끌어 쭉 고르기. 화면 끝에 가까우면 저절로 내려간다 */
let g=null,sc=0;const at=(x,y)=>{const e=D.elementFromPoint(x,y),c=e&&e.closest(CELL);return c?dk(c):''},roll=y=>{clearInterval(sc);const v=y>innerHeight-56?12:y<70?-12:0;if(v)sc=setInterval(()=>{scrollBy(0,v);if(g&&g.on){const k=at(g.x,g.y);if(k&&k!==g.b)span(g.a,g.b=k)}},16)};
addEventListener('pointerdown',e=>{g=null;skip=0;if(e.button||e.pointerType==='touch'||!here()||P.win_.length||P.hold||e.ctrlKey||e.metaKey||e.shiftKey)return;const c=e.target.closest&&e.target.closest(CELL);if(!c||e.target.closest('[data-grab]'))return;g={a:dk(c),b:'',x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{const dg=root()&&root().classList.contains('dg');if(g){g.x=e.clientX;g.y=e.clientY;if(!g.on&&Math.hypot(g.x-g.x0,g.y-g.y0)>6){const k=at(g.x,g.y);if(k&&k!==g.a){g.on=1;P.unpick()}}if(g.on){e.preventDefault();const k=at(g.x,g.y);if(k&&k!==g.b)span(g.a,g.b=k);roll(g.y)}return}
 if(dg){roll(e.clientY);if(multi()){const o=D.querySelector(CELL+'.ov'),f=D.querySelector('#pc .from[data-drop]'),T=new Set;if(o&&f){const n=Math.round((Date.parse(dk(o))-Date.parse(dk(f)))/864e5);L_().forEach(k=>NM7.has(k)&&T.add(A.d(k,n)))}D.querySelectorAll(CELL).forEach(c=>c.classList.toggle('tn_to',T.has(dk(c))))}}});
const up=()=>{clearInterval(sc);D.querySelectorAll('.tn_to').forEach(c=>c.classList.remove('tn_to'));if(g&&g.on){skip=1;setTimeout(()=>skip=0,60);AN=g.a}g=null};addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
/* ── 글쇠 */
addEventListener('keydown',e=>{if(!here()||e.isComposing||P.keysOn&&P.keysOn()===false)return;const t=e.target;if(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;
 const m=(e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey,c=e.code;
 if(m&&(c==='KeyC'||c==='KeyX')){if(String(getSelection()))return;e.preventDefault();copy(c==='KeyX')}
 else if(m&&c==='KeyV'){if(CL){e.preventDefault();paste()}}
 else if(!e.ctrlKey&&!e.metaKey&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();wipe()}
 else if(e.key==='Escape'&&!P.hold&&!root().classList.contains('dg')&&(MODE||multi()||CL)&&!P.win_.length){e.preventDefault();e.stopImmediatePropagation();drop();CL=null;SRC=[];redo()}},true);
P.sel={n:()=>SEL.size,on:()=>!!MODE||multi()};
P.KEYS.push(['Ctrl+C, Ctrl+V','훈련 복사, 붙여넣기'],['Ctrl+X, Delete','훈련 잘라내기, 삭제'],['Ctrl 또는 Shift 누르고 클릭','여러 날 고르기'],['빈 칸에서 끌기','여러 날 고르기']);
})();
