// 대회 새 소식 RSS(/races/feed.xml, SEO_PLAN 4-6 · 5-1). 네이버 서치어드바이저·구글이 새 대회·날짜가 정해진 대회를 빨리 가져가게 한다.
// - 다가오는(날짜가 오늘 이후인) 대회를 "공식 페이지로 확인한 날" 새 순으로 50개. 날짜 미정 대회는 날짜가 나오면 들어온다.
// - 글은 자료에 있는 사실만(날짜·장소·종목·접수 기간). 프리렌더(scripts/prerender-static.mjs)가 3시간마다 굽는다.
const ORIGIN = "https://robom.kr";
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const escape = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const utcDate = (iso) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);
const koDay = (iso) => { const date = utcDate(iso); return `${date.getUTCFullYear()}년 ${date.getUTCMonth() + 1}월 ${date.getUTCDate()}일(${WEEK[date.getUTCDay()]})`; };
/** RFC 822 날짜(한국 자정). */
export const rfc822 = (iso) => { const date = utcDate(iso); return `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][date.getUTCDay()]}, ${String(date.getUTCDate()).padStart(2, "0")} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()} 00:00:00 +0900`; };

function summary(race) {
  const where = [race.sido, race.city, race.venue].filter(Boolean).join(" ");
  const parts = [`${koDay(race.date)}${race.startTime ? ` ${race.startTime} 출발` : ""}`, where];
  if (race.distances.length) parts.push(`종목 ${race.distances.map((item) => item.label).join("·")}`);
  if (race.regOpen && race.regClose) parts.push(`접수 ${koDay(race.regOpen)}~${koDay(race.regClose)}`);
  else parts.push("접수 일정은 공식 사이트 확인");
  if (race.status === "tentative") parts.push("날짜 예정(변경 가능)");
  return `${parts.join(" · ")}.`;
}

/** races.json 자료와 오늘(YYYY-MM-DD, 한국)로 RSS 2.0 글을 만든다. */
export function raceFeedXml(data, today, limit = 50) {
  const items = data.races
    .filter((race) => race.date && race.date >= today)
    .sort((a, b) => (b.checked ?? "").localeCompare(a.checked ?? "") || a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    .slice(0, limit);
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "<channel>",
    "<title>로봄, 전국 마라톤 대회 일정 새 소식</title>",
    `<link>${ORIGIN}/races/</link>`,
    `<atom:link href="${ORIGIN}/races/feed.xml" rel="self" type="application/rss+xml"/>`,
    "<description>공식 사이트로 확인한 전국 마라톤, 하프, 10km, 트레일러닝 대회의 날짜와 장소, 종목, 접수 기간. 새 대회와 날짜가 정해진 대회가 먼저 와요.</description>",
    "<language>ko</language>",
    `<lastBuildDate>${rfc822(data.asOf)}</lastBuildDate>`,
    ...items.map((race) => {
      const url = `${ORIGIN}/races/${race.id}/`;
      return [
        "<item>",
        `<title>${escape(`${race.name}, ${koDay(race.date)} ${race.sido}`)}</title>`,
        `<link>${url}</link>`,
        `<guid isPermaLink="false">${url}#${race.checked}</guid>`,
        `<pubDate>${rfc822(race.checked ?? data.asOf)}</pubDate>`,
        `<category>${escape(race.sido)}</category>`,
        `<description>${escape(summary(race))}</description>`,
        "</item>",
      ].join("");
    }),
    "</channel>",
    "</rss>",
    "",
  ];
  return lines.join("\n");
}
