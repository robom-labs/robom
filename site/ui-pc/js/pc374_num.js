// 훈련을 고치는 셈은 모두 여기로(말씀 374): 누른 날만 바뀌고, 합계는 보이는 칸의 합. 숫자는 ui/js/nm374.js가 그대로 적는다
(()=>{
const P=pc_,X=P.api,N=NM7,TR=P.F.train,T=()=>X.today,nv=()=>X.nv(),plan=(say,run)=>({say,run}),NAME={e:'이지런',l:'롱런',t:'템포런',f:'인터벌',h:'힐',r:'레이스페이스',w:'걷기',x:'휴식'},wdn=k=>X.wn(k)+'요일',sum=k=>N.sum(N.week(k)),mdays=(y,m)=>[...Array(new Date(y,m,0).getDate())].map((_,i)=>`${y}-${String(m).padStart(2,'0')}-${String(i+1).padStart(2,'0')}`),days=n=>n+'일';
// 합계는 언제나 칸의 합. 더 뛸 것이 없으면 뛴 거리 그대로(571): 기록과 같은 숫자
{const w=X.week,m=X.month,km=(r,K)=>N.left(K)?Math.max(r.done,N.sum(K)):r.done;X.week=k=>{const r=w(k);if(!nv())r.km=km(r,r.days);return r};X.month=(y,q)=>{const r=m(y,q);if(!nv())r.km=km(r,mdays(y,q));return r}}
const old={fill:TR.weekFill,mfill:TR.monthFill,blank:TR.isBlank,kind:TR.dayKind,rest:TR.rest,rec:TR.recSave};
// 분을 거리로: 담은 뒤 거리에서 분을 셈하는 식(nm374 fit)과 같은 속도로. 모두 6분/km로 세면 「걷기 30분」이 5km 45분으로 담긴다
const kmOf=(g,min)=>{if(nv())return min;const o=T9.on9(),p=o&&o.p&&o.p.dist?o.p:{dist:10,goal:3600,now:3600};let v;try{v=g==='w'?min/9:PG5.kmr(p,'tfhr'.includes(g)&&window.HDM5?HDM5(p,g,min):{g,m:min})}catch(e){v=min/7}return Math.max(1,Math.round(v))};
const cur=k=>N.val(N.main(k)),to=v=>nv()?`${v}분으로`:`${v}km로`;
// 짠 주가 첫 주뿐이고 그 주가 중간(화요일 뒤)에 시작했으면 앞 주를 본뜨지 않는다: 토요일에 시작한 사람이 주 1회가 된다. 요일은 기록에서 정한 대로
const cut=k=>{const p=T9.on9();if(!p||!p.start)return false;const s=N.week(p.start),b=N.week(k)[0];for(let a=X.d(b,-7);a>s[0];a=X.d(a,-7))if(N.week(a).some(d=>X.day(d).some(x=>x.k==='run')))return false;return b>s[0]&&p.start>s[1]};
const free=k=>N.free(k)&&!X.off(k),swap=(a,b)=>N.has(b)?'맞바꾸기':'이동';
Object.assign(TR,{
 isBlank:k=>old.blank(k)&&!N.on(k),
 dayKm:(k,n)=>plan(()=>`${TR.where(k)} ${to(cur(k))} 변경했어요`,()=>N.day(k,cur(k)+ +n*(nv()?5:1))),
 dayKmSet:(k,v)=>plan(()=>`${TR.where(k)} ${to(cur(k))} 변경했어요`,()=>N.day(k,+v)),
 dayKind:(k,g)=>nv()&&'ltfhr'.includes(g)?old.kind(k,g):plan(g==='x'?`${wdn(k)}을 휴식일로 바꿨어요`:`${TR.where(k)} ${NAME[g]}`,()=>N.turn(k,g)),
 runKm:(k,u,n)=>TR.dayKm(k,n),
 gymMin:(k,u,n)=>plan('헬스를 변경했어요',()=>{const x=X.raw(k,u);if(!x||x.done)return false;const v=Math.max(10,Math.min(120,x.m+ +n));if(v===x.m)return false;return X.min(u,v)}),
 addGym:k=>plan(`${TR.where(k)} 헬스를 추가했어요`,()=>X.calm(()=>{const id=R9.sid(R9.ST.find(e=>e.id==='a1'),20)||hrun(20).id,x={...Plan.mk('str',id,20),src:'own',nn:'전신 기본',n:'전신 기본',hd:1};(Plan.d[k]=Plan.d[k]||[]).push(x);T9.redo();return true})),
 remove:(k,u)=>plan('삭제했어요',()=>{const x=X.raw(k,u);return x&&x.k==='run'?N.turn(k,'x'):X.del(u)}),
 canAdd:k=>X.race(k)||!free(k)?'':N.main(k)?'변경':'추가',
 add:(k,g,min)=>plan(`${TR.where(k)} ${NAME[g]} ${min}분`,()=>N.put(k,g,kmOf(g,+min))),
 addMany:(ks,g,min)=>plan(`${NAME[g]} ${ks.length}일에 추가했어요`,()=>ks.map(k=>N.put(k,g,kmOf(g,+min))).some(Boolean)),
 /* 옮기기: 하루에 있는 것을 통째로. 지난 날도 된다. 뛴 날과 대회 날만 안 된다 */
 movable:(k,x)=>!!x&&!x.done&&!x.race&&!x.jm&&free(k),
 canMove:(a,b)=>a!==b&&free(a)&&free(b)&&N.has(a)?swap(a,b):'',
 move:(a,b)=>{const w=TR.canMove(a,b);return w?plan(w==='이동'?`${TR.where(b,a)}로 이동했어요`:`${TR.where(a,b)}과 ${TR.where(b,a)}을 맞바꿨어요`,()=>N.move([[a,b]])):null},
 canMoveMany:(K,n)=>!!n&&K.length>0&&K.every(k=>free(k)&&free(X.d(k,n))),
 moveMany:(K,n)=>TR.canMoveMany(K,n)?plan(`${days(K.length)} 훈련을 ${TR.where(X.d(K[0],n))}부터로 옮겼어요`,()=>N.move(K.map(k=>[k,X.d(k,n)]))):null,
 canMoveOne:(a,u,b)=>{const x=X.raw(a,u);return x&&!x.done&&!x.race&&a!==b&&free(b)?x.k==='run'&&N.main(b)?'변경':'이동':''},
 moveOne:(a,u,b)=>{const w=TR.canMoveOne(a,u,b);return w?plan(`${TR.where(b,a)}로 이동했어요`,()=>N.one(a,u,b)):null},
 canCopyWeek:(a,b)=>X.week(a).d0!==X.week(b).d0&&X.week(a).km>0?'복사':'',
 copyWeek:(a,b)=>plan(`${TR.weekName(b)}에 복사했어요`,()=>{const F=N.week(a),B=N.week(b),C=TR.clip(F);let r=false;B.forEach((k,i)=>{const c=C.find(z=>z.o===i);if(!free(k))return;r=(c&&c.g?N.put(k,c.g,nv()?c.min:c.km,[]):N.main(k)?N.turn(k,'x'):false)||r});return r}),
 clip:ks=>{const K=[...ks].sort(),L=K.map(k=>{const x=(Plan.d[k]||[]).find(y=>y.k==='run'&&!y.race&&!y.sk&&y.jm==null);return{o:Math.round((Date.parse(k)-Date.parse(K[0]))/864e5),g:x?N.kind(x):'',km:x?N.val(x,k):0,min:x?x.m:0,gym:(Plan.d[k]||[]).filter(y=>y.k!=='run'&&!y.sk).map(y=>JSON.parse(JSON.stringify(y)))}}).filter(c=>c.g||c.gym.length);return L},
 pasteTo:(C,k)=>C.map(c=>({c,k:X.d(k,c.o)})).filter(z=>free(z.k)),
 paste:(C,k)=>{const L=TR.pasteTo(C,k);return L.length?plan(L.length<C.length?`${days(C.length)} 가운데 ${L.length}일에 붙여넣었어요`:L.length>1?`${days(L.length)}에 붙여넣었어요`:`${TR.where(L[0].k)}에 붙여넣었어요`,()=>L.map(z=>{const g=(Plan.d[z.k]||[]).some(y=>y.k!=='run');return N.put(z.k,z.c.g,nv()?z.c.min:z.c.km,g?[]:z.c.gym)}).some(Boolean)):null},
 wipe:ks=>{const K=[...ks].filter(k=>!X.race(k)&&N.has(k));return K.length?plan(K.length>1?`${days(K.length)} 훈련을 삭제했어요`:`${TR.where(K[0])} 훈련을 삭제했어요`,()=>N.wipe(K)):null},
 canDrop:(a,b)=>a[0]==='day'?b[0]==='day'?TR.canMove(a[1],b[1]):'':a[0]==='it'?b[0]==='day'?TR.canMoveOne(a[1],a[2],b[1]):'':a[0]==='week'?b[0]==='week'?TR.canCopyWeek(a[1],b[1]):'':a[0]==='run'&&b[0]==='day'?TR.canAdd(b[1]):'',
 recSave:first=>{const p=old.rec(first);return plan(p.say,()=>{const r=p.run();if(r!==false)N.repace();return r})},
 /* 한 주와 한 달 */
 weekKm:(k,n)=>plan(()=>`${TR.weekName(k)} ${to(sum(k))} 변경했어요`,()=>N.week_(k,sum(k)+ +n)),
 /* 거리가 늘면 뛰는 날도 늘어난다: NM7.spread(직접 고른 날 수는 그대로) */
  weekKmSet:(k,v)=>plan(()=>`${TR.weekName(k)} ${to(sum(k))} 변경했어요`,()=>TR.isBlank(k)?N.start(k,+v):N.week_(k,+v)),
 /* 뛰는 날 수(480) */
 runs:(k,n)=>{if(nv())return null;const r=N.runs(k),past=N.week(k)[6]<T();if(n==null)return r&&{on:r.on,list:[2,3,4,5,6,7].map(v=>({v,n:v+'일',on:v===r.on,ok:!past&&v>=r.min&&v<=r.max}))};return plan(()=>`${TR.weekName(k)} ${N.runs(k).on}일로 나눴어요`,()=>{(S.dn7=S.dn7||{})[N.week(k)[0]]=1;return r.on?N.runs(k,+n):N.runs(k,+n,5*+n)})},
 monthKm:(y,m,n)=>plan(()=>`${m}월 ${to(N.sum(mdays(y,m)))} 변경했어요`,()=>{const K=mdays(y,m);return N.month(K,N.sum(K)+ +n*10)}),
 monthKmSet:(y,m,v)=>plan(()=>`${m}월 ${to(N.sum(mdays(y,m)))} 변경했어요`,()=>N.month(mdays(y,m),+v)),
 weekFill:k=>{const o=old.fill(k);return plan(`${TR.weekName(k)} 훈련을 짰어요`,()=>!cut(k)&&N.like(k)||o.run())},
 monthFill:(y,m)=>{const o=old.mfill(y,m);return plan(`${m}월 빈 주를 채웠어요`,()=>{const W=X.month(y,m).weeks.filter(w=>w[6]>=T()&&w.some(k=>+k.slice(5,7)===m)&&TR.isBlank(w[0]));if(W.length&&cut(W[0][0]))return o.run();const r=W.map(w=>N.like(w[0])).some(Boolean);return r||o.run()})},
 weekEven:k=>N.even(k),weekShape:(k,ev)=>plan(ev?'똑같이 나눴어요':'롱런을 길게 바꿨어요',()=>N.shape(k,ev)),
 rest:(k,n)=>{const o=old.rest(k,n),K=[...Array(+n)].map((_,i)=>X.d(k,i));return plan(`${n}일 쉬어요`,()=>{const r=X.first()?false:o.run();return N.wipe(r?K.filter(N.on):K)||r})/* 손으로 고친 주만 여기서 비운다. 나머지는 계획이 비우고, 재개하면 계획이 되돌린다(571) */},
 /* 빠른 날 몇 일: 이지런인 날 가운데 서로, 그리고 롱런과 대회에서 가장 먼 날부터 인터벌, 템포런, 힐. 한 주 거리는 그대로 */
 fast:(k,n)=>{if(nv())return null;const D=N.week(k),I=D.map((d,i)=>{const x=N.main(d);return{d,i,x,race:!!X.race(d),lk:d<T()||!free(d)}}),H=z=>!!z.x&&N.fast(z.x)&&!z.race,F=I.filter(H),L=F.filter(z=>z.lk),E=I.filter(z=>!z.lk&&z.x&&N.kind(z.x)==='e'),past=D[6]<T(),mx=Math.max(F.length,Math.min(3,F.length+E.length));
  if(n==null)return{on:F.length,days:F.map(z=>z.d),list:[...Array(Math.max(3,F.length)+1).keys()].map(v=>({v,n:v?v+'일':'없음',on:v===F.length,ok:!past&&v>=L.length&&v<=mx}))};
  n=+n;if(past||n===F.length||n<L.length||n>mx)return plan('',()=>false);const ch=[];
  if(n<F.length)F.filter(z=>!z.lk).sort((a,b)=>'hrtf'.indexOf(N.kind(a.x))-'hrtf'.indexOf(N.kind(b.x))||b.i-a.i).slice(0,F.length-n).forEach(z=>ch.push([z.d,'e']));
  else{const fix=I.filter(z=>H(z)||z.race||z.x&&N.kind(z.x)==='l').map(z=>z.i),m=n-F.length;let B=null;const f=(a,S_)=>{if(S_.length===m){const A_=[...fix,...S_.map(z=>z.i)].sort((x,y)=>x-y),gp=A_.slice(1).map((v,q)=>v-A_[q]),v=[Math.min(9,...gp),-gp.filter(q=>q<2).length];if(!B||v[0]>B.v[0]||v[0]===B.v[0]&&v[1]>B.v[1])B={v,S_};return}for(let q=a;q<E.length;q++)f(q+1,[...S_,E[q]])};f(0,[]);const G=['f','t','h'].filter(g=>!F.some(z=>N.kind(z.x)===g));B.S_.forEach((z,q)=>ch.push([z.d,G[q]||'t']))}
  ch.sort((a,b)=>a[0]<b[0]?-1:1);return plan(()=>`빠른 날 ${n?n+'일':'없음'}: `+ch.map(([d,g])=>`${X.wn(d)} ${NAME[g]}`).join(', '),()=>N.turns(ch))},
 long:(k,v)=>{if(nv())return null;const o=N.long(k),L=PG5.LK;if(v==null)return{on:o?o.lk:'',list:L.map(([a,n])=>({v:a,n,on:!!o&&a===o.lk,ok:!!o}))};return plan(()=>`${TR.weekName(k)} 롱런 ${(L.find(x=>x[0]===v)||[])[1]}`,()=>N.longTo(k,v))}
});
for(const n of ['dayKm','dayKmSet','dayKind','add','addMany','move','moveMany','moveOne','paste','wipe','weekKm','weekKmSet','monthKm','monthKmSet','weekFill','monthFill','weekShape','rest','fast','runs','long','remove','copyWeek']){const f=TR[n];TR[n]=(...a)=>{const p=f(...a);if(p&&p.run){const r=p.run;p.run=()=>X.calm(r)}return p}}
})();
