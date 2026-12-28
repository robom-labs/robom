/* 훈련 복사와 붙여넣기(372, 373). Ctrl(맥은 ⌘)+C, X, V, Delete. Ctrl을 누르고 하나씩, Shift를 누르고 쭉 여러 날을 고른다 */
(()=>{
const P=pc_,D=document,TR=P.F.train,A=P.api,S=()=>P.st.train;
let CL=null,SRC=[],AN='',NEW=0,AT='';const SEL=new Set;
const here=()=>{const w=P.win_.at(-1);return P.cur()==='train'&&S()&&(!w||w.id==='tn_fx')};
const cells=()=>D.querySelectorAll('#pc :is(.tn_d,.tn_c)[data-drop^="day|"],#pc .tn_x li[data-day]'),dk=e=>e.dataset.day||e.dataset.drop.split('|')[1];
const paint=()=>{if(P.cur()!=='train'||!S())return;live();cells().forEach(e=>{const k=dk(e);e.classList.toggle('tn_ms',SEL.size>1&&SEL.has(k));e.classList.toggle('tn_cy',!!CL&&SRC.includes(k))})};
for(const n of ['draw','redraw']){const f=P[n];P[n]=(...a)=>{const r=f(...a);paint();return r}}
const live=()=>{if(SEL.size&&AT!==S().k)drop()}; // 다른 날로 옮겨 가면 고른 것은 풀린다
const all=()=>live()||SEL.size>1?[...SEL].sort():[S().k],drop=()=>{SEL.clear();AN=''};
const redo=()=>{P.draw('train.hero');paint()};
const copy=cut=>{const K=all(),C=TR.clip(K);if(!C.length){P.say('복사할 훈련이 없어요');return}CL=C;SRC=K.slice();NEW=1;
 if(cut){const p=TR.wipe(K);SRC=[];if(p)run(p);P.say(K.length>1?`${C.length}일 잘라냈어요`:'훈련을 잘라냈어요',1)}else P.say(K.length>1?`${C.length}일 복사했어요`:`${TR.where(K[0])} 훈련을 복사했어요`);redo()};
const run=p=>{const r=P.act(p.say,p.run,['train.hero','train.week','train.month']);if(P.cur()==='train')P.draw();P.win_.filter(w=>/^tn_/.test(w.id)).forEach(w=>P.redraw(w.id));return r};
const paste=()=>{if(!CL)return;const k=all()[0],L=TR.pasteTo(CL,k),p=TR.paste(CL,k);if(!p){P.say('여기에는 붙여넣을 수 없어요');return}run(p);SRC=[];NEW=0;drop();if(L.length>1){L.forEach(z=>SEL.add(z.k));AT=S().k}redo()};
const wipe=()=>{const p=TR.wipe(all());if(p){run(p);drop();redo()}};
const PST=k=>!!CL&&!SRC.includes(k)&&(!!NEW||!TR.day(k).L.length);
P.cp={on:PST,ok:k=>PST(k)?TR.pasteTo(CL,k).length>0:TR.clip([k]).length>0};
P.on.tn_cc=()=>P.cp.on(S().k)?paste():copy();
addEventListener('click',e=>{if(!here()||!e.isTrusted&&!P.test)return;const c=e.target.closest&&e.target.closest('#pc :is(.tn_d,.tn_c)[data-drop^="day|"],#pc .tn_x li[data-day] .tn_xd');if(!c)return;const k=dk(c.closest('[data-day]')||c);
 if(e.ctrlKey||e.metaKey){e.preventDefault();e.stopImmediatePropagation();live();if(!SEL.size)SEL.add(S().k);AT=S().k;SEL.has(k)&&SEL.size>1?SEL.delete(k):SEL.add(k);AN=k;paint();return}
 if(e.shiftKey){e.preventDefault();e.stopImmediatePropagation();const a=AN||S().k,[x,y]=a<k?[a,k]:[k,a];SEL.clear();AT=S().k;for(let q=x,n=0;q<=y&&n<62;q=A.d(q,1),n++)SEL.add(q);AN=a;paint();return}
 if(SEL.size)drop()},true);
addEventListener('keydown',e=>{if(!here()||e.isComposing||P.hold||P.keysOn&&P.keysOn()===false)return;const t=e.target;if(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;
 const m=(e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey,c=e.code;
 if(m&&(c==='KeyC'||c==='KeyX')){if(String(getSelection()))return;e.preventDefault();copy(c==='KeyX')}
 else if(m&&c==='KeyV'){if(CL){e.preventDefault();paste()}}
 else if(!e.ctrlKey&&!e.metaKey&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();wipe()}
 else if(e.key==='Escape'&&(SEL.size>1||CL)&&!P.win_.length){e.preventDefault();e.stopImmediatePropagation();drop();CL=null;SRC=[];redo()}},true);
P.KEYS.push(['Ctrl+C, Ctrl+V','훈련 복사, 붙여넣기'],['Ctrl+X, Delete','훈련 잘라내기, 삭제'],['Ctrl 또는 Shift 누르고 클릭','여러 날 고르기']);
})();
