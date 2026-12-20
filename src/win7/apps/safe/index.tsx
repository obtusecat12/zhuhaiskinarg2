import { sprites } from "./sprites";
import React, { useEffect, useRef, useState } from "react";
import { Win7Window } from "../../Win7Window";
import { useOS } from "../../OSContext";
import { WinWindow } from "../../types";
import { win7Sound } from "../../sounds";
import "./guard.css";
const logo = "/guard/guard.png";
function memory() {
  const m = (
    performance as Performance & {
      memory?: { usedJSHeapSize: number; totalJSHeapSize: number };
    }
  ).memory;
  if (!m?.totalJSHeapSize)
    return { pct: "--", text: "此浏览器未提供 JS 堆数据" };
  const mb = (bytes: number) => (bytes / 1048576).toFixed(1);
  return {
    pct: Math.round((m.usedJSHeapSize / m.totalJSHeapSize) * 100),
    text:
      "浏览器 JS 堆已用 " +
      mb(m.usedJSHeapSize) +
      " / 已分配 " +
      mb(m.totalJSHeapSize) +
      " MB",
  };
}
function useMemory() {
  const [data, read] = useState(memory);
  useEffect(() => {
    const timer = setInterval(() => read(memory()), 1500);
    return () => clearInterval(timer);
  }, []);
  return data;
}
function clean() {
  const n = performance.getEntriesByType("resource").length;
  performance.clearResourceTimings();
  return (
    "已清除 " +
    n +
    " 条资源计时记录，释放 " +
    win7Sound.freeIdlePlayers() +
    " 个闲置音频播放器。"
  );
}
const tabs = [
  "电脑体检",
  "木马查杀",
  "电脑清理",
  "系统修复",
  "优化加速",
  "功能大全",
  "软件管家",
  "游戏管家",
];
export function GuardBall() {
  const { openApp, openContextMenu, powerMode, notify, windows } = useOS();
  const mem = useMemory();
  const [rate, setRate] = useState("0");
  useEffect(() => {
    let last = performance.now();
    const tick = setInterval(() => {
      const now = performance.now();
      const bytes = performance.getEntriesByType("resource").reduce((n, r) => {
        const res = r as PerformanceResourceTiming;
        return n + (res.responseEnd > last ? res.transferSize : 0);
      }, 0);
      setRate(String(Math.round((bytes * 1000) / 1024 / (now - last))));
      last = now;
    }, 1500);
    return () => clearInterval(tick);
  }, []);
  const [visible, show] = useState(true),
    [expanded, expand] = useState(false),
    [flying, fly] = useState(false);
  const [pos, move] = useState({ x: innerWidth - 129, y: innerHeight - 207 });
  const drag = useRef<number[] | null>(null),
    timer = useRef<number>(0);
  const place = (x: number, y: number) =>
    move({
      x: Math.max(0, Math.min(innerWidth - 108, x)),
      y: Math.max(0, Math.min(innerHeight - 97, y)),
    });
  const boost = () => {
    if (timer.current) return;
    const info = clean();
    fly(true);
    expand(false);
    timer.current = window.setTimeout(() => {
      notify("360加速球 · 网页内存", info, logo);
      fly(false);
      timer.current = 0;
    }, 1050);
  };
  useEffect(() => {
    const toggle = () => {
      show((v) => !v);
      expand(false);
    };
    const resize = () => {
      move((p) => ({
        x: Math.max(0, Math.min(innerWidth - 108, p.x)),
        y: Math.max(0, Math.min(innerHeight - 97, p.y)),
      }));
    };
    const outside = (e: PointerEvent) => {
      if (!(e.target as Element).closest(".g-ball")) expand(false);
    };
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("guard:toggle", toggle);
    window.addEventListener("guard:boost", boost);
    window.addEventListener("resize", resize);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("guard:toggle", toggle);
      window.removeEventListener("guard:boost", boost);
      window.removeEventListener("resize", resize);
      clearTimeout(timer.current);
    };
  }, []);
  if (!visible || powerMode !== "desktop") return null;
  return (
    <div
      className="g-ball"
      style={{ left: pos.x, top: pos.y }}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openContextMenu(e.clientX, e.clientY, [
          { label: "一键加速", onClick: boost, bold: true },
          { label: "打开360安全卫士", onClick: () => openApp("guard") },
          { label: "隐藏加速球", onClick: () => show(false) },
        ]);
      }}
    >
      {expanded && (
        <aside
          style={{
            left: Math.min(innerWidth - 296 - pos.x, Math.max(-pos.x, -192)),
            top: Math.max(
              -pos.y,
              Math.min(innerHeight - 508 - pos.y, pos.y >= 480 ? -480 : 56),
            ),
          }}
        >
          <header>
            <Picture caption id="ballTitle" label="360加速球" />
            <Picture
              caption
              id="ballClose"
              label="关闭加速球面板"
              onClick={() => expand(false)}
            />
            <Picture caption id="ballBoost" label="一键加速" onClick={boost} />
            <b>
              {mem.pct}
              <small>%</small>
            </b>
            <div>{mem.text}</div>
          </header>
          <p>正在运行的程序　{windows.length}</p>
          <section>
            {windows.map((w) => (
              <div key={w.id}>
                <img src={w.icon} />
                {w.title}
              </div>
            ))}
            {!windows.length && "当前没有打开的窗口"}
          </section>
          <footer>
            <Picture caption id="ballLaunch" label="加速" onClick={boost} />
            <Picture
              caption
              id="ballSpeed"
              label="网速"
              title="当前网页资源下载速率"
              onClick={() => notify("网页下载速率", rate + " K/s", logo)}
            />
            <Picture
              caption
              id="ballClean"
              label="清理"
              onClick={() => notify("360安全卫士 · 网页清理", clean(), logo)}
            />
          </footer>
        </aside>
      )}
      <button
        className="g-rate"
        title="网页资源下载估算，上传不可用"
        onClick={() => expand(!expanded)}
      >
        <span>-- K/s</span>
        <span>{rate} K/s</span>
      </button>
      <button
        className={
          "g-orb " + (flying ? "launch " : "") + (+mem.pct >= 75 ? "busy" : "")
        }
        title={mem.text + "　双击加速"}
        aria-label="360加速球"
        onPointerDown={(e) => {
          drag.current = [e.clientX - pos.x, e.clientY - pos.y];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current)
            place(e.clientX - drag.current[0], e.clientY - drag.current[1]);
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onDoubleClick={boost}
        onClick={() => expand(!expanded)}
      >
        <i style={{ height: mem.pct === "--" ? "0%" : mem.pct + "%" }} />
        <span>{mem.pct}%</span>
      </button>
      {flying && (
        <svg viewBox="0 0 40 76">
          <path fill="#16ae73" d="M11 25Q1 38 3 49L19 40L37 49Q37 33 29 25Z" />
          <path
            fill="white"
            stroke="#20ba87"
            strokeWidth="2"
            d="M20 1Q3 19 14 44H26Q38 20 20 1Z"
          />
          <circle fill="#22c09c" cx="20" cy="22" r="5" />
          <path fill="#ffca31" d="M14 46H26L20 74Z" />
        </svg>
      )}
    </div>
  );
}
// Coordinates in the skin use the top left of the native window as the origin.
function tile(id: string, offset = 26): React.CSSProperties {
  const [x, y, width, height, left, top] = sprites[id];
  return {
    left,
    top: top - offset,
    width,
    height,
    backgroundPosition: -x + "px " + -y + "px",
  };
}
type PictureProps = {
  key?: string | number;
  id: string;
  label: string;
  title?: string;
  caption?: boolean;
  active?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
};
function Picture({ id, label, title, caption, active, onClick }: PictureProps) {
  const style = tile(id, caption ? 0 : 26);
  return onClick ? (
    <button
      type="button"
      className="g-piece win7-no-drag"
      aria-label={label}
      aria-pressed={active}
      title={title ?? label}
      style={style}
      onClick={onClick}
    >
      <span className="sr-only">{label}</span>
    </button>
  ) : (
    <span
      role="img"
      className="g-piece"
      style={style}
      aria-label={label}
      title={title}
    />
  );
}
const links = [
  [
    "防护中心",
    "网购先赔",
    "反勒索服务",
    "挖矿木马防护",
    "新功能尝鲜",
    "手机助手",
    "桌面助手",
    "人工服务",
    "更多",
  ],
  ["信任区", "恢复区", "上报区", "系统急救箱", "手机急救箱", "WinPE版"],
  [
    "自动清理",
    "恢复区",
    "维修模式",
    "经典版清理",
    "微信清理",
    "系统盘瘦身",
    "查找大文件",
  ],
  [
    "信任区",
    "恢复区",
    "漏洞管理",
    "驱动管理",
    "驱动大师",
    "主页防护",
    "主页修复",
  ],
  ["启动项", "忽略项", "开机时间", "优化记录", "健康精灵"],
];
const features = [
  [],
  [],
  ["清理垃圾", "清理痕迹", "清理注册表", "清理插件", "清理软件", "清理Cookies"],
  ["常规修复", "漏洞修复", "软件修复", "驱动修复"],
  ["开机加速", "系统加速", "网络加速", "硬盘加速"],
];
const actions = ["立即体检", "快速查杀", "一键扫描", "立即扫描", "立即扫描"];
const headings = [
  "已很久没有体检，建议立即体检！",
  "查杀木马病毒 保持电脑安全",
  "已选择6项清理类型",
  "修复异常，让您的电脑随时保持健康",
  "一键优化，让电脑快如闪电！",
];
const subheads = [
  "系统可能已经存在高危风险，安全度和性能都在极速下降",
  "上次扫描在5小时前，未发现危险项",
  "经常清理，让电脑保持最轻松的状态",
  "修复电脑异常，及时更新补丁和驱动，确保电脑安全。",
  "全面提升电脑开机速度、系统速度、上网速度、硬盘速度",
];
const toolNames = [
  "软件管家",
  "人工服务",
  "手机助手",
  "主页防护",
  "主页修复",
  "断网急救箱",
  "免费WiFi",
  "宽带测速器",
  "流量防火墙",
  "默认软件",
  "系统急救箱",
  "游戏优化器",
  "360问答",
  "安全浏览器",
];
const categories = [
  "电脑安全",
  "网络优化",
  "系统工具",
  "游戏优化",
  "实用工具",
  "我的工具",
];
const groups = [
  [3, 4, 8, 10, 13],
  [5, 6, 7, 8],
  [0, 4, 9, 10],
  [11],
  [1, 2, 12, 13],
  toolNames.map((_, i) => i),
];
function Toolbox({ open }: { open: (s: string) => void }) {
  const [group, choose] = useState(5),
    [query, setQuery] = useState("");
  const items = (query ? groups[5] : groups[group]).filter((i) =>
    toolNames[i].toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <section className="g-tools">
      <Picture
        id="all"
        label="全部工具"
        onClick={() => {
          choose(5);
          setQuery("");
        }}
      />
      {categories.map((s, i) => (
        <Picture
          key={s}
          label={s}
          id={i === 5 ? "my" : "group" + i}
          active={!query && group === i}
          onClick={() => {
            choose(i);
            setQuery("");
          }}
        />
      ))}
      <Picture id="hot" label="热点问题" onClick={() => open("人工服务")} />
      <input
        type="search"
        placeholder="搜索工具"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <Picture id="magnify" label="搜索" />
      {group === 5 && !query ? (
        <Picture id="head" label="我的工具" />
      ) : (
        <strong>{query ? "搜索结果" : categories[group]}</strong>
      )}
      <div className="g-tool-grid">
        {items.map((i) => (
          <Picture
            id={"tool" + i}
            key={i}
            label={toolNames[i]}
            onClick={() => open(toolNames[i])}
          />
        ))}
        {!items.length && "未找到相关工具"}
      </div>
      <Picture id="edit" label="编辑" onClick={() => open("编辑")} />
      <Picture id="quick" label="主界面快捷入口" />
      {["软件管家", "人工服务", "手机助手", "主页修复", "拖拽到此"].map(
        (s, i) => (
          <Picture id={"slot" + i} key={s} label={s} onClick={() => open(s)} />
        ),
      )}
    </section>
  );
}
export const Guard: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { windows, vfs, openApp, notify, openContextMenu, settings } = useOS();
  const [tab, select] = useState(0),
    [progress, run] = useState(-1),
    [blue, theme] = useState(false),
    [strong, setStrong] = useState(false);
  const [excluded, toggle] = useState<string[]>([]);
  const mem = useMemory();
  const scanning = progress >= 0 && progress < 100;
  useEffect(() => {
    if (!scanning) return;
    const t = setInterval(() => run((n) => Math.min(n + 4, 100)), 90);
    return () => clearInterval(t);
  }, [scanning]);
  const checks = [
    ["网页内存", mem.text],
    ["资源记录", performance.getEntriesByType("resource").length + " 条可清理"],
    ["运行程序", windows.length + " 个窗口"],
    ["回收站", vfs.filter((n) => n.parentId === "root_recycle").length + " 项"],
    ["网络连接", settings.wifiConnected ? "已连接" : "未连接"],
    ["文件检查", vfs.length + " 个虚拟文件及目录"],
  ];
  const demo = "复刻界面，仅演示虚拟桌面，不代表本机安全状态。";
  const open = (s: string) => {
    if (s === "更多" || s === "新功能尝鲜") {
      select(5);
      run(-1);
    } else if (["断网急救箱", "免费WiFi", "宽带测速器"].includes(s))
      openApp("networkcenter");
    else if (s === "默认软件") openApp("controlpanel");
    else if (s === "启动项" || s === "流量防火墙") openApp("taskmgr");
    else if (s === "桌面助手") window.dispatchEvent(new Event("guard:toggle"));
    else notify("360安全卫士 · " + s, demo, logo);
  };
  const disabled =
    features[tab]?.filter((s) => excluded.includes(s)).length ?? 0;
  const zoom = Math.min(1, win.width / 920, win.height / 580);
  const start = () => {
    if (features[tab].length && disabled === features[tab].length)
      notify(tabs[tab], "请先选择扫描项目", logo);
    else run(0);
  };
  const cleanup = () => notify("360安全卫士 · 网页清理", clean(), logo);
  return (
    <Win7Window
      win={win}
      titleBarClassName={"g-title" + (blue ? " g-blue" : "")}
      customTitleBarContent={
        <div className="g-caption" style={{ zoom }}>
          <Picture id="brand" caption label="360安全卫士11" title={demo} />
          <Picture
            id="skin"
            caption
            label="换肤"
            onClick={() => theme(!blue)}
          />
          <Picture
            id="menu"
            caption
            label="主菜单"
            onClick={(e) =>
              openContextMenu(e.clientX, e.clientY, [
                {
                  label: "显示/隐藏加速球",
                  onClick: () =>
                    window.dispatchEvent(new Event("guard:toggle")),
                },
                {
                  label: "关于360安全卫士",
                  onClick: () => open("关于360安全卫士 11"),
                },
              ])
            }
          />
          <Picture id="min" caption label="最小化" />
          <Picture id="close" caption label="关闭" />
        </div>
      }
    >
      <main
        data-tab={tab}
        style={{ zoom }}
        className={"g-main" + (blue ? " g-blue" : "")}
      >
        <nav>
          {tabs.map((s, i) => (
            <Picture
              key={s}
              id={(tab === i && i < 2 ? "active" : "tab") + i}
              label={s}
              active={tab === i}
              onClick={() => {
                if (i > 5) return open(s);
                select(i);
                run(-1);
              }}
            />
          ))}
          <Picture
            id="login"
            label="登录帐号"
            onClick={() => open("登录帐号")}
          />
        </nav>
        {tab === 5 ? (
          <Toolbox open={open} />
        ) : (
          <>
            {progress < 0 ? (
              <section className={tab >= 2 ? "g-options" : ""}>
                <Picture
                  id={"dial" + tab}
                  label={tab === 0 ? "84分 · 示例分数" : tabs[tab]}
                  title={demo}
                />
                {tab === 2 && disabled > 0 ? (
                  <h2>已选择{6 - disabled}项清理类型</h2>
                ) : (
                  <Picture
                    id={"headline" + tab}
                    label={headings[tab]}
                    title={demo}
                  />
                )}
                <Picture
                  id={"summary" + tab}
                  label={subheads[tab]}
                  title={demo}
                />
                <Picture
                  id={"go" + tab}
                  label={actions[tab]}
                  onClick={start}
                  title="检查当前网页和虚拟桌面"
                />
                {features[tab].map((s, i) => (
                  <Picture
                    key={s}
                    label={s}
                    id={"item" + tab + "_" + i}
                    active={!excluded.includes(s)}
                    onClick={() =>
                      toggle((a) =>
                        a.includes(s) ? a.filter((x) => x !== s) : [...a, s],
                      )
                    }
                  />
                ))}
                {tab === 1 && (
                  <>
                    <Picture id="full" label="全盘查杀" onClick={start} />
                    <Picture
                      id="custom"
                      label="按位置查杀"
                      onClick={() => open("按位置查杀")}
                    />
                    <Picture
                      id="strong"
                      label="开启强力模式"
                      active={strong}
                      onClick={() => setStrong(!strong)}
                    />
                    {[
                      "云查杀",
                      "系统修复",
                      "脚本查杀",
                      "本地引擎",
                      "备用引擎",
                    ].map((s, i) => (
                      <Picture
                        key={s}
                        id={"engine" + i}
                        label={s}
                        onClick={() => open(s)}
                      />
                    ))}
                  </>
                )}
              </section>
            ) : (
              <section className="g-results">
                {scanning ? (
                  <>
                    <div className="g-radar">{progress}%</div>
                    <article>
                      <h2>正在进行{tabs[tab]}…</h2>
                      <p>
                        正在检查　
                        {
                          checks[
                            Math.floor((progress * checks.length) / 100)
                          ][0]
                        }
                      </p>
                      <button className="g-action" onClick={() => run(-1)}>
                        停止体检
                      </button>
                    </article>
                  </>
                ) : (
                  <article>
                    <h2>{tabs[tab]}完成　已检查虚拟桌面 6 项</h2>
                    {checks.map(([s, x]) => (
                      <p key={s}>
                        <b>✓</b>
                        {s}
                        <span>{x}</span>
                      </p>
                    ))}
                    {tab === 1 ? (
                      <button
                        className="g-action"
                        onClick={() => openApp("taskmgr")}
                      >
                        查看进程
                      </button>
                    ) : tab === 3 ? (
                      <button
                        className="g-action"
                        onClick={() => openApp("controlpanel")}
                      >
                        控制面板
                      </button>
                    ) : tab === 4 ? (
                      <button
                        className="g-action"
                        onClick={() =>
                          window.dispatchEvent(new Event("guard:boost"))
                        }
                      >
                        一键加速
                      </button>
                    ) : (
                      <button className="g-action" onClick={cleanup}>
                        一键清理
                      </button>
                    )}
                    <button onClick={() => run(-1)}>
                      {tab === 0 ? "重新体检" : "返回"}
                    </button>
                  </article>
                )}
              </section>
            )}
            <footer>
              {links[tab].map((s, i) => (
                <Picture
                  id={"link" + tab + "_" + i}
                  key={s}
                  label={s}
                  onClick={() => open(s)}
                />
              ))}
            </footer>
          </>
        )}
      </main>
    </Win7Window>
  );
};
