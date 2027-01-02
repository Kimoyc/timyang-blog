import PageTransition from '../../components/PageTransition';
import ProjectsBoard, { type LatestCommitInfo } from './ProjectsBoard';
import { siteConfig } from "@/siteConfig";

export const metadata = {
  alternates: { canonical: "/projects" },
  title: "项目矩阵 | " + siteConfig.title,
  description: "开源项目与代码仓库展示",
};

export const revalidate = 300;

const BLOG_REPO = "Kimoyc/timyang-blog";

async function fetchLatestBlogCommit(): Promise<LatestCommitInfo | null> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${BLOG_REPO}/commits?per_page=1`,
      {
        headers: {
          "User-Agent": "TimyangBlog-Projects",
          Accept: "application/vnd.github+json",
        },
        signal: AbortSignal.timeout(5000),
        next: { revalidate: 300 },
      }
    );
    if (!res.ok) return null;

    const data = await res.json();
    const latest = Array.isArray(data) ? data[0] : null;
    if (!latest?.commit?.message) return null;

    const rawMessage: string = latest.commit.message;
    const message = rawMessage.split(/\r?\n/)[0]?.trim() || "";
    const date: string =
      latest.commit.committer?.date || latest.commit.author?.date || "";
    const sha: string = typeof latest.sha === "string" ? latest.sha.slice(0, 7) : "";

    if (!message || !date) return null;

    return {
      sha,
      message,
      date,
      url: latest.html_url || `https://github.com/${BLOG_REPO}/commits/main`,
    };
  } catch {
    return null;
  }
}

export default async function ProjectsPage() {
  const latestBlogCommit = await fetchLatestBlogCommit();

  return (
    <div className="min-h-[calc(100dvh-var(--site-dock-height))] relative pb-20">
      <PageTransition>
        <div className="mt-14 md:mt-28">
          <ProjectsBoard latestBlogCommit={latestBlogCommit} />
        </div>
      </PageTransition>
    </div>
  );
}
