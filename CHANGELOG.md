# Changelog

按 Conventional Commits 类型整理 Kimoyc 博客近期改动。

## v0.4.6 (2027-01-01)

### feat

- 接入网易云歌单 `597533667`（`siteConfig.neteasePlaylist`），`/api/music` 新增 `playlistId`、`offset`、`limit` 分页接口与 `X-Total-Count` 响应头，支持按需懒加载歌词（`lyricId`），突破官方 iframe 仅返回前 6 首的未登录限制。
- 首页 `CloudPlayer` 与跨页 `FloatingPlayer` 自动加载网易云歌单免费可播曲目，优先过滤 VIP/付费专辑（`fee=1`/`fee=4`）；播放出错时自动跳过，全部不可播时自动回退至 `localMusic`。
- `/music` 音乐馆恢复自研玻璃拟态播放器，支持旋转封面、同步歌词、搜索、播放模式、音量控制、「加载更多曲目」分页按钮与「在网易云音乐打开」外链按钮。

### fix

- 修复移动端首页音乐模块切歌按钮容易误触穿透到底层跳转链接的问题：扩大按钮热区为 `size-10`，并在整个按钮容器上拦截点击/指针事件。
- 修复网易云偶发返回空列表时被缓存 5 分钟导致切歌无效的问题（空结果改为 `Cache-Control: no-store`）。
- 切歌时立即归零进度并同步 `<audio>` 的 `onPlay`/`onPause` 状态，随机模式下避免重复抽到当前曲目。

### style

- 首页音乐卡片标签文案更新为 `music so good，even a devil may cry`，并增加 `max-w-full truncate` 防止窄屏溢出。

## feat

- 新增说说、文章、照片墙照片统一互动系统：支持点赞与评论，评论按来源显示标签并跳回对应内容。
- 新增文章在线编辑能力：支持写新文章、编辑、删除、封面上传、标签、文章描述、编辑密码与正文 100 字校验。
- 新增“我的最近动态”活动流：在 `/comments` 动态页及首页“动态”模块汇总展示最近发布的说说、文章和照片。
- 合并说说与照片墙：`/moments` 改为类似微信朋友圈的单列时间流，说说和照片按时间统一排序，保留搜索、上传、点赞、评论与图片灯箱；旧 `/photowall` 地址永久重定向到 `/moments`。
- 首页模块更新：最近文章轮播改为最近 3 篇文章列表；首页新增并合并“说说”模块（含照片缩略图）；首页内容模块按顶栏顺序排列；个人卡片增加说说计数、保留照片计数；移除首页独立歌词模块。
- 文章详情页移动端目录整合到文章卡片内类别标签下方，仅在 2 个及以上小标题时显示；桌面端仍保留右侧栏目录。
- 音乐播放器支持 Range 请求，修复进度条无法跳转问题。
- 照片墙支持上传照片、ThumbHash 模糊占位、评论与点赞，并适配移动端样式。
- 品牌与站点配置：启用 `timyang.top` 域名及 HTTPS、旧域名 301 跳转；背景固定为横屏壁纸；关于页 Hero 封面调整；作者名与站点显示名由 Timyang 统一改为 Kimoyc；头像重命名为 `kimoyc-avatar.jpg`；填写邮箱与微信号；微信和 QQ 更换为易识别的品牌图标；系统稳定运行时间从 `2027-01-01 00:00:00` 起算；支持 PWA 安装。

## fix

- 修复首页照片数量始终显示为 0 的问题。
- 修复新发布文章时间显示为 UTC 原始 ISO 字符串、首页和列表日期错位的问题，并兼容旧文章 ISO 时间。
- 修复手机端文章封面无法上传的问题：兼容 `createImageBitmap` 不可用或 HEIC 图片，增加 `<img>` / FileReader 解码回退、多级压缩和 `accept="image/*"`。
- 修复文章描述编辑项位置，调整为标签之后、正文之前。
- 修复 `preparePhoto` 返回值变更导致的文章封面读取错误。
- 修复旧照片 ThumbHash 缺失及错误值、ThumbHash 导入构建错误。
- 修复移动端照片上传按钮遮挡、菜单把手显示、项目页对比度不足、文章统计链接错误、音频进度条无法跳转等问题。
- 修复移动端目录出现在页面底部及文章只有 1 个小标题时仍显示目录的问题。
- 修复首页图片/文章/动态模块名称与合并后的展示不一致问题，移除照片墙独立分区，统一为时间流。
- 清理历史遗留的用户名展示问题，同步更新 D1 中文章、评论、说说和标签内的旧名字。

## refactor

- 抽取并统一日期处理工具：`lib/articleDate.ts`，兼容本地时间字符串和旧 ISO 时间。
- 抽取照片数据读取与旧 ThumbHash 映射：`lib/photosStore.ts`。
- 抽取站点聚合数据与动态生成：`lib/siteData.ts`。
- 合并说说/照片墙的数据与页面结构，抽取 `PhotoUpload`、`WallPhotoImage`、`ActivityFeed` 组件。
- 删除不再使用的旧模块与文件：`LatestPostsCarousel`、`LatestComments`、`LyricBar`、`PhotoWallClient`、`app/photowall/*` 等。
- 路由整理：`/timeline` 永久重定向到 `/articles`，`/photowall` 永久重定向到 `/moments`。

## style

- 首页个人卡片、文章列表、说说模块和动态模块统一玻璃拟态卡片风格。
- 合并后的说说/照片卡片统一为朋友圈式时间流排版。
- 优化移动端菜单、照片上传、文章编辑表单及暗色模式视觉细节。

## chore

- 数据库：D1 中 `article_metadata` 自动迁移 `description` 字段；`wall_photos` 支持 `thumbhash` 与 `created_at` 元数据返回。
- 数据清理：将 D1 中旧显示名 Timyang 替换为 Kimoyc；重命名头像资源并更新引用。
- 清理测试留下的临时文件、未使用组件和旧路由文件。

## docs

- 新增本 `CHANGELOG.md`，按 feat / fix / refactor / style / chore / docs 分类记录近期改动。
