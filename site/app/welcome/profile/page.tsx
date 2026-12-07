// /welcome/profile/ — 가입 단계(R5 §4-2). 화면은 components/welcome 에 있다.
import { WelcomeFlow } from "@/components/welcome/WelcomeFlow";
import { welcomeMeta } from "@/components/welcome/meta";
import "@/components/auth/auth.css";
import "@/components/welcome/welcome.css";
import "@/components/auth/nickname.css";

export const metadata = welcomeMeta("profile");

export default function WelcomeProfilePage() {
  return <WelcomeFlow step="profile" />;
}
