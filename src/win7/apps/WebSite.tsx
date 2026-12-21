import React, { useEffect, useState } from "react";
import { Page, byId, siteUrl, results, home, Engine } from "./search";
import { useOS } from "../OSContext";
import "./websites.css";
const channels: [string, number[]][] = [
  ["新闻", [30, 31, 22, 19, 8, 33]],
  ["图片", [1, 2, 15, 16, 17, 18]],
  ["社区", [4, 9, 14, 34, 35, 8]],
  ["电脑", [3, 21, 25, 26, 27, 36]],
  ["软件", [11, 12, 13, 24, 6, 14]],
  ["生活", [7, 28, 5, 23, 19, 22]],
  ["数码", [10, 20, 21, 3, 26, 12]],
];
const shortcuts: [string, number][] = [
  ["腾讯新闻", 30],
  ["百度贴吧", 4],
  ["中国天气网", 22],
  ["虎扑体育", 9],
  ["中关村在线", 1],
  ["太平洋电脑网", 20],
  ["百度百科", 5],
  ["下厨房", 7],
  ["携程旅行", 19],
  ["美食天下", 28],
  ["蜂鸟网", 17],
  ["百度经验", 21],
  ["腾讯 QQ", 11],
  ["WPS 办公", 12],
  ["360 安全卫士", 24],
  ["WinRAR", 13],
  ["远景论坛", 14],
  ["桌面壁纸", 18],
];
const names = [
  "中关村在线",
  "POCO 摄影",
  "Windows",
  "百度贴吧",
  "百度百科",
  "腾牛网",
  "下厨房",
  "LOFTER",
  "虎扑社区",
  "中关村在线",
  "腾讯 QQ",
  "WPS Office",
  "WinRAR",
  "远景论坛",
  "昵图网",
  "素材公社",
  "蜂鸟网",
  "美桌",
  "携程攻略",
  "太平洋电脑网",
  "百度经验",
  "中国天气网",
  "太平洋宠物",
  "360 安全中心",
  "百度经验",
  "太平洋电脑网",
  "百度经验",
  "美食天下",
  "hao123",
  "腾讯新闻",
  "腾讯新闻",
  "POCO 摄影",
  "LOFTER",
  "百度贴吧",
  "虎扑社区",
  "百度经验",
];
const gallery = [1, 15, 2, 16, 17, 18, 19, 32, 8, 33];
const weather = [
  ["北京", 4, -5],
  ["上海", 12, 5],
  ["广州", 21, 14],
  ["成都", 11, 4],
  ["武汉", 10, 1],
  ["哈尔滨", -9, -19],
] as const;
const columns: Record<number, string[]> = {
  3: [
    "在桌面的空白处单击鼠标右键，选择“个性化”。窗口下方的“桌面背景”列出了当前主题使用的照片。",
    "如果照片两旁出现黑边，可以试一下“填充”。选“适应”则能保留照片的完整构图。选好以后别忘了保存更改。",
  ],
  5: [
    "边境牧羊犬的毛色并不只有黑白两种。耳朵可能直立，也可能呈半立的状态，跑动时尾巴自然下垂。",
    "比起单纯地重复抛球，寻找玩具、辨认口令这样的小游戏也能让小狗集中注意力。",
  ],
  10: [
    "包装里只有鼠标和一张折叠说明书。滚轮靠后的位置有一枚档位键，按一下就能改变指针速度。",
    "用了一个星期，最喜欢的反倒是拇指旁边两颗侧键。翻论坛的时候不必再把鼠标挪到左上角点后退。",
  ],
  20: [
    "出门走路时，实体按键用起来方便，放在外套口袋里也能切歌。买之前可以先听一段熟悉的音乐，看看底噪是否明显。",
    "随身携带的播放器尽量选通用接口。拷贝专辑时给文件名加上两位数曲序，就不容易出现第二首排到第十首之后的情况。",
  ],
  21: [
    "先在“计算机”里看看有没有新增的可移动磁盘。也可以换一个 USB 接口，再次插入。",
    "打开磁盘管理，观察卷列表。已经存在的卷如果没有盘符，右键选择“更改驱动器号和路径”。不要对存有文件的 U 盘执行格式化。",
  ],
  23: [
    "纸箱的边缘刚好可以搭下巴。下午太阳照进客厅的时候，猫咪总爱找个小角落打盹。",
    "在窗边放一块旧垫子，隔着玻璃也能看见路过的小鸟。一到饭点，小家伙会准时回到厨房。",
  ],
  25: [
    "按下 Win 和 R 键，在运行框中输入 winver，单击确定。",
    "在关于 Windows 窗口第二行查看内部版本号。在系统属性中还可以查看处理器、内存及系统类型。",
  ],
  26: [
    "按 Ctrl+Shift+Esc 可以直接打开任务管理器。切换至“进程”，单击内存列标题，按占用量重新排列。",
    "“性能”页可以查看最近一段时间的 CPU 使用记录。双击图表附近的空白处可以切换简化视图。",
  ],
  27: [
    "优先移动能翻开暗牌的牌组。如果两个花色相同点数的牌都能移动，先考虑下面压着更多暗牌的那一列。",
    "空位只留给 K。把所有小牌都移到上面的四个位置之前，看清它们是否还能用来周转。",
  ],
  31: [
    "下午五点多，天刚擦黑。车门一开，雨水顺着乘客的伞尖滴下来。坐在后排靠窗的位置，镜头对准玻璃上的水珠，远处的车灯就散成大小不一的光斑。",
    "这组照片没有专门挑选取景地点。路口的小店、每天经过的站台，甚至被车窗挡住一半的招牌，都成了照片里的主角。",
    "翻看同一条街晴天的照片，才发现街角那间修车铺已经换成了便利店。",
  ],
};
function read(key: string, fallback: string[] = []): string[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "null");
    return Array.isArray(data)
      ? data.filter((x) => typeof x === "string")
      : fallback;
  } catch {
    return fallback;
  }
}
export function WebSite({
  page,
  go,
  download,
  engine,
}: {
  key?: string;
  page: Page;
  go: (url: string) => void;
  download: (page: Page) => void;
  engine: Engine;
}) {
  const { openApp, openVfsNode, vfs, notify } = useOS();
  const id = Number(page.id),
    brand = names[id - 1],
    key = "desktop2016.web." + id;
  const [query, set] = useState(""),
    [city, locate] = useState(0),
    [slide, next] = useState(0),
    [message, type] = useState("");
  const [replies, post] = useState(() => read(key)),
    [favorites, fav] = useState(() => read("desktop2016.web.saved"));
  const [showFav, show] = useState(false),
    [zoom, view] = useState(false),
    [portion, serve] = useState(2);
  const [provider, switchTo] = useState(engine);
  const saved = favorites.includes(page.id);
  const visit = (n: number) => go(siteUrl(n));
  const link = (n: number, title?: string) => (
    <a key={n} title={byId(n).title} onClick={() => visit(n)}>
      {title || byId(n).title}
    </a>
  );
  function persist(k: string, list: string[]) {
    try {
      localStorage.setItem(k, JSON.stringify(list));
    } catch {
      notify("网页", "本机存储空间不足，未保存更改。");
    }
  }
  function save() {
    const list = saved
      ? favorites.filter((x) => x !== page.id)
      : [page.id, ...favorites];
    fav(list);
    persist("desktop2016.web.saved", list);
  }
  const bookmark = (
    <button className="w-save" onClick={save}>
      {saved ? "★ 已收藏" : "☆ 收藏"}
    </button>
  );
  const bar = (
    <div className="w-top">
      <div>
        <a onClick={() => visit(29)}>hao123 首页</a>
        <a onClick={() => go(home("baidu"))}>百度</a>
        <a onClick={() => go(home("google"))}>Google</a>
        <a onClick={() => visit(30)}>新闻</a>
      </div>
      <div>
        <a onClick={() => show(!showFav)}>我的收藏 ({favorites.length})</a>
        <a
          onClick={() =>
            openApp("explorer", { folderId: "folder_downloads", title: "下载" })
          }
        >
          下载目录
        </a>
      </div>
    </div>
  );
  const form = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (query.trim()) go(results(provider, query.trim()));
      }}
    >
      {id === 29 && (
        <button
          type="button"
          className="w-engine"
          title="切换搜索引擎"
          onClick={() => switchTo(provider === "google" ? "baidu" : "google")}
        >
          <img src={"/edition/" + provider + ".png"} />▾
        </button>
      )}
      <input
        aria-label="网页搜索"
        value={query}
        onChange={(e) => set(e.target.value)}
        placeholder={id === 29 ? "" : "搜索关键词"}
      />
      <button>
        {id !== 29
          ? "搜 索"
          : provider === "google"
            ? "Google 搜索"
            : "百度一下"}
      </button>
    </form>
  );
  const sections: [string, number][] =
    id === 22
      ? [
          ["首页", 22],
          ["天气预报", 22],
          ["天气资讯", 31],
          ["气象图片", 16],
          ["旅游天气", 19],
          ["生活服务", 29],
        ]
      : [4, 34].includes(id)
        ? [
            ["看贴", 4],
            ["精品", 34],
            ["图片", 23],
            ["萌宠", 5],
            ["返回首页", 29],
          ]
        : [7, 28].includes(id)
          ? [
              ["首页", 7],
              ["菜谱分类", 28],
              ["家常面食", 7],
              ["晚餐", 28],
              ["厨房故事", 33],
            ]
          : [11, 12, 13, 24].includes(id)
            ? [
                ["腾讯 QQ", 11],
                ["WPS Office", 12],
                ["WinRAR", 13],
                ["360 安全卫士", 24],
                ["系统技巧", 25],
              ]
            : gallery.includes(id)
              ? [
                  ["壁纸首页", 1],
                  ["自然风光", 15],
                  ["清新", 18],
                  ["花卉", 17],
                  ["城市", 33],
                  ["摄影", 2],
                  ["图标", 14],
                ]
              : [30, 31].includes(id)
                ? [
                    ["首页", 30],
                    ["社会", 31],
                    ["体育", 9],
                    ["数码", 20],
                    ["科技", 10],
                    ["图片", 32],
                    ["天气", 22],
                  ]
                : [
                    ...channels.map(([name, ids]): [string, number] => [
                      name,
                      ids[0],
                    ]),
                    ["网址大全", 29],
                  ];
  const nav = (
    <nav>
      {sections.map(([name, n]) => (
        <a key={name} onClick={() => visit(n)}>
          {name}
        </a>
      ))}
    </nav>
  );
  const mast = (
    <>
      <header>
        <strong
          onClick={() =>
            visit(id === 31 ? 30 : id === 34 ? 4 : id === 35 ? 9 : 29)
          }
        >
          {brand}
        </strong>
        <span>
          {[4, 34].includes(id) ? "猫吧" : id === 1 ? "桌面壁纸" : ""}
        </span>
        {form}
      </header>
      {nav}
    </>
  );
  const grid = (ids: number[]) => (
    <div className="w-grid">
      {ids.map((i) => (
        <a key={i} onClick={() => visit(i)}>
          <img src={i === 11 ? "/win7/icons/qq.png" : byId(i).src} />
          <span>{byId(i).title.split("_")[0]}</span>
        </a>
      ))}
    </div>
  );
  const carousel = [31, 2, 17, 32];
  useEffect(() => {
    if (id !== 29 && id !== 30) return;
    const timer = setInterval(() => next((n) => (n + 1) % 4), 4800);
    return () => clearInterval(timer);
  }, [id]);
  const cover = byId(carousel[slide]);
  const slider = (
    <div className="w-slider">
      <img src={cover.src} onClick={() => visit(Number(cover.id))} />
      <div>{link(Number(cover.id), cover.title.split("_")[0])}</div>
      {carousel.map((n, i) => (
        <button
          key={n}
          className={slide === i ? "on" : ""}
          onClick={() => next(i)}
        >
          {i + 1}
        </button>
      ))}
    </div>
  );
  const headline = (ids: number[]) => (
    <div className="w-headlines">{ids.map((n) => link(n))}</div>
  );
  const portal = id === 29,
    news = id === 30,
    forum = [4, 9, 14, 34, 35].includes(id),
    food = [7, 28].includes(id),
    soft = [11, 12, 13, 24].includes(id);
  const [place, high, low] = weather[city];
  const photo = (
    <img
      className="w-photo"
      src={page.src}
      alt={page.title}
      onClick={() => view(true)}
    />
  );
  const comments =
    id === 4
      ? [
          "我家那只喝水也要搭着下巴，太懒了吧哈哈",
          "楼主再来两张，没看够！",
          "右边那只耳朵好可爱，已经存了。",
        ]
      : id === 34
        ? ["这小爪子收得真整齐。", "我家也有个一模一样的窗台管理员。"]
        : id === 14
          ? ["解压以后有好多尺寸，感谢分享！", "收藏了，回去试试效果。"]
          : ["我们这边球场六点就开灯了。", "周末约一场？"];
  const entry = (
    <section className="w-entry">
      <h3>发表回复</h3>
      <textarea
        placeholder="我也说一句…"
        maxLength={500}
        value={message}
        onChange={(e) => type(e.target.value)}
      />
      <button
        disabled={!message.trim()}
        onClick={() => {
          const list = [...replies, message.trim()].slice(-100);
          post(list);
          persist(key, list);
          type("");
        }}
      >
        发 表
      </button>
    </section>
  );
  const thread = (
    <>
      {[4, 34].includes(id) && (
        <div className="w-banner">
          <img src="/edition/1.jpg" />
          <div>
            <b>猫吧</b>　关注　<em>562,139</em>　贴子　<em>8,503,781</em>
            <br />
            爱猫的人，在这里分享每天的小事。
          </div>
          <button onClick={save}>{saved ? "已关注" : "+ 关注"}</button>
        </div>
      )}
      <div className="w-thread">
        <h2>
          {id === 4 ? "【晒猫】原来吃着吃着真的能睡着……" : page.title}{" "}
          {bookmark}
        </h2>
        {[page.body, ...comments, ...replies].map((line, i) => (
          <div key={i} className="w-floor">
            <aside>
              <img
                src={
                  "/edition/" +
                  (i > comments.length ? 3 : [2, 6, 8, 4][i]) +
                  ".jpg"
                }
              />
              {i > comments.length
                ? "随便看看"
                : ["一只纸飞机", "夜猫子丶", "木吉他", "路过看看"][i]}
              <small>{i === 0 ? "楼主" : "吧友"}</small>
            </aside>
            <div>
              {line}
              {!i && photo}
              {!i && id === 14 && (
                <button
                  onClick={() => {
                    const archive = vfs.find(
                      (f) =>
                        f.mediaUrl === "/keepsakes/aero.zip" && !f.deletedAt,
                    );
                    if (archive) openVfsNode(archive);
                    else notify("附件", "下载文件夹中的压缩包已被移除。");
                  }}
                >
                  附件　Aero透明图标32枚.zip
                </button>
              )}
              <footer>
                {i + 1}楼　2016-12-{i > comments.length ? "22" : "12"}　
                <a onClick={() => type("回复 " + (i + 1) + "楼：")}>回复</a>
              </footer>
            </div>
          </div>
        ))}
      </div>
      {entry}
    </>
  );
  const app = () => {
    if (id === 11) {
      if ((window as any).openQQApplet) (window as any).openQQApplet();
      else notify("QQ", "当前未安装腾讯 QQ。");
    } else openApp(id === 12 ? "wps" : id === 13 ? "winrar" : "guard");
  };
  const related = food
    ? [28, 7, 19, 22]
    : gallery.includes(id)
      ? gallery
      : [21, 25, 36, 26, 1, 14];
  const side = (
    <aside className="w-side">
      <h3>
        {food ? "大家还在做" : gallery.includes(id) ? "热门图片" : "推荐阅读"}
      </h3>
      {related
        .filter((n) => n !== id)
        .slice(0, 5)
        .map((i) => (
          <a key={i} onClick={() => visit(i)}>
            <img src={byId(i).src} />
            {byId(i).title.split("_")[0]}
          </a>
        ))}
    </aside>
  );
  const ingredients =
    id === 7
      ? [
          ["番茄", 1, "个"],
          ["鸡蛋", 1, "个"],
          ["面条", 100, "克"],
          ["葱花", 1, "小勺"],
        ]
      : [
          ["米饭", 1, "碗"],
          ["青菜", 100, "克"],
          ["鸡蛋", 1, "个"],
        ];
  return (
    <div
      className={
        "web16 " +
        (portal
          ? "hao"
          : news || id === 31
            ? "tnews"
            : food
              ? "kitchen"
              : forum
                ? "tie"
                : id === 22
                  ? "weather"
                  : soft
                    ? "software"
                    : "magazine")
      }
      data-site={id}
    >
      <div className="w-wrap">
        {bar}
        {showFav && (
          <section className="w-saved">
            <h3>我的收藏</h3>
            {favorites.length
              ? favorites
                  .map(Number)
                  .filter((n) => byId(n))
                  .map((n) => link(n))
              : "还没有收藏的网页"}
          </section>
        )}
        {portal ? (
          <>
            <header>
              <strong>
                hao<span>123</span>
                <small>上网从这里开始</small>
              </strong>
              <a onClick={() => visit(22)}>北京　多云　-5 ~ 4℃</a>
              <span>12月22日　星期四</span>
            </header>
            {form}
            <p className="w-trend">
              热搜　
              {[
                ["桌面壁纸", 1],
                ["家常菜谱", 7],
                ["天气预报", 22],
                ["数码评测", 10],
                ["QQ 表情", 6],
              ].map(([s, i]) => link(+i, String(s)))}
            </p>
            {nav}
            <div className="w-icons">
              {shortcuts.map(([name, i]) => (
                <a key={i} onClick={() => visit(i)}>
                  <img src={i === 11 ? "/win7/icons/qq.png" : byId(i).src} />
                  {name}
                </a>
              ))}
            </div>
            <div className="w-columns">
              {slider}
              <section className="w-dir">
                {channels.map(([title, ids]) => (
                  <div key={title}>
                    <b>{title}</b>
                    {ids
                      .slice(0, 4)
                      .map((n) =>
                        link(n, byId(n).title.split("_")[0].slice(0, 7)),
                      )}
                  </div>
                ))}
              </section>
            </div>
          </>
        ) : (
          <>
            {mast}
            {news ? (
              <>
                <h1 className="w-lead">{link(31)}</h1>
                <div className="w-columns">
                  {slider}
                  {headline([10, 19, 21, 22, 27, 35, 8])}
                </div>
                <h3>图片频道　/　视觉故事</h3>
                {grid([15, 16, 2, 32])}
              </>
            ) : id === 22 ? (
              <>
                <div className="w-cities">
                  {weather.map(([name], i) => (
                    <button
                      key={i}
                      onClick={() => locate(i)}
                      className={city === i ? "on" : ""}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <h2>
                  {place}天气预报　<small>2016-12-22 18:00 发布</small>
                </h2>
                <div className="w-week">
                  {["多云", "晴", "晴", "阴", "小雨", "多云", "晴"].map(
                    (s, i) => (
                      <div key={i}>
                        <b>
                          {22 + i}日 (
                          {
                            [
                              "今天",
                              "明天",
                              "周六",
                              "周日",
                              "周一",
                              "周二",
                              "周三",
                            ][i]
                          }
                          )
                        </b>
                        <img
                          src={
                            "/win7/gadgets/weather/" +
                            [30, 32, 32, 7, 12, 30, 32][i] +
                            ".png"
                          }
                        />
                        {s}
                        <strong>
                          {high + [0, 2, 1, -1, -2, 0, 1][i]}° / {low + (i % 3)}
                          °
                        </strong>
                        北风　{2 + (i % 2)}级
                      </div>
                    ),
                  )}
                </div>
                <h3>冬日出行　/　城市随拍</h3>
                {grid([8, 16, 19, 31])}
              </>
            ) : forum ? (
              thread
            ) : soft ? (
              <>
                <section className="w-soft">
                  <img src={page.src} />
                  <div>
                    <h1>{page.title}</h1>
                    <p>{page.body}</p>
                    <button onClick={app}>打开已安装的程序</button>
                  </div>
                </section>
                <h3>常用软件</h3>
                {grid([11, 12, 13, 24])}
              </>
            ) : (
              <div className="w-story">
                <article>
                  <h1>{page.title.split("_")[0]}</h1>
                  <div className="w-meta">
                    {bookmark}
                    {brand}　2016-12-{String(1 + (id % 12)).padStart(2, "0")}
                    　10:25
                  </div>
                  {id === 31 && <p>{page.body}</p>}
                  {gallery.includes(id) ? (
                    <>
                      <div className="w-deck">
                        {photo}
                        <button
                          title="上一张"
                          onClick={() =>
                            visit(
                              gallery[
                                (gallery.indexOf(id) + gallery.length - 1) %
                                  gallery.length
                              ],
                            )
                          }
                        >
                          ‹
                        </button>
                        <button
                          title="下一张"
                          onClick={() =>
                            visit(
                              gallery[
                                (gallery.indexOf(id) + 1) % gallery.length
                              ],
                            )
                          }
                        >
                          ›
                        </button>
                      </div>
                      <div className="w-strip">
                        {gallery.map((n) => (
                          <img
                            key={n}
                            onClick={() => visit(n)}
                            src={byId(n).src}
                            title={byId(n).title}
                            className={id === n ? "active" : ""}
                          />
                        ))}
                      </div>
                    </>
                  ) : (
                    photo
                  )}
                  {food ? (
                    <>
                      <p>{page.body}</p>
                      <h3>
                        用料　
                        <button onClick={() => serve(Math.max(1, portion - 1))}>
                          −
                        </button>
                        　{portion} 人份　
                        <button onClick={() => serve(portion + 1)}>+</button>
                      </h3>
                      {ingredients.map(([name, n, unit]) => (
                        <div key={name} className="w-ingredient">
                          {name}
                          <span>
                            {Number(n) * portion}
                            {unit}
                          </span>
                        </div>
                      ))}
                      <h3>做法</h3>
                      {(id === 7
                        ? [
                            "番茄洗净切小块，鸡蛋加少许盐打散。",
                            "锅烧热倒油，鸡蛋炒至刚凝固就盛出来。",
                            "炒软番茄，加入清水。水开后放入面条，快煮好时倒回鸡蛋，撒上葱花。",
                          ]
                        : [
                            "青菜洗净沥水，切成小段。",
                            "热锅煎蛋，盛出后用余油快速翻炒青菜。",
                            "装盘，配上热米饭。",
                          ]
                      ).map((s, i) => (
                        <p key={i}>
                          {i + 1}.　{s}
                        </p>
                      ))}
                    </>
                  ) : (
                    <>
                      <p>{id !== 31 && page.body}</p>
                      {columns[id]?.map((s) => (
                        <p key={s}>{s}</p>
                      ))}
                      <div className="w-pager">
                        <button onClick={() => download(page)}>
                          保存图片到下载
                        </button>
                        <a onClick={() => view(true)}>查看原图</a>
                        {gallery.includes(id) &&
                          link(
                            gallery[(gallery.indexOf(id) + 1) % gallery.length],
                            "下一张 ›",
                          )}
                      </div>
                    </>
                  )}
                  {replies.map((line, i) => (
                    <p key={i}>随便看看　{line}</p>
                  ))}
                  {entry}
                </article>
                {side}
              </div>
            )}
          </>
        )}
        <div className="w-foot">
          返回　{link(29, "网址导航")}　|　{link(30, "新闻首页")}　|　
          <a onClick={() => go(home(engine))}>搜索首页</a>　　　 © 2016　{brand}
        </div>
      </div>
      {zoom && (
        <div className="w-zoom" onClick={() => view(false)}>
          <img src={page.src} />
          <button onClick={() => download(page)}>保存到下载</button>单击图片返回
        </div>
      )}
    </div>
  );
}
