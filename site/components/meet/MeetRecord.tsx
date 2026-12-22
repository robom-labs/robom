"use client";
// 정모 기록 한 장(시안 2판 새 기능): 내가 참석한 지난 정모 하나 = 날짜 · 장소 · 거리 · 페이스 · 함께한 러너 + [공유].
// 숫자는 정모에 적힌 것만(거리 · 페이스가 없으면 그 칸을 빼요). 그림은 이 기기 canvas 로 만들어요(서버로 안 보냄).
import { useState } from "react";
import { buttonClass } from "@/components/ui";
import type { RecentMeetup } from "@/lib/live";
import { shareWay } from "@/lib/share-card";
import { RoleAvatar } from "./RoleMark";

const dayText = (iso: string) => {
  const at = new Date(iso);
  const kst = new Date(at.getTime() + 9 * 3_600_000);
  return `${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일`;
};

export type MeetRecordModel = { title: string; km: string | null; pace: string | null; people: string[]; file: string; alt: string };

export function meetRecord(meetup: RecentMeetup, meId: string): MeetRecordModel | null {
  const me = meetup.members.find((member) => member.userId === meId);
  if (!me || me.status !== "attended") return null;
  const title = `${dayText(meetup.startsAt)} ${meetup.place?.name ?? meetup.title}`.trim();
  const km = meetup.distanceM ? (meetup.distanceM / 1000).toFixed(1) : null;
  const pace = meetup.paceLabel?.trim() || null;
  const people = meetup.members.filter((member) => member.status === "attended").map((member) => member.nickname);
  return { title, km, pace, people, file: `meet-record-${meetup.startsAt.slice(0, 10)}.png`, alt: [title, km && `${km}km`, pace, `${people.length}명`].filter(Boolean).join(", ") };
}

function draw(model: MeetRecordModel) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const css = getComputedStyle(document.documentElement);
  const font = getComputedStyle(document.body).fontFamily;
  ctx.fillStyle = css.getPropertyValue("--navy").trim() || "#1c2533";
  ctx.fillRect(0, 0, 1080, 1080);
  ctx.fillStyle = "rgba(255,255,255,.75)";
  ctx.font = `700 44px ${font}`;
  ctx.fillText(model.title, 80, 150);
  ctx.fillStyle = "#ffffff";
  if (model.km) {
    ctx.font = `italic 700 260px ${css.getPropertyValue("--font-num").trim() || font}`;
    ctx.fillText(model.km, 72, 450);
    const w = ctx.measureText(model.km).width;
    ctx.font = `700 64px ${font}`;
    ctx.fillText("km", 72 + w + 24, 450);
  }
  if (model.pace) {
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.font = `700 52px ${font}`;
    ctx.fillText(model.pace, 80, model.km ? 560 : 400);
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 44px ${font}`;
  ctx.fillText(`함께 달린 ${model.people.length}명`, 80, 960);
  return new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
}

export function MeetRecord({ meetup, meId }: { meetup: RecentMeetup; meId: string }) {
  const [note, setNote] = useState("");
  const model = meetRecord(meetup, meId);
  if (!model) return null;
  const shown = model.people.slice(0, 5);
  const send = async () => {
    const blob = await draw(model);
    if (!blob) return;
    const file = new File([blob], model.file, { type: "image/png" });
    if (shareWay(navigator, file) === "share") {
      try { await navigator.share({ files: [file], title: model.alt }); setNote("공유했어요"); } catch (error) { if ((error as Error)?.name !== "AbortError") setNote("공유하지 못했어요"); }
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setNote("그림을 저장했어요");
  };
  return (
    <div className="mr">
      <div className="mr-card">
        <p className="mr-title">{model.title}</p>
        <div className="mr-row">
          <p className="mr-num">
            {model.km && <><b className="num">{model.km}</b><span>km</span></>}
            {model.pace && <small>{model.pace}</small>}
          </p>
          <span className="mr-people" role="group" aria-label={`함께 달린 ${model.people.length}명`}>
            {shown.map((name, index) => <RoleAvatar key={`${name}-${index}`} name={name} mark={null} size={36} />)}
            {model.people.length > shown.length && <span className="mr-more">+{model.people.length - shown.length}</span>}
          </span>
        </div>
      </div>
      <button type="button" className={buttonClass({ variant: "secondary", size: "sm" })} onClick={() => void send()}>공유</button>
      <p className="mr-note" role="status">{note}</p>
    </div>
  );
}
