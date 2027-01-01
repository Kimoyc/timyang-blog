// siteConfig.ts - 你的全站“控制中心”

export const siteConfig = {
  // 1. 网站标题与博主信息
  url: "https://timyang.top",
  title: "Kimoyc的博客",
  faviconUrl: "/kimoyc-avatar.jpg",
  authorName: "Kimoyc",
  bio: "欢迎来到 Kimoyc 的博客，这里记录我的学习、生活与想法。",

  navTitle: "Kimoyc",

  // 👇 【新增】导航栏中间的那个后缀/分隔符（默认是 の）
  navSuffix: "的",

  navAfter: "博客",

  // 2. 头像设置 (支持网络链接，或将图片放入 public 文件夹后使用 "/me.jpg")
  avatarUrl: "/kimoyc-avatar.jpg",

  // 3. 网站背景设置 (二选一)
  // 如果想用纯图片背景，请在下面 bgImage 写路径，并将 useGradient 设为 false
  useGradient: false,
  themeColors: ["#a18cd1", "#fbc2eb", "#a1c4fd", "#c2e9fb"], // 呼吸流动的颜色组合
// 修改这里：变成图片数组
  bgImages: ["/images/wallpaper-4.jpg"],

  // 🌟 壁纸分组系统：前台轮播「激活分组」内的图片（保持 JSON 格式，便于后台解析）
  bgGroups: [{"id": "default", "name": "默认", "images": ["/images/wallpaper-4.jpg"]}],
  activeBgGroup: "default",

  // 4. 文章默认封面图 (当 Markdown 没写 cover 时显示)
  defaultPostCover: "/images/cover-default.jpg",

  // 5. 首页照片墙预览图
  photoWallImage: "/images/wallpaper-1.jpg",
  cloudMusicIds: [],
  neteasePlaylist: {
    id: "597533667",
    title: "Kimoyc_喜欢的音乐",
    autoPlay: false,
  },
  localMusic: [
    {
      id: "amalee-connect",
      title: 'Connect (From "Madoka Magica")',
      artist: "AmaLee",
      cover: "/music/amalee-connect.jpg",
      src: "/api/audio?file=amalee-connect.mp3",
      lrcUrl: "/music/amalee-connect.lrc",
    },
  ],
  social: {
    github: "",
    gitee: "",
    google: "",
    email: "tytimyang26@gmail.com",
    qq: "372822490",
    wechat: "Yangct200702",
  },
  counts: {
    photos: 0, // 照片墙数量可以手动写死或动态计算
  },
  // 👇 【新增】：全局背景弹幕配置
  danmakuList: ["欢迎来到 Kimoyc 的博客", "今天也要开心呀", "随便逛逛吧", "记得常来玩~"],
  buildDate: "2027-01-01T00:00:00+08:00", // 建站日期（系统稳定运行起始时间）
  footerBadges: [{"name": "Next.js 15", "color": "text-sky-500", "svg": "<path d=\"M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z\"/>"}, {"name": "React 19", "color": "text-cyan-400", "svg": "<path d=\"M12 22.6l-9.8-5.6V5.6L12 0l9.8 5.6v11.4l-9.8 5.6zm-8.2-6.5l8.2 4.7 8.2-4.7V7.5L12 2.8 3.8 7.5v8.6z\"/>"}, {"name": "Tailwind 4", "color": "text-teal-400", "svg": "<path d=\"M12.001,4.8c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624C13.666,10.618,15.027,12,18.001,12 c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624C16.337,6.182,14.976,4.8,12.001,4.8z M6.001,12c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624c1.177,1.194,2.538,2.576,5.512,2.576 c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624C10.337,13.382,8.976,12,6.001,12z\"/>"}],
  icpConfig: null as { link: string; name: string } | null,
  geminiConfig: {
    modelId: "gemini-2.5-flash-lite",
    systemPrompt: "你是一个友好、简洁的网站助手，回答清晰自然，每次回复尽量简短。",
    maxOutputTokens: 150,
    temperature: 0.85,
  },
  friendLinkApplyFormat: "名称：Kimoyc的博客\n简介：欢迎来到 Kimoyc 的博客\n链接：https://timyang.top\n头像：https://timyang.top/kimoyc-avatar.jpg",
  enableLevelSystem: true,
};
