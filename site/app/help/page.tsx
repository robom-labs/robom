// 고객센터 /help/. 화면은 HelpScreen(예전 주소 /support/ 도 같은 화면, canonical 은 여기).
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { HELP_DESCRIPTION, HelpScreen } from "./HelpScreen";

export const metadata: Metadata = pageMeta({ title: "고객센터", description: HELP_DESCRIPTION, path: "/help/" });

export default function HelpPage() {
  return <HelpScreen />;
}
