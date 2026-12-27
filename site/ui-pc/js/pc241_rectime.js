// 내 기록의 시간을 바로 치기. 기록 창과 처음 온 사람 화면이 함께 쓴다. 휴대폰 파일은 안 고치고 − +가 만지는 그 값에 넣는다
//   T.recTime('45:00')  되면 recRead()와 같은 꼴, 안 되면 null(아무것도 안 바뀜). recOpen 뒤에. 저장은 하던 대로 pc_.act(T.recSave())
//   T.recRange()        그 거리에서 칠 수 있는 시간 {min:'27:00', max:'1:40:00'}. 입문이면 null
// 읽는 꼴: 45:00, 1:45:00, 45(분), 하프와 풀은 1:45(1시간 45분)도
(()=>{
const T=window.pc_.F.train,clk=v=>PG5.clk(v);
const read=(w,L)=>{const p=String(w??'').trim().replace(/[：.]/g,':').replace(/\s*:\s*/g,':'),m=p.match(/^(\d{1,3})(?::(\d{2}))?(?::(\d{2}))?$/);if(!m)return null;
  const[a,b,c]=m.slice(1).map(v=>v==null?null:+v),ok=v=>v!=null&&v>=L[0]&&v<=L[1];
  if(c!=null)return b<60&&c<60&&ok(a*3600+b*60+c)?a*3600+b*60+c:null;
  if(b==null)return ok(a*60)?a*60:null;
  if(b>59)return null;return[a*60+b,a*3600+b*60].find(ok)??null};
const box=()=>{const r=TN12.RC;return r&&!r.nv?{r,L:PG5.RGL[r.d]}:null};
Object.assign(T,{
 recRange:()=>{const o=box();return o?{min:clk(o.L[0]),max:clk(o.r.m?Math.min(o.L[1],o.r.t-1):o.L[1])}:null},
 recTime:w=>{const o=box();if(!o)return null;const{r,L}=o,v=read(w,L);if(v==null)return null;
   if(r.m){if(v>=r.t)return null;r.g=v}else{r.t=v;if(r.g&&r.g>=v)r.g=0} // 목표는 지금보다 빨라야 한다(− +와 같음)
   return T.recRead()}});
})();
