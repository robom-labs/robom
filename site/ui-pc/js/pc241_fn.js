// PC의 기능만 모은 곳. 겉모습(html, css, 누르기)은 없다. 화면은 이 함수만 부르고, 휴대폰의 이름(S, RACES, JM, FD, M9, MP10…)은 여기서만 쓴다
// 무엇을 받고 무엇을 주는지는 pc241_완료_ㄴ.md. 부르는 차례: pc241_api.js 다음, 화면 파일보다 먼저
(()=>{
const pc_=window.pc_,api=pc_.api,H_=Math.hypot;
/* ══ 1. 휴대폰 자료 ══ */
const KG={강변:['강변','호수','해안'],공원:['공원'],트랙:['트랙'],트레일:['트레일','둘레길','언덕']},kg=c=>Object.keys(KG).find(k=>KG[k].includes(c.ty))||'내 코스';
const uk=p=>M9.kmu(MP10.ll(p.x,p.y)[0]),bbx=c=>c.B||c.b||M9.cu(c).b,ft=v=>v<.95?Math.max(1,Math.round(v*10))*100+'m':v<10?+v.toFixed(1)+'km':Math.round(v)+'km';
const crs={
 ready:null,ok:0,
 load(){return crs.ready||(crs.ready=M9.courses().then(()=>new Promise(r=>{const f=n=>MP10.RV()&&CS8.J()||n>60?r():setTimeout(()=>f(n+1),100);f(0)})).then(()=>{if(!CS8.J()){crs.ready=null;return}S.f12.k='';S.f12.d=0;crs.ok=1}))},
 g:i=>COURSES[+i],i:c=>COURSES.indexOf(c),kg,col:c=>MP10.col(c),icn:c=>MP10.gi(c),me:()=>MX9.me(),
 n:c=>c.n.replace(/ 구간$/,'').replace(/\s*~\s*/g,' ~ '),
 // 이름 아래: 무엇(강 이름, 어느 쪽, 한 바퀴 길이), 여기서 얼마
 sub:c=>c.pl?(c.pl===1?c.R.n:c.lb):c.rv?'강변':(l=>l?`${l[0]} ${l[1]}km`:c.ty)(MP10.lap(c)),
 lap:c=>MP10.lap(c),far:(c,p)=>p?MP10.dk(c,p):0,
 whr(c,o){if(o.rg)return MP10.rg(c).filter(Boolean).join(' ').replace(/^서울 /,'');const v=ft(MP10.dk(c,o.p));if(o.at!=null)return'대회장에서 '+v;const h=pc_.fromHere?pc_.fromHere():place()+'에서';return h==='서울에서'?MP10.rg(c).filter(Boolean).join(' ').replace(/^서울 /,''):h+' '+v},
 rg:c=>MP10.rg(c).filter(Boolean).join(' '),
 // 가까운 순. 강과 천은 가장 가까운 한 곳만
 near(o){const p=o.p,K=o.k,L=[],u=uk(p);for(const c of M9.cl||[]){if(c.my||K&&kg(c)!==K)continue;if(o.rg){const[s,g]=o.rg.split('|');if(c.rv?!(c.sds&&c.sds.has(s)):c.s9!==s)continue;if(g&&!c.rv&&!MP10.inGu(c,s,g))continue}const b=bbx(c);L.push([H_(Math.max(b[0]-p.x,0,p.x-b[2]),Math.max(b[1]-p.y,0,p.y-b[3]))/u,c])}
  L.sort((a,b)=>a[0]-b[0]);const R=L.slice(0,o.rg?160:110).map(z=>{const c=z[1].rv?MP10.ent(z[1],p):z[1];return[MP10.dk(c,p),c]}).sort((a,b)=>a[0]-b[0]);
  // 지역을 고르면 긴 강을 조금 앞으로: 휴대폰(mp10.js list)과 같은 차례(496)
  if(o.rg){for(const z of R)if(z[1].pl){const r=z[1].R;z[0]-=Math.min(r.k9||(r.ml||[]).reduce((a,q)=>a+q.km,0),20)*.7}R.sort((a,b)=>a[0]-b[0])}
  return R.filter(z=>!o.rg||!o.rg.split('|')[1]||!z[1].pl||(MP10.rg(z[1])[1]||'').replace(/\s/g,'')===o.rg.split('|')[1].replace(/\s/g,'')).slice(0,60).map(z=>z[1])},
 river:(c,p)=>MP10.all9(c,p),get:c=>MP10.get(c),RA:()=>MP10.RA(),
 fav:()=>(S.cfav||[]).map(i=>/^pl-/.test(i)?MP10.pg(i):COURSES.find(c=>c.i===i)).filter(Boolean),isF:c=>MP10.fv(c),fid:c=>c.pl?MP10.fid(c):c.i,
 setF(c){const i=crs.fid(c),L=S.cfav=S.cfav||[],j=L.indexOf(i);j<0?L.unshift(i):L.splice(j,1);save()},
 bad:c=>{const b=(S.cbad||{})[crs.fid(c)];return b?b.r:''},setBad(c,r){S.cbad=S.cbad||{};r?S.cbad[crs.fid(c)]={r,d:TODAY}:delete S.cbad[crs.fid(c)];save()},
 my:()=>{for(const o of S.cmy||[]){let c=COURSES.find(z=>z.i===o.id);if(!c){c={i:o.id,my:1,far:1,k:'내 코스',ty:'내 코스',c:'',s9:'',t9:0,wc:0,lt:0,wt:0};COURSES.push(c)}Object.assign(c,{n:o.n,p:o.p,km:o.km,l:o.l,u:null,m5:null,PL:null,n9:null,a:o.p[0][0],g:o.p[0][1],r:null,sg:-1,sf:0});M9.cu(c)}return(S.cmy||[]).map(o=>COURSES.find(c=>c.i===o.id))},
 addMy(o){S.cmy=S.cmy||[];S.cmy.push({id:'my-'+Date.now().toString(36),s:0,...o});save();return crs.my().at(-1)},ren(i,n){const o=S.cmy.find(z=>z.id===i);o.n=n;save();crs.my()},rm(i){S.cmy=S.cmy.filter(z=>z.id!==i);save()},
 nav:(c,o)=>o&&o.p?(q=>MP10.nvu(...MP10.ll(q[0],q[1]),crs.n(c)+(c.lb?' '+c.lb:''),MP10.dk(c,o.p)))(MP10.pt(c,o.p)):MP10.nav(c),nvu:(la,lo,t,km)=>MP10.nvu(la,lo,t,km||5),
 pt:(c,p)=>MP10.pt(c,p),wc:c=>MP10.wc(c),up:c=>c.r&&!c.my?[...c.r.cl,...c.r.cr].filter(z=>z[3]>=100&&z[2]>=6).length:0,
 pk:c=>{const o=MP10.phi(c);return o&&o.i},pho:(c,w,h)=>MP10.pho(c,w,h),big:c=>{const o=MP10.phi(c)||c;return PC7.ok()?PC7.big(o):''},hasP:c=>{const o=MP10.phi(c);return !!(o&&PC7.ok()&&PC7.has(o))},cr:c=>{const o=MP10.phi(c);const r=o&&PC7.cr(o);return r?r[0]:''},
 marks:(L,SX,SY,z,ok)=>MP10.marks(L,SX,SY,z,ok),badge:(g,x,y,k)=>MP10.badge(g,x,y,k),mk:k=>S.f12[k],setMk(k){S.f12[k]=S.f12[k]?0:1;save()},
 sds:()=>Object.keys(M9.bs.j.y||{}),gus:s=>Object.keys(M9.bs.j.x).filter(k=>k.startsWith(s+' ')).map(k=>k.slice(s.length+1)),rb:k=>{const[s,g]=k.split('|');return MX9.bb(g?'g:'+s+' '+g:'sd:'+s)},
 sd0:()=>S.sd||'서울',pj:(a,g)=>M9.pj(a,g),ll:(x,y)=>MP10.ll(x,y),nmAt:(a,g)=>MP10.nmAt(a,g),dg:(x,y)=>MP10.dg(x,y),
 find(q){q=q.replace(/\s/g,'');if(!q)return[];const s=t=>{t=t.replace(/\s/g,'');return t===q?0:t.startsWith(q)?1:t.includes(q)?2:9},o=[],p=MX9.me();
  for(const c of MP10.RA()){const v=s(c.n);if(v<9)o.push([v-.5,c,c.k9||0])}for(const c of M9.cl){if(c.rv)continue;const v=s(c.n);if(v<9){const b=bbx(c);o.push([v,c,-H_(b[0]-p.x,b[1]-p.y)/uk(p)])}}
  for(const r of MP10.RV())for(const c of MP10.pls(r)){const v=s(c.n+(c.lb||'').replace(/ 쪽$/,''));if(v<9&&(c.pl===1||s(c.lb.replace(/ 쪽$/,''))<9))o.push([v,c,-MP10.dk(c,p)])}
  return o.sort((a,b)=>a[0]-b[0]||b[2]-a[2]).slice(0,40).map(z=>z[1])},
 atP:i=>{const r=CS8.race(RACES[i]);if(!r||!r.v)return null;const[x,y]=M9.pj(r.v[0],r.v[1]);return{x,y}},atL:i=>CS8.nearR(i)
};
const rc={
 all:()=>RACES,g:i=>RACES[+i],i:x=>RACES.indexOf(x),n:x=>RC5.nmr(x),st:x=>rst(x),k:x=>x.k.map(k=>kch({k:[k]})[0]),D:x=>diff(x.d),
 plc:x=>[x.s==='전남광주'?(typeof rsd==='function'?rsd(x):'광주'):x.s,x.c].filter(Boolean).join(' '),v:x=>(x.v||'').replace(/\s*\(.*\)/,''),
 in:x=>S.races.includes(x.n),def:x=>RC8.def(x),rk:x=>(S.rk8||{})[x.n],fee:(x,k)=>(x.f||{})[k],
 add(x,k){S.rk8=S.rk8||{};if(!rc.in(x))S.races.push(x.n);if(k)S.rk8[x.n]=k;rc.pl()},rm(x){S.races=S.races.filter(n=>n!==x.n);if(S.rk8)delete S.rk8[x.n];rc.pl()},
 pl(){try{const p=T9.on9();if(p&&p.lv){PG5.blk(p,T9.wkN(p));T9.fill9(p);p.rsg=S.races.join('|')}}catch(e){}save();try{T9.redo()}catch(e){}},
 al:x=>(S.rn||[]).includes(x.n),setAl(x){const L=S.rn=S.rn||[],j=L.indexOf(x.n);j<0?L.push(x.n):L.splice(j,1);save()},
 pos(x){if(x.pc_)return x.pc_;const v=crs.atP(rc.i(x));if(v)return x.pc_=v;if(x.at&&typeof M9!=='undefined'){const q=M9.pj(x.at[0],x.at[1]);return x.pc_={x:q[0],y:q[1]}}try{const b=MX9.bb('g:'+rc.plc(x));if(b&&isFinite(b[0]))return x.pc_={x:(b[0]+b[2])/2,y:(b[1]+b[3])/2}}catch(e){}const b=crs.rb({전남광주:'광주'}[x.s]||x.s||'서울');return x.pc_={x:(b[0]+b[2])/2,y:(b[1]+b[3])/2}},
 way:i=>{const r=CS8.race(RACES[i]);return r&&r.c||[]},km:k=>{const v=/풀|full/i.test(k)?42.195:/하프|half/i.test(k)?21.1:parseFloat(String(k).replace(/[^\d.]/g,''))||0;return v}
};
const mt={
 J:()=>JM,R:()=>TKR,M:id=>MS[id]||(MS[id]=[]),F:()=>FD,ok:()=>!!window.MT7D,
 nm:i=>MO5.nm(i),in:i=>!!MT.joined[i],n:x=>x.w.length+(MT.joined[x.i]?1:0),bl:i=>bl(i),
 dis:(a,b)=>RG7.dis(a,b),org:()=>RG7.org(),
 pace:p=>{const m=String(p).match(/(\d+)분(?:\s*(\d+)초)?/);return m?N5.pf(m[1]*60+ +(m[2]||0)):String(p)},
 day:d=>d===0?'오늘':d===1?'내일':md(dadd(T0,d))+' '+WD[dadd(T0,d).getDay()]+'요일',dt:d=>dadd(T0,d),wknd:d=>{const g=dadd(T0,d).getDay();return(g===0||g===6)&&d<=7-T0.getDay()},
 ck:t=>{const[h,m]=t.split(':');return N5.ck(+h,+m)},
 wx:(d,t)=>{const h=+t.split(':')[0],w=W.find(q=>q.day===d&&q.H===h);if(w)return{t:w.t,r:w.sn?'눈':w.mm?'비':'',mm:w.sn||w.mm||0,pp:w.pp};const z=D10[d];if(!z)return null;const c=z[h<12?2:3],r='rnx'.includes(c[0]);return{t:h<12?z[4]:z[5],r:r?(c[0]==='n'?'눈':'비'):'',mm:r&&c[2]?parseFloat(c[2]):0,pp:c[1]}},
 ll:x=>x.ll||x.at,rooms:()=>TKR,
 room:x=>TKR.find(r=>r.id===x.room)||null,jm:r=>{const i=jmof(r);return i>=0&&JM[i]&&!JM[i].off?(JM[i].i=i,JM[i]):null},
 same:i=>jrn(i).map(x=>({n:x.n,m:x.m,id:x.id})),mv:i=>{const z=jmvk(i);return z?{n:z[0].n,d:dnm(z[1])}:null},
 join:(i,sw)=>api.calm(()=>{A.join(i,sw||'both');return!!MT.joined[i]}),leave:i=>api.calm(()=>{if(MT.joined[i])A.join(i);return true}),
 add(o){const id='n'+Date.now(),g=o.G[0],n=o.n||`${o.p} ${[...new Set(o.G.map(x=>x.km+'km'))].join(', ')}`;JM.push({d:o.d,t:o.t,p:o.p,at:o.at,ll:o.at,sp:'',n,km:[...new Set(o.G.map(x=>x.km))].join(', '),pc:o.G.length>1?'페이스 '+o.G.length+'개':pcs(g.pc),G:o.G.map(x=>({...x})),w:[],mx:o.mx,room:id,mine:1,an:o.n?0:1,sd:o.sd||'',gu:o.gu||''});const i=JM.length-1;JM[i].i=i;MT.joined[i]=true;jcal(i,1);T9.redo();TKR.unshift({id,n,ph:o.p,l:'정모를 만들었어요',t:'방금',u:0,c:1});MS[id]=[['me','정모 만들었어요','방금']];return i},
 del(i){const x=JM[i],k=TKR.findIndex(z=>z.id===x.room);if(k>=0)TKR.splice(k,1);x.off=1;jcal(i,0);T9.redo()},
 find:()=>((window.MT7D||{}).tk||[]).map((r,i)=>({id:'t7'+i,n:r[0],kd:r[1],sd:r[2],gu:r[3],c:r[4],m:r[5],l:r[6]})),
 enter(x){TKR.unshift({id:x.id,n:x.n,l:x.l,t:'방금',u:0,c:x.c+1,sd:x.sd,gu:x.gu,w:[]});MS[x.id]=[[101+(x.c*7)%50,x.l,'어제']]},
 leaveR(id){const i=TKR.findIndex(z=>z.id===id);TKR.splice(i,1)},mem:x=>mem(x),
 newR(w,n){const id='r'+Date.now();TKR.unshift({id,n:n||w.map(i=>MO5.nm(i)).join(', '),w,l:'',t:'방금',u:0,c:w.length+1});MS[id]=[];return id},people:()=>PP.map((_,i)=>i),
 send(id,t,q){const m=['me',t,'방금'];if(q)m[4]=q;MS[id].push(m);const r=TKR.find(x=>x.id===id);r.l=t;r.t='방금'},
 emo(id,k){MS[id].push(['me','','방금',{im:'e8:'+k}]);const r=TKR.find(x=>x.id===id);r.l='이모티콘';r.t='방금'},vt0:()=>VT0,
 stk:()=>STK8.map((s,i)=>({n:s[0],i,L:s[1].map((w,j)=>({k:`${i+1}_${String(j+1).padStart(2,'0')}`,w})).filter(x=>STK8A.includes(x.k))})).filter((s,i)=>STK8R.includes(i)&&s.L.length),
 stkW:k=>STK8[k[0]-1][1][+k.slice(2)-1],
 blk(i){S.blk=S.blk||[];if(!S.blk.includes(+i))S.blk.push(+i);save()},ubl(i){S.blk=(S.blk||[]).filter(x=>x!==+i);save()},blks:()=>S.blk||[],
 fr:i=>(S.fr7||[]).includes(+i),setFr(i){i=+i;S.fr7=S.fr7||[];const k=S.fr7.indexOf(i);k<0?S.fr7.push(i):S.fr7.splice(k,1);save()},
 cs:x=>x.c.filter(q=>!bl(q[0])),cn:x=>x.c.filter(q=>!bl(q[0])).reduce((s,c)=>s+1+(c[2]||[]).filter(r=>!bl(r[0])).length,0),
 fkm:x=>x.ll?RG7.dis(RG7.org(),x.ll):x.sd===(S.sd||'서울')?20:999,cut:q=>{const a=q[0];return q},time:s=>N5.ph?FN7.mm(s):s,pf:v=>N5.pf(v),
 hit:(x,rg)=>{const[s,g]=rg.split('|');return x.sd===s&&(!g||(x.gu||'').replace(/\s/g,'')===g.replace(/\s/g,''))},
 recs:()=>RC.map(x=>({d:rcd(x),n:x[1],km:x[2],t:x[3],c:rcc(x)})),fins:()=>MYF
};
{const s=api.snap,b=api.back,CL=v=>JSON.parse(JSON.stringify(v));api.snap=()=>[...s(),CL([JM,TKR,MS,FD,MT.joined])];api.back=z=>{b(z);const[j,t,m,f,o]=z[2];JM.splice(0,JM.length,...j);TKR.splice(0,TKR.length,...t);for(const k in MS)delete MS[k];Object.assign(MS,m);FD.splice(0,FD.length,...f);MT.joined=o}}

/* ══ 2. 장소를 고르고 거르는 셈 ══ */
// 화면이 넘기는 값(긴 이름)을 셈에 쓰는 짧은 이름으로
const I=(q={})=>({tab:q.tab||'near',k:q.kind||'',q:q.text||'',rv:q.river??null,rg:q.region||null,at:q.race??null,sel:q.pick??null,o:q.open?q.pick:null,mk:q.draft||null,fr:q.from||null});
const org=s=>{if(s.fr)return{x:s.fr[0],y:s.fr[1]};if(s.at!=null){const p=crs.atP(s.at);if(p)return p}if(s.rg){const b=crs.rb(s.rg);return{x:(b[0]+b[2])/2,y:(b[1]+b[3])/2}}return crs.me()},oo=s=>({p:s.fr?crs.me():org(s),at:s.at,rg:s.rg});
const memo=new Map;const lst=s=>{if(!crs.ok)return[];const k=[s.tab,s.k,s.rv,s.rg,s.at,s.fr,s.q,api.place(),PLC.on?HERE.join():'',JSON.stringify(S.cfav||[]),(S.cmy||[]).map(o=>o.id+o.n).join(),crs.RA().length,s.rv!=null?crs.g(s.rv).st:''].join('~');if(memo.has(k))return memo.get(k);const p=org(s),kk=c=>!s.k||kg(c)===s.k;let L;
 if(s.q)L=crs.find(s.q).filter(kk);else if(s.rv!=null)L=crs.river(crs.g(s.rv),p);else if(s.tab==='fav')L=crs.fav().filter(kk);else if(s.tab==='my')L=crs.my();else if(s.at!=null)L=[...new Set(crs.atL(s.at).map(c=>c.rv?MP10.ent(c,p):c))].filter(kk).map(c=>[crs.far(c,p),c]).sort((a,b)=>a[0]-b[0]).map(z=>z[1]);else L=crs.near({p,k:s.k,rg:s.rg});
 if(memo.size>30)memo.clear();memo.set(k,L);return L};
const nmIn=(c,s)=>s.rv!=null&&c.pl&&c.pl!==1?c.lb:crs.n(c),subIn=(c,s)=>s.rv!=null&&c.pl?crs.rg(c):crs.sub(c);
const cur_=s=>s.o!=null?crs.g(s.o):s.sel!=null?crs.g(s.sel):s.rv!=null?crs.g(s.rv):null;
/* ══ 3. 지도 ══ */
// 바탕은 네이버 지도(ui-src/map-nv.js가 M9.draw에서 깐다), 길과 핀은 우리 것
let mv=0;addEventListener('click',e=>{if(mv){mv=0;e.stopPropagation();e.preventDefault()}},true);
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const map=(el,o)=>{
 const PD=100,m=o.v,cv=document.createElement('canvas'),ly=document.createElement('div');ly.className='fi_ps';ly.style.cssText='position:absolute;inset:0;pointer-events:none';el.classList.add('fi_mp');el.style.overflow='clip';cv.style.cssText='position:absolute;left:0;top:0;max-width:none';const wr=document.createElement('div');wr.style.cssText='position:absolute;left:0;top:0;transform-origin:0 0';wr.append(cv);el.prepend(wr,ly);/* 네이버 바탕은 캔버스 바로 앞에 깔린다(map-nv.js): 함께 움직이게 한 칸에 */let W=0,H=0,dn=null,T=0,id=0,tr=0,P=[],an=0;
 // t9: 날아가는 곳. 도중에 칸이 새로 그려지면 거기서 시작한다
 if(m.t9){Object.assign(m,m.t9);delete m.t9}const stop=()=>{cancelAnimationFrame(an);delete m.t9};
 const k=(z=m.z)=>2**(z-15),sx=x=>(x-m.x)*k()+W/2,sy=y=>(y-m.y)*k()+H/2;
 const cl=()=>{m.z=Math.max(5.6,Math.min(o.mz||17,m.z))};
 const place=()=>{if(!dn)return;const s=2**(m.z-dn.z);wr.style.transform=`translate(${((dn.x-m.x)*k()+W/2-(W/2+PD)*s).toFixed(2)}px,${((dn.y-m.y)*k()+H/2-(H/2+PD)*s).toFixed(2)}px) scale(${s.toFixed(5)})`;for(const q of P)if(q.e){const a=sx(q.x),b=sy(q.y);q.e.style.transform=`translate(${a.toFixed(1)}px,${b.toFixed(1)}px)`;q.e.style.visibility=a<-90||a>W+90||b<-20||b>H+90?'hidden':''}};
 const full=()=>{id=0;if(!el.isConnected||!W||!M9.bs)return;T=performance.now();dn={x:m.x,y:m.y,z:m.z};const w=W+2*PD,h=H+2*PD,K=k(),SX=x=>(x-dn.x)*K+w/2,SY=y=>(y-dn.y)*K+h/2;
  const N=o.pins?o.pins(m,W,H,sx,sy):[],B=[];const old=new Map(P.map(q=>[q.id,q]));P=N;for(const q of N){const p=old.get(q.id);if(p&&p.h===q.h){q.e=p.e;old.delete(q.id)}else{const d=document.createElement('div');d.innerHTML=q.h;q.e=d.firstElementChild}if(q.e.parentNode!==ly)ly.append(q.e);if(q.b)B.push(q.b.map((v,i)=>v+(i%2?SY(q.y):SX(q.x))))}
  old.forEach(p=>{if(!N.includes(p)&&p.e)p.e.remove()});const X=o.ui?o.ui(W,H).map(b=>[b[0]+PD,b[1]+PD,b[2]+PD,b[3]+PD]):[];const pt=o.plan?o.plan(SX,SY,m.z,w,h,B.concat(X),PD):null;if(pt)B.push(...pt.B);B.push(...X);const me_=o.me===0||!MX9.me()||S.gps8?0:MX9.me();if(me_){const a=SX(me_.x),b=SY(me_.y);B.push([a-15,b-15,a+15,b+15])}
  const top=()=>{const g=cv.getContext('2d');if(pt&&pt.paint){g.save();pt.paint(g);g.restore()}if(me_)M9.dot(g,SX(me_.x),SY(me_.y),K)};M9.draw(cv,{x:m.x,y:m.y,z:m.z,w,h},{nodot:1,after:top,P:RC5.pal(),me:o.me===0||!MX9.me()||S.gps8?0:(p=>[p.x,p.y,p.g])(MX9.me()),box:B});top();
  cv.style.width=w+'px';cv.style.height=h+'px';place();if(M9.need({x:m.x,y:m.y,z:m.z,w,h})){if(tr++<90)setTimeout(tr<20?()=>{if(!id)full()}:ask,tr<20?40:150)}else{tr=0;el.dataset.ok=1}};
 const ask=()=>{if(!id)id=requestAnimationFrame(full)};let it=0;
 let gt=0;const mvd=()=>{cl();place();if(o.going&&performance.now()-gt>90){o.going(m);gt=performance.now()}const d=dn?Math.max(Math.abs(m.x-dn.x),Math.abs(m.y-dn.y))*k():1e9,z=dn?Math.abs(m.z-dn.z):9;if(d>PD*.75||z>.3&&performance.now()-T>120)ask();clearTimeout(it);it=setTimeout(()=>{ask();o.moved&&o.moved(m)},110)};
 const fly=(t,ms=320)=>{stop();const a={...m},far=H_(t.x-a.x,t.y-a.y)*k(Math.min(a.z,t.z))>W*1.6||Math.abs(t.z-a.z)>3;if(still()||far||!W||!dn){Object.assign(m,t);cl();tr=0;ask();return}m.t9=t;const t0=performance.now(),f=n=>{if(!el.isConnected)return;const u=Math.max(0,Math.min(1,(n-t0)/ms)),e=1-(1-u)**3;m.z=a.z+(t.z-a.z)*e;m.x=a.x+(t.x-a.x)*e;m.y=a.y+(t.y-a.y)*e;mvd();if(u<1)an=requestAnimationFrame(f);else delete m.t9};an=requestAnimationFrame(f)};
 const fit=(b,mx=15.5,pd)=>{const FW=W||el.clientWidth||innerWidth,FH=H||el.clientHeight||innerHeight,p=pd||[60,60,60,60],z=Math.min(mx,15+Math.log2(Math.min(Math.max(40,FW-p[1]-p[3])/Math.max(1,b[2]-b[0]),Math.max(40,FH-p[0]-p[2])/Math.max(1,b[3]-b[1])))),K=2**(z-15);return{x:(b[0]+b[2])/2+(p[1]-p[3])/2/K,y:(b[1]+b[3])/2+(p[2]-p[0])/2/K,z}};
 const zoom=(d,cx=W/2,cy=H/2,fl)=>{const z=Math.max(5.6,Math.min(o.mz||17,m.z+d)),wx=m.x+(cx-W/2)/k(),wy=m.y+(cy-H/2)/k(),K=2**(z-15),t={x:wx-(cx-W/2)/K,y:wy-(cy-H/2)/K,z};if(fl)fly(t,220);else{Object.assign(m,t);mvd()}};
 const at=e=>{const r=el.getBoundingClientRect(),s=r.width/el.offsetWidth||1;return[(e.clientX-r.left)/s,(e.clientY-r.top)/s]},PT=new Map;let dr=null,pin=0;
 el.addEventListener('pointerdown',e=>{if(e.button||e.target.closest('[data-nomap]'))return;stop();const q=at(e);PT.set(e.pointerId,q);if(PT.size===2){const[a,b]=[...PT.values()];pin=H_(a[0]-b[0],a[1]-b[1]);dr=null;return}const w=[m.x+(q[0]-W/2)/k(),m.y+(q[1]-H/2)/k()];dr={q,x:m.x,y:m.y,n:0,g:o.grab&&o.grab(w[0],w[1],14/k()),w}});
 const pm=e=>{if(!el.isConnected){removeEventListener('pointermove',pm);removeEventListener('pointerup',pu);removeEventListener('pointercancel',pu);return}if(!PT.has(e.pointerId))return;const q=at(e);PT.set(e.pointerId,q);if(PT.size===2){const[a,b]=[...PT.values()],d=H_(a[0]-b[0],a[1]-b[1]);if(pin)zoom(Math.log2(d/pin),(a[0]+b[0])/2,(a[1]+b[1])/2);pin=d;mv=1;return}if(!dr)return;const dx=q[0]-dr.q[0],dy=q[1]-dr.q[1];if(!dr.n&&H_(dx,dy)<5)return;dr.n=1;mv=1;if(dr.g){dr.g(m.x+(q[0]-W/2)/k(),m.y+(q[1]-H/2)/k());ask();return}el.classList.add('pan');m.x=dr.x-dx/k();m.y=dr.y-dy/k();mvd()},
 pu=e=>{if(!PT.delete(e.pointerId))return;el.classList.remove('pan');if(dr&&!dr.n&&e.type==='pointerup'&&!e.target.closest('button,a'))o.tap&&o.tap(dr.w[0],dr.w[1],9/k());if(dr&&dr.n&&dr.g)dr.g(null);dr=null;if(mv)setTimeout(()=>mv=0,0)};
 addEventListener('pointermove',pm);addEventListener('pointerup',pu);addEventListener('pointercancel',pu);
 el.addEventListener('wheel',e=>{e.preventDefault();stop();const q=at(e);zoom(Math.max(-.6,Math.min(.6,-e.deltaY*(e.ctrlKey?.012:.0028))),q[0],q[1])},{passive:false});
 const api_={m,ask,fly,fit,zoom:(d)=>zoom(d,W/2,H/2,1),sx,sy,el,see:(x,y,p=70)=>{const a=sx(x),b=sy(y);return a>p&&a<W-p&&b>p&&b<H-p},pan:(x,y)=>fly({x,y,z:m.z}),W:()=>W,H:()=>H,pins:()=>P};
 const sz=()=>{const w=el.clientWidth,h=el.clientHeight;if(w===W&&h===H)return;const f=!W;W=w;H=h;if(f&&o.first)o.first(api_);ask()};new ResizeObserver(sz).observe(el);
 M9.load().then(()=>{sz();if(W&&!dn)full();else ask()});if(!M9.dd)M9.dongs().then(()=>{tr=0;ask()}).catch(()=>{});el._m=api_;return api_};
let cx0;const fz=f=>S.fs==='big'?f.replace('14px','16px'):f;const tw=(t,f='700 14px "Noto Sans KR",sans-serif')=>{cx0=cx0||document.createElement('canvas').getContext('2d');cx0.font=fz(f);return cx0.measureText(t).width};
const river=c=>c&&(c.R||(c.rv?c:null));
const trace=(g,u,SX,SY,cl)=>{let px=1e9,py=1e9,n=u.length;if(cl){let t=0;for(let i=2;i<n;i+=2)t+=H_(u[i]-u[i-2],u[i+1]-u[i-1]);if(H_(u[0]-u[n-2],u[1]-u[n-1])>t*.12)cl=0}for(let i=0;i<n;i+=2){const x=SX(u[i]),y=SY(u[i+1]);if(i&&i<u.length-2&&Math.abs(x-px)+Math.abs(y-py)<1.4)continue;i?g.lineTo(x,y):g.moveTo(x,y);px=x;py=y}if(cl)g.closePath();return cl};
const PK=()=>window.MP10.PINK;const plan=(s,named)=>(SX,SY,z,w,h,B,PD)=>{if(!crs.ok)return null;const on=cur_(s),R=river(on),sel=R||on,L=s.mk?[]:lst(s),t=z+(s.k?.7:0),near=new Set(L.slice(0,8).map(c=>c.R||c)),V=[];
 const vis=b=>SX(b[2])>0&&SX(b[0])<w&&SY(b[3])>0&&SY(b[1])<h,K=c=>c.k9||(c.k9=c.rv?c.ml.reduce((a,q)=>a+q.km,0):c.km);
 if(s.rv==null)for(const c of M9.cl){if(c===sel||s.k&&kg(c)!==s.k||c.my)continue;if(!(t>=11.3||c.rv&&(t>=10.5?K(c)>=6:t>=9.7&&K(c)>=20)||z>9&&near.has(c)))continue;if(vis(bbx(c)))V.push(c)}
 if(s.tab==='my')for(const c of crs.my())if(c!==sel&&vis(bbx(c)))V.push(c);
 const ord=c=>c===sel?9:c.rv?5:/트레일|둘레길|언덕/.test(c.ty)?1:3;V.sort((a,b)=>ord(a)-ord(b));if(sel&&!s.mk)V.push(sel);
 const MKS=s.mk?[]:crs.marks(sel&&!sel.my?[sel,...V.filter(c=>c!==sel)]:V,SX,SY,z,(x,y)=>x>PD&&x<w-PD&&y>PD&&y<h-PD&&!B.some(b=>x>b[0]-12&&x<b[2]+12&&y>b[1]-12&&y<b[3]+12)),bx=[...B,...MKS.map(q=>[q[0]-13,q[1]-13,q[0]+13,q[1]+13])],TX=[];
 // 이름: 핀이 없는 길만, 겹치면 안 적는다
 const has=new Set((named?named():[]));const cand=s.mk?[]:V.filter(c=>!has.has(c)||c===R&&s.rv!=null).sort((a,b)=>(b===sel)-(a===sel)||K(b)-K(a));for(const c of cand){if(TX.length>22)break;const n=crs.n(c),q=tw(n)/2+4,U=c.rv?c.ml.map(m=>m.u):[c.u];let hit=null;for(const u of U){const st=Math.max(2,2*Math.floor(u.length/2/26));for(let i=0;i<u.length&&!hit;i+=st){const x=SX(u[i]),y=SY(u[i+1])-14;if(x<PD+q+4||x>w-PD-q-4||y<PD+14||y>h-PD-14)continue;const b=[x-q,y-10,x+q,y+10];if(!bx.some(v=>v[0]<b[2]&&v[2]>b[0]&&v[1]<b[3]&&v[3]>b[1]))hit=[x,y,b]}if(hit)break}if(hit){bx.push(hit[2]);TX.push([n,hit[0],hit[1],c])}}
 const LB=[];if(z>11.6)for(const c of V)for(const u of c.rv?c.ml.map(m=>m.u):[c.u]){let a=1e9,b=1e9;for(let i=0;i<u.length;i+=2){const x=SX(u[i]),y=SY(u[i+1]);if(a<1e8){const n=Math.min(60,Math.ceil(H_(x-a,y-b)/14));if(n&&Math.max(x,a)>0&&Math.min(x,a)<w&&Math.max(y,b)>0&&Math.min(y,b)<h)for(let j=0;j<n;j++){const X=a+(x-a)*j/n,Y=b+(y-b)*j/n;LB.push([X-4,Y-4,X+4,Y+4])}if(!n)continue}a=x;b=y}if(LB.length>2600)break}
 return{B:[...LB,...MKS.map(q=>[q[0]-13,q[1]-13,q[0]+13,q[1]+13]),...TX.map(t=>[t[1]-tw(t[0])/2-3,t[2]-10,t[1]+tw(t[0])/2+3,t[2]+10])],paint:g=>{g.lineCap=g.lineJoin='round';const wd=z<10.5?2.2:z<12?2.8:3.6;for(const c of V){const on=c===sel,cl=on?PK():crs.col(c),b=bbx(c),sz=Math.max(b[2]-b[0],b[3]-b[1])*2**(z-15);
   if(!c.rv&&c.l&&sz<16){const x=SX((b[0]+b[2])/2),y=SY((b[1]+b[3])/2);g.beginPath();g.arc(x,y,on?7:4,0,7);g.fillStyle=cl;g.strokeStyle='#fff';g.lineWidth=2.4;g.stroke();g.fill();continue}
   g.beginPath();if(c.rv){if(c.sm&&z<10.6)for(const u of c.sm)trace(g,u,SX,SY);for(const q of c.ml)trace(g,q.u,SX,SY)}else if(trace(g,c.u,SX,SY,c.l)){g.fillStyle=cl+(on?'33':'1c');g.fill()}g.strokeStyle='#fff';g.lineWidth=(on?6.5:wd)+(on?5:2.4);g.stroke();g.strokeStyle=cl;g.lineWidth=on?6.5:wd;g.stroke()}
  for(const q of MKS)crs.badge(g,q[0],q[1],q[2]);g.textAlign='center';g.textBaseline='middle';for(const t of TX){g.font=fz('700 14px "Noto Sans KR",sans-serif');for(const[w,q]of S.th==='neon'?[[6,'#fff']]:[[11,'#ffffff8c'],[8,'#ffffffb0'],[4.5,'#fff']]){g.lineWidth=w;g.strokeStyle=q;g.strokeText(t[0],t[1],t[2])}g.fillStyle=t[3]===sel?PK():crs.col(t[3]);g.fillText(t[0],t[1],t[2])}
  if(s.mk){const p=s.mk.p;if(p.length>1){g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](SX(q[0]),SY(q[1])));if(s.mk.l&&p.length>2)g.closePath();g.strokeStyle='#fff';g.lineWidth=11;g.stroke();g.strokeStyle=PK();g.lineWidth=6;g.stroke()}p.forEach((q,i)=>{g.beginPath();g.arc(SX(q[0]),SY(q[1]),i?7:10,0,7);g.fillStyle=i?'#fff':PK();g.fill();g.lineWidth=3.4;g.strokeStyle=i?PK():'#fff';g.stroke()})}}}};
const pins=(s,m,W,H,sx,sy,ui=[])=>{const o=[];if(!crs.ok||s.mk)return o;const sel=s.o!=null?s.o:s.sel,p=org(s),L=lst(s).filter(c=>!(c.rv&&!c.pl)).slice(0,s.rv!=null?40:30);if(s.o!=null&&!L.includes(crs.g(s.o)))L.unshift(crs.g(s.o));
 const me=s.at==null&&crs.me(),B=me&&!S.gps8?[[sx(me.x)-14,sy(me.y)-14,sx(me.x)+14,sy(me.y)+14]]:[],hit=(b,Q=B)=>Q.some(v=>v[0]<b[2]&&v[2]>b[0]&&v[1]<b[3]&&v[3]>b[1]);
 const Q=L.map(c=>{const q=crs.pt(c,s.rg?null:p);return{c,i:crs.i(c),x:q[0],y:q[1]}}).sort((a,b)=>(b.i===sel)-(a.i===sel));
 for(const q of Q){const on=q.i===sel,x=sx(q.x),y=sy(q.y);if(x<-120||x>W+120||y<-60||y>H+60)continue;const name=nmIn(q.c,s),sub=q.c.pl&&s.rv==null?crs.sub(q.c):'',w=Math.max(tw(name,'800 14px "Noto Sans KR",sans-serif'),sub?tw(sub,'500 14px "Noto Sans KR",sans-serif'):0),z=on?20:14,pb=[x-z,y-z*2.5,x+z,y+3];
  let dot=!on&&hit(pb),named=false,side='r',tp=-z*2.5;if(dot&&hit([x-8,y-8,x+8,y+8]))continue;
  if(!dot){const hh=sub?S.fs==='big'?24:21:S.fs==='big'?14:12,cy=y-z*1.45;for(const e of['r','l']){const b=e==='r'?[x+z+2,cy-hh,x+z+w+(on?28:12),cy+hh]:[x-z-w-(on?28:12),cy-hh,x-z-2,cy+hh];if(!on&&(hit(b)||hit(b,ui)||b[2]>W-8||b[0]<8)||on&&e==='r'&&b[2]>W-8)continue;named=true;side=e;B.push(b);tp=Math.min(tp,-z*1.5-hh-(on?9:4));break}if(!named&&!on)dot=true;else B.push(pb)}
  o.push({id:'c'+q.i,i:q.i,x:q.x,y:q.y,c:q.c,name,sub,on,dot,named,side,color:on?MP10.PINK:crs.col(q.c),b:dot?[-6,-6,6,6]:named?(side==='r'?[-z,tp,z+w+(on?30:20),4]:[-z-w-(on?30:20),tp,z,4]):[-z,-z*2.5,z,4]})}
 return o};
const hitL=(s,z,x,y,r)=>{let b=null,bd=r*1.4;if(z<10.4)return null;for(const c of M9.cl){if(c.my||s.k&&kg(c)!==s.k)continue;const q=bbx(c);if(x<q[0]-r||x>q[2]+r||y<q[1]-r||y>q[3]+r)continue;for(const u of c.rv?c.ml.map(m=>m.u):[c.u])for(let i=0;i<u.length-2;i+=2){const dx=u[i+2]-u[i],dy=u[i+3]-u[i+1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((x-u[i])*dx+(y-u[i+1])*dy)/l)):0,d=H_(u[i]+dx*t-x,u[i+1]+dy*t-y);if(d<bd)bd=d,b=c}}return b};
// 작은 지도 두 가지: 장소 하나(가운데 핀), 달린 길 하나. 조각이 다 올 때까지 스스로 다시 그린다
const still_=(c,v,o)=>{c.width=c.height=1; // M9는 너비만 견주고 높이를 안 바꿔서(처음 300×150) 늘 새로 재게 한다
 const d=n=>{if(n<20&&!c.isConnected)return;const top=()=>{const g=c.getContext('2d');g.save();o.paint(g);g.restore()};M9.draw(c,v,{after:top,P:RC5.pal(),me:0,box:o.box||[]});c.style.width=v.w+'px';c.style.height=v.h+'px';top();if(n&&M9.need(v))setTimeout(()=>d(n-1),180)};return crs.load().then(()=>d(20))};
// 길이나 둘레도 같이 그린다(496: 핀만 있어 내 코스와 공원의 모양을 알 수 없던 것). 강은 가까운 곳, 나머지는 전체가 보이게
const thumb=(c,id,w,h,from,z=12.6)=>crs.load().then(()=>{const p=crs.g(id),R=river(p),q=crs.pt(p,from||crs.me()),b=R?null:bbx(p);let x=q[0],y=q[1];if(b){z=Math.min(w>200?15.6:15,15+Math.log2(Math.min((w-28)/Math.max(1,b[2]-b[0]),(h-52)/Math.max(1,b[3]-b[1]))));x=(b[0]+b[2])/2;y=(b[1]+b[3])/2-10/2**(z-15)}else y-=8/2**(z-15);
 const k=2**(z-15),SX=v=>(v-x)*k+w/2,SY=v=>(v-y)*k+h/2,U=R?(R.ml||[]).map(m=>m.u):[p.u],px=SX(q[0]),py=SY(q[1]);return still_(c,{x,y,z,w,h},{box:[[px-14,py-32,px+14,py+4]],paint:g=>{g.lineJoin=g.lineCap='round';for(const[lw,cl]of[[w>200?7:5,'#fff'],[w>200?4:2.8,crs.col(p)]]){g.lineWidth=lw;g.strokeStyle=cl;for(const u of U)if(u){g.beginPath();trace(g,u,SX,SY,!R&&p.l);g.stroke()}}MP10.pin(g,px,py,crs.col(p),.8)}})});
const route=(c,pts,w,h,color='#d6175c')=>crs.load().then(()=>{const Q=pts.map(q=>M9.pj(q[0],q[1])),X=Q.map(p=>p[0]),Y=Q.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),z=Math.max(9,Math.min(16,15+Math.log2(Math.min(w*.62/Math.max(1,x1-x0),h*.62/Math.max(1,y1-y0))))),v={x:(x0+x1)/2,y:(y0+y1)/2,z,w,h},k=2**(z-15),R=Q.map(p=>[w/2+(p[0]-v.x)*k,h/2+(p[1]-v.y)*k]);return still_(c,v,{box:R.map(p=>[p[0]-9,p[1]-9,p[0]+9,p[1]+9]),paint:g=>{g.lineCap=g.lineJoin='round';g.beginPath();R.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0],p[1]));g.strokeStyle='#fff';g.lineWidth=9;g.stroke();g.strokeStyle=color;g.lineWidth=5;g.stroke()}})});
const spot=(c,at,w,h,z=14.6)=>crs.load().then(()=>{const q=crs.pj(at[0],at[1]);return still_(c,{x:q[0],y:q[1],z,w,h},{box:[[w/2-20,h/2-44,w/2+20,h/2+8]],paint:g=>MP10.pin(g,w/2,h/2,'#d81b60',1)})});
/* ══ 4. 장소(코스) ══ */
const act=f=>{const r=f();return r===undefined?true:r};
const rgk=k=>k.includes('|')?'g:'+k.replace('|',' '):'sd:'+k,rgu=q=>q.startsWith('g:')?q.slice(2).replace(' ','|'):q.startsWith('sd:')?q.slice(3):'';
const autoN=m=>{const k=m.G.map(g=>g.km),a=Math.min(...k),b=Math.max(...k);return`${m.p.replace(/,[^,]*근처$| 근처$/,'')} ${b>a?a+'~'+b:a}km`};
const Pl={
 ready:()=>crs.load(),isReady:()=>!!crs.ok,
 list:q=>lst(I(q)).map(crs.i),
 info(id,q={}){const s=I(q),c=crs.g(id);if(!c)return null;const o=oo(s),whole=!!c.rv&&!c.pl,l=whole?null:crs.lap(c),km=crs.ok&&!whole?crs.far(c,o.p):null,t=whole?'강 전체':crs.whr(c,o),i=t.lastIndexOf(' ');
  return{id:+id,name:nmIn(c,s),river:whole,kind:kg(c),sub:subIn(c,s),region:crs.rg(c),where:t,from:o.rg||whole?'':t.slice(0,i),dist:o.rg||whole?'':t.slice(i+1),km,lap:l?{word:l[0],km:l[1]}:null,toilets:crs.wc(c),hills:whole?0:CS8.up(c),color:crs.col(c),icon:crs.icn(c),photo:crs.big(c)||'',credit:crs.cr(c),hasPhoto:!!crs.hasP(c),keep:/Type 3|ND/.test((o=>o&&window.PC7&&(PC7.cr(o)||[])[1]||'')(MP10.phi(c))),saved:crs.isF(c),blocked:crs.bad(c),mine:!!c.my,riverId:c.R?crs.i(c.R):null,photoKey:crs.pk(c)||'',nav:whole?'':crs.nav(c,o.rg?null:o),at:(p=>crs.ll(p[0],p[1]))(crs.pt(c,o.p))}},
 photoHtml:(id,w,h)=>crs.pho(crs.g(id),w,h),
 first:q=>{const c=lst(I(q)).find(c=>!(c.rv&&!c.pl));return c?crs.i(c):null},
 around(id,n=3){const c=crs.g(id),p=crs.pt(c,crs.me());return crs.near({p:{x:p[0],y:p[1]},k:''}).filter(x=>x!==c&&(x.R||x)!==(c.R||c)).slice(0,n).map(crs.i)},
 search:(text,kind='')=>lst(I({text,kind})).map(crs.i),
 river:n=>{const c=typeof n==='number'?crs.g(n):crs.RA().find(c=>c.n===n);return c?crs.get(c).then(()=>{memo.clear();return crs.i(c)}):Promise.resolve(null)},
 region:k=>k?Promise.all([...new Map(crs.RA().filter(c=>c.st&&c.sds.has(k.split('|')[0])).map(c=>[c.st,c])).values()].map(crs.get)).then(()=>{memo.clear()}):Promise.resolve(),
 regions:()=>crs.sds(),districts:sd=>crs.gus(sd),
 // 고른 지역의 이름, 즐겨찾기와 최근(휴대폰의 지역 창과 같은 칸). 지역은 「서울」 또는 「서울|마포구」
 regionName:k=>k?k.split('|').pop():'',regionUse(k){if(!k)return;const R=S.rg7=S.rg7||{fav:[],rec:[]},q=rgk(k);R.rec=[q,...R.rec.filter(x=>x!==q)].slice(0,5);save()},regionFav(k){const R=S.rg7=S.rg7||{fav:[],rec:[]},q=rgk(k),j=R.fav.indexOf(q);j<0?R.fav.unshift(q):R.fav.splice(j,1);save()},regionIsFav:k=>!!(S.rg7&&S.rg7.fav.includes(rgk(k))),regionQuick(){const R=S.rg7||{fav:[],rec:[]};return[...new Set([...R.fav,...R.rec])].slice(0,6).map(rgu).filter(Boolean)},
 // 위도와 경도를 지도의 자리로, 거꾸로
 xy:(la,lo)=>crs.pj(la,lo),latlng:(x,y)=>crs.ll(x,y),
 save:id=>act(()=>{crs.setF(crs.g(id))}),reasons:['공사 중','통제 중','침수','길 없음'],block:(id,why)=>act(()=>{crs.setBad(crs.g(id),why)}),unblock:id=>act(()=>{crs.setBad(crs.g(id))}),
 nameAt:(la,lo)=>{try{return MP10.nmAt(la,lo)||place()}catch(e){return place()}},navTo:(la,lo,name)=>MP10.nvu(la,lo,name,(p=>p?H_(...(q=>[q[0]-p.x,q[1]-p.y])(M9.pj(la,lo)))/uk(p):5)(crs.me())),
 marks:{on:k=>!!S.f12[k==='toilet'?'w':'u'],toggle:k=>act(()=>{crs.setMk(k==='toilet'?'w':'u')})},
 // 내 코스 만들기. draft = {p:[[x,y]…],h:[되돌릴 것…],l:한 바퀴인가,n:이름}
 draft(){let n=1;const L=crs.my().map(c=>c.n);while(L.includes(`${place()} 코스 ${n}`))n++;return{p:[],h:[],l:0,n:`${place()} 코스 ${n}`}},
 draftAdd(m,x,y){m.h.push(JSON.stringify(m.p));m.p.push([x,y])},draftClear(m){m.h.push(JSON.stringify(m.p));m.p=[]},draftUndo(m){if(m.h.length)m.p=JSON.parse(m.h.pop())},
 draftGrab(m,x,y,r){const j=m.p.findIndex(q=>H_(q[0]-x,q[1]-y)<r);if(j<0)return null;m.h.push(JSON.stringify(m.p));return(a,b)=>{m.p[j]=[a,b]}},
 draftKm(m){const q=m.l&&m.p.length>2?[...m.p,m.p[0]]:m.p;let v=0;for(let i=1;i<q.length;i++)v+=H_(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1])/uk({x:q[i][0],y:q[i][1]});return m.l?v:v*2},
 draftSave(m){if(m.p.length<2)return null;const v=Pl.draftKm(m);return crs.i(crs.addMy({n:(m.n||'').trim()||place()+' 코스',l:!!m.l,km:+(m.l?v:v/2).toFixed(2),p:m.p.map(q=>crs.ll(q[0],q[1]).map(z=>+z.toFixed(6)))}))},
 rename:(id,n)=>act(()=>{crs.ren(crs.g(id).i,n);memo.clear()}),remove:id=>act(()=>{crs.rm(crs.g(id).i);memo.clear()})
};
/* 지도에 얹는 장소: 길(선), 핀 자리, 처음 보일 자리 */
// 가까운 곳 자료가 덜 왔을 때 먼 곳까지 담아 전국이 보이지 않게
const nr20=(q,p)=>H_(q[0]-p.x,q[1]-p.y)<20*uk(p);
const mapPlaces={
 layer:(q,named)=>plan(I(q),named),pins:(q,m,W,H,sx,sy,ui)=>pins(I(q),m,W,H,sx,sy,ui),hit:(q,z,x,y,r)=>{const c=hitL(I(q),z,x,y,r);return c?crs.i(c):null},
 box(q){const s=I(q);if(s.sel!=null&&q.open){const c=crs.g(s.sel);if(!c.pl&&!c.rv)return bbx(c)}if(s.rv!=null){const c=crs.g(s.rv);return c.B||bbx(c)}if(s.rg)return crs.rb(s.rg);const p=org(s),L=lst(s).slice(0,s.tab==='near'?6:20).filter(c=>!(c.rv&&!c.pl)&&(s.tab!=='near'||nr20(crs.pt(c,p),p))),b=s.tab!=='near'&&L.length?[1e12,1e12,0,0]:[p.x,p.y,p.x,p.y];for(const c of L){const v=crs.pt(c,p);b[0]=Math.min(b[0],v[0]);b[1]=Math.min(b[1],v[1]);b[2]=Math.max(b[2],v[0]);b[3]=Math.max(b[3],v[1])}return b},
 point:(id,q={})=>crs.pt(crs.g(id),org(I(q))),me:()=>crs.me(),
 loadIn(m,W,H){if(!crs.ok||m.z<9.2)return Promise.resolve(0);const w=W/2/2**(m.z-15),h=H/2/2**(m.z-15),K=new Map;for(const c of crs.RA())if(c.st&&!K.has(c.st)){const[x,y]=M9.pj(c.a,c.g);if(Math.abs(x-m.x)<w&&Math.abs(y-m.y)<h)K.set(c.st,c)}return K.size?Promise.all([...K.values()].map(crs.get)).then(()=>{memo.clear();return K.size}):Promise.resolve(0)}
};
/* ══ 5. 대회 ══ */
const YM_=k=>k.slice(0,7),rIn=x=>S.races.includes(x.n);
// 시도 열일곱과 맞닿은 시도
const NB={서울:'인천 경기',부산:'울산 경남',대구:'경북 경남',인천:'서울 경기',광주:'전남',대전:'세종 충북 충남',울산:'부산 경북 경남',세종:'대전 충북 충남',경기:'서울 인천 강원 충북 충남',강원:'경기 충북 경북',충북:'대전 세종 경기 강원 충남 전북 경북',충남:'대전 세종 경기 충북 전북',전북:'충북 충남 전남 경북 경남',전남:'광주 전북 경남',경북:'대구 울산 강원 충북 전북 경남',경남:'부산 대구 울산 전북 전남 경북',제주:''};
// 지금 사는 시도. 전남과 광주는 자료에 「전남광주」로 묶여 있어 구면 광주, 시와 군이면 전남
const sdMy=()=>{const p=(S.pcpl||[])[0];if(p&&p.n===S.place&&/^전남광주/.test(p.s))return/구$/.test(p.s)||/구$/.test(p.n)?'광주':'전남';return S.sd||'서울'};
// 종목 거르기: 이름 하나, 또는 갈래 「트레일」과 「그 밖」
const KD4=['풀코스','하프','10km','5km'],kdIn=(x,k)=>{const L=rc.k(x);return k==='트레일'?L.some(n=>/^트레일/.test(n)):k==='그 밖'?L.some(n=>!/^트레일/.test(n)&&!KD4.includes(n)):L.includes(k)};
// 접수의 말(휴대폰과 같게): 3일 뒤 마감, 내일 마감, 오늘 마감
const stT=x=>{const[k,t]=rst(x);if(k==='open'&&x.e)return'접수 '+(diff(x.e)<1?'오늘':api.md(x.e))+'까지';return k==='open'?'접수 중':k==='end'?'접수 마감':k==='soon'&&x.o?'접수 '+api.md(x.o)+'부터':x.own?t:'접수일 미정'};
// nd:2 = 달도 모름(달을 적지 않고 달마다의 목록에도 안 넣는다. 이름으로 찾기와 지도에만). nd = 날짜 미정(d에는 그 달의 마지막 날만 있다. 달만 쓴다), u = 공식 주소(자료에 하나도 없으면 아직 안 들어온 것이라 막지 않는다)
const hasU=()=>RACES.some(x=>x.u);
// 제한 시간: 분을 「5시간 30분」으로. m의 첫 값은 해(올해 요강이면 0)
const lim_=(x,n)=>{const z=(x.m||[]).slice(1).find(q=>q[0].replace(/^트레일/,'')===String(n).replace(/^트레일/,''));return z?[z[1]>=60&&Math.floor(z[1]/60)+'시간',z[1]%60&&z[1]%60+'분'].filter(Boolean).join(' '):''};
const race={
 ready:()=>crs.load(),
 // 지난 대회는 뺀다. q = {month:'2027-03', region:'서울', kind:'10km', text, status:'open'|'soon'|'end'|'tbd', mine:1}
 list(q={}){const t=(q.text||'').replace(/\s/g,'');return RACES.map((x,i)=>[x,i]).filter(([x])=>x.d>=TODAY&&(!q.month||YM_(x.d)===q.month&&x.nd!==2)&&(!q.dated||x.nd!==2)&&(!q.day||x.d===q.day&&!x.nd)&&(!q.region||(L=>L.includes(x.s)||L.includes('광주')&&x.s==='전남광주')(q.region.split(',')))&&(!q.kind||kdIn(x,q.kind))&&(!q.status||rst(x)[0]===q.status)&&(!q.mine||rIn(x))&&(!t||(x.n+rc.plc(x)).replace(/\s/g,'').includes(t))).sort((a,b)=>YM_(a[0].d)===YM_(b[0].d)&&!!a[0].nd!==!!b[0].nd?(a[0].nd?1:-1):a[0].d<b[0].d?-1:a[0].d>b[0].d?1:a[1]-b[1]).map(z=>z[1])},
 info(i){const x=RACES[+i];if(!x)return null;const k=rst(x)[0],t=stT(x),K=rc.k(x);return{id:+i,name:rc.n(x),full:x.n,day:x.d,nd:!!x.nd,exact:!x.at||!!x.px||!!crs.atP(rc.i(x)),when:x.pd?'지난 대회 '+(+x.pd.slice(0,4))+'년 '+(+x.pd.slice(5,7))+'월 '+(+x.pd.slice(8))+'일':x.nd&&x.nd!==2?+x.d.slice(5,7)+'월 중':'',dday:x.nd?null:diff(x.d),past:!x.nd&&x.d<TODAY,time:x.nd?'':x.t||'',url:x.u||'',apply:k==='open'&&(!!x.u||!hasU()),place:rc.plc(x),venue:rc.v(x),status:k,statusText:t,kinds:K.map((n,j)=>({n,raw:x.k[j],km:rc.km(n),fee:rc.fee(x,x.k[j])||null,limit:lim_(x,x.k[j])})),old:x.h?{y:x.h.y?x.h.y+'년 대회':'지난 대회',time:x.t?'':x.h.t||'',venue:x.v?'':x.h.v||'',kinds:!K.length&&x.h.k?x.h.k.map(n=>({n:rc.k({k:[n]})[0]||n,raw:n,limit:lim_(x,n)})):[]}:null,limitY:x.m&&x.m[0]?x.m[0]+'년 대회':'',opens:x.o||'',closes:x.e||'',left:x.e?diff(x.e):null,mine:rIn(x),myKind:rc.rk(x)||'',alarm:rc.al(x),at:(p=>p?crs.ll(p.x,p.y):null)(crs.ok?rc.pos(x):null)}},
 months(q={}){const a=TODAY.slice(0,7),L=race.list({...q,month:null}).filter(i=>RACES[i].nd!==2).map(i=>YM_(RACES[i].d));return Array.from({length:13},(_,j)=>{const d=new Date(+a.slice(0,4),+a.slice(5)-1+j,1),m=iso(d).slice(0,7);return{month:m,y:+m.slice(0,4),m:+m.slice(5),n:L.filter(x=>x===m).length}})},
 // 고른 시도. 여러 곳이면 「서울,경기」. 휴대폰과 같은 칸에 남는다(말씀 526)
 regionNow:()=>{const k=S.rg7&&S.rg7.rs||'';return k.startsWith('sd:')?k.slice(3):null},regionKeep:v=>{const R=S.rg7=S.rg7||{fav:[],rec:[]};R.rs=v?'sd:'+v:'';save()},
 regionLabel:v=>{const L=v?v.split(','):[];return!L.length?'전국':L.length<3?L.join(', '):`${L[0]} 외 ${L.length-1}곳`},
 regions:()=>[...new Set(RACES.filter(x=>x.d>=TODAY).map(x=>x.s==='전남광주'?'광주':x.s))].filter(Boolean),kinds:()=>{const C={};RACES.forEach(x=>x.d>=TODAY&&rc.k(x).forEach(k=>C[k]=(C[k]||0)+1));return Object.entries(C).sort((a,b)=>b[1]-a[1]).map(z=>z[0])},
 // 달력: 일요일부터 여섯 주. 날마다 그날 대회
 calendar(month,q={}){const[y,m]=month.split('-').map(Number),D={};race.list({...q,month}).filter(i=>!RACES[i].nd).forEach(i=>(D[RACES[i].d]=D[RACES[i].d]||[]).push(i));return api.month(y,m).weeks.map(w=>w.map(k=>({day:k,d:+k.slice(8),in:YM_(k)===month,today:k===TODAY,races:D[k]||[]}))).filter(w=>w.some(z=>z.in))},
 // 같은 곳의 대회는 핀 하나. 지도에서 가까우면(px) 묶는다
 pins(L,k=1,px=46){const o=[];for(const i of L){const p=rc.pos(RACES[i]);if(!p)continue;const g=o.find(z=>H_(z.x-p.x,z.y-p.y)*k<px);if(g)g.ids.push(i);else o.push({x:p.x,y:p.y,ids:[i]})}return o.map(z=>({...z,label:z.ids.length>1?z.ids.length+'개':race.lb(z.ids[0])}))},
 // 대회장 자리를 모르는 대회의 핀에는 날짜 대신 시군구
 gu:i=>{const x=RACES[+i];return x&&x.at&&!x.px&&!crs.atP(+i)?x.c||x.s:''},lb:i=>race.gu(i)||race.md(i),
 // 짧은 날짜: 1월 9일, 날짜 미정이면 4월 미정
 md:i=>{const x=RACES[+i];return x.nd===2||x.pd?'날짜 미정':x.nd?+x.d.slice(5,7)+'월 미정':api.md(x.d)},
 // 주소에 적는 표: 목록의 차례는 날마다 바뀌어서 대회의 표를 쓴다. 직접 적은 대회는 이름으로
 key:i=>{const x=RACES[+i];return x?x.id||'='+x.n:null},at:k=>{const i=RACES.findIndex(x=>k[0]==='='?x.n===k.slice(1):x.id===k);return i<0?null:i},
 first:(q={})=>{const L=race.list({...q,status:'open'}),c=i=>RACES[i].e||'9';return L.length?L.sort((a,b)=>c(a)<c(b)?-1:1)[0]:race.list(q)[0]??null},
 // 권할 대회 몇 개: 접수 중인 것만 내 시도, 이웃 시도, 전국 차례. 같은 묶음은 접수가 먼저 끝나는 것부터(끝나는 날을 모르면 그 뒤에 대회 날 차례).
 // 내 대회에 넣은 것은 뺀다. 접수 중이 하나도 없으면 접수가 먼저 시작하는 것부터
 // f = {region, kind}로 거르면 그 안에서. 접수 중도 접수 전도 없으면 접수일 미정, 마감, 내 대회까지 차례로 찾고, 대회가 아예 없으면 빈 목록
 near(n=4,f){const L=race.list(f&&{region:f.region,kind:f.kind}).filter(i=>!rIn(RACES[i])&&!RACES[i].nd),X=i=>RACES[i],my=sdMy(),nb=NB[my]||'',sd=x=>x.s==='전남광주'?(typeof rsd==='function'?rsd(x):'광주'):x.s,g=i=>{const s=sd(X(i));return s===my?0:nb.split(' ').includes(s)?1:2},by=(f,h=()=>0)=>(a,b)=>h(a)-h(b)||(f(X(a))<f(X(b))?-1:f(X(a))>f(X(b))?1:0),O=L.filter(i=>rst(X(i))[0]==='open'),S_=L.filter(i=>rst(X(i))[0]==='soon'),q=f&&(f.region||f.kind);return(O.length?O.sort(by(x=>x.e||'9',g)):S_.length||!q?S_.sort(by(x=>x.o)):L.length?L.sort((a,b)=>(rst(X(a))[0]==='end')-(rst(X(b))[0]==='end')):race.list({region:f.region,kind:f.kind})).slice(0,n)},
 mine:()=>race.list({mine:1}),add:(i,raw)=>RACES[+i].nd&&!rIn(RACES[+i])?false:act(()=>{rc.add(RACES[+i],raw||rc.def(RACES[+i])&&RACES[+i].k[rc.def(RACES[+i])]||RACES[+i].k[0])}),remove:i=>act(()=>{rc.rm(RACES[+i])}),alarm:i=>act(()=>{rc.setAl(RACES[+i])}),
 way:i=>rc.way(i),
 // 공식 코스: [{name:'하프', km, path:[[x,y]…]}]. 자리는 지도 셈 값
 courses:i=>(rc.way(i)||[]).filter(c=>c.p&&c.p.length>5).map(c=>{const o=[];for(let j=0;j<c.p.length;j+=2)o.push(M9.pj(c.p[j]/1e5,c.p[j+1]/1e5));return{name:kch({k:[c.n]})[0],km:c.km,path:o,y:c.y,go:CS8.st8(RACES[i],c)}}),
 // 대회장의 지도 자리. 자료가 오기 전이면 null
 point:i=>{if(!crs.ok)return null;try{const p=rc.pos(RACES[+i]);return p?{x:p.x,y:p.y}:null}catch(e){return null}},nearPlaces:i=>lst(I({race:+i})).map(crs.i),// c = 그리고 있는 코스. 출발점이 대회장과 떨어져 있으면 출발점으로
 venueNav:(i,c)=>{const x=RACES[+i],p=rc.pos(x);if(c&&c.go)return Pl.navTo(c.go[0],c.go[1],rc.n(x)+' '+c.go[2]);if(x.at&&!x.px&&!crs.atP(rc.i(x)))return'https://map.naver.com/p/search/'+encodeURIComponent([rc.plc(x),(rc.v(x)||x.h&&x.h.v||'').split(' / ')[0]].filter(Boolean).join(' '));return p?Pl.navTo(...crs.ll(p.x,p.y),rc.v(x)||rc.n(x)):''}
};
/* ══ 6. 사람, 차단, 신고 ══ */
const why={place:['공사 중','통제 중','침수','길 없음'],talk:['욕설, 비하','성적인 말','광고, 도배','개인정보 노출','사기, 판매','기타'],feed:['광고','욕설, 괴롭힘','연락처, 개인정보','거짓 정보','그 밖의 문제'],meet:['욕설, 비하','성적인 말','광고, 도배','개인정보 노출','사기, 판매','기타']};
const people={name:i=>mt.nm(i),area:i=>{const x=FD.find(x=>x.w===+i&&x.gu);return x?x.sd+' '+x.gu:''},posts:i=>FD.map((x,k)=>[x,k]).filter(([x])=>x.w===+i).map(z=>z[1]),isFriend:i=>mt.fr(i),friend:i=>act(()=>{mt.setFr(i)}),isBlocked:i=>mt.bl(+i),block:i=>act(()=>{mt.blk(i)}),unblock:i=>act(()=>{mt.ubl(i)}),blocked:()=>[...mt.blks()],
 reasons:k=>why[k]||why.talk,canReport:()=>login.on(),
 // 신고: kind talk(방,말번호) post(글) comment(글,댓글,답글) person(사람). 신고한 것은 나에게서 바로 사라진다. 시안에서는 기기에만 적는다(서버에 보내지 않는다)
 report:(kind,a,reason,where)=>act(()=>{const R0=kind==='talk'&&R_(a[0]);(S.rpt=S.rpt||[]).push({kind,id:a.join('/'),a:a.map(String),m:kind==='talk'?JSON.stringify(mt.M(a[0])[+a[1]].slice(0,3)):'',reason,where:where||(R0?R0.n:'피드'),day:TODAY,st:'검토 중',t:Date.now()});if(kind==='talk'){const L=mt.M(a[0]),m=L[+a[1]],r=mt.R().find(r=>String(r.id)===String(a[0]));while(m.length<6)m.push(null);m[6]=1;if(r&&r.l===m[1]){const p=L.filter(x=>x[0]!=='vote'&&!x[6]&&x[1]).pop(),o=r.l;r.l=p?p[1]:'';S.rpt.at(-1).l=[o,r.l]}}else if(kind==='post')FD[+a[0]].hd=1;else if(kind==='comment'){const c=FD[+a[0]].c[+a[1]];if(a[2]===''||a[2]==null){while(c.length<5)c.push(0);c[5]=1}else{const q=c[2][+a[2]];while(q.length<4)q.push(0);q[4]=1}}}),
 // 내 신고: 최근 것부터 {i, reason 까닭, where 곳, day, state 검토 중|조치 완료|조치 없음}. 검토 중일 때만 취소하고, 취소하면 그 글이 제자리에 돌아온다
 reports:()=>(S.rpt||[]).map((x,i)=>({i,reason:x.reason,where:x.where||'피드',day:x.day||TODAY,state:x.st||'검토 중'})).reverse(),
 unreport:i=>act(()=>{const x=(S.rpt||[])[+i];if(!x||x.st&&x.st!=='검토 중')return false;const a=x.a||x.id.split('/');if(x.kind==='talk'){const L=mt.M(a[0]),m=L.find(m=>m[6]&&JSON.stringify(m.slice(0,3))===x.m)||L[+a[1]],r=R_(a[0]);if(m)m[6]=0;if(r&&x.l&&r.l===x.l[1])r.l=x.l[0]}else if(x.kind==='post'){const f=FD[+a[0]];if(f)f.hd=0}else if(x.kind==='comment'){const c=FD[+a[0]].c[+a[1]];if(c){if(a[2]===''||a[2]==null||a[2]==='null'||a[2]==='undefined')c[5]=0;else if(c[2][+a[2]])c[2][+a[2]][4]=0}}S.rpt.splice(+i,1)})};
/* ══ 7. 정모 ══ */
const kmx=x=>Math.max(...String(x.km).split(', ').map(Number)),fullM=x=>mt.n(x)>=x.mx;
// 톡에 남는 날은 「오늘」로 적지 않는다(다음 날 틀린 말이 된다)
const mdx=x=>api.md(api.d(TODAY,x.d))+' '+mt.ck(x.t),gone=x=>{const n=new Date,[h,m]=x.t.split(':').map(Number);return x.d<0||x.d===0&&TODAY===api.d(n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0'),0)&&h*60+m<=n.getHours()*60+n.getMinutes()};
// 월간 목표까지 남은 거리는 휴대폰의 설정처럼 1km로
const goalLeft=(i,t)=>/^개인 목표 월간|^월간 목표/.test(ML5.nm(i))?t.replace(/^(\d+\.\d+)km/,(_,v)=>Math.max(1,Math.round(v))+'km'):t;
const waitM=()=>new Promise(r=>{let n=0;const w=()=>mt.ok()&&FD.length>8||n++>60?r():setTimeout(w,80);w()});
const meet={
 ready:waitM,
 // q = {day:'all'|'0'|'1'|'w'|'2026-12-25', dist:''|'s'|'m'|'l', pace:''|'5'|'6'|'7'(5분대 이하, 6분대, 7분대 이상), region, text, km:둘레, sort:'near'|'time'}.
 // sort를 비우면 날짜, 자리 남음, 거리 차례. pace는 휴대폰처럼 조가 여럿인 정모(페이스 N개)를 뺀다
 // 돌려줌 {mine:[번호], list:[번호]}
 list(q={}){const A0=JM.map((x,i)=>(x.i=i,x)).filter(x=>!x.off&&x.d>=0&&(mt.in(x.i)||!mt.bl(x.w[0]??-1))),o=mt.org(),t=(q.text||'').replace(/\s/g,''),d=String(q.day??'all'),DT=/^\d{4}-/.test(d),mine=t?[]:A0.filter(x=>mt.in(x.i)&&(!DT||api.d(TODAY,x.d)===d)).sort((a,b)=>a.d-b.d||(a.t<b.t?-1:1));
  let F=A0.filter(x=>(t||!mt.in(x.i))&&(d==='all'||(DT?api.d(TODAY,x.d)===d:d==='w'?mt.wknd(x.d):x.d===+d))&&(!q.dist||(q.dist==='s'?kmx(x)<=5:q.dist==='m'?kmx(x)>5&&kmx(x)<=10:kmx(x)>=10))&&(!q.pace||(v=>v&&(q.pace==='5'?v<=5:q.pace==='6'?v===6:v>=7))(+(/(\d+)분/.exec(x.pc)||[])[1]||0)));if(t)F=F.filter(x=>(x.n+x.p).replace(/\s/g,'').includes(t));else if(q.region)F=F.filter(x=>mt.hit(x,q.region));
  F.forEach(x=>x.k7=mt.ll(x)?mt.dis(o,mt.ll(x)):999);if(!t&&!q.region)F=F.filter(x=>x.k7<=(q.km||30));F.sort((a,b)=>q.sort==='near'?fullM(a)-fullM(b)||a.k7-b.k7:a.d-b.d||fullM(a)-fullM(b)||(q.sort==='time'?a.t<b.t?-1:a.t>b.t?1:0:a.k7-b.k7));return{mine:mine.map(x=>x.i),list:F.map(x=>x.i)}},
 first:(q={})=>{const{mine,list}=meet.list(q);return mine[0]??list.find(i=>!fullM(JM[i]))??list[0]??null},
 info(i){const x=JM[+i];if(!x||x.off)return null;x.i=+i;const[h,m]=x.t.split(':').map(Number),n=mt.n(x),ll=mt.ll(x),v=ll?mt.dis(mt.org(),ll):null,In=mt.in(+i),r=mt.room(x);return{id:+i,name:x.n,d:x.d,dayText:mt.day(x.d),date:api.d(TODAY,x.d),h,m,timeText:mt.ck(x.t),place:x.p,spot:x.sp||'',at:ll||null,km:kmx(x),kmText:String(x.km),pace:mt.pace(x.pc),groups:x.G&&x.G.length>1?x.G.map(g=>({km:g.km,pace:api.pf(g.pc)})):[],n,max:x.mx,left:x.mx-n,full:n>=x.mx,countText:x.mx-n<=0?'마감':x.mx-n<=2?x.mx-n+'자리 남음':n+'/'+x.mx+'명',joined:In,own:!!x.mine,who:[...(In?['me']:[]),...x.w],away:v,awayText:v==null?'':ft(v),weather:mt.wx(x.d,x.t),nav:ll?MP10.nvu(ll[0],ll[1],x.p,v):'',room:r?r.id:null}},
 // 같은 날 러닝이 있으면 화면이 먼저 묻는다: how = 'swap' 정모로 바꾸기, 'both' 둘 다, 'move' 그 훈련을 다른 날로
 sameDay:i=>{const v=mt.same(+i).length?mt.mv(+i):null;return{runs:mt.same(+i),move:v}},
 join:(i,how='both')=>mt.join(+i,{swap:'sw',both:'both',move:'mv'}[how]),leave:i=>mt.leave(+i),
 // 내가 만든 정모 삭제(PLAN_273): 톡방은 남고 가운데 한 줄 「정모 취소, 12월 23일 20시」(messages의 note). 만들 때 빠진 러닝이 없으니 내 훈련표에서 그 정모만 빠진다. 뛴 정모와 시작이 지난 정모는 목록에서만 빠지고 기록과 방은 그대로
 remove:i=>act(()=>{const x=JM[i=+i];if(!x||!x.mine||x.off)return false;const r=mt.room(x),t=`정모 취소, ${mdx(x)}`,ran=Object.values(Plan.d).some(L=>L.some(y=>y.u==='j'+i&&y.done)),past=gone(x);x.off=1;if(ran||past)return;delete MT.joined[i];jcal(i,0);T9.redo();if(r){mt.M(r.id).push(['me',t,'방금',0,0,'x']);r.l=t;r.t='방금'}}),
 // 친구에게 보내기: 그 친구와의 톡방을 찾거나 만들어 정모 한 칸을 올린다. 휴대폰에서는 글 한 줄로 보인다. 방 id를 준다
 sendTo(i,f){const x=JM[i=+i];if(!x||x.off||!mt.fr(+f))return false;const id=talk.make([+f]),r=R_(id),t=`${mdx(x)}, ${x.n}`;mt.M(id).push(['me',t,'방금',0,0,i]);r.l=t;r.t='방금';return id},
 sentTo:(i,f)=>TKR.some(r=>r.c===2&&(MS[r.id]||[]).some(m=>m[5]===+i)&&mt.mem(r).includes(+f)),friends:()=>mt.people().filter(i=>mt.fr(i)&&!mt.bl(i)),
 share:i=>api.url&&api.url.share?api.url.share('gather',i):'https://robom.kr/#gather/'+i,
 // 그날 그 시각의 날씨 {t 기온, r ''|'비'|'눈', mm, pp 비 올 확률}. 열흘 뒤부터는 null. 휴대폰과 같이 내 동네의 예보
 weather:(d,t)=>mt.wx(d,t),
 // 만들기. draft = {n,d,t,G:[{km,pc}],mx,p,at:[la,lo],sp 자세한 자리}
 draft(from){const p=from?[from.la,from.lo]:mt.org().slice(0,2);return{n:'',sp:'',d:1,t:'20:00',G:[{km:5,pc:390}],mx:10,at:p,p:from?from.n:Pl.nameAt(p[0],p[1])}},
 draftAt(m,la,lo){m.at=[+la.toFixed(6),+lo.toFixed(6)];if(!m.pn)m.p=Pl.nameAt(la,lo)},
 // 모이는 곳 이름을 직접 적기. 비우면 지도의 이름으로 돌아간다. 적은 이름은 핀을 옮겨도 남는다
 draftName(m,v){v=v.trim().slice(0,30);m.pn=v?1:0;m.p=v||Pl.nameAt(m.at[0],m.at[1])},draftSpot(m,v){m.sp=v.trim().slice(0,40)},
 draftStep(m,k,n,g=0){let[h,i]=m.t.split(':').map(Number);const G=m.G[g];if(k==='h')h=(h+n+24)%24;else if(k==='m')i=(i+n*10+60)%60;else if(k==='max')m.mx=pc_.meetCap?pc_.meetCap(m.mx+n):Math.max(2,Math.min(100,m.mx+n));else if(k==='km'){const v=Math.max(1,Math.min(50,G.km+n));m.G.forEach(g=>g.km=v)}else if(k==='pace')G.pc=Math.max(180,Math.min(600,G.pc+n*10));m.t=String(h).padStart(2,'0')+':'+String(i).padStart(2,'0')},
 draftGroup(m,del){if(del!=null){if(m.G.length>1)m.G.splice(del,1)}else if(m.G.length<4)m.G.push({km:m.G.at(-1).km,pc:Math.min(600,m.G.at(-1).pc+30)})},
 make(m){const n=(m.n||'').trim(),i=mt.add({...m,n:n||autoN(m)});JM[i].sp=m.sp||'';if(!n)JM[i].an=1;return i},
 // 내가 만든 정모 고치기: draftOf로 열고 change로 저장. 바뀐 것이 있으면 톡방에 휴대폰과 같은 한 줄이 남는다
 draftOf(i){const x=JM[+i];if(!x||!x.mine||x.off)return null;return{n:x.an?'':x.n,sp:x.sp||'',d:x.d,t:x.t,G:(x.G||[{km:kmx(x),pc:390}]).map(g=>({...g})),mx:x.mx,at:(mt.ll(x)||mt.org()).slice(0,2),p:x.p,pn:1}},
 change(i,m){const x=JM[i=+i];if(!x||!x.mine)return false;const kj=()=>JSON.stringify([x.d,x.t,x.p,x.at||0,x.sp||'',String(x.km),x.G||0,x.mx]),k0=kj(),km=[...new Set(m.G.map(g=>g.km))],ps=v=>`${Math.floor(v/60)}분${v%60?` ${v%60}초`:''}`,n=(m.n||'').trim();Object.assign(x,{d:m.d,t:m.t,p:m.p,at:m.at.slice(),ll:m.at.slice(),sp:m.sp||'',an:n?0:1,n:n||autoN(m),km:km.join(', '),pc:m.G.length>1?`페이스 ${m.G.length}개`:ps(m.G[0].pc),G:m.G.map(g=>({...g})),mx:Math.max(m.mx,mt.n(x))});jcal(i,1);T9.redo();const r=mt.room(x);if(r){r.n=x.n;if(k0!==kj()){r.ph=x.p;mt.M(r.id).push(['me',`정모가 변경됐어요. ${mt.day(x.d)} ${mt.ck(x.t)}, ${x.p}`,'방금']);r.l='정모가 변경됐어요';r.t='방금'}}return true},
 // 빈칸으로 부르면 만들기의 두 주(일요일부터). 거르기를 주면 오늘부터 두 주와 날마다 정모 수: 그날 list의 mine과 list를 더한 것과 같다
 days:q=>{if(q){const{mine,list}=meet.list({...q,day:'all'}),C={};[...mine,...list].forEach(i=>C[JM[i].d]=(C[JM[i].d]||0)+1);return Array.from({length:14},(_,d)=>{const k=api.d(TODAY,d);return{d,date:k,day:+k.slice(8),wd:api.wn(k),n:C[d]||0}})}const w=T0.getDay();return Array.from({length:14},(_,i)=>i-w).map(d=>({d,date:d<0?null:api.d(TODAY,d),n:mt.dt(d).getDate(),past:d<0}))}
};
/* ══ 8. 톡 ══ */
const R_=id=>TKR.find(r=>r.id===id),clock=t=>String(t||'').replace(/(오전|오후) (\d+):(\d+)/,(_,a,h,m)=>api.ck((+h%12)+(a==='오후'?12:0),+m));
const hid_=m=>{while(m.length<7)m.push(null);m[7]=1};
const talk={
 // 내보내진 방은 목록의 그 자리에 남는다. 목록에서 지우면(gone) 안 보이지만 찾기에서 누르면 까닭이 그대로 나온다
 order:()=>TKR.map((x,i)=>[x,i]).filter(([x])=>!(x.ex&&x.ex.gone)).sort(([a,i],[b,j])=>!!b.pn-!!a.pn||!!b.u-!!a.u||i-j).map(x=>x[0].id),
 room(id){const r=R_(id);if(!r)return null;if(r.no===undefined)r.no=id==='mw'?'오늘 저녁 8시, 주차장 앞':'';const j=mt.jm(r),e=r.ex;return{id,exit:e?{why:e.why,day:e.day,ask:!!e.ask,gone:!!e.gone,state:e.ask?'검토 중':'내보내짐'}:null,name:r.n,n:r.c,last:e?(e.ask?'검토 중':(e.why==='광고'||e.why==='연락처 요구'?e.why+'로':e.why+'으로')+' 내보내짐'):String(r.l||'').replace(/^\[이모티콘\] /,''),sub:e?'':String(r.s9||''),time:e?api.md(e.day):clock(r.t),unread:e?0:r.u||0,pinned:!!r.pn,muted:!!r.mute,notice:r.no,meet:j?j.i:null,kind:r.kd||''}},
 // 공지: 그 정모를 만든 사람만. 한 방에 하나, 다시 올리면 바뀐다. 휴대폰의 톡방 공지와 같은 칸(no)
 canNotice(id){const r=R_(id),j=r&&!r.ex&&mt.jm(r);return!!(j&&j.mine)},notice(id,text){if(text===undefined){const r=talk.room(id);return r?r.notice:''}const t=text.trim().slice(0,100);if(!t||!talk.canNotice(id))return false;return act(()=>{R_(id).no=t})},unnotice(id){if(!talk.canNotice(id))return false;return act(()=>{R_(id).no=''})},
 // 시험용: 다른 사람의 말이 온 것처럼. 톡방 창과 목록이 함께 바뀐다
 receive(id,who,text){const r=R_(id);if(r.ex)return false;mt.M(id).push([+who,text,'방금']);r.l=text;r.t='방금';r.u=(r.u||0)+1;if('BroadcastChannel'in window)new BroadcastChannel('robom-talk').postMessage({t:'ch',id});return true},
 unread:()=>TKR.reduce((s,r)=>s+(r.ex?0:r.u||0),0),open:id=>{const r=R_(id);if(r)r.u=0;return!!r},
 // 한 줄씩: {k 번호, who, me, text, time, first 새 사람의 첫 말, last 묶음의 끝, sticker, image, reply:{who,text}, vote:{q,options:[{t,n}],mine}}
 messages(id){const L=mt.M(id),r_=R_(id);let p=null;return L.map((m,k)=>{if(m[0]==='vote'){p=null;const v=m[1]||VT0;return{k,vote:{q:v.q,mine:v.my??null,options:v.o.map(([t,c],i)=>({t,n:c+(v.my===i?1:0)}))}}}if(m[0]!=='me'&&mt.bl(m[0])||m[6])return null;if(m[7]){const nx=L[k+1],o={k,who:m[0],me:m[0]==='me',text:'가려진 글',time:clock(m[2]),first:p!==m[0],last:!nx||nx[0]!==m[0]||nx[2]!==m[2],hid:true,sticker:null,image:'',at:null,spot:'',reply:null,note:false,meet:null};p=m[0];return o}const im=m[3]&&m[3].im,st=im&&String(im).startsWith('e8:')?im.slice(3):'',nx=L[k+1],o={k,who:m[0],me:m[0]==='me',text:m[1]||'',time:clock(m[2]),first:p!==m[0],last:!nx||nx[0]!==m[0]||nx[2]!==m[2],sticker:st?{id:st,src:`img/stk/${st}.webp`,word:mt.stkW(st)}:null,image:im&&!st?im:'',at:m[3]&&m[3].at||null,spot:m[3]&&m[3].n||'',reply:m[4]?{who:m[4][0],text:m[4][1]}:null,note:m[5]==='x',meet:typeof m[5]==='number'&&JM[m[5]]&&!JM[m[5]].off?m[5]:null};p=m[0];return o}).filter(Boolean)},
 send(id,text,replyTo){text=text.trim();if(!text||!R_(id)||R_(id).ex)return false;const q=replyTo!=null&&mt.M(id)[replyTo];mt.send(id,text,q?q[0]==='vote'?['me','투표']:[q[0],q[1]||(q[3]&&q[3].im?String(q[3].im).startsWith('e8:')?'이모티콘':'사진':'')]:null);return true},// 위치: 곳을 주면 그곳(이름과 함께), 비우면 내 위치
 sendAt:(id,at,name)=>act(()=>{const o=at||mt.org();mt.M(id).push(['me','','방금',{at:[o[0],o[1]],n:name||''}]);const r=R_(id);r.l=name||'내 위치';r.t='방금'}),
 // 이미 있는 정모를 방에 올린다
 sendMeet:(id,i)=>act(()=>{const x=JM[+i],r=R_(id);if(!x||!r)return false;const t=`${mdx(x)}, ${x.n}`;mt.M(id).push(['me',t,'방금',0,0,+i]);r.l=t;r.t='방금'}),sendSticker:(id,s)=>act(()=>{mt.emo(id,s)}),stickers:()=>mt.stk().map(s=>({name:s.n,i:s.i,list:s.L.map(x=>({id:x.k,word:x.w,src:`img/stk/${x.k}.webp`}))})),
 vote(id,k,i){const m=mt.M(id)[k],v=m[1]||(m[1]=JSON.parse(JSON.stringify(VT0)));v.my=v.my===+i?null:+i},makeVote(id,q,opts){const o=opts.map(t=>t.trim()).filter(Boolean);if(!q.trim()||new Set(o).size<2)return false;mt.M(id).push(['vote',{q:q.trim(),o:o.map(t=>[t,0]),me:1}]);R_(id).l='투표를 올렸어요';return true},
 removeMsg:(id,k)=>act(()=>{mt.M(id).splice(+k,1)}),pin:id=>act(()=>{const r=R_(id);r.pn=!r.pn}),mute:id=>act(()=>{const r=R_(id);r.mute=!r.mute}),leave:id=>act(()=>{mt.leaveR(id)}),members:id=>mt.mem(R_(id)).map(i=>i<0?'me':i),
 // 방장(방을 만든 사람, 그 정모를 만든 사람)만: 글 가리기와 다시 보이기, 내보내기와 해제(기획 279-1). 시안에서는 기기에만 적는다
 isHost(id){const r=R_(id);return!!r&&!r.ex&&(!!r.own||talk.canNotice(id)||/^r\d{9,}$/.test(String(r.id))&&r.c>2)},
 hideMsg:(id,k)=>talk.isHost(id)&&act(()=>{const m=mt.M(id)[+k],r=R_(id);if(!m||m[0]==='vote'||m[7])return false;if(r.l===m[1])r.l='가려진 글';hid_(m)}),showMsg:(id,k)=>talk.isHost(id)&&act(()=>{const L=mt.M(id),m=L[+k],r=R_(id);if(!m||!m[7])return false;m[7]=0;if(r.l==='가려진 글'&&L.at(-1)===m)r.l=m[1]||r.l}),
 // 내보내진 사람(기획 279-1 마): 이의 신청과 취소, 목록에서 삭제. exited는 그 일이 온 것처럼(시험용, ?ex=1은 새 방 하나로)
 appeal:id=>act(()=>{const e=(R_(id)||{}).ex;if(!e)return false;e.ask=e.ask?0:1}),hideExit:id=>act(()=>{const e=(R_(id)||{}).ex;if(!e)return false;e.gone=1}),
 exited(id,why='광고',day=TODAY){let r=R_(id);if(!r){r={id,n:'새벽반',c:19,w:[1,2,4,6,-1],l:'',t:'',u:0,no:''};TKR.splice(2,0,r);if(!mt.M(id).length)mt.M(id).push([2,'내일 5시 반에 봬요','오전 6:10'],['me','저도 갈게요','오전 6:14'],[4,'비 오면 쉬어요','오전 6:20'])}r.ex={why,day,ask:0};if('BroadcastChannel'in window)new BroadcastChannel('robom-talk').postMessage({t:'ch',id});return true},
 kickReasons:['규칙 위반','광고','연락처 요구','활동 없음'],
 kick:(id,i,why)=>talk.isHost(id)&&act(()=>{const r=R_(id),w=mt.mem(r).filter(x=>x>=0);i=+i;if(!w.includes(i))return false;r.own=1;r.w=w.filter(x=>x!==i);r.c--;(r.out=r.out||[]).push({i,why,day:TODAY});if(why==='광고')mt.M(id).filter(m=>m[0]===i&&!m[7]&&!/어제|\d일|월/.test(m[2]||'')).slice(-30).forEach(m=>{if(r.l===m[1])r.l='가려진 글';hid_(m)})}),
 outs:id=>((R_(id)||{}).out||[]).slice(),lift:(id,i)=>talk.isHost(id)&&act(()=>{const r=R_(id),n=(r.out||[]).findIndex(x=>x.i===+i);if(n<0)return false;r.out.splice(n,1)}),
 kinds:[['동네','동네'],['대회','대회 준비'],['입문','입문'],['새벽','새벽'],['저녁','저녁'],['트레일','트레일']],
 find(q={}){const o=mt.org(),t=(q.text||'').replace(/\s/g,''),J=JM.filter(x=>x.ll),C={},ds=x=>{const k=x.sd+x.gu;if(C[k]!=null)return C[k];const P=J.filter(j=>j.sd===x.sd&&j.gu===x.gu),Q=P.length?P:J.filter(j=>j.sd===x.sd);return C[k]=Q.length?mt.dis(o,[Q.reduce((a,j)=>a+j.ll[0],0)/Q.length,Q.reduce((a,j)=>a+j.ll[1],0)/Q.length]):900};return mt.find().filter(x=>(!q.kind||x.kd===q.kind)&&(!t||x.n.replace(/\s/g,'').includes(t))).map(x=>[ds(x)+(x.c>=100?5e3:0),x]).sort((a,b)=>a[0]-b[0]||a[1].m-b[1].m).map(([,x])=>({id:x.id,name:x.n,kind:x.kd,region:x.sd+' '+x.gu,n:x.c,full:x.c>=100,last:x.l,joined:!!R_(x.id)}))},
 enter:id=>{const x=mt.find().find(z=>z.id===id);if(!x||x.c>=100||R_(id))return false;mt.enter(x);return true},make(who,name){if(!who.length&&!name)return null;if(who.length===1&&!name){const r=TKR.find(r=>r.c===2&&!r.own&&(m=>m.length===2&&m.includes(-1)&&m.includes(+who[0]))(mt.mem(r)));if(r)return r.id}return mt.newR(who,name)},friends:()=>mt.people()
};
/* ══ 9. 피드 ══ */
const ago=x=>/분/.test(x)?parseInt(x):/시간/.test(x)?parseInt(x)*60:/어제/.test(x)?1500:/일/.test(x)?parseInt(x)*1440:0,kd=x=>x.kd==='f7'||!x.kd||x.kd==='run'?'run':x.kd;
const feed={
 ready:()=>waitM(),
 list(q={}){const t=q.tab||'near';let L=FD.map((x,i)=>[x,i]).filter(([x])=>!mt.bl(x.w)&&!x.hd);if(t==='mine')L=L.filter(([x])=>x.w==='me');else if(t==='friends')L=L.filter(([x])=>mt.fr(x.w));else if(t==='near')L=q.region?L.filter(([x])=>mt.hit(x,q.region)):L.filter(([x])=>x.w==='me'||mt.fkm(x)<=30);return L.sort((a,b)=>ago(a[0].ag)-ago(b[0].ag)||a[1]-b[1]).map(z=>z[1])},
 post(i){const x=FD[+i];if(!x)return null;const o=x.o7||{},k=kd(x),im=x.img||x.im||(k==='run'&&o.sh==='ph'?o.ph:'')||'';return{id:+i,who:x.w,mine:x.w==='me',kind:k,area:x.gu||'',ago:x.ag||'방금',text:x.x||'',photo:im,credit:im&&o.cr||'',route:!im&&k==='run'&&o.q&&o.q.length>2?o.q:null,km:k==='run'?x.km:null,time:k==='run'?x.t||'':'',pace:k==='run'&&o.s&&x.km?api.pf(o.s/x.km):'',race:k==='fin'&&x.f?{name:x.f[0],day:x.f[1],kind:x.f[2],time:x.f[3]}:null,place:k==='crs'?x.ci:null,likes:x.lk+(x.lkd?1:0),liked:!!x.lkd,comments:feed.comments(i).length}},
 comments(i){const x=FD[+i],one=(c,j,r)=>{const re=r!=null,n=(re?c[2]:c[3])||0,on=!!(re?c[3]:c[4]);return{j,r:re?r:null,who:c[0],text:c[1],likes:n+(on?1:0),liked:on,canDelete:c[0]==='me'||x.w==='me'}};return x.c.flatMap((c,j)=>mt.bl(c[0])||c[5]?[]:[one(c,j),...(c[2]||[]).map((r,q)=>mt.bl(r[0])||r[4]?null:one(r,j,q)).filter(Boolean)])},
 like:i=>act(()=>{FD[+i].lkd=!FD[+i].lkd}),comment(i,text,j){text=text.trim();if(!text)return false;const x=FD[+i];if(j!=null){const c=x.c[j];(c[2]=c[2]||[]).push(['me',text])}else x.c.push(['me',text]);return true},
 likeComment(i,j,r){const c=FD[+i].c[j];if(r==null){if(!c[2])c[2]=[];c[4]=c[4]?0:1}else c[2][r][3]=c[2][r][3]?0:1},removeComment(i,j,r){const L=FD[+i].c;r==null?L.splice(j,1):L[j][2].splice(r,1)},
 remove:i=>act(()=>{FD.splice(+i,1)}),hide:i=>act(()=>{FD[+i].hd=1}),kinds:[['run','러닝 기록'],['pic','사진'],['txt','글'],['fin','대회 완주'],['crs','코스'],['ask','질문']],
 sources:()=>({runs:mt.recs().map((r,i)=>({i,day:r.d,km:r.km,time:r.t,place:r.n,route:r.c&&r.c.p&&r.c.p.length>2?r.c.p:null})),races:mt.fins().map((r,i)=>({i,name:r[0],day:r[1],kind:r[2],time:r[3]}))}),
 // o = {kind,text,run:기록 번호,race:완주 번호,place:장소 번호,image:주소}. 못 올리면 까닭을 준다
 publish(o){const t=(o.text||'').trim(),x={w:'me',my:1,ag:'방금',x:t,lk:0,c:[],gu:'',sd:''},k=o.kind;if((k==='txt'||k==='ask')&&!t)return'글 없음';if(k==='pic'&&!o.image)return'사진 없음';if(k==='run'){const r=mt.recs()[o.run||0];Object.assign(x,{kd:'f7',km:r.km,t:r.t,p:r.n,o7:{km:r.km,s:r.t.split(':').reduce((a,b)=>a*60+ +b,0),nm:r.n,q:r.c&&r.c.p||[],sh:'rd',on:{}}})}else if(k==='fin')Object.assign(x,{kd:'fin',f:mt.fins()[o.race||0]});else if(k==='crs')Object.assign(x,{kd:'crs',ci:+o.place,x:t||crs.n(crs.g(o.place))});else if(k==='pic')Object.assign(x,{kd:'pic',im:o.image});else x.kd=k;FD.unshift(x);return''}
};
/* ══ 10. 기록과 배지 ══ */
const GN={e:'이지런',l:'롱런',t:'템포런',f:'인터벌',h:'힐',r:'레이스페이스',w:'걷기'},sum=(L,f)=>L.reduce((a,x)=>a+f(x),0),r1=v=>Math.round(v*10)/10;
const runs_=()=>ML5.calc().L.map((x,id)=>({x,id}));
const rec={
 // 한 해: 열두 달과 합. 오늘 뒤의 달은 뺀다
 year(y=+TODAY.slice(0,4)){const M=[...Array(12)].map((_,i)=>`${y}-${String(i+1).padStart(2,'0')}`).filter(m=>m<=TODAY.slice(0,7)).map(m=>{const r=rec.month(m);return{month:m,m:+m.slice(5),km:r.km,n:r.n,sec:r.sec}});return{y,months:M,km:r1(sum(M,x=>x.km)),n:sum(M,x=>x.n),sec:sum(M,x=>x.sec)}},
 years:()=>[...new Set(ML5.calc().L.map(x=>+x.k.slice(0,4)))].sort((a,b)=>b-a),
 // 한 달: 합과 러닝들(새것부터). 헬스는 gym에 횟수로
 month(m){const L=runs_().filter(z=>z.x.k.slice(0,7)===m),R=L.filter(z=>!z.x.h),H=L.filter(z=>z.x.h);return{month:m,km:r1(sum(R,z=>z.x.km)),n:R.length,sec:sum(R,z=>z.x.s||0),gym:H.length,runs:R.map(z=>z.id).reverse()}},
 // 기간: 이번 주(w), 달(m), 해(y), 전체(a). from과 to를 넣어 센다(말씀 392)
 span(a,b){const L=runs_().filter(z=>!z.x.h&&z.x.k>=a&&z.x.k<=b),km=r1(sum(L,z=>z.x.km)),sec=sum(L,z=>z.x.s||0),P=L.filter(z=>z.x.s&&z.x.km>0),kp=sum(P,z=>z.x.km);return{km,n:L.length,sec,pace:kp?api.pf(sum(P,z=>z.x.s)/kp):'',runs:L.map(z=>z.id).reverse()}},
 // 진짜로 뛴 것 가운데 가장 빠른 것과 가장 긴 것. 그 거리를 뛴 적이 없으면 줄이 없다. 적는 시간은 배지의 「최고」와 같은 셈(571): 그 거리를 넘긴 러닝을 딱 그 거리로
 best(){const at=d=>runs_().filter(z=>!z.x.h&&z.x.s&&z.x.km>=d-1e-6).map(z=>({...z,t:z.x.s*d/z.x.km})).sort((a,b)=>a.t-b.t)[0],L=runs_().filter(z=>!z.x.h&&z.x.s&&z.x.km),O=[['5km',5,5],['10km',10,10],['하프',21.1,21.0975],['풀코스',42.2,42.195]].map(([n,d,e])=>{const z=L.filter(z=>z.x.km>=d-.1&&z.x.km<=d*1.05).sort((a,b)=>a.x.s/a.x.km-b.x.s/b.x.km)[0];if(!z)return;const b=at(e);return b?{n,id:b.id,v:api.t(Math.round(b.t)),day:b.x.k}:{n,id:z.id,v:api.t(z.x.s),day:z.x.k}}).filter(Boolean),l=runs_().filter(z=>!z.x.h).sort((a,b)=>b.x.km-a.x.km||b.x.s-a.x.s)[0];if(l)O.push({n:'가장 긴 러닝',l:1,id:l.id,v:l.x.km>0?l.x.km+'<small>km</small>':Math.max(1,Math.round(l.x.s/60))+'<small>분</small>',day:l.x.k});return O},
 run(id){const z=ML5.calc().L[id];if(!z||z.h)return null;const p=(Plan.d[z.k]||[]).find(x=>x.k==='run'&&x.done),g=p?(p.lg?'l':p.g||'e'):'',i=z.i??null,f=i!=null&&window.FN7?FN7.from(i):null;let pk=null;if(p)try{pk=Math.round(PG5.kv({...p,done:0,did:0,dk:0}))||null}catch(e){}
  return{id,day:z.k,kind:g,name:p?(p.race?p.n:GN[g]||p.n):'러닝',km:z.km,sec:z.s,time:api.t(z.s),pace:z.km>0?api.pf(z.s/z.km):'',place:z.p||'',effort:p&&p.fe?['쉬움','보통','힘듦'][p.fe-1]:'',planKm:pk,planMin:p?p.m:null,route:f&&f.q&&f.q.length>2?f.q:null,splits:f&&f.sp?f.sp.map(s=>({n:s[0],pace:s[1]})):[],phone:i}},
 next:(id,n)=>{const L=runs_().filter(z=>!z.x.h).map(z=>z.id),i=L.indexOf(id);return L[i+n]??null},
 badges(){const gl=goalLeft;const Z=ML5.calc();return{got:ML5.got(Z),all:ML5.all(Z),top:ML5.top3(),next:ML5.near(Z),nextLeft:(i=>i?gl(i,(ML5.left(i,Z)||[])[1]||''):'')(ML5.near(Z)),groups:ML5.GP.map(([k,n])=>{const L=ML5.LS(k,Z);return{k,n,got:L.filter(i=>Z.G[i]).length,all:L.length,list:L.map(i=>rec.badge(i))}})}},
 badge(id){const gl=goalLeft;const Z=ML5.calc(),G=Z.G[id],l=G?[1,'']:ML5.left(id,Z);return{id,name:ML5.nm(id),img:ML5.img(id),got:!!G,days:G?[...G]:[],ratio:Math.max(0,Math.min(1,l[0]||0)),left:gl(id,l[1]||''),top:ML5.top3().includes(id)}},
 setTop(id){const T=ML5.top3(),j=T.indexOf(id);if(j>=0)T.splice(j,1);else{if(!ML5.calc().G[id])return false;if(T.length>=3)T.shift();T.push(id)}S.bt3=T;save();return true}
};
/* ══ 11. 설정 ══ 바꾸기는 되면 true, 바뀐 것이 없거나 안 되면 false. 화면은 pc_.act(말, ()=>set.…)로 부르면 실행 취소가 붙는다 */
const N0=ME.n,swv=k=>!!(S.sw||SW)[k],ch=(o,k,v)=>{if(o[k]===v)return false;o[k]=v;save();return true};
let SP=null;
const set={
 // 나: 이름, 내 기록(입문이면 nv), 배지, 이번 달
 me(){const T=pc_.F&&pc_.F.train,m=TODAY.slice(0,7),B=rec.badges();return{name:S.nick||N0,login:login.on(),record:T?T.record():null,badge:{got:B.got,all:B.all},month:{m:+m.slice(5),km:rec.month(m).km,goal:Math.round(api.month(+m.slice(0,4),+m.slice(5)).km)},open:swv('pub')}},
 setName(n){n=String(n||'').replace(/\s+/g,' ').trim();if(!n||[...n].length>10||n===(S.nick||N0))return false;S.nick=ME.n=n;save();return true},
 // 여섯 칸의 이름과 지금 값
 tiles(){const T=TH.find(x=>x[0]===api.th()),b=BRD.find(b=>b[0]===(S.br||'nike'))||BRD[0],r=RACES.filter(x=>S.races.includes(x.n)&&x.d>=TODAY).sort((a,b)=>a.d<b.d?-1:1)[0];return[{k:'view',n:'화면',v:T?T[1]:''},{k:'wear',n:'옷차림과 모델',v:b[1]},{k:'info',n:'내 정보',v:api.place()},{k:'coach',n:'코치',v:'미리 듣기'},{k:'races',n:'내 대회',v:r?`${r.n} D-${Math.round((Date.parse(r.d)-Date.parse(TODAY))/864e5)}`:'대회 추가'},{k:'phone',n:'휴대폰에서',v:'알림, 러닝 화면, 시계'}]},
 // 화면
 themes:()=>TH.map(([k,n])=>({k,n,on:api.th()===k})),setTheme:k=>TH.some(x=>x[0]===k)&&api.th()!==k?(api.setTh(k),true):false,
 big:()=>api.big(),setBig:v=>api.big()===!!v?false:(api.setBig(!!v),true),
 keys:()=>!S.pckx,setKeys:v=>ch(S,'pckx',v?0:1),
 // 옷차림과 모델
 who:()=>S.who||'f',setWho:k=>/^[fm]$/.test(k)&&set.who()!==k?ch(S,'who',k):false,whoImg:k=>`look/me_${k}.webp`,
 // 사진이 있는 브랜드만(휴대폰과 같음)
 brands:()=>BRD.map(([k,n])=>({k,n,on:(S.br||'nike')===k,p:brpic(k)})).filter(b=>b.p).map(({p,...b})=>({...b,img:`look/${p}.webp`})),setBrand:k=>set.brands().some(b=>b.k===k)&&(S.br||'nike')!==k?ch(S,'br',k):false,
 // 내 정보. 동네는 pc_.api.places, 기록과 주간 거리는 pc_.F.train
 open:()=>swv('pub'),setOpen:v=>set.flag('pub',v),found:()=>swv('feed'),setFound:v=>set.flag('feed',v),
 flag(k,v){v=v?1:0;if(swv(k)===!!v)return false;SW[k]=v;S.sw={...(S.sw||SW),[k]:v};save();return true},
 blocked:()=>people.blocked().map(i=>({id:+i,name:people.name(+i)})),
 // 기록 다운로드: 엑셀에서 바로 열리는 파일 하나. save()는 누른 그 자리에서만 부른다
 file(){const q=v=>/[",\n]/.test(v)?`"${String(v).replace(/"/g,'""')}"`:v,L=runs_().filter(z=>!z.x.h).map(z=>rec.run(z.id)).filter(Boolean).sort((a,b)=>a.day<b.day?-1:1);return{name:`로봄_러닝기록_${TODAY}.csv`,n:L.length,text:'\ufeff'+[['날짜','훈련','거리(km)','시간','1km 페이스','장소'],...L.map(r=>[r.day,r.name,r.km,r.time,r.pace,r.place])].map(r=>r.map(q).join(',')).join('\r\n')}},
 saveFile(){const f=set.file();if(!f.n)return false;const u=URL.createObjectURL(new Blob([f.text],{type:'text/csv;charset=utf-8'})),e=document.createElement('a');e.href=u;e.download=f.name;e.click();setTimeout(()=>URL.revokeObjectURL(u),4e3);return true},
 // 코치 미리 듣기: 한 번에 하나. say(글)는 지금 하는 말, done()은 끝났을 때(소리가 안 나오면 done(true))
 coaches:g=>C90.T.map(t=>({k:t[0],g:g||S.cg||'m',n:(w=>{const o=S.cg;try{S.cg=w;return t[1]}finally{S.cg=o}})(g||S.cg||'m'),how:t[2],c:t[3],strong:t[0]==='gc'})),
 listen(k,g,say,done){set.hush();const d=C90.D(k,g);if(!d||!d.L.length)return false;const f=k+'_'+g,o=[...new Set(d.L.filter(x=>!x[4]).map(x=>x.o))].slice(0,2),Q=d.L.filter(x=>!x[4]&&o.includes(x.o)),A=new Audio(`snd90/${f}.mp3`),me=SP={A,k,g,t:0};let on='';const end=b=>{if(SP!==me)return;clearInterval(me.t);A.pause();SP=null;done&&done(!!b)};A.onerror=()=>end(1);A.onended=()=>end();const go=()=>{if(SP!==me)return;try{A.currentTime=Q[0][1]}catch(e){}A.play().catch(()=>end(1));me.t=setInterval(()=>{const t=A.currentTime;if(t>=Q.at(-1)[2])return end();const x=[...Q].reverse().find(q=>t>=q[1]-.05);if(x&&x[3]!==on)say&&say(on=x[3])},60)};A.readyState>0?go():A.addEventListener('loadedmetadata',go,{once:true});return true},
 hush(){if(!SP)return false;clearInterval(SP.t);SP.A.pause();SP=null;return true},playing:()=>SP?{k:SP.k,g:SP.g}:null,
 // 앱 정보와 문의
 laws:()=>['이용약관','개인정보 처리방침','위치기반서비스 약관'],
 credits:()=>{const e=document.createElement('div');e.innerHTML=R.oss9();return[...e.querySelectorAll('.os9')].map(x=>[...x.children].map(y=>y.textContent)).map(([t,n,l])=>({t,n,l}))},
 // 서버(window.PC_ASK)가 있을 때만 진짜로 간다. 없으면 이 기기에 두고 false
 ask(t){t=String(t||'').trim();if(!t)return Promise.resolve(false);if(window.PC_ASK)return Promise.resolve(window.PC_ASK(t));(S.pcask=S.pcask||[]).push({t,at:Date.now()});save();return Promise.resolve(false)}
};
/* ══ 12. 로그인 ══ 시안이라 눌러 본 모습만. 진짜 로그인은 window.PC_LOGIN(방법)이 약속(참, 거짓)을 준다 */
let WT=null;
const login={
 on:()=>!S.pclo,ways:()=>[['kakao','카카오로 시작하기'],['naver','네이버로 시작하기'],['google','Google로 시작하기']].map(([k,n])=>({k,n})),
 // 로그인했으면 f를 바로. 아니면 기억해 두고 false: 화면이 로그인 창을 연다. 끝나면 start가 이어서 한다
 need(f){if(login.on()){f&&f();return true}WT=f||null;return false},
 start:async k=>{if(!login.ways().some(w=>w.k===k))return false;const ok=window.PC_LOGIN?await window.PC_LOGIN(k):true;if(!ok)return false;delete S.pclo;S.pclw=k;save();const f=WT;WT=null;f&&f();return true},
 cancel(){WT=null},out(){if(!login.on())return false;S.pclo=1;WT=null;save();return true},
 // 회원 탈퇴는 서버(window.PC_LEAVE)가 있을 때만
 leave:()=>window.PC_LEAVE?Promise.resolve(window.PC_LEAVE()).then(ok=>{if(ok)login.out();return!!ok}):Promise.resolve(false)
};
/* ══ 13. 처음 온 사람 ══ 동네, 내 기록, 이번 주. 기록과 한 주는 pc_.F.train(recOpen, recSet, recSave)이 한다 */
const first={
 steps(){const T=pc_.F&&pc_.F.train,n=T?T.isFirst():false;return[{k:'place',n:'동네',done:!!(S.pcpl||[]).length||!n},{k:'record',n:'내 기록',done:!n},{k:'week',n:'이번 주',done:!n&&!(T&&T.isBlank(TODAY))},{k:'phone',n:'휴대폰으로',done:!!S.pcsent}]},
 is:()=>first.steps().slice(0,3).some(x=>!x.done),next:()=>(first.steps().find(x=>!x.done)||{}).k||null,
 sent:()=>ch(S,'pcsent',1),
};
if(S.nick)ME.n=S.nick;
// 글쇠를 끄면 글자, 숫자, / 글쇠만 멈춘다. Esc, Tab, Enter, 화살표와 실행 취소는 그대로
addEventListener('keydown',e=>{if(!S.pckx||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||[...e.key].length!==1||e.key===' ')return;const t=e.target;if(t&&t.matches&&t.matches('input,textarea,[contenteditable]'))return;e.stopImmediatePropagation()},true);
// 지도 바탕과 동네 이름(0.3MB)은 화면을 만드는 동안 미리 부른다
try{M9.load().catch(()=>{});M9.dongs().catch(()=>{})}catch(e){}
pc_.fn={map,mapThumb:thumb,mapRoute:route,mapAt:spot,textWidth:tw,mapPlaces,place:Pl,race,people,meet,talk,feed,rec,set,login,first};
/* 먼저 만든 화면(pc241_find.js, pc241_meet.js)이 쓰던 짧은 이름. 새 화면은 쓰지 않는다 */
pc_.fn.old={crs,rc,mt,I,org,oo,lst,plan,pins,hitL,nmIn,subIn,bbx,ft,H_,kg,uk};
api.crs=crs;api.races=rc;api.meet=mt;pc_.map=map;
api.mapd=(c,v,paint,box)=>{const top=()=>{const g=c.getContext('2d');g.save();paint(g);g.restore()};M9.draw(c,v,{after:top,P:RC5.pal(),me:0,box:box||[]});c.style.width=v.w+'px';c.style.height=v.h+'px';top();return M9.need(v)};
})();
