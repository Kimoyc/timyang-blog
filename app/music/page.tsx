import { siteConfig } from "@/siteConfig";
import MusicClient from "./MusicClient";

// 🌟 这里是服务端渲染，完美支持 metadata
export const metadata = {
  alternates: { canonical: "/music" },
  description: "收听 Kimoyc_ 分享的网易云音乐歌单。",
  title: "音乐馆 | " + siteConfig.title,
};

export default function MusicPage() {
  return <MusicClient />;
}