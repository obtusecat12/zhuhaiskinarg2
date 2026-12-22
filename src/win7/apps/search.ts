export type Engine = "baidu" | "google";
export const home = (e: Engine) => "https://www." + e + ".com/";
export function results(
  e: Engine,
  q: string,
  images = false,
  page = 1,
  doc = "",
) {
  const google = e === "google";
  return (
    home(e) +
    (google ? "search?q=" : "s?wd=") +
    encodeURIComponent(q) +
    (images ? "&tbm=isch" : "") +
    (page > 1 ? "&page=" + page : "") +
    (doc ? "&doc=" + doc : "")
  );
}
export function route(input: string, e: Engine) {
  const s = input.trim();
  if (/^[a-z][\w+.-]*:/i.test(s)) return s;
  return /^[^\s/]+\.[^\s]+/.test(s) || s.startsWith("/")
    ? "https://" + s
    : results(e, s);
}
// Only the bundled page renderers consume these values. No URL is ever fetched.
export function resolvePage(raw: string) {
  if (raw === "chrome://newtab") raw = home("google");
  if (raw === "about:tabs") raw = home("baidu");
  try {
    const u = new URL(route(raw, "google"));
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port)
      return;
    const h = u.hostname.replace(/^www\./, "");
    const engine: Engine =
      h === "baidu.com" || h === "image.baidu.com" ? "baidu" : "google";
    if (
      ![
        "google.com",
        "google.com.hk",
        "google.cn",
        "images.google.com",
        "baidu.com",
        "image.baidu.com",
      ].includes(h)
    )
      return;
    if (
      !["/", "/search", "/s", "/images", "/search/index", "/webhp"].includes(
        u.pathname,
      )
    )
      return;
    const p = u.searchParams;
    return {
      engine,
      q: (p.get("q") || p.get("wd") || p.get("word") || "").slice(0, 180),
      images:
        p.get("tbm") === "isch" ||
        u.pathname === "/images" ||
        h.startsWith("image"),
      page: Math.max(1, parseInt(p.get("page") || "1") || 1),
      doc: p.get("doc"),
    };
  } catch {
    return;
  }
}
export function pageTitle(raw: string) {
  if (raw === "chrome://newtab") return "新标签页";
  const site = resolveSite(raw);
  if (site) return site.title;
  const p = resolvePage(raw);
  if (!p) return "无法显示此网页";
  return p.q
    ? p.q + (p.engine === "google" ? " - Google 搜索" : "_百度搜索")
    : p.engine === "google"
      ? "Google"
      : "百度一下，你就知道";
}
export const pages = [
  [
    "高清桌面壁纸大全 1920×1080",
    "desk.zol.com.cn",
    "精选自然风光、电脑桌面、蓝天白云和绿色护眼壁纸。宽屏和普通屏幕分类浏览。",
    "9",
    "风景 wallpaper windows 7 win7",
  ],
  [
    "海边落日图片_风景摄影",
    "photo.poco.cn",
    "日落前十分钟，天边的云由淡黄转为橘红。用手机记录海边最后一道光。",
    "2",
    "风景 壁纸 海滩 海洋 sunset",
  ],
  [
    "Windows 7 主题和桌面背景",
    "windows.microsoft.com",
    "右键单击桌面，选择个性化，再单击桌面背景。选择图片后可以调整填充和居中方式。",
    "glass",
    "win7 壁纸 电脑 系统 aero",
  ],
  [
    "可爱小猫咪图片_猫吧",
    "tieba.baidu.com",
    "给家里的白猫换了一个蓝色小碗，吃着吃着居然打起瞌睡。",
    "1",
    "宠物 猫咪 表情 cat kitty",
  ],
  [
    "小狗图片_边境牧羊犬",
    "baike.baidu.com",
    "边境牧羊犬精力旺盛，对声音十分敏感。来看看黑白小狗刚到新家时的样子。",
    "6",
    "宠物 狗狗 萌 dog puppy",
  ],
  [
    "QQ表情包下载_小黄鸡系列",
    "www.qqtn.com",
    "聊天常用搞笑表情图片，右键另存为后可以收藏到 QQ 自定义表情。",
    "3",
    "可爱 萌 搞笑 头像 qq 斗图",
  ],
  [
    "西红柿鸡蛋面怎么做_家常做法",
    "www.xiachufang.com",
    "番茄去皮切块，鸡蛋打匀炒熟后盛出。小火熬出番茄汁，加开水煮面，出锅前倒回鸡蛋。",
    "5",
    "美食 番茄 食谱 晚饭",
  ],
  [
    "下雨天的公交车窗_手机随拍",
    "www.lofter.com",
    "傍晚坐在最后一排，隔着车窗拍了几张。外面雨越来越大，灯光慢慢变成一片。",
    "7",
    "天气 雨天 街拍 城市 摄影",
  ],
  [
    "篮球场上的黄昏_虎扑社区",
    "bbs.hupu.com",
    "每天投上五十个球，先练近距离的定点投篮，再逐步拉远。",
    "8",
    "篮球 体育 nba 运动",
  ],
  [
    "游戏鼠标评测_鼠标键盘频道",
    "mouse.zol.com.cn",
    "裂纹透光外壳搭配蓝紫色呼吸灯。侧键可绑定快捷操作，滚轮下方为 DPI 切换键。",
    "4",
    "电脑 网吧 游戏 机械键盘 硬件",
  ],
  [
    "腾讯QQ 8.8 正式版",
    "im.qq.com",
    "支持多端消息同步、文件传输、讨论组和群相册。可从开始菜单打开已安装的腾讯 QQ。",
    "/win7/qq/qqlogoclassic.png",
    "软件下载 聊天",
  ],
  [
    "WPS Office 2016 个人版",
    "www.wps.cn",
    "文字、表格、演示三合一。按 Ctrl+S 保存到文档目录，使用另存为可以保留原文件。",
    "/office/wps.png",
    "办公 软件 下载 Word Excel PPT 教程",
  ],
  [
    "WinRAR 简体中文版_压缩与解压",
    "www.winrar.com.cn",
    "打开 ZIP 或 RAR，选中所需文件后单击解压到。检查目标目录，点击确定。",
    "/winrar/rar.png",
    "软件 下载 电脑 解压缩",
  ],
  [
    "Windows 7 图标包_透明 Aero 风格",
    "bbs.pcbeta.com",
    "这套图标包含不同颜色的文件夹、光盘和计算机图标，适合玻璃主题。",
    "icons",
    "win7 图标 系统 美化 下载 电脑",
  ],
  [
    "风景图片_湖面与山",
    "www.nipic.com",
    "山间的湖面像一面镜子，高处还留着一点薄雾。",
    "lake",
    "风景 壁纸 自然 山水 高清 landscape",
  ],
  [
    "初冬的雪景壁纸",
    "www.tooopen.com",
    "初雪过后，出门看看安静下来的街道。冬天摄影可适当提高曝光补偿。",
    "snow",
    "风景 冬季 雪花 桌面 天气",
  ],
  [
    "夏日荷花特写_蜂鸟网",
    "bbs.fengniao.com",
    "清晨的光线更柔和，使用长焦镜头拍摄花瓣和荷叶上的水滴。",
    "lotus",
    "风景 花卉 摄影 自然 壁纸",
  ],
  [
    "绿色护眼桌面壁纸下载",
    "www.win4000.com",
    "小小的昆虫和叶片上的露珠。绿色背景，简洁清爽。",
    "bug",
    "风景 自然 昆虫 电脑 壁纸 高清",
  ],
  [
    "沿江风光_旅行相册",
    "you.ctrip.com",
    "沿江边的步道一直往前走，傍晚风很大，建议带一件外套。",
    "river",
    "风景 城市 旅游 壁纸 江河",
  ],
  [
    "2016 便携音乐播放器选购",
    "www.pconline.com.cn",
    "选购 MP3 时可以留意续航、存储容量与实体按键，试听几首常听的歌曲。",
    "mp3",
    "音乐 歌曲 硬件 数码 耳机",
  ],
  [
    "U盘在电脑上不显示怎么办",
    "jingyan.baidu.com",
    "按 Win+R 输入 diskmgmt.msc，检查磁盘管理中可移动设备的状态和盘符。",
    "usb",
    "win7 windows 7 电脑 教程",
  ],
  [
    "中国天气网_天气预报",
    "www.weather.com.cn",
    "12 月天气提示，北方多地气温下降，江南部分地区有小雨。出行注意添衣。",
    "/web2016/138.jpg",
    "天气 降雨 预报 城市",
  ],
  [
    "中华田园猫_宠物之家",
    "pet.pclady.com.cn",
    "猫咪一天的大部分时间都在休息，喜欢晒太阳和钻纸箱。",
    "/web2016/68.jpg",
    "猫咪 小猫 萌宠 cat",
  ],
  [
    "360 安全卫士 11",
    "www.360.cn",
    "电脑体检、垃圾清理、优化加速。双击桌面加速球可进行快速加速。",
    "/guard/guard.png",
    "电脑 系统安全 软件 下载",
  ],
  [
    "Windows 7 系统版本怎么看",
    "jingyan.baidu.com",
    "打开开始菜单，选择运行，输入 winver 并按回车。窗口显示系统版本及 Service Pack 信息。",
    "winver.png",
    "系统 电脑 win7 截图 教程",
  ],
  [
    "任务管理器快捷键_电脑技巧",
    "www.pconline.com.cn",
    "在任务栏空白处单击右键，选择启动任务管理器。可切换到性能选项卡查看内存。",
    "taskmgr.png",
    "电脑 windows 7 win7 系统 截图",
  ],
  [
    "纸牌游戏攻略_百度经验",
    "jingyan.baidu.com",
    "先翻开被压住的牌，再考虑将牌移到回收区。空列只能放 K 或以 K 开头的一组牌。",
    "patience",
    "游戏 Windows 7 win7 截图",
  ],
  [
    "晚餐吃什么_家常菜谱",
    "www.meishichina.com",
    "晚饭做了几个家常小菜，配上热米饭正好。",
    "supper",
    "美食 晚饭 菜谱 食物",
  ],
  [
    "hao123_上网从这里开始",
    "www.hao123.com",
    "常用网址、生活服务、软件下载、新闻与图片分类导航。",
    "/win7/original/ie.png",
    "导航 网址 首页 好123",
  ],
  [
    "腾讯新闻_今日要闻",
    "news.qq.com",
    "图片新闻、数码科技、生活频道与体坛快讯。",
    "dusk",
    "2016 新闻 腾讯网 今日热点",
  ],
  [
    "冬日里的最后一班车，记录窗外的城市灯光",
    "news.qq.com",
    "几位摄影爱好者搭上傍晚的公交车，拍下街头熟悉又陌生的一面。",
    "rain",
    "2016 新闻 公交 生活 摄影 雨天",
  ],
  [
    "老街屋檐下的秋天",
    "photo.poco.cn",
    "小路藏在两棵树之间。绕过围墙，屋檐下是安静的小巷。",
    "eaves",
    "老街 建筑 旅行 摄影 风景",
  ],
  [
    "街头小店与旧楼梯_城市漫步",
    "www.lofter.com",
    "天刚亮，早点铺摆出桌子。走过楼下那段熟悉的台阶，回头拍一张。",
    "stairs",
    "摄影 老街 城市",
  ],
  [
    "橘猫趴在窗边看鸟，一坐就是一下午",
    "tieba.baidu.com",
    "每天一到三点准时上岗，比闹钟都准。",
    "cat",
    "猫 宠物 萌 猫吧",
  ],
  [
    "练球日记：冬天也要坚持投篮吗",
    "bbs.hupu.com",
    "天黑得早了，最近都在练半场，大家平时用什么球？",
    "/web2016/10.jpg",
    "体育 篮球 运动",
  ],
  [
    "图解 Windows 7 计算器的科学型模式",
    "jingyan.baidu.com",
    "在查看菜单选择科学型，使用角度模式计算三角函数。",
    "calc.png",
    "电脑 win7 教程 系统",
  ],
].map(([title, domain, body, img, tags], i) => ({
  title,
  domain,
  body,
  id: String(i + 1),
  tags,
  src: img.startsWith("/")
    ? img
    : /^\d$/.test(img)
      ? "/edition/" + img + ".jpg"
      : "/keepsakes/" + img + (img.includes(".") ? "" : ".jpg"),
}));
export function rank(q: string) {
  const query = q
    .trim()
    .toLowerCase()
    .replace(/图片|大全|高清|照片|壁纸下载/g, (m) =>
      m === "壁纸下载" ? "壁纸" : "",
    )
    .trim();
  const words = query.match(/[a-z0-9]+|[\u3400-\u9fff]+/g) ?? [];
  const terms = words.flatMap((w) =>
    w.length > 2 && /^[\u3400-\u9fff]/.test(w)
      ? [w, ...Array.from(w.slice(1), (_, i) => w.slice(i, i + 2))]
      : [w],
  );
  return pages
    .map((page) => {
      const title = page.title.toLowerCase(),
        all = (
          title +
          " " +
          page.tags +
          " " +
          page.body +
          " " +
          page.domain
        ).toLowerCase();
      const score = !query
        ? 1
        : terms.reduce(
            (n, t) => n + (title.includes(t) ? 5 : all.includes(t) ? 2 : 0),
            0,
          );
      return { page, score };
    })
    .filter((x) => x.score)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.page);
}

export type Page = (typeof pages)[number];
const paths: Record<string, string> = {
  "4": "/p/4872160381",
  "34": "/p/4872268402",
  "7": "/recipe/101820461/",
  "22": "/weather/101010100.shtml",
  "31": "/a/20161222/013427.htm",
  "9": "/18023127.html",
  "35": "/18023509.html",
};
export function address(item: Page) {
  const first = pages.find((p) => p.domain === item.domain);
  return (
    "http://" +
    item.domain +
    (paths[item.id] || (first === item ? "/" : "/2016/12/" + item.id + ".html"))
  );
}
// Only exact local destinations can render. Links never become browser requests.
export function resolveSite(input: string) {
  try {
    const u = new URL(route(input, "baidu"));
    if (
      !["http:", "https:"].includes(u.protocol) ||
      u.port ||
      u.username ||
      u.password ||
      u.search ||
      u.hash
    )
      return;
    return pages.find((p) => {
      const host = p.domain.replace(/^www\./, "");
      if (u.hostname !== host && u.hostname !== "www." + host) return false;
      return u.pathname === "/" || u.pathname === new URL(address(p)).pathname;
    });
  } catch {
    return;
  }
}
export const byId = (id: number) => pages[id - 1];
export const siteUrl = (id: number) => address(byId(id));
