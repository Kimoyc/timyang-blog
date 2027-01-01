# Kimoyc 的博客

个人文章、说说与照片记录，使用 Next.js、React、Tailwind CSS 和 Cloudflare Workers 搭建。线上地址为 [timyang.top](https://timyang.top)。

## 功能

- **文章** `/articles` 支持 Markdown、封面、标签筛选及在线发布、编辑和删除。
- **说说** `/moments` 将文字动态和照片合并为按时间排序的信息流，支持照片上传、点赞和评论。
- **动态** `/comments` 汇总最近发布的内容及访客互动。
- **音乐** `/music` 接入网易云歌单 API，支持分页加载全部免费可播曲目、站内兜底音频、同步歌词、搜索、播放模式与进度跳转，并与首页播放器及跨页悬浮播放器共享状态。
- **可安装网页** 使用 PWA 清单和主屏幕图标，支持独立窗口启动。

## 本地开发

使用 Node.js 22 和 npm。在仓库根目录执行：

```bash
npm ci
node workers-content.mjs
npm run dev
```

打开 [localhost:3000](http://localhost:3000)。`next dev` 可用于开发界面和 Markdown 内容。需要验证 D1 接口时，使用 OpenNext 构建并通过 Wrangler 启动本地 Worker：

```bash
node workers-content.mjs
npx opennextjs-cloudflare build
npx wrangler dev
```

在线内容管理使用六位数字编辑密码。在本地用未跟踪的 `.dev.vars` 设置 `EDITOR_PIN`，在生产环境使用 Worker Secret。生产部署也兼容历史名称 `MOMENTS_PUBLISH_PIN`。

## 内容与配置

| 路径 | 用途 |
| --- | --- |
| `siteConfig.ts` | 站点名称、头像、背景、网易云歌单（`neteasePlaylist`）、兜底音频及社交链接 |
| `app/api/music/route.ts` | 网易云歌单分页查询（`playlistId`/`offset`/`limit`）与按需歌词代理（`lyricId`） |
| `posts/`、`moments/` | 仓库中的 Markdown 文章及说说 |
| `workers-content.mjs` | 生成 Worker 使用的 Markdown 内容快照 |
| `wrangler.json` | Worker、静态资源及 `COMMENTS_DB` D1 绑定 |
| `CHANGELOG.md` | 近期功能与修复记录 |

通过网页发布的文章、说说、照片、评论和点赞存放在 D1。GitHub Release 的源码包不包含 D1 数据或生产 Secret。

## 生产部署

GitHub 的 `main` 由 Cloudflare Workers Builds 监听。当前 Worker 为 `xinghuisamablogs-666666`，使用以下命令：

```bash
node workers-content.mjs
npx opennextjs-cloudflare build
npx wrangler deploy
```

部署到其他账户时，先核对 Worker 名称、D1 绑定、域名与编辑密码。旧路径 `/timeline` 和 `/photowall` 分别重定向到 `/articles` 和 `/moments`。
