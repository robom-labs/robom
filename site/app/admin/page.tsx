// 운영 화면(보드 PcAdmin): 숨은 주소 · 메뉴·사이트맵에 없음 · 검색 제외. 서버 is_admin() 운영자만(화면과 서버 함수 둘 다 확인).
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { AdminBoard } from "./AdminBoard";
import "@/app/meet/meet.css";
import "./admin.css";

export const metadata: Metadata = {
  ...pageMeta({ title: "운영", description: "로봄 운영자 전용 화면", path: "/admin/", index: false }),
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminBoard />;
}
