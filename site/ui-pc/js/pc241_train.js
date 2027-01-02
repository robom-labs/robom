// 훈련. 앞은 기능(pc_.F.train, 겉모습 없음), 뒤는 첫 화면(12/27판). 기능의 쓰는 법은 W/pc241_완료_ㄱ.md
(()=>{
const P=pc_,X=P.api,{ic,esc}=P;
/* ── 휴대폰을 부르는 묶음. 휴대폰의 이름은 여기서만. 끝나면 api로 옮긴다 */
{const on=()=>T9.on9()||T9.st9().L.find(x=>x.df&&x.st==='on'),W7=[6,0,1,2,3,4,5],q=s=>document.querySelector(s);
const wi=k=>{const p=on();return p&&p.lv?Math.floor((Date.parse(k)-Date.parse(T9.w0(p))+36e5)/6048e5):-1};
const at=k=>{const p=on(),i=wi(k);if(i<0)return -1;if(i>=p.W.length-1)PG5.blk(p,p.W.length,i+6);T9.W9.id=p.id;T9.W9.i=i;return i};
const wk=(k,f)=>X.calm(()=>{const i=at(k);if(i<0)return false;const a=JSON.stringify([Plan.d,S.p9]);f(on(),i);T9.redo();return a!==JSON.stringify([Plan.d,S.p9])});
const dy=(k,f)=>k<X.today?false:wk(k,()=>{A.d12(k);if(q('#dy12'))f()});
Object.assign(X,{
 timeOf:(k,u)=>{const x=(Plan.d[k]||[]).find(x=>x.u===u);return x&&(x.tu||x.race)&&x.t||''},
 setTime:(k,u,t)=>X.calm(()=>{const x=(Plan.d[k]||[]).find(x=>x.u===u);if(!x||x.done||(x.tu&&x.t||'')===t)return false;if(t){x.t=t;if(!x.tu){x.tu=1;x.al=[30]}}else{delete x.t;delete x.tu;x.al=[]}x.hd=1;Plan.save();T9.redo();return true}),
 first:()=>{const p=on();return!p||!p.lv||!!p.df||!!(p.nr&&!p.p.nv)},
 blank:k=>{const p=on(),w=X.week(k),i=wi(k);return!!p&&i>=0&&w.days[6]>=X.today&&!WK7.pl(p,i)&&!w.days.some(d=>X.day(d).some(x=>x.k==='run'))},
 // 목록에서 담기, 옮기기, 한 주 복사. 계획이 있는 날은 계획 자체를 고친다(위에 덧놓으면 다음에 고칠 때 가려진 것이 되살아난다). 걷뛰기처럼 계획에 없는 갈래와 빈 주만 따로 놓는다
 // 시각을 정한 훈련은 휴대폰이 「손댄 것」으로 굳혀 두어 그 뒤로 거리, 저녁, 옮기기가 안 듣는다. 고치는 동안만 풀고 시각은 다시 적는다
 keepT:(f,mp={})=>{const R=[],p=on();if(p)for(const k in Plan.d)if(k>=X.today)Plan.d[k].forEach((x,i)=>{if(x.k==='run'&&x.src==='p9'&&!x.ev&&x.hd&&!x.done)R.push({k,i,x,t:x.tu?x.t:'',al:x.al})});if(!R.length)return f();
  R.forEach(z=>{delete z.x.hd});T9.fill9(p);R.forEach(z=>{const y=X.p9Run(z.k);z.ok=y&&y.g===z.x.g&&Math.abs(y.m-z.x.m)<1;if(!z.ok){z.x.hd=1;const L=(Plan.d[z.k]||[]).filter(q=>q!==y);L.splice(Math.min(z.i,L.length),0,z.x);Plan.d[z.k]=L}});T9.redo();
  const back=m=>{let c=0;R.forEach(z=>{if(!z.ok||!z.t)return;const y=X.p9Run(m[z.k]||z.k);if(y){y.t=z.t;y.tu=1;y.al=z.al;y.hd=1;c=1}});if(c){Plan.save();T9.redo()}},o=f();back(o===false?{}:mp);return o},
 pled:k=>{const p=on(),i=wi(k);return!!p&&i>=0&&!!WK7.pl(p,i)},
 raw:(k,u)=>(Plan.d[k]||[]).find(x=>x.u===u),
 kmOf1:(k,u)=>(X.day(k).find(x=>x.u===u)||{}).km||0,
 // 직접 넣은 인터벌은 빠르게 뛰는 시간이 비어 있어 늘 3회였다: 길이에 맞춘다(3회부터 10회까지, 계획이 짜 주는 것과 같은 폭)
 fitQ:x=>{if(x&&x.k==='run'&&x.src!=='p9'&&x.g==='f'&&!(x.i&&x.i.v))x.i=Math.round(Math.min(33,Math.max(12,x.m*.42)))<<4},
 // 분으로 적힌 러닝의 거리를 n km 바꾼다
 ownKm:(k,u,n)=>X.calm(()=>{const x=X.raw(k,u),a=X.kmOf1(k,u),to=a+n;if(!x||x.done||to<1)return false;const per=Math.max(3,x.m/Math.max(1,a));let m=Math.max(5,Math.round(to*per));x.hd=1;for(let i=0;i<40;i++){x.m=m;const v=X.kmOf1(k,u);if(v===to)break;m+=v<to?1:-1;if(m<5){m=5;break}}X.fitQ(x);Plan.save();T9.redo();return X.kmOf1(k,u)!==a}),
 ownKind:(k,g)=>{const o=X.ownRun(k);if(g==='x')return o?X.del(o.u):false;const r=X.add(k,P9.LID[g],o?o.m:40);if(r&&g==='f')X.calm(()=>{X.fitQ(X.ownRun(k));Plan.save();T9.redo()});return r},
 ownEv:(k,n)=>X.calm(()=>{const L=Plan.d[k]||[],e=L.find(x=>x.ev&&!x.done);if(!n){if(!e)return false;L.splice(L.indexOf(e),1);Plan.save();T9.redo();return true}if(e)return X.ownKm(k,e.u,n);const x=Plan.mk('run',P9.LID.e,30);x.g='e';x.n=P9.NM.e||'이지런';x.ev=1;x.hd=1;x.me=1;(Plan.d[k]=L).push(x);Plan.save();T9.redo();return true}),
 // 헬스, 저녁 러닝, 못 한 지난 훈련을 다른 날로. 놓을 수 없으면 ''
 canIt:(a,u,b)=>{const x=X.raw(a,u);if(!x||x.done||x.race||x.jm!=null||a===b||b<X.today||X.race(b)||X.off(b))return'';const L=X.day(b),R=L.filter(y=>y.k==='run');if(x.k!=='run')return L.some(y=>y.k==='gym'&&!y.done)&&a>=X.today?'맞바꾸기':'이동';if(R.some(y=>y.done||y.jm))return'';if(x.ev&&a>=X.today)return R.some(y=>X.ev(b,y.u))?'':'이동';return R.length?'변경':'이동'},
 mvIt:(a,u,b)=>{if(!X.canIt(a,u,b))return false;const x=X.raw(a,u),put=(k,y)=>{(Plan.d[k]=Plan.d[k]||[]).push(y)},pull=(k,y)=>{const L=Plan.d[k];L.splice(L.indexOf(y),1)};
  if(x.k!=='run')return X.calm(()=>{const o=a>=X.today?(Plan.d[b]||[]).find(y=>y.k!=='run'&&!y.done):null;pull(a,x);if(o){pull(b,o);put(a,o)}put(b,x);Plan.save();T9.redo();return true});
  const km=X.kmOf1(a,u),g=x.lg?'l':x.g||X.day(a).find(y=>y.u===u).g,id=P9.LID[g]||x.id,m=x.m;
  if(x.ev&&a>=X.today){const main=X.day(b).some(y=>y.k==='run');if(!(x.src==='p9'&&!X.first()?X.dyEv(a,0):X.ownEv(a,0)))return false;if(!main)return X.addPl(b,id,m);if(X.first()||!X.pled(b)){if(!X.ownEv(b,1))return false}else{if(!X.dyEv(b,5))return false}const e=X.day(b).find(y=>X.ev(b,y.u)),d=e?km-e.km:0;if(d)X.first()||!X.pled(b)?X.ownKm(b,e.u,d):X.dyEv(b,d);return true}
  return X.calm(()=>{pull(a,x);Plan.save();if(X.first())return X.add(b,id,m);if(!X.addPl(b,id,m))return false;return true})},
 /* 다른 기기에서 넘어온 훈련은 계획이 여기 없으면 직접 넣은 것과 같다 */ownRun:k=>(Plan.d[k]||[]).find(x=>x.k==='run'&&!x.done&&!x.race&&(x.src!=='p9'||X.first())&&!x.ev&&x.jm==null),
 p9Run:k=>X.first()?undefined:(Plan.d[k]||[]).find(x=>x.k==='run'&&!x.done&&!x.race&&x.src==='p9'&&!x.ev),
 addPl:(k,id,min)=>{const g=Object.keys(P9.LID).find(q=>P9.LID[q]===id),p=on();if(!X.pled(k)||p.p.nv||k<X.today)return X.add(k,id,min);
  if('eltfhr'.includes(g)){if(!X.add(k,id,min))return false;const o=X.ownRun(k),v=o?X.day(k).find(x=>x.u===o.u).km:0;if(!v)return true;const kd=()=>{const x=X.p9Run(k);return x?x.lg?'l':x.g:''};X.dyDel(k,o.u);wk(k,()=>T9.fill9(on()));if(kd()!==g)X.dyKind(k,g);const x=X.p9Run(k);if(kd()===g){const c=X.day(k).find(y=>y.u===x.u).km;if(v!==c)X.dyKm(k,v-c);return true}}
  if(X.p9Run(k))X.dyKind(k,'x');return X.add(k,id,min)},
 jmOn:k=>(Plan.d[k]||[]).some(x=>x.k==='run'&&x.jm!=null),
 canMv:(a,b)=>{const w=X.can(a,b);if(!w||X.jmOn(a)||X.jmOn(b))return'';const o=X.ownRun(a);return X.pled(b)||o&&!X.p9Run(b)?w:''},
 mvPl:(a,b)=>{if(!X.canMv(a,b))return false;const A0=X.ownRun(a),B0=X.ownRun(b),pull=(k,x)=>{const L=Plan.d[k];L.splice(L.indexOf(x),1)},put=(k,x)=>{x.hd=1;(Plan.d[k]=Plan.d[k]||[]).unshift(x)};if(!A0&&!B0)return X.move(a,b);
  return X.calm(()=>{if(A0)pull(a,A0);if(B0)pull(b,B0);const f=A0?b:a,to=A0?a:b;if(X.p9Run(f)&&!X.move(f,to))return false;if(A0)put(b,A0);if(B0)put(a,B0);Plan.save();T9.redo();return true})},
 cpWeek:(a,b)=>{const F=X.week(a).days,D=X.week(b).days;if(F[0]===D[0]||D[6]<X.today)return false;if(!X.pled(b)||!X.pled(a)||on().p.nv)return X.copyWeek(a,b);let n=0;const fin=[];D.forEach((k,i)=>{if(k<X.today||X.race(k)||X.day(k).some(x=>x.done))return;n++;const S_=(Plan.d[F[i]]||[]).filter(x=>x.k==='run'&&!x.race),m=S_.find(x=>!x.ev),e=S_.find(x=>x.ev),kmo=(q,u)=>(X.day(q).find(x=>x.u===u)||{}).km||0;const mk_=m?kmo(F[i],m.u):0,ek=e?kmo(F[i],e.u):0;if(X.ownRun(k))X.dyDel(k,X.ownRun(k).u);if(m&&m.src==='p9')fin.push([k,mk_]);
   if(!m){if(X.p9Run(k))X.dyKind(k,'x')}else if(m.src==='p9'||'eltfhr'.includes(m.g||'-')){const g=m.lg?'l':m.g,x=X.p9Run(k);if(!x||(x.lg?'l':x.g)!==g)X.dyKind(k,g);const y=X.p9Run(k);if(y){const d=mk_-kmo(k,y.u);if(d)X.dyKm(k,d)}}else X.addPl(k,m.id,m.m);
   const o=(Plan.d[k]||[]).find(x=>x.ev),v=ek,c=o?kmo(k,o.u):0;if(v!==c){if(!v)X.dyEv(k,0);else{if(!c)X.dyEv(k,5);const d=v-(c||5);if(d)X.dyEv(k,d===5&&!c?5:d)}}});for(let z=0;z<2;z++)fin.forEach(([k,v])=>{const y=X.p9Run(k),d=y?v-X.day(k).find(x=>x.u===y.u).km:0;if(d)X.dyKm(k,d)});return n>0},
 fillWeek:k=>wk(k,(p,i)=>{WK7.fl(p,i);TN12.inh(p);T9.fill9(p)}),
 fillMonth:mk=>wk(X.today,p=>{for(let i=T9.wkN(p);i<T9.wkN(p)+14;i++){if(i>=p.W.length-1)PG5.blk(p,p.W.length,i+6);const K=T9.ks7(p,i);if(K[0].slice(0,7)>mk)break;if(K[6].slice(0,7)<mk||WK7.pl(p,i))continue;WK7.fl(p,i)}TN12.inh(p);T9.fill9(p)}),
 race:k=>{const r=PG5.rcs().find(r=>r.d===k);return r?{i:r.i,n:r.n,km:Math.round(PG5.rkm(k)||(X.nv()?Math.max(0,...r.k):0))}:null},
 off:k=>{const p=on();return!!(p&&p.off&&k>=p.off[0]&&k<p.off[1])},
 resting:()=>{const p=on();return!!(p&&p.off&&p.off[1]>X.today)},
 rest:(k,n)=>wk(k,()=>{A.k5rq();A.k5rb(k);A.k5rn(n);A.k5rs()}),
 restTo:()=>{const p=on();return p&&p.off&&p.off[1]||''},
 resume:()=>wk(X.today,()=>A.w7r()),
 // 따로 놓은 러닝(걷뛰기)이 있으면 계획의 목표에 그 몫이 빠져 있어, 한 번 더 맞춘다
 // 대회 앞의 주인지: 그 주만 바뀌고, 아니면 다음 주로 이어져 「매주」
 raceWeek:k=>{const i=at(k);return i<0||PG5.rcw(on(),i)>0},
 wkStep:(k,n)=>{if(X.nv())return wk(k,()=>A.w7x(n));const v=X.week(k).km,to=v+n;if(to<1)return false;wk(k,()=>A.w7x(n));let a=to;for(let i=0;i<5;i++){const e=to-X.week(k).km;if(!e)break;a+=e;X.wkSet(k,a)}return X.week(k).km!==v},
 // 하루를 고칠 때 다른 날의 거리가 따라 바뀌면 처음대로 돌려놓는다
 only:(k,f)=>{const D=X.week(k).days.filter(d=>d!==k&&d>=X.today),at_=d=>{const x=X.p9Run(d);return x?[(x.lg?'l':x.g),X.day(d).find(y=>y.u===x.u).km]:null},B=D.map(at_),r=f();if(r)for(let n=0;n<2;n++){let c=0;D.forEach((d,i)=>{const b=B[i],a=at_(d);if(b&&a&&a[0]===b[0]&&a[1]!==b[1]){X.dyKm(d,b[1]-a[1]);c=1}});if(!c)break}return r},
 wkSet:(k,v)=>wk(k,()=>A.w7v(v)),
 wkEq:(k,v)=>v==null?(p=>p&&wi(k)>=0?(WK7.get(p,wi(k)).eq?1:0):0)(on()):wk(k,()=>A.eq7(v)),
 wkDay:(k,g)=>wk(k,()=>A.ed7(W7[X.wd(k)],g)),
 moStep:(mk,n)=>wk(X.today,()=>{const a=TS.cm;TS.cm=mk+'-01';try{A.m7x(n)}finally{TS.cm=a}}),
 moSet:(mk,v)=>wk(X.today,()=>{const a=TS.cm;TS.cm=mk+'-01';try{A.m7g(v)}finally{TS.cm=a}}),
 // 똑같이 나눈 주에서 하루뿐인 쉬운 날의 거리를 바꾸면 휴대폰은 그날을 빠른 날로 바꿔 버린다: 그날 거리만 적는다
 dyKm:(k,n)=>{const p=on(),i=k<X.today?-1:at(k),q=i>=0&&!p.p.nv?WK7.get(p,i):null,d=T9.dw(k),x=q&&X.p9Run(k);if(x&&q.eq&&q.days.includes(d)&&!(q.hard||[]).includes(d)){const v=X.kmOf1(k,x.u)+n,w=X.week(k).km+n;return v<1||v>300?false:wk(k,()=>TN12.op(i,q=>{q.eq=1;q.dk={...(q.dk||{}),[d]:v};q.km=w}))}return dy(k,()=>A.dn12(n))},dyKind:(k,g)=>{const p0=on(),N=Object.keys(p0&&p0.nx||{}).filter(q=>q!==k&&wi(q)===wi(k)),r=dy(k,()=>A.dk12(g));N.forEach(q=>{if(X.p9Run(q)&&!dy(q,()=>A.dk12('x')))X.cutLast(q)});return r},cutLast:k=>X.calm(()=>{const p=on();if(!p)return false;p.nx={...p.nx,[k]:1};T9.fill9(p);Plan.save();T9.redo();return !X.p9Run(k)}),fixKm:L=>{for(let n=0;n<3;n++){let c=0;L.forEach(([k,v])=>{const x=X.p9Run(k),q=x?X.kmOf1(k,x.u):0;if(v&&q&&q!==v){X.dyKm(k,v-q);c=1}});if(!c)break}},putDay:(k,c)=>{let r=false;if(c.g){const id=P9.LID[c.g],o=X.ownRun(k),kmo=()=>{const x=X.p9Run(k)||X.ownRun(k);return x?X.kmOf1(k,x.u):0};if(X.first()){if(o)X.del(o.u);r=X.add(k,id,c.min)||r;const n=X.ownRun(k);if(n&&c.km&&kmo()!==c.km)X.ownKm(k,n.u,c.km-kmo())}else if(X.nv()||c.g==='w'||!X.pled(k)){r=X.addPl(k,id,c.min)||r;const n=X.pled(k)||X.nv()||c.g==='w'?null:X.ownRun(k);if(n&&c.km&&kmo()!==c.km)X.ownKm(k,n.u,c.km-kmo())}else r=!!X.only(k,()=>{if(o)X.del(o.u);const x=X.p9Run(k),g0=x?x.lg?'l':x.g:'';if(g0!==c.g&&'tfhr'.includes(c.g)&&kmo()>12)X.dyKind(k,'x');if(g0!==c.g||!X.p9Run(k))X.dyKind(k,c.g);for(let i=0;i<3&&kmo()&&kmo()!==c.km;i++)X.dyKm(k,c.km-kmo());return true})||r}
   if(c.gym.length&&!X.day(k).some(y=>y.k==='gym'))r=X.calm(()=>{c.gym.forEach(y=>{const n={...JSON.parse(JSON.stringify(y)),u:Plan.mk('str',y.id,y.m).u,hd:1};['done','did','pid','wk','lost','sk','tu','t'].forEach(q=>delete n[q]);(Plan.d[k]=Plan.d[k]||[]).push(n)});Plan.save();T9.redo();return true})||r;return r},wkBal:(k,v)=>wk(k,()=>A.bal12(v)),dyEv:(k,n)=>dy(k,()=>A.de12(n)),dyGym:k=>dy(k,()=>A.ds12()),
 dyRun:(k,u,n)=>dy(k,()=>A.do12(u,n)),dyMin:(k,u,n)=>dy(k,()=>A.dz12(u,n)),dyDel:(k,u)=>dy(k,()=>A.dr12(u)),
 ev:(k,u)=>{const x=(Plan.d[k]||[]).find(x=>x.u===u);return!!(x&&x.ev)},main:(k,u)=>{const x=(Plan.d[k]||[]).find(x=>x.u===u);return!!x&&x.src==='p9'&&!x.ev},
 segs:(k,u)=>{const x=(Plan.d[k]||[]).find(x=>x.u===u);if(!x||x.k!=='run'||!x.g)return[];let s;try{s=R9.sg(x)||T9.sg9({...x,k:'run'})}catch(e){}if(!s||!s.L)return[];const f=z=>({t:String(z.t).replace(/^(천천히|편하게)\s*/,'')||X.hm(z.m),g:z.n==='z'?x.g:z.n,m:z.m});const O=s.L.map(f);if(s.rep)O.push({t:`${s.pair[0].t} ${s.rep}회`,g:x.g,r:(z=>/\d/.test(z.t)?z.t:X.hm(z.m))(f(s.pair[1]))});if(s.end)O.push(...s.end.map(f));return O.map(z=>({...z,t:/\d/.test(z.t)?z.t:X.hm(z.m)}))},
 pace:g=>{const p=on();if(!p||g==='w'||g==='h')return'';const nb=p.p.nv,v=nb?P9.v0(P9.DM[10],3600):P9.v0(P9.DM[p.p.dist],/[el]/.test(g)?p.p.r||p.p.goal:p.p.goal);const b=P9.band(v,g,nb?10:p.p.dist);return`${X.pf(Math.min(...b))}~${X.pf(Math.max(...b))}`},
 stage:()=>{const p=on();return p?WK7.stg(p.p.run):''},
 // 기록 창과 처음의 「지금 수준」
 /* 훈련을 아직 안 만든 PC: 휴대폰에서 적은 내 기록(계정에서 받은 것) */
 me9:()=>{const m=S.me9;return X.first()&&m&&m.now&&PG5.NM[m.dist]?m:null},
 rcOpen:()=>X.calm(()=>{if(X.first()){const h=TN12.RC;try{R.train({t:'prog'})}catch(e){}if(!TN12.RC)A.rc12();const m=X.me9();if(!h&&TN12.RC)Object.assign(TN12.RC,{nv:0,d:m?m.dist:10,t:m?m.now:3600})}else A.rc12()}),
 rc:()=>{const r=TN12.RC;if(!r)return null;const nb=r.nv,m=r.m&&!nb,v=nb?P9.v0(P9.DM[10],3600):P9.v0(P9.DM[r.d],r.t),g=!nb&&r.g?P9.v0(P9.DM[r.d],r.g):v,val=m?r.g||r.t:r.t,L=(PG5.RGL||{})[r.d];return{nv:!!nb,m:!!m,lo:nb?(r.run||1.5)===1.5:!!L&&r.t<=L[0],hi:nb?r.run>=30:!!L&&r.t>=L[1],d:r.d,g:r.g,none:m&&!r.g,v:PG5.clk(val),p:X.pf(val/(P9.DM[r.d]/1000)),stg:WK7.stg(r.run),mn:r.mn||20,P:[['e','이지런',v],['l','롱런',v],['t','템포런',g],['f','인터벌',g],['r','레이스페이스',g]].map(([k,n,z])=>{const b=P9.band(z,k,nb?10:r.d);return{g:k,n,p:`${X.pf(Math.min(...b))}~${X.pf(Math.max(...b))}`}})}},
 offNv:(k,g)=>{const W=X.week(k).days.filter(d=>d>=X.today),D=W.filter(d=>!X.jmOn(d)),had=W.filter(d=>X.p9Run(d));X.rcOpen();if(!TN12.RC)return false;X.rcDo('d','10');if(!X.rcOk()||X.nv())return false;D.forEach(d=>{const y=X.p9Run(d),want=d===k||had.includes(d);if(want&&!y)X.dyKind(d,'e');else if(!want&&y)X.dyKind(d,'x')});/* 정모 날에 없던 훈련이 새로 얹히면 뺀다 */W.forEach(d=>{const y=X.jmOn(d)&&!had.includes(d)&&X.p9Run(d);if(y)X.dyKind(d,'x')});X.dyKind(k,g);return true},
 rcDo:(n,...a)=>X.calm(()=>{A[{m:'rcm12',d:'rcd12',t:'rct12',s:'rcs12',g:'rcg12'}[n]](...a)}),
 // 첫 계획을 실행 취소하면 훈련 화면이 쥔 기록 창이 남는다: 처음 것으로 표시하지 않으면 휴대폰이 「고치기」로 알고 아무것도 안 짠다
 rcOk:()=>X.calm(()=>{const a=JSON.stringify(S.p9);if(X.first()&&TN12.RC)TN12.RC.f=1;A.rc12o();T9.redo();return a!==JSON.stringify(S.p9)}),
 // 저장하지 않고 미리: 진짜로 짜 본 뒤 한 글자도 남기지 않고 되돌린다. 그사이 저장소에는 쓰지 않는다
 rcPeek:f=>{const r0=TN12.RC;if(!r0)return null;const r={...r0},ls=Storage.prototype.setItem,e={...PG5.E5},z={...T9.W9},n=stack.map(x=>x),tb=tab,o=TS.t,nl=NAV.L.slice(),sp=S.plan,b9=S.p9.L.map(p=>[p.id,'b9'in p]);let w=null;Storage.prototype.setItem=()=>{};try{X.tx(()=>{X.rcOk();w=f();return false})}finally{S.plan=sp;S.p9.L.forEach(p=>{if(b9.some(q=>q[0]===p.id&&!q[1]))delete p.b9});Storage.prototype.setItem=ls;for(const[a,b]of[[PG5.E5,e],[T9.W9,z]]){for(const k in a)if(!(k in b))delete a[k];Object.assign(a,b)}stack.splice(0,stack.length,...n);tab=tb;TS.t=o;NAV.L=nl;if(!TN12.RC)X.rcOpen();if(TN12.RC){const c=TN12.RC;for(const k in c)delete c[k];Object.assign(c,r)}}return w},
 // 빠른 날 수와 롱런 종류. 휴대폰의 수정 창이 쓰는 셈(fd7, lvlk)을 그대로
 wkMix:k=>{const p=on(),i=wi(k);if(!p||i<0||p.p.nv||!p.W[i])return null;const g=WK7.get(p,i),R=PG5.gen(g,i).R,K=T9.ks7(p,i),L=g.long[0],h=R.filter(x=>'tfhr'.includes(x.g)),D=d=>K[W7.indexOf(d)],lk=d=>D(d)<X.today||(Plan.d[D(d)]||[]).some(x=>x.k==='run'&&x.done),lo=h.filter(x=>lk(x.d)).length,mx=Math.min(3,PG5.fdcap(g),lo+g.days.filter(d=>d!==L&&!lk(d)).length),l=R.find(x=>x.lg);return{n:h.length,lo,mx:Math.max(mx,h.length),lk:g.lk||'e',long:!!l&&!lk(l.d),past:K[6]<X.today}},
 wkMixSet:(k,f,ok)=>X.calm(()=>{const i=at(k);if(i<0)return false;const p=on(),E=PG5.E5,e={...E};try{E.i=i;E.d=null;E.pi=null;E.p=WK7.get(p,i);f(E.p);if(!ok(PG5.gen(E.p,i),E.p))return false;const q=E.p;E.p=null;WK7.put(p,i,q);p.pl=p.pl||{};p.pl[i]=1;p.tg&&delete p.tg[i];T9.fill9(p);T9.redo();return true}finally{for(const n in E)if(!(n in e))delete E[n];Object.assign(E,e)}})
});
X.calm(()=>{try{R.set9&&R.set9({})}catch(e){}})}

/* ══ 기능: 어떤 화면에도 붙는다. 화면(DOM)을 만지지 않는다
   읽기는 값을 주고, 바꾸기는 {say:알릴 말, run:하는 함수}를 준다. 화면은 pc_.act(p.say,p.run,칸들), 화면이 없으면 pc_.F.go(p) */
const F=P.F=P.F||{};
F.go=p=>{if(!p)return{ok:false,say:''};const r=X.tx(p.run);if(!r)return{ok:false,say:X.said()};let u=0;return{ok:true,say:typeof p.say==='function'?p.say():p.say,back:()=>{if(!u){u=1;X.undo(r)}}}};
const NM_={e:['이지런','편하게'],l:['롱런','길게'],t:['템포런','숨차게'],f:['인터벌','빠르게 반복'],h:['힐 트레이닝','오르막'],r:['레이스페이스','대회처럼'],x:['휴식',''],w:['달리기와 걷기','번갈아 반복']},plan0=(say,run)=>({say,run}),plan=(say,run,mp)=>({say,run:()=>X.keepT(run,mp)}),wdn=k=>X.wn(k)+'요일',SG=g=>({x:'휴식',e:'편하게',h:'빠르게'})[g];
// 한 주의 셈을 부르는 일: 계획을 아직 안 짠 사람이면 지금 기록으로 먼저 짠다
// 이미 넣어 둔 러닝이 있으면 그 날과 종류와 합을 그대로 살리고, 나머지 날은 쉬는 날로 둔다
const C=f=>()=>{if(X.first()){const D=X.week(X.today).days.filter(k=>k>=X.today),own=D.map(k=>{const o=X.ownRun(k);return o?[k,X.day(k).find(x=>x.u===o.u).g,o.u,X.kmOf1(k,o.u)]:null}).filter(Boolean),km=X.week(X.today).km;
  own.forEach(o=>X.del(o[2]));const n0=!TN12.RC;X.rcOpen();/* 취소한 뒤 다시 누르면 휴대폰은 「입문」부터 묻는다: 앞서 고른 수준을 그대로 */if(TN12.RC){if(n0)Object.assign(TN12.RC,X.rc0||{nv:0,d:10,t:3600});X.rc0={...TN12.RC}}if(!X.rcOk())return false;
  if(own.length){D.forEach(k=>{if(X.jmOn(k))return;const o=own.find(q=>q[0]===k),x=X.p9Run(k),g=x?x.lg?'l':x.g:'x';if(o&&'eltfhr'.includes(o[1])){if(g!==o[1])X.dyKind(k,o[1])}else if(o)X.addPl(k,P9.LID[o[1]],40);else if(g!=='x')X.dyKind(k,'x')});/* 롱런을 고른 적이 없으면 똑같이 나눈다. 방금 옮겨 담은 날이 「손댄 날」로 남으면 나누기가 안 들어서 그 표시만 지운다 */if(!X.nv()){const p=T9.on9();if(p)delete p.hd4;X.wkEq(X.today,1);/* 롱런을 골랐으면 롱런이 가장 길게 */const l=own.find(o=>o[1]==='l');if(l){X.wkEq(X.today,0);const x=X.p9Run(l[0]);if(!x||!x.lg)X.dyKind(l[0],'l');if(p)delete p.hd4}}if(!X.nv()&&km&&X.week(X.today).km!==km)X.wkSet(X.today,km)}}return f()};
/* 못 한 지난 훈련은 넣을 때의 시간으로 거리를 센다: 계획이 생기면 계획의 하루치(5km)로 바뀌어 100분도 5km로 보였다(350) */
const pastKm=(k,x)=>{if(k>=X.today||x.k!=='run'||x.done||x.race||X.nv())return x;const r=(Plan.d[k]||[]).find(y=>y.u===x.u);return r&&r.jm==null?{...x,km:NM7.val(r,k)}:x};
const TR=F.train={
 unit:()=>X.nv()?'분':'km',
 isFirst:()=>X.first(),isResting:()=>X.resting(),isBlank:k=>X.blank(k),
 day:k=>{const L=X.seen(k).map(x=>pastKm(k,x)),r=X.race(k),runs=L.filter(x=>x.k==='run'),gyms=L.filter(x=>x.k==='gym'),ok=x=>x.done&&(x.k==='gym'||X.linked),main=runs.find(y=>X.main(k,y.u))||runs[0]||null,min=runs.reduce((t,x)=>t+x.min,0),km=+(runs.reduce((t,x)=>t+x.km,0)+(r&&!runs.some(x=>x.race)?r.km:0)).toFixed(1),off=X.off(k);
  return{k,past:k<X.today,today:k===X.today,name:`${X.md(k)} ${wdn(k)}`,L,runs,gyms,race:r,main,first:runs.find(x=>!ok(x))||runs[0]||gyms[0]||null,km,min,value:X.nv()?min:km,done:L.length>0&&L.every(ok),off,can:k>=X.today&&!r&&!off&&!(main&&ok(main)),isDone:ok}},
 week:k=>{const w=X.week(k),D=w.days.map(TR.day);return{d0:w.d0,days:D,km:w.km,ran:X.linked?w.done:0,pl:w.pl,value:X.nv()?D.reduce((t,d)=>t+d.min,0):w.km,unit:TR.unit(),name:TR.weekName(k),now:w.now,past:w.days[6]<X.today,fin:w.days.every(d=>d<X.today||d===X.today&&(R=>R.length&&R.every(x=>x.done))(X.day(d).filter(x=>x.k==='run')))/* 더 뛸 날이 없는 주(564) */,blank:X.blank(k),count:D.reduce((n,d)=>n+d.L.length,0)}},
 month:(y,m)=>{const M=X.month(y,m);return{y,m,mk:M.mk,km:M.km,ran:X.linked?M.done:0,pl:M.pl,weeks:M.weeks.map(W=>({d0:W[0],days:W,km:X.week(W[0]).km})),blank:M.weeks.some(w=>w[6]>=X.today&&w.some(k=>k.slice(0,7)===M.mk)&&X.blank(w[0]))}},
 weekName:k=>{const w=X.week(k),n=Math.round((Date.parse(w.d0)-Date.parse(X.week(X.today).d0))/6048e5),a=w.days[0],b=w.days[6],m=z=>+z.slice(5,7);return n===0?'이번 주':n===1?'다음 주':n===-1?'지난주':`${m(a)}월 ${X.dd(a)}일~${m(a)===m(b)?'':m(b)+'월 '}${X.dd(b)}일`},
 where:(k,near)=>near&&X.week(k).d0===X.week(near).d0?wdn(k):X.md(k),
 record:()=>{const g=X.goal();return X.nv()?{nv:true,n:'입문'}:g?{nv:false,n:g.n,time:g.s.split(' ').pop(),aim:g.aim}:(m=>m?{nv:false,n:PG5.NM[m.dist],time:PG5.clk(m.now),aim:false}:null)(X.me9())},
 kinds:k=>{const x=TR.day(k).main,g=x?x.g:'x';return['e','l','t','f','h','r','x'].map(a=>({g:a,n:NM_[a][0],how:NM_[a][1],on:a===g}))},
 list:()=>X.kinds().map(x=>({g:x.g,id:x.id,n:NM_[x.g][0],how:NM_[x.g][1],hard:'tfhr'.includes(x.g),pace:X.pace(x.g)})),
 parts:(k,u)=>{const x=X.day(k).find(x=>x.u===u);return x?X.segs(k,u).map(q=>({t:q.t,main:q.g===x.g,n:q.g===x.g?x.n:'조깅',rest:q.r||'',pace:q.g===x.g&&!'eh'.includes(x.g)?x.pace:q.g==='e'?X.pace('e'):''})):[]},
 // 하루 고치기
 dayKm:(k,n)=>plan(`${TR.where(k)} 훈련을 변경했어요`,()=>{const o=X.ownRun(k);return X.first()||o&&!X.p9Run(k)?!!o&&X.ownKm(k,o.u,+n):X.only(k,()=>X.dyKm(k,+n))}),
 dayKind:(k,g)=>plan(g==='x'?`${wdn(k)}을 휴식일로 바꿨어요`:`${TR.where(k)} ${NM_[g][0]}`,()=>X.first()?X.ownKind(k,g):X.nv()&&'eltfhr'.includes(g)?X.offNv(k,g):/* 길게 뛰던 날을 빠른 날로: 한 주 거리는 그대로, 남는 거리는 다른 날이 나눈다 */'tfhr'.includes(g)&&TR.day(k).km>12?X.dyKind(k,g):X.only(k,()=>{/* 똑같이 나눈 주에서는 롱런이 이지런으로 나온다: 롱런을 고르면 그 나누기를 끈다 */const e=g==='l'&&!X.nv()&&X.wkEq(k)&&X.wkEq(k,0);return X.dyKind(k,g)||e})),
 evening:(k,n)=>plan(+n?`${TR.where(k)} 러닝을 변경했어요`:'러닝을 삭제했어요',()=>X.first()?X.ownEv(k,+n):X.dyEv(k,+n)),
 addGym:k=>plan(`${TR.where(k)} 헬스를 추가했어요`,()=>X.dyGym(k)),
 runKm:(k,u,n)=>X.first()?plan0('훈련을 변경했어요',()=>X.ownKm(k,u,+n)):X.ev(k,u)?plan('훈련을 변경했어요',()=>X.dyEv(k,+n)):plan0('훈련을 변경했어요',()=>X.dyRun(k,u,+n)),
 gymMin:(k,u,n)=>plan0('헬스를 변경했어요',()=>X.dyMin(k,u,+n)),
 remove:(k,u)=>X.first()?plan0('삭제했어요',()=>X.del(u)):X.ev(k,u)?plan('삭제했어요',()=>X.dyEv(k,0)):plan0('삭제했어요',()=>X.dyDel(k,u)),
 add:(k,g,min)=>{const x=X.kinds().find(x=>x.g===g);return plan(`${TR.where(k)} ${x.n} ${min}분`,()=>X.only(k,()=>X.addPl(k,x.id,+min)))},
 addMany:(ks,g,min)=>{const x=X.kinds().find(x=>x.g===g);return plan(`${x.n} ${ks.length}일에 추가했어요`,()=>ks.length>0&&ks.every(k=>X.addPl(k,x.id,+min)))},
 canAdd:k=>{if(k<X.today||X.race(k))return'';const L=X.day(k).filter(x=>x.k==='run');return L.some(x=>x.done||x.jm)?'':L.length?'변경':'추가'},
 // 하는 시각. 'HH:MM', 비우면 시각 없음
 time:(k,u)=>X.timeOf(k,u),setTime:(k,u,t)=>plan0(t?`${TR.where(k)} ${+t.slice(0,2)}시${t.slice(3)==='00'?'':' '+t.slice(3)+'분'}`:'시각을 지웠어요',()=>(!t||/^([01]\d|2[0-3]):[0-5]\d$/.test(t))&&X.setTime(k,u,t||'')),
 // 옮기기와 복사
 canMove:(a,b)=>X.canMv(a,b),
 // 하나만 옮기기(헬스, 저녁 러닝, 못 한 지난 훈련)
 canMoveOne:(a,u,b)=>X.canIt(a,u,b),
 movable:(k,x)=>!!x&&!x.done&&!x.race&&!x.jm&&!X.off(k)&&!X.race(k),
 moveOne:(a,u,b)=>{const w=X.canIt(a,u,b);return w?plan(w==='맞바꾸기'?`${TR.where(a,b)}과 ${TR.where(b,a)}의 헬스를 맞바꿨어요`:`${TR.where(b,a)}로 이동했어요`,()=>X.mvIt(a,u,b)):null},
 move:(a,b)=>{const w=X.canMv(a,b);return w?plan(w==='이동'?`${TR.where(b,a)}로 이동했어요`:`${TR.where(a,b)}과 ${TR.where(b,a)}을 맞바꿨어요`,()=>X.mvPl(a,b),{[a]:b,[b]:a}):null},
 canCopyWeek:(a,b)=>X.week(a).d0!==X.week(b).d0&&X.week(b).days[6]>=X.today&&X.week(a).km>0?'복사':'',
 copyWeek:(a,b)=>plan(`${TR.weekName(b)}에 복사했어요`,()=>X.cpWeek(a,b)),
 /* 복사와 붙여넣기(373). 뜬 것 = [{o:첫 날에서 며칠 뒤,g,km,min,gym}]. 붙일 수 없는 날(지난 날, 대회, 쉬는 날, 끝낸 날)은 건너뛴다 */
 clip:ks=>{const K=[...ks].sort();return K.map(k=>{const d=TR.day(k),x=d.main&&!d.main.race&&!d.main.rx?d.main:null;return{o:Math.round((Date.parse(k)-Date.parse(K[0]))/864e5),g:x?x.g:'',km:x?x.km:0,min:x?x.min:0,gym:d.gyms.map(y=>X.raw(k,y.u)).filter(Boolean).map(y=>JSON.parse(JSON.stringify(y)))}}).filter(c=>c.g||c.gym.length)},
 pasteTo:(C,k)=>C.map(c=>({c,k:X.d(k,c.o)})).filter(z=>z.k>=X.today&&!X.race(z.k)&&!X.off(z.k)&&!X.day(z.k).some(y=>y.done)),
 paste:(C,k)=>{const L=TR.pasteTo(C,k);return L.length?plan(L.length<C.length?`${C.length}일 가운데 ${L.length}일에 붙여넣었어요`:L.length>1?`${L.length}일에 붙여넣었어요`:`${TR.where(L[0].k)}에 붙여넣었어요`,()=>{const r=L.map(z=>X.putDay(z.k,z.c)).some(Boolean);if(r&&!X.first()&&!X.nv())X.fixKm(L.map(z=>[z.k,z.c.km]));return r}):null},
 wipe:ks=>{const K=[...ks].filter(k=>k>=X.today&&!X.race(k)&&X.day(k).some(y=>!y.done));return K.length?plan(K.length>1?`${K.length}일 훈련을 삭제했어요`:`${TR.where(K[0])} 훈련을 삭제했어요`,()=>K.map(k=>{let r=false;const o=X.ownRun(k);if(o)r=X.del(o.u)||r;if(X.p9Run(k)){r=X.dyKind(k,'x')||r;if(X.p9Run(k))r=X.cutLast(k)||r}X.day(k).filter(y=>y.k==='gym'&&!y.done).forEach(y=>{r=X.del(y.u)||r});return r}).some(Boolean)):null},
 // 끌어 옮기기의 규칙 한 벌. from, to = ['day',날] ['week',첫날] ['run',갈래글자]. 놓을 수 없으면 ''
 canDrop:(a,b)=>a[0]==='day'?b[0]==='day'?X.canMv(a[1],b[1]):'':a[0]==='it'?b[0]==='day'?X.canIt(a[1],a[2],b[1]):'':a[0]==='week'?TR.canCopyWeek(a[1],b[1]):a[0]==='run'&&b[0]==='day'?TR.canAdd(b[1]):'',
 drop:(a,b,min)=>!TR.canDrop(a,b)?null:a[0]==='day'?TR.move(a[1],b[1]):a[0]==='week'?TR.copyWeek(a[1],b[1]):TR.add(b[1],a[1],min||45),
 // 한 주와 한 달
 weekKm:(k,n)=>plan(()=>{const w=TR.week(k);return`${X.raceWeek(k)?w.name:'매주'} ${w.value}${w.unit}으로 변경했어요`.replace('km으로','km로')},C(()=>X.wkStep(k,+n))),
 weekKmSet:(k,v)=>plan(()=>`${X.raceWeek(k)?TR.weekName(k):'매주'} ${X.week(k).km}km로 변경했어요`,C(()=>X.weekKm(k,v))),
 weekFill:k=>plan(`${TR.weekName(k)} 훈련을 짰어요`,C(()=>X.fillWeek(k)||X.week(k).km>0)),
 weekEven:k=>!!X.wkEq(k),
 weekShape:(k,even)=>plan(even?'똑같이 나눴어요':'롱런을 길게 바꿨어요',C(()=>X.wkEq(k,even?1:0))),
 weekEdit:k=>X.week(k).days.map(d=>{const D=TR.day(d),x=D.runs[0],why=D.past?(x&&D.isDone(x)?'완료':'지난 날'):D.race?'대회':D.runs.some(y=>y.jm)?'정모':D.off?'쉬는 중':x&&x.done?'완료':'';return{k:d,n:X.wn(d),dd:X.dd(d),on:!x?'x':'elw'.includes(x.g)?'e':'h',opt:X.nv()?[['x','휴식'],['e','러닝']]:[['x','휴식'],['e','편하게'],['h','빠르게']],why,value:D.value}}),
 weekDay:(k,g)=>plan(`${wdn(k)} ${SG(g)}`,()=>X.wkDay(k,g)),
 monthKm:(y,m,n)=>plan(()=>`${m}월 ${X.month(y,m).km}km로 변경했어요`,C(()=>X.moStep(X.month(y,m).mk,+n))),
 monthKmSet:(y,m,v)=>plan(()=>`${m}월 ${X.month(y,m).km}km로 변경했어요`,C(()=>X.moSet(X.month(y,m).mk,+v))),
 monthFill:(y,m)=>plan(`${m}월 빈 주를 채웠어요`,C(()=>X.fillMonth(X.month(y,m).mk))),
 rest:(k,n)=>plan(`${n}일 쉬어요`,C(()=>X.rest(k,+n))),
 restBack:(k,n)=>X.d(k,+n),restTo:()=>X.restTo(), // 쉬는 중일 때 다시 뛰는 날
 resume:()=>plan('오늘부터 재개했어요',()=>X.resume()),
 // 기록과 지금 수준: 여는 것부터 완료까지 한 벌(완료 전에는 아무것도 안 바뀐다)
 recOpen:()=>{X.rcOpen();return X.rc()},recRead:()=>X.rc(),recSet:(n,v)=>{X.rcDo(n,...(v==null?[]:[v]));return X.rc()},recSave:first=>plan(first?'이번 주 훈련을 짰어요':'기록을 변경했어요',()=>first?(X.rcOk(),!X.first()):X.rcOk()),
 // 저장하기 전에, 지금 고른 기록으로 짠 이번 주. 꼴은 week()와 같다. recOpen 뒤에. 고른 것이 없으면 null
 recWeek:()=>X.rcPeek(()=>TR.week(X.today)),
 // 빠른 날 수(0~3)와 롱런 종류(e LSD, b 점점 빠르게, r 끝만 대회 페이스, s 대회 페이스 3회). 둘째를 비우면 읽기: {on, list:[{v, n, on, ok}]}. 입문은 null
 // 고른 일수만 빠른 훈련으로: 이지런인 날 가운데 서로, 그리고 롱런과 대회에서 가장 먼 날을 인터벌, 템포런, 힐 차례로. 거리와 나머지 날은 그대로
 fast:(k,n)=>{if(X.nv())return null;const D=X.week(k).days,H=x=>!!x&&'tfhr'.includes(x.g||'-'),I=D.map((d,i)=>{const t=TR.day(d);return{d,i,x:t.main,race:!!t.race,lk:!t.can||t.runs.some(y=>y.jm||y.done)}}),F=I.filter(z=>H(z.x)&&!z.race),L=F.filter(z=>z.lk),E=I.filter(z=>!z.lk&&z.x&&z.x.g==='e'&&!z.x.lg),past=D[6]<X.today,mx=Math.max(F.length,Math.min(3,F.length+E.length));
  if(n==null)return{on:F.length,list:[...Array(Math.max(3,F.length)+1).keys()].map(v=>({v,n:v?v+'일':'없음',on:v===F.length,ok:!past&&v>=L.length&&v<=mx}))};
  n=+n;if(past||n===F.length||n<L.length||n>mx)return plan('',()=>false);
  const ch=[];if(n<F.length)F.filter(z=>!z.lk).sort((a,b)=>'hrtf'.indexOf(a.x.g)-'hrtf'.indexOf(b.x.g)||b.i-a.i).slice(0,F.length-n).forEach(z=>ch.push([z.d,'e']));
  else{const fix=I.filter(z=>H(z.x)||z.race||z.x&&(z.x.lg||z.x.g==='l')).map(z=>z.i),m=n-F.length;let B=null;const go_=(a,S_)=>{if(S_.length===m){const A_=[...fix,...S_.map(z=>z.i)].sort((x,y)=>x-y),gp=A_.slice(1).map((v,q)=>v-A_[q]),v=[Math.min(9,...gp),-gp.filter(q=>q<2).length];if(!B||v[0]>B.v[0]||v[0]===B.v[0]&&v[1]>B.v[1])B={v,S_};return}for(let q=a;q<E.length;q++)go_(q+1,[...S_,E[q]])};go_(0,[]);
   const G=['f','t','h'].filter(g=>!F.some(z=>z.x.g===g));B.S_.forEach((z,q)=>ch.push([z.d,G[q]||'t']))}
  ch.sort((a,b)=>a[0]<b[0]?-1:1);
  return plan(()=>`빠른 날 ${n?n+'일':'없음'}: `+ch.map(([d,g])=>`${X.wn(d)} ${NM_[g][0]}`).join(', '),()=>{const w=X.week(k).km,f=X.first(),r=ch.map(([d,g])=>f?X.ownKind(d,g):X.dyKind(d,g)).some(Boolean);if(r&&!f)X.wkBal(k,w);return r})},
 long:(k,v)=>{const m=X.wkMix(k),L=PG5.LK;if(v==null)return m&&{on:m.lk,list:L.map(([a,n])=>({v:a,n,on:a===m.lk,ok:!m.past&&m.long}))};return plan(()=>`${TR.weekName(k)} 롱런 ${(L.find(x=>x[0]===v)||[])[1]}`,C(()=>!!m&&!m.past&&m.long&&v!==m.lk&&L.some(x=>x[0]===v)&&X.wkMixSet(k,()=>A.lvlk(v),(g,q)=>q.lk===v)))}
};

/* ── 말과 모양 */
const KN=NM_,SH={'레이스페이스':'레이스','힐 트레이닝':'힐','힐':'힐','달리기와 걷기':'걷기'},mt=()=>X.linked;
const T=X.today,done=x=>x.done&&(x.k==='gym'||mt()),rn=(x,n,c='')=>`<b class="pc_rn ${c}" data-g="${x.g}" ${x.k==='run'?`data-mean="${esc(x.n)}"`:''}>${esc(n||x.n)}</b>`;
const un=t=>esc(t).replace(/[가-힣]+/g,m=>`<small>${m}</small>`);
const S0=()=>P.st.train,D=k=>{const d=TR.day(k);return{k,L:d.L,run:d.runs,gym:d.gyms,race:d.race,km:d.km,x:d.first,all:d.done}};
const wkn=TR.weekName;
const dmin=k=>D(k).run.reduce((t,x)=>t+x.min,0),um=()=>X.nv()?'분':'km',val=k=>X.nv()?dmin(k):D(k).km;
const tag=()=>mt()?'':'<span class="pc_tag tr_tag">이 기기에만</span>';
const ALL=['train.left','train.week','train.day'],dr=(...a)=>P.draw(...(a.length?a:ALL.filter(x=>P.has(x.split('.')[1]))));
const go=p=>p?act(p.say,p.run):false,act=(t,f)=>{const r=P.act(typeof t==='string'?t:'',f,ALL.filter(x=>P.has(x.split('.')[1])));if(r&&typeof t==='function')P.say(t(),1);if(P.win_.some(w=>w.id==='tr_day'))P.redraw('tr_day');return r};
const st3=(v,u,a,b,o={})=>`<div class="pc_num tr_st ${o.c||''}"><button class="pc_ib tr_pm" data-do="${a}" aria-label="줄이기" ${o.no?'disabled':''}>${ic('minus',22)}</button><b class="pc_n ${o.t||'pc_t2'}">${v}<small>${u}</small></b><button class="pc_ib tr_pm" data-do="${b}" aria-label="늘리기" ${o.no?'disabled':''}>${ic('plus',22)}</button></div>`;
const busy=s=>s.left==='edit'||s.left==='first';

/* ── 월간 */
const month=(s,z,alt)=>{const M=X.month(s.y,s.m),L=P.lay('train'),h=L.mr,mk=M.mk,lines=h>=94?3:2,sel=X.week(s.k0).d0,w=(alt||z.k==='p'?L.c[0]:L.c[0])-40;
 return`<div class="tr_cal tr_l${lines} ${w<460?'tr_nr':''}" style="--mr:${h}px"><div class="tr_wd">${[...'일월화수목금토'].map(x=>`<span>${x}</span>`).join('')}<span>km</span></div>${M.weeks.map(W=>{const w0=X.week(W[0]);return`<div class="tr_wr ${W[0]===sel?'on':''}" data-drop="week|${W[0]}">${W.map(k=>{const d=D(k),x=d.race?{g:'c',n:'대회',k:'race'}:d.x,o=k.slice(0,7)!==mk,mv=x&&x.k==='run'&&k>=T&&!done(x);return`<button class="tr_c ${o?'tr_o':''} ${x?'tr_has':''}" data-do="tr_go|${k}" data-drop="day|${k}" ${mv?`data-grab="day|${k}"`:''} aria-label="${X.md(k)} ${X.wn(k)}요일 ${x?esc(x.n)+' '+(d.km?d.km+'km':'')+(d.all?' 완료':''):'휴식'}"><span class="tr_cd ${k===T?'pc_now':''}">${X.dd(k)}</span>${x?`<b class="pc_rn" data-g="${x.g}">${SH[x.n]||(x.k==='gym'?'헬스':esc(x.n.slice(0,3)))}</b>`:''}${x&&x.k!=='gym'&&val(k)?`<i class="pc_n ${d.all?'tr_ok':''}">${val(k)}</i>`:x&&x.k==='gym'?`<i class="pc_n">${x.min}<small>분</small></i>`:''}${x&&d.all&&lines===3&&w>=460?`<em class="pc_okk">${ic('check',14)}</em>`:''}</button>`}).join('')}<button class="tr_wk pc_n" data-do="tr_cp|${W[0]}" data-grab="week|${W[0]}" data-pass aria-label="${wkn(W[0])} 복사, ${w0.km}km" ${w0.km?'':'disabled'}>${X.nv()?W.reduce((t,k)=>t+dmin(k),0)||'':w0.km||''}</button></div>`}).join('')}</div>`};
const mhead=(s,z,tabs)=>{const M=X.month(s.y,s.m),nr=P.lay('train').c[0]<500;return`<div class="tr_h1 ${nr?'tr_nr':''}">${tabs}<div class="tr_nv"><button class="pc_ib" data-do="tr_mo|-1" aria-label="지난달">${ic('back',22)}</button><b class="pc_d pc_t4">${s.m}월</b><button class="pc_ib" data-do="tr_mo|1" aria-label="다음 달">${ic('right',22)}</button></div><span class="tr_sp"></span><button class="tr_mk" data-do="tr_mgoal" aria-label="${s.m}월 거리 수정" ${X.nv()||X.first()?'disabled':''}><b class="pc_n">${mt()&&M.done?`<i>${M.done}</i><span>/${M.km}</span>`:M.km}${nr?'':'<small>km</small>'}</b>${X.nv()||X.first()||nr?'':'<span class="tr_ed">수정</span>'}</button></div>`};
const tabsL=s=>`<div class="pc_tabs tr_tb" role="tablist"><button role="tab" data-do="tr_left|mon" aria-selected="${s.left!=='run'}">월간</button><button role="tab" data-do="tr_left|run" aria-selected="${s.left==='run'}">러닝</button></div>`,tabsA=s=>`<div class="pc_tabs tr_tb" role="tablist"><button role="tab" data-do="tr_alt|week" aria-selected="${s.alt!=='mon'}">주간</button><button role="tab" data-do="tr_alt|mon" aria-selected="${s.alt==='mon'}">월간</button></div>`;
const back=(t,x='')=>`<div class="tr_h1"><button class="pc_ib" data-do="tr_left|mon" aria-label="월간으로">${ic('back',24)}</button><h2 class="pc_t3 pc_d pc_1">${t}</h2><span class="tr_sp"></span>${x}</div>`;

/* ── 한 주 */
const whead=(s,z)=>{const L=P.lay('train'),w=X.week(s.k0),g=X.goal(),lo=L.hd<=120,v=X.nv()?w.days.reduce((t,k)=>t+dmin(k),0):w.km,no=X.first()||X.nv(),dn=mt()&&w.done&&!X.nv();
 const nav=`<div class="tr_nv"><button class="pc_ib" data-do="tr_wk|-1" aria-label="앞 주">${ic('back',22)}</button><b class="pc_d tr_wn">${wkn(s.k0)}</b><button class="pc_ib" data-do="tr_wk|1" aria-label="뒤 주">${ic('right',22)}</button></div>`,
 big=`<b class="tr_km"><span class="pc_n pc_t1 ${dn?'':'tr_one'}">${dn?w.done:v}</span>${dn?`<span class="pc_n tr_of">/ ${w.km}</span>`:''}<small>${um()}</small></b>`,
 pm=`<div class="tr_pmx"><button class="pc_ib tr_pm" data-do="tr_wkm|-1" aria-label="주간 거리 줄이기" ${no?'disabled':''}>${ic('minus',24)}</button><button class="pc_ib tr_pm" data-do="tr_wkm|1" aria-label="주간 거리 늘리기" ${no?'disabled':''}>${ic('plus',24)}</button></div>`,
 rc=`<button class="tr_rc" data-do="tr_rec" aria-label="기록 수정">${X.nv()?'<b>입문</b>':X.first()||!g?'<b>내 기록</b>':`<small>${g.aim?'목표':'기록'}</small><b>${g.n}</b><b class="pc_n">${g.s.split(' ').pop()}</b>`}</button>`,
 ed=X.first()?'':X.blank(s.k0)?`<button class="pc_btn s ${busy(s)?'':'f'}" data-do="tr_plan">${wkn(s.k0)==='이번 주'?'이번 주 짜기':wkn(s.k0)==='다음 주'?'다음 주 짜기':'이 주 짜기'}</button>`:w.days[6]<T?'<span class="tr_ph"></span>':`<button class="pc_btn s" data-do="tr_edit" aria-expanded="${s.left==='edit'}">수정</button>`;
 const alt=L.alt?tabsA(s):'';
 return lo?`<div class="tr_wh tr_lo" style="height:${L.hd}px"><div class="tr_h1">${alt}${nav}${tag()}<span class="tr_sp"></span>${rc}${ed}</div><div class="tr_h2">${big}<span class="tr_sp"></span>${pm}</div></div>`:`<div class="tr_wh" style="height:${L.hd}px"><div class="tr_h1">${alt}${nav}${tag()}<span class="tr_sp"></span>${rc}${ed}</div><div class="tr_h2">${big}<span class="tr_sp"></span>${pm}</div></div>`};
const wrow=(k,s,z,L)=>{const d=D(k),x=d.x,td=k===T,h=L.row,W=L.c[P.has('week')?L.names.indexOf('week'):0],two=h>=58||W<620||z.big,nv=X.nv(),n=d.race?rn({g:'c',k:''},d.race.n):!x?`<b class="tr_rest">${X.off(k)?'쉬는 중':'휴식'}</b>`:rn(x,nv&&x.g==='w'?X.stage():x.n),send=td&&!(mt()&&d.all),more=[...d.L.filter(y=>y!==x)].map(y=>`${rn(y)}${y.k==='gym'?` ${y.min}분`:''}`).join(' '),
 sub=d.race?'':x?x.k==='gym'?'':`${x.seg&&!(send&&(two?W<540:W<780))?`<i>${x.seg}</i>`:''}${x.pace?`<i class="pc_n">${x.pace}</i>`:''}`:'',mv=x&&x.k==='run'&&k>=T&&!done(x)&&!d.race,v=val(k);
 return`<li class="tr_r ${td?'tr_td':''} ${x||d.race?'':'tr_z'} ${s.k===k?'on':''} ${two?'tr_2':'tr_1'} ${W<520?'tr_w5':''}" style="height:${L.row}px" data-row data-item data-drop="day|${k}"><button class="tr_hit" data-do="tr_row|${k}" ${s.k===k?'aria-current="true"':''} aria-label="${X.md(k)} ${X.wn(k)}요일 ${x?esc(x.n):'휴식'}"><span class="tr_dt">${td?'<b class="pc_now">오늘</b>':`<b>${X.wn(k)}</b>`}<i class="pc_n">${X.dd(k)}</i></span><span class="tr_nm"><span class="tr_n1 pc_1">${n}${more?`<small class="tr_mo">${more}</small>`:''}</span>${sub?`<span class="tr_sb pc_1">${sub}</span>`:''}</span><span class="tr_v">${v?`<b class="pc_n">${v}</b><small>${um()}</small>`:x&&x.k==='gym'?`<b class="pc_n">${x.min}</b><small>분</small>`:''}</span></button>${send?`<button class="pc_btn s tr_send ${busy(s)?'':'f'}" data-do="send" data-pass>${P.phone}휴대폰으로</button>`:td?`<span class="tr_send tr_fin pc_okk">${ic('check',20)}<b>완료</b></span>`:''}${mv?`<button class="tr_grip" data-grab="day|${k}" data-handle data-do="tr_hold|${k}" aria-label="${X.wn(k)}요일 훈련 옮기기"><svg width="16" height="24" viewBox="0 0 16 24" aria-hidden="true">${[5,12,19].map(y=>`<circle cx="4" cy="${y}" r="2"/><circle cx="12" cy="${y}" r="2"/>`).join('')}</svg></button>`:x&&d.all?`<span class="tr_grip pc_okk">${ic('check',22)}</span>`:''}</li>`};
const week=(s,z)=>{const L=P.lay('train');return`<ul class="tr_wl" data-list>${X.week(s.k0).days.map(k=>wrow(k,s,z,L)).join('')}</ul>`};

/* ── 하루 */
const dhead=(s,z,o)=>{const k=s.k,t=`${X.md(k)} ${X.wn(k)}요일`;return o?`<div class="tr_h1"><h2 class="pc_t3 pc_d">${t}</h2></div>`:back(t)};
const dbody=(s,z)=>{const L0=P.lay('train'),win=P.win_.some(w=>w.id==='tr_day'),W=win?432:P.has('day')?L0.c[2]-40:P.has('left')?L0.c[L0.names.indexOf('left')]-40:432,ah=(win?640:L0.H||P.z().H)-(win?0:148),k=s.k,d=D(k),x=d.run.find(y=>X.main(k,y.u))||d.run[0],old=k<T,fx=old||d.race||x&&done(x)||X.off(k),nv=X.nv(),g=x?x.g:'x',L=nv?[['w','달리기와 걷기',''],['x','휴식','']]:Object.entries(KN).filter(([a])=>a!=='w').map(([a,b])=>[a,...b]),sg=x?X.segs(k,x.u):[],oth=d.run.filter(y=>y!==x);
 if(d.race)return`<div class="tr_dk"><p class="pc_t3 pc_d"><b class="pc_rn" data-g="c">${esc(d.race.n)}</b></p><b class="pc_n pc_t2 tr_big">${d.race.km}<small>km</small></b><button class="pc_btn" data-do="go|race">대회 보기</button></div>`;
 const n3=Math.max(1,sg.length)*52+(oth.length+d.gym.length)*60,kh=Math.max(ah<520?44:48,Math.min(80,Math.floor((ah-104-n3-24*2-30)/4)));return`<div class="tr_dk ${W<470?'tr_dc':''} ${kh>=62?'tr_dt2':''} ${ah<520?'tr_dlo':''}" style="--kh:${kh}px">${fx?`<div class="tr_do">${x?`<p class="pc_t3">${rn(x,'','pc_d')}</p><b class="pc_n pc_t2 tr_big">${nv?x.min:x.km}<small>${um()}</small></b>${done(x)?`<span class="pc_okk tr_fin">${ic('check',22)}<b>완료</b></span>`:''}`:`<p class="pc_t3 pc_d pc_mu">${X.off(k)?'쉬는 중':'휴식'}</p>`}</div>`:`<div class="tr_dn tr_db"><button class="pc_ib tr_pm" data-do="tr_dkm|-1" aria-label="줄이기" ${x?'':'disabled'}>${ic('minus',26)}</button><p><b class="pc_n">${x?nv?x.min:x.km:0}<small>${um()}</small></b>${x&&!nv?`<b class="pc_n tr_mi">${un(X.hm(x.min))}</b>`:''}</p><button class="pc_ib tr_pm" data-do="tr_dkm|1" aria-label="늘리기" ${x?'':'disabled'}>${ic('plus',26)}</button></div>
 <div class="tr_kd ${nv?'tr_k1':''}" role="group" aria-label="훈련 종류">${L.map(([a,n,b])=>`<button data-do="tr_kind|${a}" aria-pressed="${g===a}" class="${g===a?'on':''} k_${a}"><b class="pc_rn" data-g="${a==='x'?'':a}">${n}</b>${b?`<small>${b}</small>`:''}</button>`).join('')}</div>`}
 ${sg.length>1||x&&x.pace?`<ul class="tr_sg">${sg.length>1?sg.map(q=>`<li class="${q.g===x.g?'tr_mn':''}"><b class="pc_n">${un(q.t)}</b><span>${q.g===x.g?`${rn({g:x.g,k:''},x.n)}${q.r?`<small>휴식 ${esc(q.r)}</small>`:''}`:'조깅'}</span><i class="pc_n">${q.g===x.g&&!'eh'.includes(x.g)?x.pace:q.g==='e'?X.pace('e'):''}</i></li>`).join(''):`<li class="tr_mn"><b class="pc_n">${un(X.hm(x.min))}</b><span>${rn({g:x.g,k:''},x.n)}</span><i class="pc_n">${x.pace}</i></li>`}</ul>`:''}
 ${oth.length||d.gym.length?`<ul class="tr_ot">${oth.map(y=>[y,X.ev(k,y.u)]).map(([y,e])=>`<li>${rn(y,y.n)}${old||done(y)?`<b class="pc_n">${y.km}<small>km</small></b>`:`<div class="pc_num"><button class="pc_ib" data-do="${e?'tr_ev|-1':`tr_or|${y.u}|-1`}" aria-label="줄이기">${ic('minus',20)}</button><b class="pc_n pc_t4">${y.km}<small>km</small></b><button class="pc_ib" data-do="${e?'tr_ev|1':`tr_or|${y.u}|1`}" aria-label="늘리기">${ic('plus',20)}</button></div><button class="pc_ib" data-do="${e?'tr_ev|0':`tr_x|${y.u}`}" aria-label="삭제">${ic('x',20)}</button>`}</li>`).join('')}${d.gym.map(y=>`<li>${rn(y)}${old||done(y)?`<b class="pc_n">${y.min}<small>분</small></b>${done(y)?`<span class="pc_okk">${ic('check',20)}</span>`:''}`:`<div class="pc_num"><button class="pc_ib" data-do="tr_gm|${y.u}|-5" aria-label="줄이기">${ic('minus',20)}</button><b class="pc_n pc_t4">${y.min}<small>분</small></b><button class="pc_ib" data-do="tr_gm|${y.u}|5" aria-label="늘리기">${ic('plus',20)}</button></div><button class="pc_ib" data-do="tr_x|${y.u}" aria-label="삭제">${ic('x',20)}</button>`}</li>`).join('')}</ul>`:''}</div>`};
const dfoot=s=>{const k=s.k,d=D(k),x=d.run.find(y=>X.main(k,y.u))||d.run[0];if(k<T||d.race||X.off(k))return'';return`<div class="tr_df"><button class="pc_btn s" data-do="tr_mv|${k}" ${x&&!done(x)?'':'disabled'}>다른 날로</button>${X.nv()?'':`<button class="pc_btn s" data-do="tr_ev|5" ${x&&d.run.length<2?'':'disabled'}>러닝 추가</button>`}<button class="pc_btn s" data-do="tr_gym" ${d.gym.length?'disabled':''}>헬스 추가</button><button class="pc_btn s" data-do="tr_kind|x" ${x&&!done(x)?'':'disabled'}>삭제</button></div>`};

/* ── 러닝 목록 */
const RG=[['편하게','elw'],['빠르게','tfhr']],rbody=s=>{const K=X.kinds();return`<div class="tr_dn">${st3(s.min,'분','tr_rm|-5','tr_rm|5')}</div>${RG.map(([t,g])=>`<p class="pc_t6 tr_gh">${t}</p><div class="tr_rl" data-list>${K.filter(x=>g.includes(x.g)).map(x=>`<button class="pc_row" data-do="tr_run|${x.g}" data-grab="run|${x.g}" data-item><b class="pc_rn pc_d" data-g="${x.g}" data-mean="${x.n}">${x.n==='힐'?'힐 트레이닝':x.n}</b><small>${(KN[x.g]||['','번갈아 반복'])[1]}</small><span class="tr_sp"></span><i class="pc_n">${X.pace(x.g)}</i></button>`).join('')}</div>`).join('')}`};
const rfoot=s=>`<div class="tr_df"><button class="pc_btn s" data-do="tr_days" ${s.rk?'':'disabled'}>여러 날에 추가</button></div>`;

/* ── 한 주 수정 */
const ebody=s=>{const w=X.week(s.k0),nv=X.nv(),eq=X.wkEq(s.k0);return`${nv?'':`<div class="pc_tabs tr_eq" role="group"><button data-do="tr_eq|1" aria-pressed="${!!eq}">똑같이</button><button data-do="tr_eq|0" aria-pressed="${!eq}">롱런 길게</button></div>`}<ul class="tr_el">${w.days.map(k=>{const d=D(k),x=d.run[0],g=!x?'x':x.g==='l'||'ew'.includes(x.g)?'e':'h',no=k<T||X.off(k)||d.race||x&&x.done;return`<li><b>${X.wn(k)}</b><i class="pc_n">${X.dd(k)}</i>${no?`<span class="tr_e3 tr_no">${d.race?'대회':x&&done(x)?'완료':X.off(k)&&k>=T?'쉬는 중':'지난 날'}</span>`:`<span class="tr_e3" role="group" aria-label="${X.wn(k)}요일">${[['x','휴식'],['e',nv?'러닝':'편하게'],...(nv?[]:[['h','빠르게']])].map(([a,n])=>`<button data-do="tr_ed|${k}|${a}" aria-pressed="${g===a}" class="${g===a?'on':''}">${n}</button>`).join('')}</span>`}<em>${val(k)?`<b class="pc_n">${val(k)}</b><small>${um()}</small>`:''}</em></li>`}).join('')}</ul>`};
const efoot=()=>`<div class="tr_df"><button class="pc_btn" data-do="${X.resting()?'tr_resume':'tr_rest'}">${X.resting()?'훈련 재개':'훈련 쉬기'}</button><span class="tr_sp"></span><button class="pc_btn f" data-do="tr_left|mon">완료</button></div>`;

/* ── 기록과 지금 수준 */
const recb=f=>{const r=X.rc();if(!r)return'';return`<div class="tr_rcb">${f?'':`<div class="pc_tabs tr_eq"><button data-do="tr_rc|m|0" aria-pressed="${!r.m}">지금</button><button data-do="tr_rc|m|1" aria-pressed="${r.m}" ${r.nv?'disabled':''}>목표</button></div>`}<div class="pc_tabs tr_lv">${[['nv','입문'],[5,'5K'],[10,'10K'],[21,'하프'],[42,'풀코스']].map(([d,n])=>`<button data-do="tr_rc|d|${d}" aria-pressed="${r.nv?d==='nv':r.d===d}" ${d==='nv'&&r.m?'disabled':''}>${n}</button>`).join('')}</div><div class="tr_rv"><button class="pc_ib tr_pm" data-do="tr_rc|${r.nv?'s':'t'}|-1" aria-label="${r.nv?'짧게':'빠르게'}">${ic('minus',24)}</button><div><b class="${r.nv&&!/\d/.test(r.stg)?'pc_d':'pc_n'}">${r.nv?r.stg.replace(', ',' ').replace(/([가-힣]+) (\d+)분/g,'<small>$1</small>$2<small>분</small>'):r.none?'없음':r.v}</b><span class="pc_t6">${r.nv?`하루 ${r.mn}분`:r.none?'':r.p+'/km'}</span></div><button class="pc_ib tr_pm" data-do="tr_rc|${r.nv?'s':'t'}|1" aria-label="${r.nv?'길게':'느리게'}">${ic('plus',24)}</button></div><ul class="tr_pl">${r.P.map(x=>`<li><b class="pc_rn" data-g="${x.g}">${x.n}</b><i class="pc_n">${x.p}</i></li>`).join('')}</ul></div>`};

/* 뒤의 그림이 한 주 칸의 머리에 오게 자리를 잰다 */
const art=e=>{const b=document.querySelector('#pc .pc_bgi'),q=e.getBoundingClientRect();if(!b||!q.width)return;b.style.setProperty('--br',Math.max(0,Math.round(innerWidth-q.right)-(innerWidth-q.right>80?0:40))+'px');b.style.setProperty('--bw',Math.round(Math.max(640,Math.min(1040,q.width*1.45)))+'px')};
/* ── 등록 */
const LEFT={head:(s,z)=>s.left==='day'?dhead(s,z):s.left==='edit'?back(wkn(s.k0)+' 수정'):s.left==='first'?'<div class="tr_h1"><h2 class="pc_t3 pc_d">지금 수준</h2></div>':s.left==='run'?`<div class="tr_h1">${tabsL(s)}</div>`:mhead(s,z,tabsL(s)),body:(s,z)=>s.left==='day'?dbody(s,z):s.left==='edit'?ebody(s):s.left==='first'?recb(1):s.left==='run'?rbody(s):month(s,z),foot:s=>s.left==='day'?dfoot(s):s.left==='edit'?efoot():s.left==='first'?'<div class="tr_df"><span class="tr_sp"></span><button class="pc_btn f" data-do="tr_first">완료</button></div>':s.left==='run'?rfoot(s):'',after:(e,s)=>{e.dataset.v=s.left}};
P.reg('train',{
 init(s){Object.assign(s,{left:X.first()?'first':'mon',alt:'week',k0:T,k:null,y:+T.slice(0,4),m:+T.slice(5,7),min:45,rk:''})},
 enter(s){if(X.first()){s.left='first';X.rcOpen()}else if(s.left==='first')s.left='mon';if(P.has('day')){if(s.left==='day')s.left='mon';if(!s.k)s.k=T}},
 resize(s){if(P.has('day')){if(s.left==='day')s.left='mon';if(!s.k)s.k=T}P.draw('train')},
 panes:{left:LEFT,week:{head:(s,z)=>P.lay('train').alt&&s.alt==='mon'?mhead(s,z,tabsA(s)):whead(s,z),body:(s,z)=>P.lay('train').alt&&s.alt==='mon'?month(s,z,1):week(s,z),after:(e,s)=>{e.dataset.v=P.lay('train').alt&&s.alt==='mon'?'mon':'week';art(e)}},day:{head:(s,z)=>dhead(s,z,1),body:dbody,foot:dfoot}},
 keys:{'[':()=>P.on.tr_mo(-1),']':()=>P.on.tr_mo(1),ArrowLeft:()=>P.on.tr_wk(-1),ArrowRight:()=>P.on.tr_wk(1),Escape:()=>{const s=S0();if(s.left!=='mon'&&s.left!=='first')P.on.tr_left('mon')},
  'Alt+ArrowUp':()=>hop(-1),'Alt+ArrowDown':()=>hop(1),'Alt+Shift+ArrowUp':()=>hop(-7),'Alt+Shift+ArrowDown':()=>hop(7)}
});
/* ── 누르기 (4-3의 표) */
const see=k=>{const s=S0();if(k.slice(0,7)!==`${s.y}-${String(s.m).padStart(2,'0')}`&&!X.week(k).days.some(d=>d.slice(0,7)===`${s.y}-${String(s.m).padStart(2,'0')}`)){s.y=+k.slice(0,4);s.m=+k.slice(5,7);return 1}};
const ring=()=>{const s=S0(),w=X.week(s.k0).d0;document.querySelectorAll('#pc .tr_wr').forEach(e=>e.classList.toggle('on',e.dataset.drop==='week|'+w))};
const wd=k=>X.wn(k)+'요일',where=k=>X.week(k).d0===X.week(S0().k0).d0?wd(k):X.md(k);
const move=(a,b)=>{const s=S0(),p=TR.move(a,b);if(p&&go(p)&&s.k===a)s.k=b,dr()};
const hop=n=>{const s=S0(),a=document.activeElement.closest&&document.activeElement.closest('[data-item][data-drop]'),k=a?a.dataset.drop.split('|')[1]:s.k;if(!k)return;const b=X.d(k,n);if(!X.can(k,b))return;move(k,b);s.k0=b;see(b);dr();const e=document.querySelector(`#pc [data-do="tr_row|${b}"]`);e&&e.focus({preventScroll:true})};
P.drag.day={can:TR.canDrop,do:(a,b)=>move(a[1],b[1])};
P.drag.week={can:TR.canDrop,do:(a,b)=>go(TR.drop(a,b))};
P.drag.run={can:TR.canDrop,do:(a,b)=>go(TR.drop(a,b,S0().min))};
Object.assign(P.on,{
 tr_left:v=>{const s=S0();P.unpick();s.left=v;if(v==='mon'&&!P.has('day'))s.k=null;dr()},
 tr_alt:v=>{S0().alt=v;dr()},
 tr_go:k=>{const s=S0(),L=P.lay('train');s.k0=k;s.k=k;if(L.alt)s.alt='week';P.draw('train.week');P.has('day')&&P.draw('train.day');ring();if(s.left==='edit')P.draw('train.left')},
 tr_cp:k=>P.pick('week|'+k),tr_hold:k=>P.pick('day|'+k),
 tr_mv:k=>{const s=S0();P.win_.length&&P.shut();if(!P.has('day')&&s.left==='day'){s.left='mon';dr('train.left')}P.pick('day|'+k)},
 tr_row:k=>{const s=S0();s.k=k;if(P.has('day')){P.draw('train.week','train.day')}else if(P.has('left')&&P.z().k!=='p'){s.left='day';P.draw('train.week','train.left')}else{P.draw('train.week');P.win({id:'tr_day',w:480,title:`${X.md(k)} ${wd(k)}`,body:dbody,foot:dfoot,close(){s.k=null;P.draw('train.week')}})}},
 tr_mo:n=>{const s=S0(),d=new Date(s.y,s.m-1+ +n,1);s.y=d.getFullYear();s.m=d.getMonth()+1;P.draw(P.lay('train').alt?'train.week':'train.left')},
 tr_wk:n=>{const s=S0();s.k0=X.d(X.week(s.k0).d0,7*n);if(!P.has('day'))s.k=null;const m=see(s.k0);if(m&&s.left==='mon'||s.left==='edit'||s.left==='day'){if(s.left==='day')s.left='mon';dr()}else{P.draw('train.week');ring()}},
 tr_wkm:n=>go(TR.weekKm(S0().k0,n)),
 tr_plan:()=>{const s=S0();go(TR.weekFill(s.k0));if(P.has('left')){s.left='edit';dr()}},
 tr_edit:()=>{const s=S0();if(P.has('left')&&P.z().k!=='p'){s.left=s.left==='edit'?'mon':'edit';dr()}else P.win({id:'tr_ed',w:480,title:wkn(s.k0)+' 수정',body:ebody,foot:()=>`<button class="pc_btn" data-do="${X.resting()?'tr_resume':'tr_rest'}">${X.resting()?'훈련 재개':'훈련 쉬기'}</button><button class="pc_btn f" data-do="shut">완료</button>`})},
 tr_eq:v=>{go(TR.weekShape(S0().k0,+v));P.redraw('tr_ed')},
 tr_ed:(k,g)=>{go(TR.weekDay(k,g));P.redraw('tr_ed')},
 tr_dkm:n=>go(TR.dayKm(S0().k,n)),
 tr_kind:g=>go(TR.dayKind(S0().k,g)),
 tr_ev:n=>go(TR.evening(S0().k,n)),
 tr_or:(u,n)=>go(TR.runKm(S0().k,u,n)),tr_gm:(u,n)=>go(TR.gymMin(S0().k,u,n)),tr_x:u=>go(TR.remove(S0().k,u)),
 tr_gym:()=>go(TR.addGym(S0().k)),
 tr_rm:n=>{const s=S0();s.min=Math.max(10,Math.min(240,s.min+ +n));P.part('train.left','.tr_st b',`${s.min}<small>분</small>`)},
 tr_run:g=>{const s=S0();s.rk=g;P.pick('run|'+g);const b=document.querySelector('#pc [data-do=tr_days]');if(b)b.disabled=false},
 tr_days:()=>{const s=S0(),k=X.kinds().find(x=>x.g===s.rk);P.unpick();s.pk=new Set;P.win({id:'tr_many',w:480,title:'여러 날에 추가',body:()=>`<p class="tr_mt"><b class="pc_rn pc_t3 pc_d" data-g="${k.g}">${k.n}</b><b class="pc_n pc_t2">${s.min}<small>분</small></b></p>${[0,7].map(o=>{const w=X.week(X.d(T,o));return`<p class="pc_t6 tr_gh">${wkn(w.d0)}</p><div class="tr_mw">${w.days.map(d=>{const v=D(d),no=!P.drag.run.can(['run',s.rk],['day',d]);return`<button data-do="tr_pkd|${d}" aria-pressed="${s.pk.has(d)}" class="${s.pk.has(d)?'on':''}" ${no?'disabled':''}><b>${X.wn(d)}</b><i class="pc_n">${X.dd(d)}</i></button>`}).join('')}</div>`}).join('')}`,foot:()=>`<button class="pc_btn f" data-do="tr_many" ${s.pk.size?'':'disabled'}>${s.pk.size?s.pk.size+'일에 추가':'추가'}</button>`})},
 tr_pkd:d=>{const p=S0().pk;p.has(d)?p.delete(d):p.add(d);P.redraw('tr_many')},
 tr_many:()=>{const s=S0(),L=[...s.pk];P.shut('tr_many');go(TR.addMany(L,s.rk,s.min))},
 tr_mgoal:()=>{const s=S0(),mk=X.month(s.y,s.m).mk,km=()=>X.month(s.y,s.m).km,bl=()=>X.month(s.y,s.m).weeks.some(w=>w[6]>=T&&w.some(k=>k.slice(0,7)===mk)&&X.blank(w[0]));P.win({id:'tr_mg',w:400,title:`${s.m}월 거리`,body:()=>`<div class="tr_mgb">${st3(km(),'km','tr_mg|-1','tr_mg|1',{t:'pc_t1'})}${bl()?`<button class="pc_btn" data-do="tr_mf">빈 주 채우기</button>`:''}</div>`,foot:()=>'<button class="pc_btn f" data-do="shut">완료</button>'})},
 tr_mg:n=>{const s=S0();go(TR.monthKm(s.y,s.m,n));P.redraw('tr_mg')},
 tr_mf:()=>{const s=S0();go(TR.monthFill(s.y,s.m));P.redraw('tr_mg')},
 tr_rec:()=>{if(X.first())return;X.rcOpen();P.win({id:'tr_goal',w:480,title:'기록',body:()=>recb(),foot:()=>{const r=X.rc();return`<button class="pc_btn" data-do="tr_rc|g" ${r&&r.m&&r.g?'':'disabled'}>목표 없음</button><button class="pc_btn f" data-do="tr_rcok">완료</button>`}})},
 tr_rc:(n,...a)=>{a.pop();X.rcDo(n,...a.map(v=>v==='nv'?v:+v));P.win_.some(w=>w.id==='tr_goal')?P.redraw('tr_goal'):P.draw('train.left')},
 tr_rcok:()=>{P.shut('tr_goal');go(TR.recSave())},
 tr_first:()=>{const s=S0();act('이번 주 훈련을 짰어요',()=>{X.rcOk();s.left='mon';return true})},
 tr_rest:()=>{const s=S0();s.rb=X.week(s.k0).days.find(k=>k>=T)||T;s.rn=3;P.shut('tr_ed');P.win({id:'tr_rs',w:480,title:'훈련 쉬기',body:()=>`<div class="tr_mw">${X.week(s.rb).days.map(k=>`<button data-do="tr_rb|${k}" aria-pressed="${s.rb===k}" class="${s.rb===k?'on':''}" ${k<T?'disabled':''}><b>${X.wn(k)}</b><i class="pc_n">${X.dd(k)}</i></button>`).join('')}</div><div class="pc_tabs tr_lv">${[2,3,5,7,14].map(n=>`<button data-do="tr_rn|${n}" aria-pressed="${s.rn===n}">${n}일</button>`).join('')}</div><p class="tr_rt pc_t5"><b>${X.md(X.d(s.rb,s.rn))} ${wd(X.d(s.rb,s.rn))}</b> 재개</p>`,foot:()=>'<button class="pc_btn f" data-do="tr_rgo">쉬기</button>'})},
 tr_rb:k=>{S0().rb=k;P.redraw('tr_rs')},tr_rn:n=>{S0().rn=+n;P.redraw('tr_rs')},
 tr_rgo:()=>{const s=S0();P.shut('tr_rs');go(TR.rest(s.rb,s.rn))},
 tr_resume:()=>{go(TR.resume());P.redraw('tr_ed')}});
})();
