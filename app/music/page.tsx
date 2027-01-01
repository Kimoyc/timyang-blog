import { siteConfig } from "@/siteConfig";
import MusicClient from "./MusicClient";

// 🌟 这里是服务端渲染，完美支持 metadata
export const metadata = {
  alternates: { canonical: "/music" },
  description: "浏览 Kimoyc 分享的歌单，收听音乐并查看歌词。",
  title: "音乐馆 | " + siteConfig.title,
};

export default function MusicPage() {
  return <MusicClient />;
}