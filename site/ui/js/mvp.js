const Mv = {}, mvk = (mv) => MOVES[mv] ? [mv.replace(/_R$/, ""), /_R$/.test(mv)] : null;
Mv.scan = (r) => window.M90 && M90.scan(r);
Mv.kick = () => window.M90 && M90.kick();
Mv.swap = (c, mv) => {
  if (!c._m) return 0;
  M90.set(c, mv);
  return 1;
};
document.addEventListener("visibilitychange", () => Mv.kick());
const BV = { front: "quads shin core side chest shoulders arms hipside inner ankle".split(" "), back: "glutes hams calves side back shoulders arms hipside ankle".split(" ") };
const bview = (r) => BV.back.includes(r) && !["side", "shoulders", "arms", "ankle"].includes(r) ? "back" : "front";
