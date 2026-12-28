// 설정(기획 3-16). 기능은 pc_.fn.set과 login
(()=>{
const pc_=window.pc_,api=pc_.api,ic=api.ic,esc=api.esc,X=pc_.x,O=pc_.on,F=()=>pc_.fn.set,LG=()=>pc_.fn.login,D=document;
const go=`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
const li=(n,v,d)=>`<button data-do="${d}"><span class="x_1">${esc(n)}</span>${v?`<span class="x_mu x_1">${esc(v)}</span>`:''}${go}</button>`,sw=(n,on,d)=>`<button class="x_wr st_w" role="switch" aria-checked="${!!on}" data-do="${d}"><b>${n}</b><i></i></button>`;
const rec=()=>{const r=pc_.F.train.record();return r?r.nv||r.stg?'입문':`${r.n} ${r.time}`:'내 기록'};
const wear=()=>`${F().who()==='f'?'여자':'남자'}, ${(F().brands().find(b=>b.on)||{n:''}).n}`;
const cols=()=>{const on=LG().on(),f=F().file(),B=F().blocked().length||pc_.fn.people.reports().length;return[['나',[['옷차림과 모델',wear(),'st_wr'],['코치 미리 듣기','','st_co'],['기록 다운로드',f.n?f.n+'개':'없음','st_dl'],B?['차단과 신고','','st_bk']:0]],['휴대폰',[['휴대폰에서 열기','','st_ph'],['계획과 훈련',pc_.saved?pc_.saved():'','go|train']]],['앱',[['글쇠',F().keys()?'':'꺼짐','st_ky'],['앱 정보','','st_ap'],on?['로그아웃','','st_lo']:['로그인','','login'],on?['회원 탈퇴','','st_lv']:0]]].map(([t,L])=>`<div><h2 class="x_d">${t}</h2>${L.filter(Boolean).map(x=>li(...x)).join('')}</div>`).join('')};
/* ── 나: 이름과 사진, 달린 거리, 내 것들 */
const face=me=>me.photo?`<img src="${esc(me.photo)}" alt="">`:me.n?`<b class="x_d">${esc([...me.n][0])}</b>`:ic('user',56),num=v=>(Math.round(v*10)/10).toLocaleString('ko-KR');
const meB=()=>{const on=LG().on(),me=api.me(),r=pc_.fn.rec,y=+api.today.slice(0,4),M=r.month(api.today.slice(0,7)),Y=r.year(y),A=r.years().map(z=>r.year(z)),all={km:A.reduce((t,a)=>t+a.km,0),n:A.reduce((t,a)=>t+a.n,0)},bd=r.badges(),g=pc_.F.train.record(),rc=pc_.fn.race.mine?pc_.fn.race.mine().length:0,mt=(z=>z&&z.mine?z.mine.length:0)(on&&pc_.fn.meet.list({})),big=(t,v)=>`<button data-do="go|rec"><span>${t}</span><b class="x_n">${num(v.km)}<small>km</small></b><i>${v.n}회</i></button>`,sm=(t,v,d)=>`<button data-do="${d}"><span>${t}</span><b class="x_n">${v}</b></button>`;
 return`<div class="st_me"><div class="st_fc">${face(me)}</div><div class="st_mn"><h1 class="x_d">${esc(me.n||(on?'이름 없음':'로그인 전'))}</h1><div class="st_mb"><button class="x_ob" data-do="place">${ic('pin',18)}${esc(api.place())}</button>${on||me.n?'<button class="x_ob" data-do="st_me">이름 변경</button>':''}<button class="x_ob" data-do="st_ph1">사진 변경</button>${on?'':'<button class="x_cta" data-do="login">로그인</button>'}</div></div></div>
 <div class="st_k3">${big(+api.today.slice(5,7)+'월',M)}${big(y+'년',Y)}${big('전체',all)}</div>
 <div class="st_k4">${sm('내 기록',g?g.nv?'<span class="x_d">입문</span>':`<small>${esc(g.n)}</small> ${g.time}`:'<span class="x_d">없음</span>','tn_rec')}${sm('배지',`${bd.got}<small>/${bd.all}</small>`,'go|badge')}${sm('내 대회',`${rc}<small>개</small>`,'go|myrace')}${sm('내 정모',`${mt}<small>개</small>`,'go|gather')}</div>`};
pc_.look('set',{m:'',notab:1,d:'head',cta:'line',html:()=>'<section data-pn="set.me"></section><section data-pn="set.cols"></section><section data-pn="set.th"></section>'});
pc_.reg('set',{enter(){pc_.fn.meet.ready().then(()=>pc_.cur()==='set'&&pc_.draw('set.me'),()=>{})},resize(){pc_.draw('set')},panes:{
 me:{body:meB,after:e=>X.fit(e.querySelector('h1'))},
 th:{body:()=>`<div class="st_hd"><h2 class="x_d">화면</h2>${X.seg([['','보통 글자'],['1','큰 글자']],F().big()?'1':'','st_b')}</div><div class="st_t" role="group" aria-label="테마">${F().themes().map(t=>`<button data-do="st_th|${t.k}" aria-pressed="${t.on}"><img src="img/pc257_t_${t.k}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><b class="x_d">${t.n}</b></button>`).join('')}</div>`},
 cols:{body:()=>`<div class="st_c">${cols()}</div>`}}});
/* ── 창 */
const re=()=>{pc_.draw('set.me','set.cols');X.re&&X.re()},cap=(t,b)=>`<h3 class="st_h3">${t}</h3>${b}`;
let CO={g:'f',t:'',k:''};const say=()=>{const e=D.querySelector('#pc .st_sy');if(e)e.textContent=CO.t};
Object.assign(O,{
 st_b:v=>{const big=v==='1',e=D.querySelector('#pc .st_hd'),y=e.getBoundingClientRect().top;if(F().setBig(big)){pc_.relay();scrollBy(0,D.querySelector('#pc .st_hd').getBoundingClientRect().top-y)}},
 st_th:k=>{const n=(F().themes().find(t=>t.k===k)||{}).n;pc_.act(n+' 테마로 변경했어요',()=>F().setTheme(k),['set.th'])&&pc_.relay()},
 st_me:()=>pc_.win({id:'me',w:480,title:'이름 변경',body:()=>`<div class="st_n"><input class="x_ip" maxlength="10" value="${esc(F().me().name||'')}" aria-label="이름" autocomplete="off" autofocus><button class="x_ob b" data-do="st_nm">저장</button></div>`,after:b=>pc_.enter(b.querySelector('input'),()=>O.st_nm())}),
 st_nm:()=>{const v=D.querySelector('#pc .st_n input').value;if(pc_.act('이름을 변경했어요',()=>F().setName(v))){pc_.redraw('me');re()}},
 st_sw:k=>{const on=k==='open'?!F().open():!F().found();pc_.act((k==='open'?'기록 공개를 ':'검색 허용을 ')+(on?'켰어요':'껐어요'),()=>k==='open'?F().setOpen(on):F().setFound(on));pc_.redraw('me')},
 /* 차단과 신고(기획 279-1 나): 줄은 창을 닫을 때까지 그 자리에. 「차단 해제」와 「차단」은 같은 너비 */
 st_bk:()=>{const P=pc_.fn.people,L=F().blocked();let n=40;pc_.win({id:'bk',w:480,title:'차단과 신고',body:()=>{const R=P.reports();return`<div class="st_bl" data-y>${L.length?`<h3 class="st_h3">차단한 사람</h3>${L.map(p=>`<div class="st_p">${X.av(p.id)}<b class="x_1">${esc(p.name)}</b><button class="x_ob" data-do="st_ub|${p.id}">${P.isBlocked(p.id)?'차단 해제':'차단'}</button></div>`).join('')}`:''}${R.length?`<h3 class="st_h3">내 신고</h3>${R.slice(0,n).map(r=>(t=>r.state==='검토 중'?`<button class="st_rp" data-do="st_rc|${r.i}">${t}</button>`:`<div class="st_rp">${t}</div>`)(`<b class="x_1">${esc(r.reason)}</b><small class="x_1">${esc(r.where)}, ${api.md(r.day)}</small><span class="${r.state==='조치 완료'?'on':''}">${r.state}</span>`)).join('')}`:''}${L.length||R.length?'':X.empty('차단과 신고 없음')}</div>`},after:b=>{const e=b.querySelector('.st_bl');e.onscroll=()=>{if(n<P.reports().length&&e.scrollTop+e.clientHeight>e.scrollHeight-200){n+=40;pc_.redraw('bk')}}}})},
 st_ub:i=>{const P=pc_.fn.people,b=P.isBlocked(+i);api.tx(()=>b?P.unblock(+i):P.block(+i));pc_.redraw('bk');const e=D.querySelector(`#pc [data-do="st_ub|${i}"]`);e&&e.focus({preventScroll:true})},
 st_rc:i=>{const r=pc_.fn.people.reports().find(r=>r.i===+i);r&&pc_.win({id:'rc',w:400,title:'내 신고',body:()=>`<div class="st_rv"><span>${r.state}</span><b class="x_d">${esc(r.reason)}</b><span>${esc(r.where)}, ${api.md(r.day)}</span></div>`,foot:()=>`<button class="x_ob b" data-do="st_rx|${i}">신고 취소</button>`})},
 st_rx:i=>{pc_.shut('rc');api.tx(()=>pc_.fn.people.unreport(+i));pc_.redraw('bk');pc_.redraw('me');pc_.say('취소했어요')},
 st_dl:()=>{pc_.say(F().saveFile()?'기록을 저장했어요':'기록 없음')},
 st_lv:()=>pc_.win({id:'lv',w:440,title:'회원 탈퇴',body:()=>'<p class="st_x">저장한 계획과 기록이 모두 삭제돼요</p>',foot:()=>'<button class="x_ob b" data-do="shut">취소</button><button class="x_ob b st_d" data-do="st_l2">탈퇴</button>'}),
 st_l2:()=>Promise.resolve(LG().leave()).then(ok=>{if(ok){pc_.shut();pc_.relay();pc_.say('탈퇴했어요')}else pc_.say('지금은 탈퇴할 수 없어요')}),
 st_lo:()=>{LG().out();pc_.relay();pc_.say('로그아웃했어요')},
 st_wr:()=>pc_.win({id:'wr',w:560,title:'옷차림과 모델',body:()=>`${cap('모델',`<div class="st_m">${[['f','여자'],['m','남자']].map(([k,n])=>`<button data-do="st_wh|${k}" aria-pressed="${F().who()===k}"><img src="${F().whoImg(k)}" alt=""><b>${n}</b></button>`).join('')}</div>`)}${cap('브랜드',`<div class="st_m b">${F().brands().map(b=>`<button data-do="st_br|${b.k}" aria-pressed="${b.on}"><img src="${b.img}" alt=""><b>${esc(b.n)}</b></button>`).join('')}</div>`)}`}),
 st_wh:k=>{pc_.act('모델을 변경했어요',()=>F().setWho(k));pc_.redraw('wr');re()},st_br:k=>{pc_.act('브랜드를 변경했어요',()=>F().setBrand(k));pc_.redraw('wr');re()},
 st_co:()=>{CO.t=CO.k='';pc_.win({id:'co',w:560,title:'코치',close(){F().hush()},body:()=>`<div class="x_ch" style="--c:2">${[['f','여자'],['m','남자']].map(([k,n])=>`<button data-do="st_cg|${k}" aria-pressed="${CO.g===k}">${n}</button>`).join('')}</div><div class="st_g" data-list>${F().coaches(CO.g).map(c=>`<button class="x_wr" data-row data-do="st_cp|${c.k}" aria-pressed="${CO.k===c.k}"><b>${esc(c.n)}</b><small>${esc(c.how)}</small>${CO.k===c.k?'<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>':ic('play',22,1)}</button>`).join('')}</div><p class="st_sy" aria-live="polite">${esc(CO.t)}</p>`})},
 st_cg:g=>{F().hush();CO={g,t:'',k:''};pc_.redraw('co')},
 st_cp:k=>{if(CO.k===k){F().hush();CO.k=CO.t='';pc_.redraw('co');return}CO.k=k;CO.t='';const ok=F().listen(k,CO.g,t=>{CO.t=t;say()},bad=>{if(CO.k!==k)return;CO.k=CO.t='';pc_.redraw('co');if(bad)pc_.say('소리를 재생할 수 없어요')});if(!ok)CO.k='';pc_.redraw('co')},
 st_ph:()=>X.phone('https://robom.kr/m/','휴대폰에서 열기'),
 st_ky:()=>pc_.win({id:'keys',w:480,title:'글쇠',body:()=>sw('글쇠 사용',F().keys(),'st_k1')+`<div class="${F().keys()?'':'st_of'}">${pc_.KEYS.map(x=>`<div class="x_wr"><b>${x[1]}</b><small>${x[0]}</small></div>`).join('')}</div>`}),
 st_k1:()=>{F().setKeys(!F().keys());pc_.redraw('keys');re()},
 st_ap:()=>pc_.win({id:'ap',w:560,title:'앱 정보',body:()=>[['이용약관','/terms'],['개인정보 처리방침','/privacy'],['위치기반서비스 약관','/terms/location/'],['사진 출처','/places/photo-credits/'],['오픈소스','/licenses/'],['문의하기','/support/']].map(([n,u])=>`<a class="x_wr" href="https://robom.kr${u}" target="_blank" rel="noopener"><b>${n}</b>${go}</a>`).join('')+'<div class="x_wr st_ai"><b>AI 음성 안내</b><small>코치 목소리는 모두 AI가 만든 합성 음성이에요</small></div>'})
});
})();
