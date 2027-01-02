// PC와 태블릿이 휴대폰의 자료, 셈, 저장을 부르는 한 곳(PLAN_241 5-4). 휴대폰의 이름은 여기서만 쓴다
(()=>{
const pc_=window.pc_=window.pc_||{};
const RN=()=>PG5,on=()=>T9.on9(),W='일월화수목금토';
let said='',mute=0;
// 휴대폰이 띄우는 알림은 숨은 화면에 뜬다. 말만 받아 둔다
{const o=window.toast;window.toast=(t,...z)=>{said=String(t).replace(/<[^>]+>/g,'');if(!mute){window.pcToast&&pcToast(said);return o(t,...z)}}}
// 휴대폰 함수를 조용히 부른다: 창과 알림은 거두고, 못 한 까닭은 api.said에. 숨은 화면은 다시 그리지 않는다(real이면 그린다. 휴대폰이 그리면서 채우는 자료가 있을 때만)
const calm=(f,real)=>{said='';mute++;const s=T9.say9,p=paint;T9.say9=()=>{};if(!real&&!window.pcPaint)paint=()=>{};try{return f()}finally{T9.say9=s;paint=p;mute--;if(document.querySelector('#layer').innerHTML)closeSheet()}};
const G2={e:'ke',l:'kl',t:'kt',f:'kf',h:'khil',r:'race',w:'kwlk',s:'ks9',c:'race'},OLD=[['l',/롱런|LSD/i],['t',/템포/],['f',/인터벌/],['h',/힐|언덕/],['r',/레이스/],['e',/이지|회복|조깅/],['w',/걷/]],og=x=>x.k==='run'&&!x.g&&x.jm==null&&!x.race?(OLD.find(o=>o[1].test(x.n||''))||[])[0]:'',cln=n=>String(n||'').replace(/\s*\d+\s*분\s*/g,' ').trim(),gk=x=>x.k!=='run'?'s':x.lg?'l':G2[x.g]?x.g:og(x)||(Object.keys(P9.LID).find(k=>G2[k]&&P9.LID[k]===x.id)||'e');
const nv=()=>{const p=on();return !!(p&&p.p&&p.p.nv)};
const one=(k,x)=>{const g=x.rx?'n':gk(x),run=x.k==='run',p=on(),d=p&&p.p?p.p.dist:10;let pace='',seg='';
  if(run&&!x.race)try{pace=x.done&&x.pb8!=null?x.pb8:String(pbx(x,d)||'').replace(/<[^>]+>/g,'');seg=window.Q5?Q5(x):''}catch(e){}
  return{u:x.u,k:run?'run':'gym',id:x.id,n:x.rx?'러닝':run?(x.jm!=null?'정모':og(x)?TERM9({k:'run',g:og(x)}):x.rk&&g==='w'?'러닝':cln(TERM9(x))||'러닝'):/~|^x\d/.test(T9.nm9(x)||'')?'헬스':cln(T9.nm9(x))||'헬스',jm:x.jm!=null,g,gc:'--'+G2[g],km:run?x.rk&&!nv()?+x.dk.toFixed(1):RN().r1(RN().kv(x)):0,min:x.done?x.did||x.m:x.m,pace:g==='w'?'':pace,seg,time:x.tu||x.race?x.t||'':'',done:!!x.done,rx:!!x.rx,nk:run&&!!x.nk&&!nv(),rkm:run&&x.rk?+x.dk.toFixed(1):null,kmr:run&&x.rk&&!nv()?x.dk:null,past:k<TODAY,own:x.src!=='p9',race:!!x.race}};
const sorted=(k,L)=>L.map(x=>one(k,x)).sort((a,b)=>(a.k==='gym')-(b.k==='gym')),plan_=k=>(Plan.d[k]||[]).filter(x=>!x.sk),day=k=>sorted(k,plan_(k));
// 보이는 하루: 그날 실제로 뛴 것까지(564). 계획에 없던 러닝은 「러닝」으로 보인다. 고치고 옮기는 판단은 day로만 한다
const seen=k=>sorted(k,window.RX8&&k<=TODAY?RX8(k,plan_(k)):plan_(k));
const sun=k=>api.d(k,-api.wd(k)),dk=k=>RN().dsum(k),dn=k=>seen(k).reduce((t,x)=>t+(x.done?x.kmr??x.km:0),0);
const wkm=(d0,D)=>{const p=on(),i=weekNo(d0);return p&&i>=0&&p.W[i]?Math.round(WK7.wt(p,i)):RN().r1(D.reduce((t,x)=>t+dk(x),0))};
const api=pc_.api={
  get today(){return TODAY},linked:true,
  d:(k,n)=>iso(dadd(pd(k),n)),wd:k=>pd(k).getDay(),wn:k=>W[pd(k).getDay()],md:k=>md(pd(k)),dd:k=>+k.slice(8),
  day,seen,kmOf:dk,
  week:k=>{const d0=sun(k),days=[...Array(7)].map((_,i)=>api.d(d0,i));const done=+days.reduce((t,x)=>t+dn(x),0).toFixed(1);return{d0,days,km:Math.max(wkm(d0,days),done),done,pl:days.some(k=>plan_(k).some(x=>x.k==='run')),now:days.includes(TODAY)}},
  month:(y,m)=>{const a=iso(new Date(y,m-1,1)),d0=sun(a),weeks=[...Array(6)].map((_,w)=>[...Array(7)].map((_,i)=>api.d(d0,w*7+i))),mk=a.slice(0,7),L=weeks.flat().filter(k=>k.startsWith(mk));const done=+L.reduce((t,k)=>t+dn(k),0).toFixed(1);return{y,m,mk,weeks,km:Math.max(done,(p=>p?Math.round(WK7.mt(p,mk)):RN().r1(L.reduce((t,k)=>t+dk(k),0)))(on())),done,pl:L.some(k=>plan_(k).some(x=>x.k==='run'))}},
  kinds:()=>'eltfhrw'.split('').filter(g=>P9.LID[g]).map(g=>({id:P9.LID[g],g,n:TERM9({k:'run',g}),gc:'--'+G2[g]})),
  mean:n=>{try{const L=typeof WHY9!=='undefined'?WHY9:P9.WHY,g=Object.keys(P9.LID).find(g=>TERM9({k:'run',g})===n);const v=g&&L&&L[g];if(v)return String(Array.isArray(v)?v[0]:v.t||v);const z=window.GL549&&GL549.of(n);return z?z[1]+(z[2].trim()?'\n'+z[2]:''):''}catch(e){return''}},
  goal:()=>{const p=on();if(!p||!p.p||p.p.nv)return null;return{n:RN().NM[p.p.dist],d:p.p.dist,t:p.p.goal,s:RN().NM[p.p.dist]+' '+RN().clk(p.p.goal),aim:!!p.p.r}},
  nv,
  // 바꾸기. 못 했으면 false를 주고 까닭은 api.said()
  move:(k,k2)=>k===k2?false:calm(()=>!!WK7.mv(k,k2)&&!said.includes('세워')),
  can:(k,k2)=>{if(k===k2||k2<TODAY)return'';const a=(Plan.d[k]||[]).find(x=>x.k==='run'&&!x.done&&!x.race),b=(Plan.d[k2]||[]).find(x=>x.k==='run');if(!a||b&&(b.done||b.race))return'';return b?'맞바꾸기':'이동'},
  weekKm:(k,km)=>{const p=on(),i=weekNo(k);if(i<0)return false;if(!p.W[i]||!api.week(k).days.some(d=>(Plan.d[d]||[]).some(x=>x.k==='run')))calm(()=>{A.gwk9();T9.W9.i=i;re()},1); // 빈 주는 휴대폰이 그리면서 채운다
    return calm(()=>{if(cur().n!=='train'||TS.t!=='prog')A.gwk9();T9.W9.i=i;A.w7jg(+km);return true})},
  min:(u,m)=>calm(()=>{const f=T9.F9?T9.F9(u):Plan.find(u);if(!f)return false;const x=f[2]||f;if(T9.setm(x,+m)===0)return false;T9.redo();return true}),
  del:u=>calm(()=>{const f=Plan.find(u);if(!f)return false;Plan.d[f[0]].splice(f[1],1);T9.redo();return true}),
  add:(k,id,min)=>calm(()=>{if(k<TODAY)return false;const L=Plan.d[k]=Plan.d[k]||[],i=L.findIndex(x=>x.k==='run'&&!x.done&&!x.race),g=Object.keys(P9.LID).find(q=>P9.LID[q]===id),x=Plan.mk('run',id,min||(i>=0?L[i].m:40));if(g){x.g=g;x.n=P9.NM[g]||x.n}x.hd=1;x.me=1;i>=0?L.splice(i,1,x):L.push(x);T9.redo();return true}),
  copyWeek:(k,k2)=>calm(()=>{const a=api.week(k).days,b=api.week(k2).days;if(a[0]===b[0]||b[6]<TODAY)return false;a.forEach((q,i)=>{const t=b[i];if(t<TODAY)return;const L=Plan.d[t]||[];if(L.some(x=>x.done))return;const N=(Plan.d[q]||[]).filter(x=>!x.race).map(x=>{const y=JSON.parse(JSON.stringify(x));['done','did','dk','smp','o','pid','wk','j','pb8','pkm'].forEach(n=>delete y[n]);y.u=Plan.mk('run',y.id,y.m).u;y.src='me';y.hd=1;y.me=1;return y});Plan.d[t]=L.filter(x=>x.race).concat(N)});T9.redo();return true}),
  said:()=>said,calm,
  // 실행 취소는 아래 「한 일만 되돌리기」의 tx와 undo가 한다. snap과 back은 하다가 실패한 그 자리에서만(그 사이 바뀐 것이 없을 때)
  snap:()=>[grab(),0],
  back:s=>back0(s[0]),
  // 휴대폰은 훈련 화면을 처음 열 때 이번 달을 채운다. 숨은 화면에서 한 번 열어 같은 자료로 맞춘다
  wake:()=>calm(()=>{try{A.tab('train');A.tt('cal');A.tt('prog')}catch(e){console.warn('pc wake',e)}},1),
  save:()=>save(),
  pf:s=>N5.pf(s),ck:(h,m)=>N5.ck(h,m),t:s=>mmss(s),hm:m=>T9.hm9(m),
  th:()=>S.th,setTh:k=>calm(()=>{S.th=k;save();document.querySelector('#app').dataset.th=k;re()}),
  big:()=>S.fs==='big',setBig:v=>calm(()=>{A.fso9?A.fso9(v?'big':''):(S.fs=v?'big':'',save());S.fs=v?'big':'';save()}),
  place:()=>place(),me:()=>({n:(S.me&&S.me.n)||S.nick||'',photo:S.photo||''}),
  ic:(n,s=22,f)=>ic(n,s,f),esc:s=>esc(s)
};
/* ── 동네: 찾기와 바꾸기. 현재 위치를 켜는 물음은 디자인이 묻고 set을 부른다 */
let DG=null,DL=null;const SD={11:'서울',21:'부산',22:'대구',23:'인천',24:'광주',25:'대전',26:'울산',29:'세종',31:'경기',32:'강원',33:'충북',34:'충남',35:'전북',36:'전남',37:'경북',38:'경남',39:'제주'},sq=t=>String(t||'').replace(/\s/g,'').toLowerCase();
const sdo=x=>x[0]&&/[가-힣]/.test(x[0])?x[0].split(/[-_ ]/)[0]:SD[String(x[2]||'').slice(0,2)]||'',rank=(t,q)=>{t=sq(t);return t===q?0:t.startsWith(q)?1:t.includes(q)?2:9};
const places=api.places={
  load:()=>DL||(DL=fetch('data/dongs.json').then(r=>r.json()).then(d=>DG=d)),
  // [{i,n,s}] 이름과 어디. 비었으면 최근에 고른 곳
  find:q=>{const w=String(q||'').trim().split(/\s+/).filter(Boolean).map(sq);if(!w.length)return(S.pcpl||[]).slice(0,5);if(!DG)return[];const l=w.at(-1),pre=w.slice(0,-1),R=[],ok=W=>pre.every(z=>W.some(v=>sq(v).startsWith(z)));
    const my=x=>x===(S.sd||'서울')?.25:0; // 같은 이름이면 지금 사는 시도가 먼저
    DG.sgg.forEach((x,i)=>{const sd=sdo(x),W=x[1].split(' '),r=Math.min(...W.map(v=>rank(v,l)));if(r<2&&ok([sd,...W]))R.push([r-my(sd)*2,'g'+i,x[1],sd])});DG.d.forEach((x,i)=>{const r=rank(x[1],l),g=DG.sgg[x[2]];if(r<2&&g&&ok([sdo(g),...g[1].split(' ')]))R.push([r+.5-my(sdo(g))*2.4,'d'+i,x[1],(sdo(g)+' '+g[1]).trim()])});
    const seen=new Set;return R.sort((a,b)=>a[0]-b[0]).map(x=>({i:x[1],n:x[2].split(' ').at(-1)===x[2]||!x[2].startsWith(x[3])?x[2]:x[2].slice(x[3].length+1),s:x[3]})).filter(x=>!seen.has(x.n+x.s)&&seen.add(x.n+x.s)).slice(0,40)},
  g:i=>{const r=(S.pcpl||[]).find(x=>x.i===i);if(r)return r;if(!DG)return null;const x=DG[i[0]==='g'?'sgg':'d'][+i.slice(1)];if(!x)return null;if(i[0]==='g')return{i,n:x[1].split(' ').at(-1),s:sdo(x)};const g=DG.sgg[x[2]];return{i,n:x[1],s:(sdo(g)+' '+g[1]).trim()}},
  set:p=>calm(()=>{const[sd,...g]=[...new Set(p.s.split(' '))];A.setp(p.n,sd,g.join(' '));S.pcpl=[p,...(S.pcpl||[]).filter(x=>x.i!==p.i)].slice(0,5);save();return true})};
/* ── 검색 하나로 장소, 대회, 정모, 톡방. 고르면 open의 값을 그대로 data-do에 */
api.find=q=>{const k=sq(q);if(!k)return[];const top=(L,f,n)=>L.map((x,i)=>[Math.min(...f(x).map(t=>rank(t,k))),i,x]).filter(r=>r[0]<9).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,n),o=[],C=api.crs;
  if(C&&C.ok)o.push({n:'장소',L:C.find(q).slice(0,6).map(c=>({t:C.n(c),s:C.rg(c),open:'open|course|'+C.i(c)}))});
  o.push({n:'대회',L:top(RACES.filter(x=>x.d>=TODAY),x=>[x.n,x.v,x.c,...x.k],6).map(([,,x])=>{const i=RACES.indexOf(x);return{t:x.n,s:pc_.fn.race.md(i)+' '+x.c,open:'open|race|'+i}})},
   {n:'정모',L:top(JM.filter(x=>!x.off),x=>[x.n,x.p],6).map(([,,x])=>({t:x.n,s:x.p,open:'open|gather|'+JM.indexOf(x)}))},{n:'톡방',L:top(TKR,x=>[x.n,x.ph],6).map(([,,x])=>({t:x.n,s:x.ph===x.n?(pc_.fn.talk.room(x.id)||{}).sub||'':x.ph||'',open:'open|talk|'+x.id}))});return o.filter(x=>x.L.length)};
/* ── 알림에 뜰 것. 지금 있는 자료에서만: 참가한 정모(내일까지), 안 읽은 톡, 가까운 내 대회 */
api.news=()=>{const o=[],my=JM.map((x,i)=>[x,i]).filter(([x,i])=>(MT.joined[i]||x.mine)&&!x.off&&x.d>=0&&x.d<=1);my.sort((a,b)=>a[0].d-b[0].d||(a[0].t<b[0].t?-1:1)).forEach(([x,i])=>o.push({k:'gather',t:x.n,s:(x.d?'내일 ':'오늘 ')+N5.ck(x.t)+', '+x.p,open:'open|gather|'+i}));TKR.filter(x=>x.u).forEach(x=>o.push({k:'talk',t:x.n,s:x.s9??x.l,u:x.u,open:'open|talk|'+x.id}));(S.races||[]).map(n=>RACES.find(x=>x.n===n)).filter(x=>x&&!x.nd&&diff(x.d)>=0&&diff(x.d)<=30).forEach(x=>o.push({k:'race',t:x.n,s:diff(x.d)?'D-'+diff(x.d):'오늘',open:'open|race|'+RACES.indexOf(x)}));return o};
/* ── 한 일만 되돌리기
   일을 하기 전(B)과 한 뒤(A)를 견줘 그 일이 바꾼 것만 기억한다. 되돌릴 때는 지금 것(C)에서 그만큼만 뺀다.
   그래서 훈련을 되돌려도 그 사이에 쓴 톡, 만든 정모, 누른 하트는 그대로 남는다 */
const SKIP={mt5:1,plan:1},CLN=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v)),J=v=>v===undefined?'':JSON.stringify(v),ob=v=>v&&typeof v==='object'&&!Array.isArray(v);
const BOX={ // 이름: [읽기, 넣기]. 넣을 때는 그릇을 바꾸지 않고 속만 바꾼다(휴대폰의 다른 곳이 같은 그릇을 쥐고 있어서)
  plan:[()=>Plan.d,v=>into(Plan.d,v)],jm:[()=>JM,v=>into(JM,v)],tk:[()=>TKR,v=>into(TKR,v)],ms:[()=>MS,v=>into(MS,v)],fd:[()=>FD,v=>into(FD,v)],jn:[()=>MT.joined,v=>into(MT.joined,v)]};
const into=(o,v)=>{if(Array.isArray(o)){const old=new Map;o.forEach(x=>{const k=J(x);old.has(k)?old.get(k).push(x):old.set(k,[x])});o.splice(0,o.length,...v.map(x=>(old.get(J(x))||[]).shift()||x))}else{for(const k in o)if(!(k in v))delete o[k];for(const k in v)if(J(o[k])!==J(v[k])){if(o[k]&&v[k]&&typeof o[k]==='object'&&typeof v[k]==='object'&&Array.isArray(o[k])===Array.isArray(v[k])&&!/^\d{4}-/.test(k))into(o[k],v[k]);else o[k]=v[k]}}return o};
const grab=()=>{const o={};for(const k in S)if(!SKIP[k])o['S.'+k]=J(S[k]);for(const k in BOX)o[k]=J(BOX[k][0]());return o};
const idk=x=>x&&typeof x==='object'?(x.o&&x.src==='p9'?'o'+x.pid+'.'+x.o:0)||x.u||x.id||x.i||(Array.isArray(x)?J(x):[x.w,x.n,x.p,x.x,x.d,x.t,x.km].join('|')):J(x);
const m3=(B,A,C)=>{const b=J(B),a=J(A),c=J(C);if(a===b)return C;if(c===a)return B;
  if(ob(A)&&ob(C)&&(ob(B)||B===undefined)){const o={},b0=B||{};for(const k of new Set([...Object.keys(b0),...Object.keys(A),...Object.keys(C)])){const v=m3(b0[k],A[k],C[k]);if(v!==undefined)o[k]=v}return o}
  if(Array.isArray(A)&&Array.isArray(B)&&Array.isArray(C)){const key=L=>{const n={};return L.map(x=>{const k=idk(x);n[k]=(n[k]||0)+1;return k+'#'+n[k]})},kb=key(B),ka=key(A),kc=key(C),out=[];C.forEach((x,i)=>{const p=ka.indexOf(kc[i]),q=kb.indexOf(kc[i]);if(p<0){out.push([kc[i],x])}else if(q>=0)out.push([kc[i],m3(B[q],A[p],x)])}); // 그 일이 더한 것은 빼고
    kb.forEach((k,i)=>{if(!ka.includes(k)&&!out.some(r=>r[0]===k)){let at=0;for(let j=i-1;j>=0;j--){const f=out.findIndex(r=>r[0]===kb[j]);if(f>=0){at=f+1;break}}out.splice(at,0,[k,B[i]])}}); // 그 일이 뺀 것은 제자리에
    return out.map(r=>r[1])}
  return B};
// b: 되돌릴 값들의 글, c: 지금. f(b,이름)으로 넣을 값을 정한다. 훈련이 바뀌었을 때만 훈련을 다시 센다
const put_=(b,c,f)=>{let pl=0,n=0;for(const k of new Set([...Object.keys(b),...Object.keys(c)])){const v=f(b[k],k);if(v===undefined&&!(k in b)&&!k.startsWith('S.'))continue;if(v===c[k])continue;n++;if(k==='plan'||/^S\.(p9|lt9|tm9|ad9|races|rk8|me9)$/.test(k))pl=1;
  if(BOX[k]){BOX[k][1](JSON.parse(v));continue}const s=k.slice(2);if(v===undefined||v===''){delete S[s];continue}const w=JSON.parse(v),o=S[s];if(o&&w&&typeof o==='object'&&typeof w==='object'&&Array.isArray(o)===Array.isArray(w))into(o,w);else S[s]=w}
  if(n){Plan.save();save();if(pl){T9.redo();const v=f(b.plan,'plan'),w=f(b['S.p9'],'S.p9');let g=0;if(v&&J(Plan.d)!==v){into(Plan.d,JSON.parse(v));g=1}if(w&&J(S.p9)!==w){into(S.p9,JSON.parse(w));g=1}if(g){Plan.save();save()}}}return n}; // 휴대폰이 다시 채우며 번호를 새로 매기면 처음 것으로
const back0=b=>calm(()=>put_(b,grab(),v=>v));
api.tx=f=>{const b=grab();let r;try{r=f()}catch(e){back0(b);throw e}if(r===false){back0(b);return null}const a=grab(),d={};for(const k of new Set([...Object.keys(b),...Object.keys(a)]))if(b[k]!==a[k])d[k]=[b[k],a[k]];return{r,d}}; // 바뀐 것만 남긴다
// 숫자만 보려고 진짜로 해 보고 되돌린다. 그사이 저장도 보내기도 안 한다: 다른 창이 중간 값을 집어 가면 계획이 저절로 바뀐다
api.peek=f=>{const ls=Storage.prototype.setItem,ps=Plan.save;let v;Storage.prototype.setItem=()=>{};Plan.save=()=>true;try{api.tx(()=>{v=f();return false})}finally{Storage.prototype.setItem=ls;Plan.save=ps}return v};
api.undo=x=>calm(()=>{const c=grab(),b={...c};for(const k in x.d){const[B,A]=x.d[k],P=t=>t===undefined||t===''?undefined:JSON.parse(t),v=c[k]===A?P(B):m3(P(B),P(A),P(c[k]));if(v===undefined)b[k]='';else b[k]=J(v)}return put_(b,c,v=>v)});
const weekNo=k=>{const p=on();if(!p)return -1;const d0=sun(k);for(let i=0;i<p.W.length+30;i++){if(T9.ks7(p,i)[0]===d0||T9.ks7(p,i).includes(api.d(d0,3)))return i}return -1};
api.weekNo=weekNo;pc_.ic=api.ic;pc_.esc=api.esc;
})();
