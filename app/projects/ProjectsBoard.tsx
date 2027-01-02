"use client";

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GitCommitHorizontal, Clock } from 'lucide-react';
import BackButton from '../../components/BackButton'; // 注意层级路径
import { projectsData } from '../../data/projects';

export type LatestCommitInfo = {
  sha: string;
  message: string;
  date: string;
  url: string;
};

function formatCommitTime(isoDate: string) {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(parsed)
    .replace(/\//g, '-');
}

export default function ProjectsBoard({
  latestBlogCommit,
}: {
  latestBlogCommit?: LatestCommitInfo | null;
}) {
  const [searchQuery, setSearchQuery] = useState("");

  // 搜索过滤逻辑
  const filteredProjects = useMemo(() => {
    if (searchQuery.trim() === "") return projectsData;
    const query = searchQuery.trim().toLowerCase();

    return projectsData.filter(project =>
      project.name.toLowerCase().includes(query) ||
      project.description.toLowerCase().includes(query) ||
      project.tags.some(tag => tag.toLowerCase().includes(query))
    );
  }, [searchQuery]);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 md:px-10 py-3 md:py-10 relative z-10">

      {/* 顶部返回按钮与标题 */}
      <div className="mb-4 md:mb-8 flex flex-col items-center md:items-start">
        <div className="hidden md:flex w-full justify-start mb-6">
          <BackButton />
        </div>
        <div className="w-full rounded-2xl md:rounded-3xl border border-white/70 bg-white/90 px-4 py-4 md:px-7 md:py-5 text-center shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/90 md:text-left">
          <h1 className="mb-1.5 md:mb-3 text-2xl sm:text-3xl md:text-4xl font-black uppercase tracking-wide md:tracking-widest text-slate-950 dark:text-white">
            Projects Matrix
          </h1>
          <p className="font-serif text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 md:text-lg">
            开源项目、科研代码与实验室折腾记录。
          </p>
        </div>
      </div>

      {/* 居中的搜索框 */}
      <div className="mb-5 md:mb-12 flex justify-center w-full">
        <div className="relative w-full max-w-lg">
          <input
            type="text"
            placeholder="搜索项目名称、描述或技术栈..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-full border border-white/70 bg-white/90 px-5 py-2.5 pl-11 md:px-6 md:py-3 md:pl-12 text-sm md:text-base font-serif text-slate-900 shadow-xl backdrop-blur-xl transition-all placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-white/10 dark:bg-slate-900/90 dark:text-white dark:placeholder-slate-300"
          />
          <svg className="absolute left-3.5 md:left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-600 dark:text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {/* 矩阵展示区：CSS Grid 布局 */}
      <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 md:gap-6 relative">
        <AnimatePresence>
          {filteredProjects.map((project) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -20 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              key={project.id}
              className="h-full"
            >
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-full flex-col rounded-2xl md:rounded-3xl border border-white/70 bg-white/90 p-4 sm:p-5 shadow-xl backdrop-blur-xl transition-all duration-700 hover:-translate-y-1 hover:shadow-indigo-500/20 group relative overflow-hidden dark:border-white/10 dark:bg-slate-900/90 md:p-8"
              >
                {/* 装饰性光晕 */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-purple-400/15 rounded-full blur-2xl group-hover:bg-purple-400/25 transition-colors duration-700"></div>
                <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-colors duration-700"></div>

                <div className="flex items-start justify-between mb-2.5 md:mb-4 relative z-10">
                  <div className="flex items-center gap-3 md:gap-4">
                    <span className="text-3xl md:text-4xl">{project.icon}</span>
                    <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {project.name}
                    </h2>
                  </div>
                  {/* GitHub 图标 */}
                  <svg className="w-6 h-6 md:w-8 md:h-8 text-slate-400 group-hover:text-slate-800 dark:group-hover:text-white transition-colors flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0112 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.379.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.161 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
                  </svg>
                </div>

                <p className="relative z-10 mb-4 md:mb-6 min-h-0 md:min-h-[60px] font-serif text-xs sm:text-sm leading-relaxed text-slate-700 line-clamp-3 dark:text-slate-200">
                  {project.description}
                </p>

                <div className="flex flex-wrap gap-2 relative z-10 mt-auto">
                  {project.tags.map(tag => (
                    <span key={tag} className="text-[10px] font-bold tracking-wider uppercase text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-md shadow-sm border border-indigo-500/20">
                      {tag}
                    </span>
                  ))}
                </div>

                {project.id === 'timyang-blog' && latestBlogCommit && (
                  <div className="relative z-10 mt-4 md:mt-5 pt-3 md:pt-4 border-t border-slate-200/80 dark:border-white/10 flex flex-col gap-1.5 text-[11px] md:text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5 font-bold text-purple-600 dark:text-purple-300">
                        <GitCommitHorizontal className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>最近推送</span>
                        {latestBlogCommit.sha && (
                          <code className="rounded bg-indigo-500/10 px-1.5 py-0.5 font-mono text-[10px] text-indigo-600 dark:text-indigo-300">
                            {latestBlogCommit.sha}
                          </code>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
                        <Clock className="size-3 shrink-0" aria-hidden="true" />
                        <time dateTime={latestBlogCommit.date}>
                          {formatCommitTime(latestBlogCommit.date)}
                        </time>
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-200 font-medium leading-snug truncate">
                      {latestBlogCommit.message}
                    </p>
                  </div>
                )}
              </a>
            </motion.div>
          ))}
        </AnimatePresence>

        {filteredProjects.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="col-span-full w-full rounded-2xl border border-white/70 bg-white/90 py-10 md:py-16 text-center font-serif text-slate-700 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/90 dark:text-slate-200"
          >
            云端尚未建立代号为 [{searchQuery}] 的档案...
          </motion.div>
        )}
      </motion.div>

    </div>
  );
}
