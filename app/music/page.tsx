import { siteConfig } from "@/siteConfig";
import MusicClient from "./MusicClient";

// 🌟 这里是服务端渲染，完美支持 metadata
export const metadata = {
  alternates: { canonical: "/music" },
  description: "浏览 Kimoyc_ 的网易云歌单，在线收听音乐并查看同步歌词。",
  title: "音乐馆 | " + siteConfig.title,
};

export default function MusicPage() {
  return <MusicClient />;
}