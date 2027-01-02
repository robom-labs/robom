// 내 대회(기획 3-8). 기능은 pc_.fn.race
(()=>{
const pc_=window.pc_,api=pc_.api,ic=api.ic,esc=api.esc,X=pc_.x,O=pc_.on,R=()=>pc_.fn.race,inf=i=>R().info(i);
const rdy=()=>pc_.fn.place.isReady(),mk=x=>(x.kinds.find(k=>k.raw===x.myKind)||{}).n||'';
const dn=x=>x.nd?'<b class="x_d my_nd">날짜 미정</b>':`<b class="x_n my_dd">${x.dday?'D-'+x.dday:'오늘'}</b>`;
const row=(i,mine)=>{const x=inf(i);return`<button class="x_li my_r" data-row data-do="r_o|${i}">${x.nd?'<b class="rc_nd">날짜<br>미정</b>':`<b class="rc_dt"><span class="x_n">${+x.day.slice(5,7)}/${+x.day.slice(8)}</span><i>${api.wn(x.day)}요일</i></b>`}<span><b class="x_1">${pc_.br(x.name)}</b><small class="x_mu x_1">${esc([x.nd?x.when:'',mine?mk(x):x.kinds.map(k=>k.n).join(' '),x.place].filter(Boolean).join(', '))}</small></span>${mine?x.nd?'':`<b class="x_n my_d2">${x.dday?'D-'+x.dday:'오늘'}</b>`:(pc_.x.rst?pc_.x.rst(x):`<span class="rc_s on">${x.statusText}</span>`)}</button>`};
// 못 받은 것을 「없음」으로 말하지 않는다
const err=()=>!!pc_.raceState&&pc_.raceState()==='err';
const hero=()=>{const i=R().mine()[0];if(i==null&&err())return`<div class="my_h em"><h1 class="x_d">인터넷 연결 없음</h1><button class="x_cta" data-do="r_ag">다시 시도</button></div>`;if(i==null)return`<div class="my_h em"><h1 class="x_d">내 대회 없음</h1><button class="x_cta" data-do="go|race">대회 보기</button></div>`;const x=inf(i),u=rdy()?R().venueNav(i):'';
 return`<div class="my_h">${dn(x)}<div><h1 class="x_d"><button data-do="r_o|${i}">${pc_.br(x.name)}</button></h1><p>${[x.nd?x.when:X.day(x.day)+(x.time?' '+X.clock(x.time):''),mk(x),x.place].filter(Boolean).map(t=>`<span>${esc(t)}</span>`).join('')}</p><div>${x.nd?'':`<button class="x_cta" data-do="open|train|${x.day}">계획 보기</button>`}${u?`<a class="x_ob b" href="${esc(u)}" target="_blank" rel="noopener">대회장 길찾기</a>`:'<span class="x_ob b" aria-disabled="true">대회장 길찾기</span>'}<button class="x_ib my_o" data-do="r_mo|${i}" aria-label="더 보기">${ic('more',24)}</button></div></div></div>`};
const list=()=>{const M=R().mine().slice(1),N=R().near(4);return`<div class="my_g ${M.length?'':'one'}">${M.length?`<section><h2 class="x_d">다음 내 대회</h2><div class="x_ls" data-list>${M.map(i=>row(i,1)).join('')}</div></section>`:''}${N.length?`<section><h2 class="x_d">접수 중</h2><div class="x_ls" data-list>${N.map(i=>row(i)).join('')}</div></section>`:''}</div>`};
pc_.look('myrace',{m:'race',d:'head',tool:'myrace.tool',html:()=>'<section data-pn="myrace.hero"></section><section data-pn="myrace.list"></section>'});
pc_.reg('myrace',{enter(){if(!rdy())R().ready().then(()=>{if(pc_.cur()==='myrace')pc_.draw('myrace.hero')})},resize(){pc_.draw('myrace.hero')},
 panes:{tool:{body:()=>api.linked||!R().mine().length?'':'<span class="x_mu my_t">이 기기에 저장</span>'},hero:{body:hero,after:e=>X.fit(e.querySelector('h1'))},list:{body:list}}});
})();
