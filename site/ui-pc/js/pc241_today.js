// 오늘(날씨)과 옷차림: 기능만(겉모습 없음). 쓰는 법은 W/pc241_완료_ㄱ.md
(()=>{
const P=window.pc_,X=P.api,F=P.F=P.F||{},plan=(say,run)=>({say,run});
/* ── 휴대폰 이름은 이 묶음에서만 */
const T_=h=>document.createRange().createContextualFragment(h);
Object.assign(X,{
 wx:()=>W,wxNow:()=>SK.n0,wxPick:h=>{if(h!=null)SK.h=h;return SK.h},wearPick:h=>{if(h!=null)WE.h=h;return WE.h},
 wxHead:()=>sktp(),wxRain:()=>wq10(),wxDay:d=>dayln(d),wxParts:d=>dparts(d),wxTen:()=>D10.map((z,i)=>i<2?[z[0],z[1],...d10(i)]:z),// 오늘과 내일은 시간별에서 셈한 것(휴대폰과 같음)
 wxIcon:(k,s)=>D1N[k]?d1i(k,s):'',
 wxRun:()=>nrun(),wxSt:x=>{const s=st2(x);return[s,ST2[s]]},wxRain1:x=>wet(x)?[isn(x)?'눈':rlv(x)[0],amt(x)]:null,wxGr:(v,k)=>gr(v,k),wxFeel:(t,w)=>Math.round(chill(t,w)),wxDark:H=>!!dark(H),wxWind:v=>WD8[Math.round(v/45)%8]+'풍',wxSky:x=>skc(x),
 wxScene:(cv,C,o)=>Scene(cv,C,o),
 who:()=>S.who||'f',setWho:g=>X.calm(()=>{if((S.who||'f')===g)return false;S.who=g;Stage.me=g;save();return true}),
 brs:x=>{const w=wkey(x),n=brnow(w);return brs(w).map(b=>({k:b[0],n:b[1],en:b[2],on:b[0]===n[0]}))},setBr:k=>X.calm(()=>{if((S.br||'nike')===k)return false;S.br=k;save();return true}),
 wearTimes:()=>wc4().map(c=>({h:c.h,day:c.d,n:DP4[c.p][0],on:!!c.on})),
 // 그 시각의 진짜 날씨에 「밤이면」「비가 오면」을 섞는다. 섞은 뒤에는 처음으로
 wearMix:(x,t,s)=>X.calm(()=>{O218.rst();if(t)A.on218(t);if(s!=null&&s!=='')A.ow218(s);const y=O218.mix(x);O218.rst();O218.re();return y}),
 // 휴대폰의 옷 카드를 그대로 만들어 값만 꺼낸다. 휴대폰이 크게 보던 부위는 그대로 둔다
 wearCard:(x,i)=>{const z=LZ;LZ=i==null?null:i;try{return T_(lookCard(x))}finally{LZ=z}},
 wearSea:(t)=>window.WX5?WX5.sea(T0.getMonth()+1,Math.round(t)):'',wearHeat:e=>{if(window.WX5)WX5.heat(e)}
});
const day=h=>h>=24?1:0,nm=h=>h===X.wxNow()?'지금':`${day(h)?'내일 ':''}${h%24}시`,find=h=>X.wx().find(x=>x.h===h)||X.wx()[0];
// 한 시각의 날씨를 화면이 바로 쓸 값으로
const one=x=>{const s=X.wxSt(x),r=X.wxRain1(x),pm=X.wxGr(x.pm,'pm'),pf=X.wxGr(x.pf,'pf');return{h:x.h,H:x.H,day:x.day,name:x.h==null?'':nm(x.h),t:x.t,feel:X.wxFeel(x.t,x.w),hum:x.hu,uv:x.uv,dark:X.wxDark(x.H),storm:!!x.lt,
 rain:{n:x.sn?'눈':'비',pp:x.pp||0,mm:x.mm||0,cm:x.sn||0,level:r?r[0]:x.pp>=30?'가능성 있음':'비 없음',amount:r?r[1]:''},wind:{v:x.w,deg:x.vec,n:X.wxWind(x.vec||0),strong:x.w>=8},pm:{v:x.pm,n:pm[0]},pf:{v:x.pf,n:pf[0]},
 state:s[0],good:s[0]==='good',word:s[1]}};
F.today={
 now:()=>one(find(X.wxNow())),
 at:h=>one(find(h)),
 hours:(a,b)=>X.wx().filter(x=>x.h>=(a==null?X.wxNow():a)&&x.h<=(b==null?1e3:b)).map(one),
 pick:h=>one(find(X.wxPick(h==null?null:Math.max(X.wxNow(),Math.min(X.wx().at(-1).h,+h))))),
 head:()=>{const s=X.wxHead();return{title:s[0]||'',sub:s[1]||''}},
 rain:()=>{const q=X.wxRain();return q&&q.R&&q.R.length?{from:q.s,to:q.e,mm:q.mm||0,cm:q.cm||0,name:q.cm&&!q.mm?'눈':'비',open:!!q.end}:null},
 dayLine:d=>X.wxDay(d),
 dayRange:d=>{const L=X.wx().filter(x=>x.day===d&&x.h>=X.wxNow()).map(x=>x.t);return L.length?{lo:Math.min(...L),hi:Math.max(...L)}:null},
 parts:d=>X.wxParts(d).map(p=>({name:p.n,h:p.h,t:p.t,feel:X.wxFeel(p.t,p.w),pp:p.pp,mm:p.mm||0,cm:p.sn||0,sum:p.sum,storm:!!p.lt})),
 ten:()=>{const c=z=>Array.isArray(z)&&z[0]!=='x'?{icon:z[0],pp:z[1]||0,amount:z[2]||''}:null;return X.wxTen().map((z,i)=>({k:X.d(X.today,i),name:z[0],dd:z[1],am:c(z[2]),pm:c(z[3]),lo:z[4],hi:z[5]}))},
 icon:(k,size)=>{const s=X.wxIcon(k,size||28);return!s||/^<svg/.test(s)?s:`<svg viewBox="0 0 28 28" width="${size||28}" height="${size||28}" aria-hidden="true">${s}</svg>`},
 // 오늘 할 것과 그때의 날씨. 시각을 안 정했으면 휴대폰처럼 19시로 본다
 run:k=>{k=k||X.today;const d=F.train.day(k),x=d.first,t=x&&X.timeOf(k,x.u)||'';return{day:d,item:x,time:t,weather:x&&k<=X.d(X.today,1)?one(find((k===X.today?0:24)+ +(t||'19:00').split(':')[0])):null}},
 best:()=>{const r=X.wxRun();return r[0]==null?null:{h:r[0],planned:!!r[1]&&F.train.day(X.d(X.today,day(r[0]))).L.some(x=>x.k==='run'&&!x.done),weather:one(find(r[0]))}},
 // 확정된 하늘과 비 그림을 캔버스에 그린다. from~to 시각, base 비가 닿는 줄(아래에서 몇 px), mx 비가 가장 많이 자랄 높이
 sky:(cv,o={})=>{const L=X.wx().filter(x=>x.h>=(o.from==null?X.wxNow():o.from)&&x.h<=(o.to==null?X.wxNow()+8:o.to)),w=cv.clientWidth,h=cv.clientHeight,n=L.length,p=o.pad==null?0:o.pad,xs=i=>p+(i+.5)/n*(w-p*2);if(!w||!h||!n)return null;
  const s=X.wxScene(cv,L.map((x,i)=>({...x,lt:x.lt&&!(L[i-1]||{}).lt?1:0,x:xs(i)})),{base:h-(o.bottom||0),top:o.top||2,mx:o.mx||Math.min(120,h*.4),mid:1,snow:L.some(x=>x.sn),sun:1,bl:w*.075,sx:o.sx||46,sy:o.sy||34,...(o.sr?{sr:o.sr}:{}),...(o.shade?{shade:o.shade}:{}),...(o.still?{still:1}:{}),...(o.more||{})});return{x:h=>{const i=L.findIndex(x=>x.h===h);return i<0?null:xs(i)},hourAt:px=>L[Math.max(0,Math.min(n-1,Math.floor((px-p)/((w-p*2)/n))))].h,rainTop:s&&s.wy||null}},
 // 10일 가운데 하루(i는 몇 번째). 시간별 값이 없는 날은 오전과 오후의 비만 반씩 그린다
 skyDay:(cv,i,o={})=>{const z=F.today.ten()[i],w=cv.clientWidth,h=cv.clientHeight;if(!z||!w||!h)return null;const amt=q=>q?+String(q.amount||'').replace(/[^\d.]/g,'')||0:0,am=z.am||z.pm,pm=z.pm||z.am,b=X.wx()[0],wt=[.4,.7,1,1.2,1.4,1.5,1.5,1.4,1.2,1,.7,.4],L=[...Array(24)].map((_,H)=>{const q=H<12?am:pm,v=amt(q)*(H<12&&!z.pm||H>=12&&!z.pm?.5:1)/12.4*wt[H%12];return{...b,h:H+24*i,H,day:i,lt:0,uv:0,w:2,pm:20,pf:10,pp:q&&q.pp||0,mm:q&&q.icon!=='n'?v:0,sn:q&&q.icon==='n'?Math.max(.2,v):0,t:z.lo+(z.hi-z.lo)*Math.max(0,Math.sin((H-5)/18*Math.PI)),x:(H+.5)/24*w}});X.wxScene(cv,L,{base:h-(o.bottom||0),top:o.top||2,mx:o.mx||Math.min(120,h*.4),mid:1,snow:L.some(x=>x.sn),sun:1,bl:w*.075,sx:o.sx||46,sy:o.sy||34,...(o.more||{})});return{x:H=>(H+.5)/24*w}},
 colors:h=>X.wxSky(find(h))
};
/* ── 옷차림. look은 값, scene은 확정된 비와 눈 그림(wx-5)을 화면에 그대로 끼울 글 */
const TH=['','얇게','보통','두껍게'];
const look=x=>{const f=X.wearCard(x),im=f.querySelector('.ph img'),wx=f.querySelector('wx-5'),lk=f.querySelector('.lk'),it=[...f.querySelectorAll('.lki')];
 return{t:x.t,feel:X.wxFeel(x.t,x.w),word:(f.querySelector('.tx .s14')?.innerHTML||'').split('<br>')[1]||'',photo:im?im.getAttribute('src'):'',alt:im?im.alt:'',bg:lk?lk.style.background:'',scene:wx?wx.outerHTML:'',
  items:it.map((b,i)=>{const n=+(b.querySelector('[data-t]')?.dataset.t||0);return{i,n:b.querySelector('b').textContent,thick:n,how:TH[n]}}),bring:[...f.querySelectorAll('.tp5 span')].map(e=>e.textContent),x}};
F.wear={
 who:()=>X.who(),setWho:g=>plan(g==='m'?'남자 옷으로 변경했어요':'여자 옷으로 변경했어요',()=>X.setWho(g)),
 times:()=>X.wearTimes().map(c=>({...c,name:`${c.day?'내일':'오늘'} ${c.n}`,t:find(c.h).t,feel:X.wxFeel(find(c.h).t,find(c.h).w)})),
 pick:h=>X.wearPick(h==null?null:+h),
 // time 'd'낮 'n'밤, sky '0'맑음 'r'비 's'눈. 안 주면 그 시각의 진짜 날씨
 look:(h,o={})=>{const x=find(h==null?X.wearPick():h);return look(o.time||o.sky!=null?X.wearMix(x,o.time,o.sky):x)},
 // 날씨별 옷차림: 기온을 마음대로. sky 0 r s, wind 강풍, dust 먼지, H 몇 시
 lookFor:({t=10,sky='0',wind=false,dust=false,H=12,season}={})=>look({t:sky==='s'&&t>2?-1:sky==='r'&&t<0?3:t,w:wind?9:2,mm:sky==='r'?3:0,sn:sky==='s'?2:0,H,pm:dust&&sky==='0'?96:30,pf:10,vec:300,uv:0,lt:0,se:season||X.wearSea(t)}),
 // 옷 하나를 크게: 사진에 그대로 넣을 style 글(transform). 다시 누르면 화면이 비우면 된다
 zoom:(L,i)=>X.wearCard(L.x,i).querySelector('.ph img')?.getAttribute('style')||'',
 brands:h=>X.brs(find(h==null?X.wearPick():h)),setBrand:k=>plan('브랜드를 변경했어요',()=>X.setBr(k)),
 warmUp:e=>X.wearHeat(e)
};
})();
