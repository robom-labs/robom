// 헬스: 기능만(겉모습 없음). 쓰는 법은 W/pc241_완료_ㄱ.md
(()=>{
const P=window.pc_,X=P.api,F=P.F=P.F||{},plan=(say,run)=>({say,run});
/* ── 휴대폰 이름은 이 묶음에서만 */
const G_={all:'rn',low:'glute+thigh',glu:'glute',clf:'calf',cor:'core',up:'up',saf:'safe'};
const rO_=rot=>({rot,sd:sdo()});
Object.assign(X,{
 gyMake:(p,m,rot)=>rot?xmk(m,p==='saf'?'u':'p',G_[p],rO_(rot)):R9.bs(p,m),gyFix:(p,m,k)=>R9.bs(p,m,k),gySd:v=>{if(v!=null){(S.st2=S.st2||{}).sd=+v;save()}return+sdo()},gyFl:id=>fln(SET(id)),gyOld:(p,m)=>xmk(m,p==='saf'?'u':'p',G_[p]),gyBase:k=>sbase(k),gyRe:(...a)=>xfix(...a),gyTo:(id,m)=>xto(id,m),gySet:id=>SET(id),gyPar:id=>xpar(id),gyStr:(...a)=>xstr(...a),gyAlt:(k,no)=>xlk(k,no),gyAll:()=>SMV(),
 gyMove:k=>{const M=MOVES[k];return M?{k,n:M.n,hold:!!M.hold,side:!!M.side,tint:M.tint||[],reps:M.reps}:null},gyCue:k=>CUE[k]||CUE[k.replace('_R','')]||'',gyMus:t=>RN(t),gyBody:t=>M9K[t]||t,gyRep:k=>Stage.rep(k),gyEven:k=>EVEN.includes(k),gyHold:k=>!!hd_(k),
 gyMk:(id,m,n,p)=>({...Plan.mk('str',id,m,'own'),n,nn:n,pt:p}),
 gyPut:(k,x)=>X.calm(()=>{(Plan.d[k]=Plan.d[k]||[]).push(x);Plan.save();T9.redo();return true}),
 gyEdit:(u,id,m,n,p)=>X.calm(()=>{const f=Plan.find(u);if(!f||f[2].k!=='str'||f[2].done)return false;if(f[2].id===id&&!f[2].mv&&!f[2].rd)return true;Object.assign(f[2],{id,m,n,nn:n,pt:p});for(const k of['mv','rd','at','m0'])delete f[2][k];Plan.save();T9.redo();return true}),
 gyFind:u=>{const f=Plan.find(u);return f&&f[2].k==='str'?{k:f[0],id:f[2].id,m:f[2].m,done:!!f[2].done,at:f[2].at&&f[2].at.id===f[2].id?f[2].at:null}:null},
 gyDone:(id,m,u,r,n)=>X.calm(()=>{const old=new Set(Object.values(Plan.d).flat().map(x=>x.u)),{z,sum,was}=slog(id,m,u,r.sec,r.at,{st:r.st,a0:r.a0,dm:r.moves,rn:r.rounds,ez:r.ez});if(n&&!z.nn&&!old.has(z.u)){z.n=z.nn=n;Plan.save()}if(X.gyLog)X.gyLog(z.u,{...sum,was});T9.redo();return true}),
 // 휴대폰은 월요일이 0, PC 화면은 일요일이 0(571)
 gyPlan:()=>S.ho7?{m:S.ho7.m,days:S.ho7.days.map(x=>(x+1)%7).sort((a,b)=>a-b)}:null,
 gyPlanSet:(m,w)=>X.calm(()=>{const d=w.map(x=>(x+6)%7).sort((a,b)=>a-b);A.ho7();A.ho7m(m);const now=S.ho7?S.ho7.days.slice():[0,2,4];d.filter(x=>!now.includes(x)).forEach(x=>A.ho7d(x));now.filter(x=>!d.includes(x)).forEach(x=>A.ho7d(x));A.ho7g();return true}),
 gyPlanOff:()=>X.calm(()=>{if(!S.ho7)return false;for(const k in Plan.d)if(k>=TODAY)Plan.d[k]=Plan.d[k].filter(x=>!x.ho7||x.done);delete S.ho7;save();T9.redo();return true}),
 // S.wc와 휴대폰이 쥔 WC는 되돌리기 뒤 서로 다른 것이 된다. 읽을 때마다 맞춘다
 prep:()=>{if(S.wc&&S.wc!==WC)S.wc=Object.assign(WC,S.wc);return{w:!!WC.w,wm:WC.wm,c:!!WC.c,cm:WC.cm}},
 prepSet:o=>X.calm(()=>{X.prep();for(const k in o)WC[k]=typeof o[k]==='boolean'?+o[k]:o[k];S.wc=WC;save();return true}),
 prepSeq:(k,m,fast)=>wseq(k,m,!!fast,0),
 // 끝난 뒤: 느낌(0 쉬움, 1 보통, 2 힘듦), 기록 사진, 피드
 gyFeel:v=>X.calm(()=>{pfeel(+v);return true}),gyCard:(id,m)=>({sh:'gy',nm:SET(id).n,dt:'오늘',mi:m,n:0,km:0,s:m*60,mv:[...new Set(SET(id).mv.map(k=>MOVES[k]&&MOVES[k].n).filter(Boolean))].slice(0,10),z:'kp'}),
 gyShot:(id,m)=>FN7.png(X.gyCard(id,m)),gyPost:(id,m)=>{const o=X.gyCard(id,m);FD.unshift({pk:['gy',o.nm,o.s].join('_'),w:'me',kd:'f7',o7:o,p:o.nm,km:0,t:'',ag:'방금',x:'',lk:0,c:[],my:1,sd:S.sd||'서울'});save();return true},
 gyThumb:k=>M90.src(k),gyYaw:k=>M90.vw(k).y,
 // 구령: 휴대폰의 목소리와 켬(S.snoff) 그대로
 gyVoice:v=>v==null?!S.snoff:X.calm(()=>{S.snoff=v?0:1;if(!v)Snd.stop();save();return true}),gySay:n=>{n?Snd.play(n):Snd.stop()},gyTell:(m,z)=>GC.tell(m,z),
 gyGs:()=>GS,
 gyMount:(h,o)=>M90.mount(h,o),gyBodyMount:(h,o)=>M90.body(h,o),gyMuscles:()=>M90.muscles.map(m=>({...m}))
});
const PT=[['all','전신','기초 체력'],['low','하체','다리 힘, 무릎 보호'],['glu','엉덩이','앞으로 미는 힘'],['clf','종아리','탄력, 발목 안정'],['cor','코어','자세 유지, 허리 보호'],['up','상체','어깨와 팔, 바른 자세'],['saf','부상 예방','무릎, 발목, 골반']],MN=[10,15,20,30,40,60];
const pn=p=>{const q=PT.find(q=>q[0]===p);return q?q[1]+(p==='saf'?'':' 기본'):'내가 고른 헬스'},ptOf=id=>{const g=(/^x\d+\.[a-z]\.([^.~]+)/.exec(id)||[])[1];return Object.keys(G_).find(k=>G_[k]===g)||''};
const base=k=>k.replace('_R',''),std=id=>{const p=ptOf(id),h=X.gyGs().home(id),z=X.gyPar(h);return!!p&&[X.gyMake(p,z.m),X.gyOld(p,z.m)].includes(h)};
// 동작이나 횟수를 고치면 손대지 않은 횟수, 세트, 쉬는 시간은 그대로 두고 분만 다시 센다(휴대폰의 직접 수정과 같은 셈, 571)
const fit=(id,mv,vs)=>{const p=X.gyPar(id);if(p.vs.gs){const{gs,rd,...v}=vs;return X.gyGs().moves(id,mv,v)}const z=X.gySet(id);return X.gyRe(id,mv.map(k=>({k,v:vs[k]||z.q.find(q=>q.k===k)?.v||X.gyBase(k)})),z.rd,z.rs)};
const res=(id,why)=>({ok:!why,id,why:why||'',m:X.gySet(id).m});
const G=F.gym={
 parts:()=>PT.map(([p,n,how])=>({p,n,how})),minutes:()=>MN.slice(),
 // 서서만(말씀 526): 휴대폰과 같은 칸
 standing:v=>X.gySd(v),floor:id=>X.gyFl(id),
 make:(p,m,again)=>X.gyMake(p,+m,again||0),
 // 시간 고르기: 고친 동작과 횟수는 그대로 두고 세트와 쉬는 시간만 새 분에(휴대폰과 같은 셈, 571)
 time:(id,m)=>{const r=X.gyTo(id,+m);return r?res(r):res(id,m>X.gySet(id).m?'동작을 더하면 더 길게 할 수 있어요':'동작을 빼면 더 짧게 할 수 있어요')},
 partOf:ptOf,nameOf:id=>pn(ptOf(id)),isStandard:std,
 move:k=>{const M=X.gyMove(k);return M&&{k,n:M.n,hold:M.hold,side:M.side,cue:X.gyCue(k),muscles:[...new Set(M.tint.map(X.gyMus))],body:[...new Set(M.tint.slice(0,2).map(X.gyBody))]}},
 read:id=>{const z=X.gySet(id);return{id,part:ptOf(id),n:pn(ptOf(id)),m:z.m,rounds:z.rd,rest:z.rs,standard:std(id),own:!!z.gs,moves:z.q.map((q,i)=>{const M=G.move(q.k);return{i,...M,v:q.v,unit:M.hold?'초':'회',text:`${M.side?'한쪽 ':''}${q.v}${M.hold?'초':'회'}`}})}},
 // 동작 고치기: 모두 새 id를 준다. 화면은 그 id로 read만 다시 부른다
 count:(id,i,n)=>{const p=X.gyPar(id),z=X.gySet(id).q[i];if(!z)return res(id,'없는 동작이에요');const h=X.gyHold(z.k),v=Math.max(h?10:4,Math.min(h?120:40,z.v+n*(h?5:X.gyEven(z.k)?2:1)));return v===z.v?res(id,n>0?'더 늘릴 수 없어요':'더 줄일 수 없어요'):res(fit(id,p.mv,{...p.vs,[z.k]:v}))},
 remove:(id,i)=>{const p=X.gyPar(id),mv=p.mv.slice(),vs={...p.vs};if(mv.length<3)return res(id,'동작은 최소 2개예요');if(!mv[i])return res(id,'없는 동작이에요');delete vs[mv[i]];mv.splice(i,1);return res(fit(id,mv,vs))},
 addList:id=>{const p=X.gyPar(id);return X.gyAll().filter(k=>!p.mv.includes(k)).map(G.move)},
 add:(id,k)=>{const p=X.gyPar(id);return p.mv.length>11?res(id,'동작은 최대 12개예요'):p.mv.includes(k)||!X.gyAll().includes(k)?res(id,'이미 있는 동작이에요'):res(fit(id,[...p.mv,k],p.vs))},
 swapList:(id,i)=>{const p=X.gyPar(id);return X.gyAlt(p.mv[i],p.mv).map(G.move)},
 swap:(id,i,k)=>{const p=X.gyPar(id),mv=p.mv.slice(),vs={...p.vs};if(!mv[i]||mv.includes(k))return res(id,'이미 있는 동작이에요');delete vs[mv[i]];mv[i]=k;return res(fit(id,mv,vs))},
 order:(id,a,b)=>{const p=X.gyPar(id),mv=p.mv.slice();if(a===b||!mv[a]||b<0||b>=mv.length)return res(id,'옮길 수 없어요');mv.splice(b,0,...mv.splice(a,1));return res(fit(id,mv,p.vs))},
 // 운동 설정(말씀 519): 횟수, 세트, 세트 사이, 동작 사이. sel은 고른 동작의 차례(비면 전체). 모두 새 id를 준다
 tune:(id,sel,f,n)=>{const g=X.gyGs(),c=g.of(id);g.who(c,sel.map(i=>c.L[i]),f).forEach(z=>{z[f]=g.step(f,z,n)});return res(g.id(c))},
 flow:(id,o)=>{const g=X.gyGs(),c=g.of(id);c.o=o;return res(g.id(c))},
 home:id=>X.gyGs().home(id),
 setup:(id,sel=[])=>{const g=X.gyGs(),c=g.of(id),P=sel.map(i=>c.L[i]),[m,s]=g.ms(g.sec(c)),h=(P.length?P:c.L).every(z=>g.hold(z.k));return{o:c.o,min:m,sec:s,own:!g.same(c),say:g.sets(c),names:P.map(z=>G.move(z.k).n),rows:c.L.map(z=>({rest:g.rest(c,z),n:z.n})),cells:g.F.map(([f,n])=>{const w=g.who(c,P,f);return{f,n:f==='v'&&h?'시간':f==='s'&&c.o==='c'&&P.length&&c.L.length>1?'전체 세트 사이':n,val:w.length?g.val(w,f):null,lo:w.every(z=>g.step(f,z,-1)===z[f]),hi:w.every(z=>g.step(f,z,1)===z[f])}})}},
 // 계획에 담기와 고치기
 put:(k,id)=>plan(`${F.train.where(k)} ${pn(ptOf(id))}`,()=>k>=X.today&&X.gyPut(k,X.gyMk(id,X.gySet(id).m,pn(ptOf(id)),ptOf(id)))),
 edit:(u,id)=>plan('헬스를 변경했어요',()=>X.gyEdit(u,id,X.gySet(id).m,pn(ptOf(id)),ptOf(id))),
 of:u=>X.gyFind(u),
 plan:()=>X.gyPlan(),
 planSet:(m,days)=>plan(`주 ${days.length}일, ${m}분`,()=>MN.includes(+m)&&days.length>0&&days.every(d=>d>=0&&d<7)&&X.gyPlanSet(+m,[...new Set(days.map(Number))].sort((a,b)=>a-b))),
 planOff:()=>plan('헬스 계획을 삭제했어요',()=>X.gyPlanOff()),
 // 준비운동과 마무리운동. {w:켬, wm:분, c:켬, cm:분}
 prep:()=>X.prep(),setPrep:o=>plan(Object.keys(o).some(k=>k[0]==='w')?'준비운동을 변경했어요':'마무리운동을 변경했어요',()=>['wm','cm'].every(k=>o[k]==null||[5,10,15].includes(o[k]))&&X.prepSet(o)),
 prepMoves:(k,m,fast)=>X.prepSeq(k,m||(k==='w'?X.prep().wm:X.prep().cm),fast).map(z=>({...G.move(base(z.k)),k:z.k,sec:z.s,other:z.k!==base(z.k)})),
 // 따라 하기 차례: 쉬는 때와 움직이는 때를 한 줄로
 // at: 멈춘 자리. 쉬운 동작으로 바꿔 둔 것이 있으면 그대로
 steps:(id,at)=>{const g=X.gyGs(),L=g.steps(g.of(id));return(at&&at.ez?g.ease(L,at.i,at.ez):L).map(x=>({t:x.t,k:x.k,s:x.s,v:x.v,hold:g.hold(base(x.k)),round:x.r,rounds:x.N,r:x.r,o:x.o}))},
 prepSteps:(k,m,fast)=>G.prepMoves(k,m,fast).flatMap((z,i)=>[{t:'rest',k:z.k,s:i?4:3,v:z.sec,hold:true,prep:1},{t:'work',k:z.k,s:Math.max(10,z.sec-(i?4:3)),v:z.sec,hold:true,prep:1}]),
 // 진행기: 그림은 안 그린다. onTick(지금)과 onEnd(결과)만 부른다. 창이 숨으면 저절로 멈춘다. at: 이어 할 차례
 player:(st,{onTick,onStep,onEnd,auto=true,at=0}={})=>{const a0=st[at]?at:0;let i=a0,b=0,t0=0,run=false,slow=false,sec=0,tm=0,over=false;const did=new Set(),rn=new Set(),now=()=>performance.now(),rate=()=>slow&&st[i].t==='work'&&!st[i].hold?.5:1,el=()=>run?b+(now()-t0)/1000*rate():b,mark=()=>{if(over)return;const s=st[i],e=el();sec+=Math.min(e,s.s)/rate();if(s.t==='work'&&e>=s.s/2){did.add(base(s.k));rn.add(s.round)}},/* 적을 만큼 했나: 한 동작은 반 넘게, 1분은 넘게(이어 하는 것은 앞부분이 있다) */ok=(t,n)=>n>0&&(t>=60||a0>0);
  const see=()=>{const s=st[Math.min(i,st.length-1)],e=Math.min(el(),s.s),nx=st.slice(i+1).find(x=>x.t==='work');return{i,step:s,moving:s.t==='work',move:G.move(base(s.k)),other:s.k!==base(s.k),left:Math.max(0,Math.ceil(s.s-e)),part:s.s?e/s.s:1,rep:s.hold?0:Math.min(s.v,Math.floor(e/(s.s/s.v))+(s.t==='work'?1:0)),next:nx?G.move(base(nx.k)):null,run,slow,sec,done:did.size,total:st.reduce((t,x)=>t+x.s,0),passed:st.slice(0,i).reduce((t,x)=>t+x.s,0)+e}};
  const tell=()=>onTick&&onTick(see()),stop=()=>{clearInterval(tm);tm=0},go=n=>{i=n;b=0;t0=now();if(onStep)onStep(see())},end=q=>{if(over)return;stop();run=false;over=true;document.removeEventListener('visibilitychange',hid);if(onEnd)onEnd({sec:Math.round(sec),min:Math.max(1,Math.round(sec/60)),moves:[...did],rounds:[...rn],ok:ok(sec,did.size),at:q||0,a0,st})};
  const step=()=>{if(!run)return;if(el()>=st[i].s){mark();if(i+1>=st.length)return end();go(i+1)}tell()},play=()=>{if(over||run)return;run=true;t0=now();if(!tm)tm=setInterval(step,100);tell()},pause=()=>{if(!run)return;b=el();run=false;stop();tell()},hid=()=>{if(document.hidden)pause()};
  document.addEventListener('visibilitychange',hid);
  const H={see,play,pause,toggle:()=>run?pause():play(),slow:v=>{b=el();t0=now();slow=v==null?!slow:!!v;tell()},
   next:()=>{if(over)return;mark();const n=i+(st[i].t==='work'?2:1);if(n>=st.length)return end();go(n);tell()},prev:()=>{if(over)return;mark();let n=Math.max(0,i-(st[i].t==='work'?2:1));if(st[n].t==='rest')n++;go(n);tell()},
   more:n=>{if(over)return;b=el();t0=now();const s=st[i];if(s.t==='work'&&!s.hold){const q=s.s/s.v,k=Math.max(1,Math.round(n/q));st[i]={...s,s:s.s+k*q,v:s.v+k}}else st[i]={...s,s:s.s+n};tell()},stop:()=>{if(over)return;const q=X.gyGs().stop(st,i,el());mark();end(q)},keeps:()=>{const s=st[i],e=el();return ok(sec+Math.min(e,s.s)/rate(),did.size+(s.t==='work'&&e>=s.s/2?1:0))},close:()=>{over=true;stop();run=false;document.removeEventListener('visibilitychange',hid)}};
  if(auto)play();return H},
 // 구령. 진행기의 onTick마다 부른다. m은 화면이 쥐고 있는 빈 것 {}
 voice:v=>v==null?X.gyVoice():plan(v?'구령을 켰어요':'구령을 껐어요',()=>X.gyVoice(v)),hush:()=>X.gySay(),
 speak:(z,m)=>{if(!X.gyVoice())return;const s=z.step;X.gyTell(m,{i:z.i,wk:s.t==='work',hd:!!s.hold,e:z.part*s.s,s:s.s,v:s.v,x:z.slow&&!s.hold?.5:1,run:z.run,wt:0,first:!z.i,prep:!!s.prep})},
 thumb:k=>X.gyThumb(k),
 // 모델을 앞(f), 옆(s, 처음 각도), 뒤(b)에서
 face:(H,k,f)=>{const m=H&&H.el&&H.el._m;if(!m)return;m.vx=0;m.home=0;m.turn=f==='s'?0:((f==='b'?180:0)-X.gyYaw(k))*Math.PI/180;H.turn(0)},
 // 한 것 적기: 1분이 안 되면 적지 않는다. 멈춘 것이면 남은 것이 계획에 남는다(휴대폰과 같음)
 finish:(id,r,u)=>plan(`${pn(ptOf(id))} ${r.min}분`,()=>r.ok&&X.gyDone(id,r.min,u,r,ptOf(id)&&pn(ptOf(id)))),
 feel:v=>plan('',()=>X.gyFeel(v)),shot:(id,m)=>X.gyShot(id,m),post:(id,m)=>plan('피드에 게시했어요',()=>X.gyPost(id,m)),
 // 3D 마네킹과 근육 몸. host는 크기가 정해진 빈 칸
 // 바탕은 비운다(o.room이면 남색 방)
 model:(host,k,o={})=>{const h=X.gyMount(host,{id:k,ui:!!o.ui,spin:o.spin!==false,autoplay:o.play!==false});if(!o.room&&h.el&&h.el._m)h.el._m.cr=true;return h},
 body:(host,on,o={})=>X.gyBodyMount(host,{on,...o}),muscles:()=>X.gyMuscles()
};
})();
