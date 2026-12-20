import { WIN7_ICONS as icon } from "../../assets";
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
  "小金库",
  "软件管家",
];
export function GuardBall() {
  const { openApp, openContextMenu, powerMode, notify, windows } = useOS();
  const mem = useMemory();
  const [visible, show] = useState(true),
    [expanded, expand] = useState(false),
    [flying, fly] = useState(false);
  const [pos, move] = useState({ x: innerWidth - 91, y: innerHeight - 207 });
  const drag = useRef<number[] | null>(null),
    timer = useRef<number>(0);
  const place = (x: number, y: number) =>
    move({
      x: Math.max(0, Math.min(innerWidth - 54, x)),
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
        x: Math.max(0, Math.min(innerWidth - 54, p.x)),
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
            left: Math.min(innerWidth - 249 - pos.x, Math.max(-pos.x, -180)),
            ...(pos.y > 300 ? { bottom: 62 } : { top: 60 }),
          }}
        >
          <header>
            <button onClick={() => expand(false)}>×</button>360加速球
            <br />
            <b>{mem.pct}%</b>
            <button onClick={boost}>一键加速</button>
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
          <button onClick={() => openApp("taskmgr")}>任务管理器</button>
          <button onClick={() => openApp("guard")}>安全卫士</button>
        </aside>
      )}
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
export const Guard: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { windows, vfs, openApp, notify, openContextMenu, settings } = useOS();
  const [tab, set] = useState(0),
    [progress, run] = useState(-1),
    [query, find] = useState(""),
    [blue, theme] = useState(false);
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
  const tools: [string, () => void][] = [
    ["任务管理器", () => openApp("taskmgr")],
    ["控制面板", () => openApp("controlpanel")],
    ["网络连接", () => openApp("networkcenter")],
    ["系统信息", () => openApp("system")],
    [
      "回收站",
      () => openApp("explorer", { folderId: "root_recycle", title: "回收站" }),
    ],
    ["显示设置", () => openApp("display")],
    ["个性化", () => openApp("personalize")],
    ["开关加速球", () => window.dispatchEvent(new Event("guard:toggle"))],
  ];
  const cleanup = () => notify("360安全卫士 · 网页清理", clean(), logo);
  const names = [
    "安全卫士建议您进行一次全面体检",
    "木马查杀",
    "清理网页缓存记录",
    "系统修复",
    "优化加速",
    "功能大全",
    "360小金库",
    "软件管家",
  ];
  const panel = tab === 0 && progress === 100;
  return (
    <Win7Window
      win={win}
      titleBarClassName={"g-title " + (blue ? "g-blue" : "")}
      customTitleBarContent={
        <>
          <span>
            <img src={logo} />
            360安全卫士 11
          </span>
          <div className="win7-no-drag">
            <button title="换肤" onClick={() => theme(!blue)}>
              ♧
            </button>
            <button
              title="主菜单"
              onClick={(e) =>
                openContextMenu(e.clientX, e.clientY, [
                  { label: "显示/隐藏加速球", onClick: tools[7][1] },
                  {
                    label: "关于360安全卫士",
                    onClick: () =>
                      notify(
                        "360安全卫士 11",
                        "网页桌面模拟版，仅检查当前页面和虚拟桌面。",
                        logo,
                      ),
                  },
                ])
              }
            >
              ☰
            </button>
          </div>
        </>
      }
    >
      <main className={"g-main " + (blue ? "g-blue" : "")}>
        <nav>
          {tabs.map((s, i) => (
            <button
              className={i === tab ? "on" : ""}
              key={s}
              onClick={() => {
                set(i);
                run(-1);
                find("");
              }}
            >
              <i style={{ backgroundPositionX: -16 - 62 * i }} />
              {s}
            </button>
          ))}
          <strong>360 ⊕</strong>
        </nav>
        <div className="g-search">
          <input
            placeholder="找工具"
            value={query}
            onChange={(e) => find(e.target.value)}
          />
        </div>
        {query || tab === 5 || tab === 7 ? (
          <div className="g-tools">
            {tools
              .filter(([s]) => s.includes(query))
              .map(([s, fn], i) => (
                <button key={s} onClick={fn}>
                  <img
                    width="30"
                    src={
                      [
                        icon.performance,
                        icon.controlPanel,
                        icon.network,
                        icon.systemProps,
                        icon.recycleFull,
                        icon.display,
                        icon.themes,
                        logo,
                      ][i]
                    }
                  />
                  {s}
                </button>
              ))}
            {!tools.some(([s]) => s.includes(query)) && "未找到相关工具"}
          </div>
        ) : panel ? (
          <div className="g-results">
            <h2>体检完成　已检查 6 项</h2>
            {checks.map(([s, x]) => (
              <p key={s}>
                <b>✓</b>
                {s}
                <span>{x}</span>
              </p>
            ))}
            <button className="g-action" onClick={cleanup}>
              一键清理
            </button>
            <button onClick={() => run(-1)}>重新体检</button>
          </div>
        ) : (
          <section>
            <div className={"g-radar " + (scanning ? "scan" : "")}>
              <div>
                {scanning ? (
                  progress + "%"
                ) : tab === 4 ? (
                  mem.pct + "%"
                ) : (
                  <svg viewBox="0 0 170 80">
                    <path
                      d="M0 44H38L48 24L61 59L76 10L95 68L110 31L120 44H170"
                      fill="none"
                      stroke="white"
                      strokeWidth="2"
                    />
                  </svg>
                )}
              </div>
            </div>
            <article>
              <h2>{scanning ? "正在进行电脑体检…" : names[tab]}</h2>
              <p>
                {scanning
                  ? "正在检查　" + checks[Math.floor((progress * 6) / 100)][0]
                  : [
                      "检查当前网页和虚拟桌面运行状况",
                      "网页无法扫描本机病毒。可以查看虚拟桌面的运行程序。",
                      "仅清理资源计时记录和闲置音频，不删除文档。",
                      "在虚拟控制面板中查看或更改设置。",
                      mem.text,
                      "",
                      "网页演示版不提供金融和账户功能。",
                    ][tab]}
              </p>
              {tab !== 6 && (
                <button
                  className="g-action"
                  onClick={() => {
                    if (tab === 0) run(scanning ? -1 : 0);
                    else if (tab === 1) openApp("taskmgr");
                    else if (tab === 3) openApp("controlpanel");
                    else if (tab === 4)
                      window.dispatchEvent(new Event("guard:boost"));
                    else cleanup();
                  }}
                >
                  {scanning
                    ? "停止体检"
                    : [
                        "立即体检",
                        "查看进程",
                        "一键清理",
                        "控制面板",
                        "一键加速",
                      ][tab]}
                </button>
              )}
            </article>
          </section>
        )}
        <footer>
          {tools.map(([s, fn], i) => (
            <button key={s} onClick={fn}>
              <img
                width="30"
                src={
                  [
                    icon.performance,
                    icon.controlPanel,
                    icon.network,
                    icon.systemProps,
                    icon.recycleFull,
                    icon.display,
                    icon.themes,
                    logo,
                  ][i]
                }
              />
              {s}
            </button>
          ))}
        </footer>
      </main>
    </Win7Window>
  );
};
