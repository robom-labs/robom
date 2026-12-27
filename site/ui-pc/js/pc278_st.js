// 업무 모양에서 고른 것. 옛 톡방의 가림 설정(robom:chat-stealth:v1)과 같은 자리에 두고, 방마다 고른 것을 함께 적는다
window.ST278={K:'robom:chat-stealth:v1',
 get(){let o=null;try{o=JSON.parse(localStorage.getItem(this.K))}catch(e){}if(!o)return null;const a=o.all||{theme:['excel','hwp','memo'].includes(o.theme)?o.theme:'off',ink:+o.ink||100,peek:!!o.peek,away:!!o.away};return{all:a,rooms:o.rooms||{}}},
 set(p){try{localStorage.setItem(this.K,JSON.stringify({theme:p.all.theme||'off',ink:p.all.ink??100,peek:!!p.all.peek,away:!!p.all.away,...p}))}catch(e){}}};
