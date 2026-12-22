import { workingSet, simulatedMemory } from "../../processes";
import { WIN7_ICONS as icons } from "../../assets";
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
  if (!m?.totalJSHeapSize || !Number.isFinite(m.usedJSHeapSize))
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
type BallPage = "加速" | "网速" | "清理";
function clampBall(x: number, y: number) {
  return {
    x: Math.max(0, Math.min(innerWidth - 108, x)),
    y: Math.max(0, Math.min(innerHeight - 96, y)),
  };
}
const ballKey = "desktop2016.ball.2";
function ballPrefs() {
  try {
    return JSON.parse(localStorage.getItem(ballKey) || "{}") || {};
  } catch {
    return {};
  }
}
export function GuardBall() {
  const {
    openApp,
    openContextMenu,
    powerMode,
    notify,
    windows,
    focusWindow,
    isQQLoggedIn,
    system,
    settings,
  } = useOS();
  const mem = useMemory();
  const pct =
    mem.pct === "--" ? simulatedMemory(windows, isQQLoggedIn) : Number(mem.pct);
  const source = mem.pct === "--" ? "虚拟系统内存估算" : mem.text;
  const [prefs] = useState(ballPrefs);
  const [skin, setSkin] = useState(
    prefs.skin === 1 || prefs.skin === 2 ? prefs.skin : 0,
  );
  const [pos, move] = useState(() =>
    clampBall(
      Number.isFinite(prefs.x) ? prefs.x : innerWidth - 129,
      Number.isFinite(prefs.y) ? prefs.y : innerHeight - (innerHeight<420?148:207),
    ),
  );
  const [visible, show] = useState(prefs.visible !== false),
    [speeds, speed] = useState(prefs.speeds !== false);
  const [expanded, expand] = useState(false),
    [flying, fly] = useState(false),
    [page, tab] = useState<BallPage>("加速");
  const [rates, record] = useState<number[]>([0]),
    [log, setLog] = useState("");
  const rate = rates[rates.length - 1];
  const drag = useRef<number[]>(null),
    moved = useRef(false),
    timer = useRef(0),
    peek = useRef(0);
  const cleanup = () => {
    const info = clean();
    setLog(info);
    return info;
  };
  const boost = () => {
    if (timer.current) return;
    const info = cleanup();
    fly(true);
    expand(false);
    timer.current = window.setTimeout(() => {
      notify("360加速球 · 加速完成", info, logo);
      fly(false);
      timer.current = 0;
    }, 1150);
  };
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        localStorage.setItem(
          ballKey,
          JSON.stringify({ ...pos, visible, speeds, skin }),
        );
      } catch {}
    }, 160);
    return () => clearTimeout(id);
  }, [pos, visible, speeds, skin]);
  useEffect(() => {
    let last = performance.now();
    const tick = setInterval(() => {
      const now = performance.now();
      const bytes = performance
        .getEntriesByType("resource")
        .reduce(
          (n, r) =>
            n +
            ((r as PerformanceResourceTiming).responseEnd > last
              ? (r as PerformanceResourceTiming).transferSize
              : 0),
          0,
        );
      const value = Math.round(
        ((bytes || 0) * 1000) / 1024 / Math.max(1, now - last),
      );
      record((old) => [...old.slice(-39), value]);
      last = now;
    }, 1500);
    let width=innerWidth,height=innerHeight;
    const resize = () => {
      const dx=innerWidth-width,dy=innerHeight-height;
      width=innerWidth;height=innerHeight;
      move(p=>clampBall(p.x+dx,p.y+dy));
      expand(false);
    };
    const toggle = () => {
      show((v) => !v);
      expand(false);
    };
    const outside = (e: PointerEvent) => {
      if (!(e.target as Element).closest(".g-ball")) {
        clearTimeout(peek.current);
        expand(false);
      }
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") expand(false);
    };
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", escape);
    window.addEventListener("resize", resize);
    window.addEventListener("guard:toggle", toggle);
    window.addEventListener("guard:boost", boost);
    return () => {
      clearInterval(tick);
      clearTimeout(timer.current);
      clearTimeout(peek.current);
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("keydown", escape);
      window.removeEventListener("resize", resize);
      window.removeEventListener("guard:toggle", toggle);
      window.removeEventListener("guard:boost", boost);
    };
  }, []);
  if (powerMode !== "desktop" || !visible) return null;
  const apps = windows.map((w) => ({
    name: w.title,
    icon: w.icon,
    size: workingSet(w),
    click: () => focusWindow(w.id),
  }));
  const services = [
    {
      name: "Windows 资源管理器",
      icon: icons.explorer,
      size: 48216,
      click: () => openApp("explorer"),
    },
    {
      name: "桌面窗口管理器",
      icon: icons.personalize,
      size: 36840,
      click: () => openApp("personalize"),
    },
    {
      name: "360 安全卫士",
      icon: logo,
      size: 40112,
      click: () => openApp("guard"),
    },
    ...(!system.maintenance.removed.includes("sogou")
      ? [
          {
            name: "搜狗输入法",
            icon: "/edition/s.png",
            size: 28912,
            click: () => window.dispatchEvent(new Event("sogou:show")),
          },
        ]
      : []),
    ...(isQQLoggedIn
      ? [
          {
            name: "腾讯 QQ",
            icon: icons.qq,
            size: 104280,
            click: () => (window as any).toggleQQMainPanel?.(),
          },
        ]
      : []),
  ];
  const rows = (list: typeof apps) =>
    list.map((a, i) => (
      <button
        key={i}
        className="g-proc"
        title={a.name}
        onClick={() => {
          expand(false);
          a.click();
        }}
      >
        <img src={a.icon} />
        <span>{a.name}</span>
        <small>{(a.size / 1024).toFixed(1)}MB</small>
        <i>›</i>
      </button>
    ));
  const top = Math.max(
    -pos.y,
    Math.min(innerHeight - 518 - pos.y, pos.y >= 478 ? -478 : 57),
  );
  return (
    <div
      data-skin={skin}
      className={"g-ball" + (flying ? " flying" : "")}
      style={{ left: pos.x, top: pos.y }}
      onPointerDown={(e) => {
        clearTimeout(peek.current);
        e.stopPropagation();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        expand(false);
        openContextMenu(e.clientX, e.clientY, [
          { label: "一键加速", bold: true, onClick: boost },
          {
            label: "打开360安全卫士",
            icon: logo,
            onClick: () => openApp("guard"),
          },
          { label: "打开任务管理器", onClick: () => openApp("taskmgr") },
          { label: "显示网速", checked: speeds, onClick: () => speed(!speeds) },
          {
            label: "恢复默认位置",
            onClick: () => move(clampBall(innerWidth - 129, innerHeight - (innerHeight<420?148:207))),
          },
          { label: "隐藏加速球", onClick: () => show(false) },
        ]);
      }}
    >
      {expanded && (
        <aside
          style={{
            left: Math.min(innerWidth - 296 - pos.x, Math.max(-pos.x, -192)),
            top,
          }}
        >
          <header title={source}>
            <Picture
              caption
              id="ballTitle"
              label="360加速球"
              onClick={() => {
                expand(false);
                openApp("guard");
              }}
            />
            <img className="g-charm" src="/guard/charm.png" alt="" />
            <button
              className="g-shirt"
              title="更换皮肤"
              aria-label="更换皮肤"
              onClick={() => setSkin((skin + 1) % 3)}
            />
            <button
              className="g-help"
              title="使用说明"
              aria-label="使用说明"
              onClick={() => {
                expand(false);
                notify(
                  "360加速球 · 使用说明",
                  "拖动调整位置，双击清理网页资源，右键设置网速栏。" + source,
                  logo,
                );
              }}
            />
            <Picture
              caption
              id="ballClose"
              label="关闭加速球面板"
              onClick={() => expand(false)}
            />
            <Picture caption id="ballBoost" label="一键加速" onClick={boost} />
            <b>
              {pct}
              <small>%</small>
            </b>
            <em>已用</em>
            <div>{pct >= 75 ? "内存占用较高" : "电脑充满活力"}</div>
            <button
              className="g-manager"
              onClick={() => {
                expand(false);
                openApp("taskmgr");
              }}
            >
              任务管理器　»
            </button>
          </header>
          <section>
            {page === "加速" ? (
              <>
                {apps.length > 0 && (
                  <>
                    <p>
                      正在运行的程序 <small>{apps.length} 个窗口</small>
                    </p>
                    {rows(apps)}
                  </>
                )}
                <p>
                  后台进程 <small>模拟占用</small>
                </p>
                {rows(services)}
                <p>内存使用情况</p>
                <article>
                  {source}
                  <div className="g-usage">
                    <i style={{ width: pct + "%" }} />
                  </div>
                </article>
              </>
            ) : page === "网速" ? (
              <>
                <p>
                  网络流量监控{" "}
                  <small>{settings.wifiConnected ? "已连接" : "已断开"}</small>
                </p>
                <article>
                  当前下载速度　<strong>{rate} KB/s</strong>
                  <svg className="g-graph" viewBox="0 0 260 82">
                    <polyline
                      stroke="#1bb28a"
                      strokeWidth="2"
                      fill="none"
                      points={rates
                        .map((r, i) =>
                          [
                            (40 - rates.length + i) * 6.63,
                            80 - (r / Math.max(1, ...rates)) * 74,
                          ].join(","),
                        )
                        .join(" ")}
                    />
                  </svg>
                  最近一分钟峰值　{Math.max(...rates)} KB/s
                  <br />
                  按网页实际载入的资源估算
                </article>
                <button
                  className="g-action"
                  onClick={() => openApp("networkcenter")}
                >
                  网络和共享中心
                </button>
              </>
            ) : (
              <>
                <p>清理可释放的网页资源</p>
                <article>
                  资源计时记录　
                  {performance.getEntriesByType("resource").length} 条<br />
                  闲置的音频播放器
                  <br />
                  {log}
                </article>
                <button
                  className="g-action"
                  onClick={() =>
                    notify("360安全卫士 · 清理完成", cleanup(), logo)
                  }
                >
                  立即清理
                </button>
              </>
            )}
          </section>
          <footer>
            {(["加速", "网速", "清理"] as const).map((s, i) => (
              <Picture
                key={i}
                caption
                id={["ballLaunch", "ballSpeed", "ballClean"][i]}
                label={s}
                active={page === s}
                onClick={() => tab(s)}
              />
            ))}
          </footer>
        </aside>
      )}
      {speeds && (
        <button
          className="g-rate"
          title="网页下载速率，上传数据不可用"
          onClick={() => {
            tab("网速");
            expand(true);
          }}
        >
          <span>-- K/s</span>
          <span>
            {rate >= 1024 ? (rate / 1024).toFixed(1) + " M/s" : rate + " K/s"}
          </span>
        </button>
      )}
      <button
        className={
          "g-orb " + (flying ? "launch " : "") + (pct >= 75 ? "busy" : "")
        }
        title={source + "　双击加速"}
        aria-label="360加速球"
        aria-expanded={expanded}
        onPointerEnter={(e) => {
          if (!expanded && !flying && !e.buttons && e.pointerType === "mouse")
            peek.current = window.setTimeout(() => {
              tab("加速");
              expand(true);
            }, 680);
        }}
        onPointerLeave={() => clearTimeout(peek.current)}
        onPointerDown={(e) => {
          if (e.button) return;
          moved.current = false;
          drag.current = [
            e.clientX - pos.x,
            e.clientY - pos.y,
            e.clientX,
            e.clientY,
          ];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          if (Math.hypot(e.clientX - d[2], e.clientY - d[3]) > 3)
            moved.current = true;
          if (moved.current) {
            expand(false);
            move(clampBall(e.clientX - d[0], e.clientY - d[1]));
          }
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onDoubleClick={() => {
          if (!moved.current) boost();
        }}
        onClick={() => {
          if (moved.current) return;
          tab("加速");
          expand(!expanded);
        }}
      >
        <i style={{ height: pct + "%" }} />
        <span>
          {pct}
          <small>%</small>
        </span>
      </button>
      {flying && (
        <svg className="g-rocket" viewBox="0 0 48 100">
          <defs>
            <linearGradient id="rocketHull">
              <stop stopColor="#c9e7ed" />
              <stop offset=".45" stopColor="#fff" />
              <stop offset="1" stopColor="#8cbdc9" />
            </linearGradient>
          </defs>
          <path
            fill="#10a75d"
            stroke="#08754e"
            d="M17 28Q2 36 4 58L24 46L44 58Q46 36 31 28Z"
          />
          <path
            fill="url(#rocketHull)"
            stroke="#37ad89"
            d="M24 1Q4 21 17 51H31Q44 21 24 1Z"
          />
          <path fill="#2fcd79" d="M24 1Q17 9 15 16H33Q31 9 24 1" />
          <circle
            fill="#2498b5"
            stroke="#fff"
            strokeWidth="2"
            cx="24"
            cy="26"
            r="6"
          />
          <path fill="#1c885e" d="M16 48H32V54H16Z" />
          <g className="g-flame">
            <path fill="#ff6516" d="M15 55H33L24 96Z" />
            <path fill="#ffda39" d="M17 55H31L24 82Z" />
            <path fill="#fff" d="M20 55H28L24 70Z" />
          </g>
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
  const {
    windows,
    vfs,
    openApp,
    notify,
    openContextMenu,
    settings,
    system,
    openVfsNode,
  } = useOS();
  const [tab, select] = useState(0),
    [progress, run] = useState(-1),
    [blue, theme] = useState(false),
    [strong, setStrong] = useState(false);
  const [excluded, toggle] = useState<string[]>([]);
  const mem = useMemory();
  const [paused, pause] = useState(false);
  const scanning = progress >= 0 && progress < 100;
  useEffect(() => {
    if (!scanning || paused) return;
    const t = setInterval(() => run((n) => Math.min(n + 4, 100)), 90);
    return () => clearInterval(t);
  }, [scanning, paused]);
  const general = [
    ["网页内存", mem.text],
    ["资源记录", performance.getEntriesByType("resource").length + " 条可清理"],
    ["运行程序", windows.length + " 个窗口"],
    ["回收站", vfs.filter((n) => n.parentId === "root_recycle").length + " 项"],
    ["网络连接", settings.wifiConnected ? "已连接" : "未连接"],
    ["文件检查", vfs.length + " 个虚拟文件及目录"],
  ];
  const summary = system.maintenance;
  const custom: Record<string, string> = {
    清理垃圾: performance.getEntriesByType("resource").length + " 条资源记录",
    清理痕迹: "回收站 " + vfs.filter((n) => n.deletedAt).length + " 项（保留）",
    清理注册表: "仅查看注册表，不自动修改",
    清理插件: "未连接外部插件",
    清理软件: summary.removed.length + " 项已卸载",
    清理Cookies: "保留本机存档",
    常规修复: "防火墙" + (summary[summary.profile] ? "已启用" : "未启用"),
    漏洞修复: summary.updates.length + " 项更新已安装",
    软件修复: summary.removed.length + " 项可重新安装",
    驱动修复: "查看设备管理器",
    开机加速:
      system.services.filter((s) => s.status === "正在运行").length +
      " 项服务运行中",
    系统加速: windows.length + " 个窗口",
    网络加速: settings.wifiConnected ? "已连接" : "未连接",
    硬盘加速: vfs.filter((v) => v.type === "drive").length + " 个驱动器",
  };
  const checks = features[tab]?.length
    ? features[tab]
        .filter((k) => !excluded.includes(k))
        .map((k) => [k, custom[k]])
    : general;
  const demo = "复刻界面，仅演示虚拟桌面，不代表本机安全状态。";
  const open = (s: string) => {
    if (s === "更多" || s === "新功能尝鲜") {
      select(5);
      run(-1);
    } else if (["断网急救箱", "免费WiFi", "宽带测速器"].includes(s))
      openApp("networkcenter");
    else if (s === "默认软件") openApp("controlpanel");
    else if (s === "启动项" || s === "开机加速") openApp("services");
    else if (["防护中心", "流量防火墙", "常规修复"].includes(s))
      openApp("firewall");
    else if (["软件管家", "清理软件", "软件修复"].includes(s))
      openApp("programs");
    else if (["驱动管理", "驱动大师", "驱动修复"].includes(s))
      openApp("devmgmt");
    else if (["漏洞管理", "漏洞修复"].includes(s)) openApp("update");
    else if (["系统盘瘦身", "硬盘加速"].includes(s)) openApp("diskmgmt");
    else if (s === "清理注册表") openApp("regedit");
    else if (s === "清理痕迹" || s === "回收站")
      openApp("explorer", { folderId: "root_recycle" });
    else if (["人工服务", "360问答"].includes(s)) openApp("help");
    else if (["网络连接", "网络加速"].includes(s)) openApp("networkcenter");
    else if (["运行程序", "系统加速", "网页内存", "游戏优化器"].includes(s))
      openApp("taskmgr");
    else if (["资源记录", "清理垃圾"].includes(s)) cleanup();
    else if (s === "文件检查")
      openApp("explorer", { folderId: "root_computer" });
    else if (s === "查找大文件") {
      const large = vfs
        .filter((n) => !n.deletedAt && n.sizeBytes > 0 && !n.readonly)
        .sort((a, b) => b.sizeBytes - a.sizeBytes)
        .slice(0, 10);
      openContextMenu(
        Math.max(10, innerWidth / 2 - 80),
        Math.max(20, innerHeight / 2 - 150),
        large.map((n) => ({
          label: n.name + "　" + (n.sizeBytes / 1048576).toFixed(2) + " MB",
          icon: n.icon,
          onClick: () => openVfsNode(n),
        })),
      );
    } else if (s === "桌面助手")
      window.dispatchEvent(new Event("guard:toggle"));
    else notify("360安全卫士 · " + s, demo, logo);
  };
  const disabled =
    features[tab]?.filter((s) => excluded.includes(s)).length ?? 0;
  const zoom = Math.min(1, win.width / 920, win.height / 580);
  const start = () => {
    if (features[tab].length && disabled === features[tab].length)
      notify(tabs[tab], "请先选择扫描项目", logo);
    else {
      pause(false);
      run(0);
    }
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
                    <div className={"g-radar" + (paused ? " hold" : "")}>
                      {progress}%
                    </div>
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
                      <button
                        className="g-action"
                        onClick={() => pause(!paused)}
                      >
                        {paused ? "继续体检" : "暂停体检"}
                      </button>
                      <button onClick={() => run(-1)}>停止体检</button>
                    </article>
                  </>
                ) : (
                  <article>
                    <h2>
                      {tabs[tab]}完成　已检查虚拟桌面 {checks.length} 项
                    </h2>
                    {checks.map(([s, x]) => (
                      <p
                        key={s}
                        className="g-audit"
                        onClick={() => open(s)}
                        title={"查看" + s}
                      >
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
