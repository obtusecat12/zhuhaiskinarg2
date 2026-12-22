import React, { useEffect, useState } from "react";
import { useOS } from "../OSContext";
import { entry } from "../admin/model";
import { freeName, stamp } from "../cmd/files";
import { WIN7_ICONS as icons } from "../assets";
import { blocked, running, type ToolID } from "../maintenance";
import "./maintenance.css";
import { Win7Window } from "../Win7Window";
import type { WinWindow } from "../types";
const shell = (name: string) => "/edition/shell/" + name + ".png";

export { Keyboard } from "./Keyboard";

const packages = [
  [
    "net46",
    "Microsoft .NET Framework 4.6.1",
    "Microsoft Corporation",
    "4.6.01055",
    "38.8",
    shell("net"),
  ],
  [
    "vc10",
    "Microsoft Visual C++ 2010 x86 Redistributable - 10.0.40219",
    "Microsoft Corporation",
    "10.0.40219",
    "11.1",
    shell("runtime"),
  ],
  [
    "vc12",
    "Microsoft Visual C++ 2012 Redistributable (x64) - 11.0.61030",
    "Microsoft Corporation",
    "11.0.61030",
    "20.5",
    shell("vc"),
  ],
  [
    "vc13",
    "Microsoft Visual C++ 2013 Redistributable (x86) - 12.0.30501",
    "Microsoft Corporation",
    "12.0.30501",
    "17.1",
    shell("vc"),
  ],
  [
    "vc15",
    "Microsoft Visual C++ 2015 Redistributable (x64) - 14.0.24215",
    "Microsoft Corporation",
    "14.0.24215",
    "23.5",
    shell("vc"),
  ],
  [
    "mailPlugin",
    "Tencent QQMail Plugin",
    "Tencent",
    "1.0.0.51",
    "2.88",
    shell("runtime"),
  ],
  [
    "wpsPrinter",
    "wpsPrinter",
    "KINGSOFT",
    "5.2.0.8043",
    "38.2",
    shell("printer"),
  ],
  [
    "guard",
    "360安全卫士",
    "360安全中心",
    "11.0.0.2001",
    "92.5",
    "/guard/guard.png",
  ],
  [
    "chrome",
    "Google Chrome",
    "Google Inc.",
    "54.0.2840.99",
    "152",
    icons.chrome,
  ],
  [
    "winrar",
    "WinRAR 5.40 (64 位)",
    "win.rar GmbH",
    "5.40.0",
    "4.98",
    "/winrar/rar.png",
  ],
  [
    "wps",
    "WPS Office 2016 个人版",
    "金山办公软件",
    "10.1.0.6135",
    "421",
    "/office/wps.png",
  ],
  [
    "sogou",
    "搜狗拼音输入法",
    "搜狗公司",
    "8.1.0.8142",
    "68.3",
    "/edition/s.png",
  ],
  ["qq", "腾讯QQ", "腾讯科技(深圳)有限公司", "8.4.18357", "178", icons.qq],
];
const patches = [
  ["KB3207752", "适用于基于 x64 的系统的 Windows 7 安全月度质量汇总", "161.7"],
  ["KB3205402", "Windows 7 的 .NET Framework 安全和质量汇总", "33.2"],
  ["KB890830", "Windows 恶意软件删除工具 x64 - 2016 年 12 月", "49.5"],
];
const choices = [
  "自动安装更新（推荐）",
  "下载更新，但是让我选择是否安装",
  "检查更新，但是让我选择是否下载和安装",
  "从不检查更新（不推荐）",
];
const firewallApps = [
  ["chrome", "Google Chrome"],
  ["ie", "Internet Explorer"],
  ["update", "Windows Update"],
];
const profiles = [
  ["private", "家庭或工作（专用）网络"],
  ["public", "公用网络"],
] as const;
export function Maintenance({
  app,
  win,
  view,
}: {
  key?: string;
  win: WinWindow;
  view?: string;
  app: Exclude<ToolID, "osk">;
}) {
  const {
    system,
    setSystem,
    updateSettings,
    openApp,
    record,
    vfs,
    commitFiles,
    settings,
    windows,
    closeWindow,
    notify,
    setPowerMode,
    setIsQQLoggedIn,
    setIsQQChatOpen,
  } = useOS();
  const m = system.maintenance;
  const [trail, travel] = useState([...(view ? ["", view] : [""])]),
    [pos, move] = useState(view ? 1 : 0);
  const page = trail[pos];
  const [expanded, expand] = useState({
    private: m.profile === "private",
    public: m.profile === "public",
  });
  const [sort, order] = useState({ col: 2, dir: -1 }),
    [menu, drop] = useState(""),
    [compact, density] = useState(true);
  const [selected, pick] = useState(""),
    [ask, confirm] = useState(false),
    [busy, work] = useState(""),
    [query, find] = useState("");
  const [checks, tick] = useState(patches.map((p) => p[0]));
  const [auto, choose] = useState(m.automatic);
  function update(p: Partial<typeof m>) {
    setSystem((s) => ({ ...s, maintenance: { ...s.maintenance, ...p } }));
  }
  useEffect(() => {
    if (view && view !== page) nav(view);
  }, [view]);
  const up = app === "update",
    fw = app === "firewall";
  const pending = patches.filter(([id]) => !m.updates.includes(id));
  const chosen = pending.filter(([id]) => checks.includes(id));
  const service = running(system, up ? "wuauserv" : "MpsSvc");
  const connected = settings.wifiConnected && !blocked(system, "update");
  useEffect(() => {
    if (!busy) return;
    if (!service || !connected) {
      work("");
      return;
    }
    const timer = setTimeout(() => {
      if (busy === "检查") {
        update({ checked: true, checkedAt: stamp() });
        record(
          entry(
            "WindowsUpdateClient",
            26,
            "找到 " + pending.length + " 个可用更新。",
          ),
        );
      } else {
        const ids = chosen.map((p) => p[0]);
        update({
          updates: [...m.updates, ...ids],
          history: [
            ...ids.map((id) => stamp() + "　安装成功　" + id),
            ...m.history,
          ],
          pending: true,
        });
        record(entry("WindowsUpdateClient", 19, "安装成功 " + ids.join("、")));
      }
      work("");
      nav();
    }, 1250);
    return () => clearTimeout(timer);
  }, [busy, service, connected]);
  function nav(s = "") {
    pick("");
    confirm(false);
    find("");
    drop("");
    if (s === page) return;
    travel([...trail.slice(0, pos + 1), s]);
    move(pos + 1);
  }
  const link = (text: string, go: () => void) => (
    <a
      key={text}
      role="link"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") go();
      }}
      onClick={go}
    >
      {text}
    </a>
  );
  const restore = page === "restore";
  const dates = [
    "6/12",
    "3/14",
    "3/14",
    "3/14",
    "8/26",
    "9/13",
    "9/21",
    "11/20",
    "11/11",
    "10/14",
    "9/21",
    "11/25",
    "9/13",
  ];
  const listed = packages
    .map((v, i) => [...v, "2016/" + dates[i]])
    .filter(([id]) => m.removed.includes(id) === restore);
  const rows = listed
    .filter((v) =>
      v.join(" ").toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => {
      const field = [1, 2, 6, 4, 3][sort.col];
      return (
        sort.dir *
        (field === 4
          ? Number(a[field]) - Number(b[field])
          : a[field].localeCompare(b[field], "zh-CN", { numeric: true }))
      );
    });
  const current = rows.find((v) => v[0] === selected);
  function install() {
    if (!current) return;
    const [id, name] = current;
    if (restore) {
      const nodes = vfs.slice();
      for (const shortcut of m.shortcuts.filter((n) => n.targetApp === id)) {
        const parentId = nodes.some((n) => n.id === shortcut.parentId)
          ? shortcut.parentId!
          : "folder_desktop";
        nodes.push({
          ...shortcut,
          parentId,
          name: freeName(nodes, parentId, shortcut.name),
        });
      }
      commitFiles(nodes);
      update({
        removed: m.removed.filter((x) => x !== id),
        shortcuts: m.shortcuts.filter((n) => n.targetApp !== id),
      });
    } else {
      const shortcuts = vfs.filter(
        (n) => n.type === "shortcut" && n.targetApp === id,
      );
      commitFiles(vfs.filter((n) => !shortcuts.includes(n)));
      update({
        removed: [...m.removed, id],
        shortcuts: [...m.shortcuts, ...shortcuts],
      });
      for (const w of windows) if (w.appId === id) closeWindow(w.id);
      if (id === "sogou") updateSettings({ imeMode: "EN" });
      if (id === "qq") {
        window.QQ_LOGGED_IN = false;
        setIsQQLoggedIn(false);
        setIsQQChatOpen(false);
      }
    }
    const result = name + (restore ? " 已重新安装。" : " 已卸载。");
    record(
      entry(
        "MsiInstaller",
        restore ? 11707 : 11724,
        result,
        "信息",
        "应用程序",
      ),
    );
    notify("程序和功能", result, current[5]);
    nav();
  }
  const scan = () => {
    nav();
    work("检查");
  };
  const header = (
    img: string,
    text: string,
    body: React.ReactNode,
    ok = true,
  ) => (
    <div className="m7-banner">
      <img src={img === "062" ? shell("update") : "/edition/" + img + ".png"} />
      <div>
        <h3 style={{ color: ok ? "#003399" : "#b12212" }}>{text}</h3>
        {body}
      </div>
    </div>
  );
  const help = () => openApp("help");
  const shield = (title: string, target: string) => (
    <div className="m7-shield" key={title}>
      <img src={icons.securityUac} />
      {link(title, () => nav(target))}
    </div>
  );
  const sidebar = up ? (
    <>
      {link("检查更新", scan)}
      {link("更改设置", () => nav("settings"))}
      {link("查看更新历史记录", () => nav("history"))}
      {link("还原隐藏的更新", () => nav("hidden"))}
      {link("更新: 常见问题", () => nav("faq"))}
    </>
  ) : fw ? (
    <>
      {link("允许程序或功能通过 Windows 防火墙", () => nav("allow"))}
      {shield("更改通知设置", "switch")}
      {shield("打开或关闭 Windows 防火墙", "switch")}
      {shield("还原默认设置", "reset")}
      {shield("高级设置", "allow")}
      {link("对网络进行疑难解答", () => openApp("networkcenter"))}
    </>
  ) : (
    <>
      {link("查看已安装的更新", () => openApp("update", { view: "installed" }))}
      {shield("打开或关闭 Windows 功能", "features")}
      {link(restore ? "卸载程序" : "重新安装已卸载的程序", () =>
        nav(restore ? "" : "restore"),
      )}
    </>
  );
  const title = up ? "Windows Update" : fw ? "Windows 防火墙" : "程序和功能";
  const pages: Record<string, string> = {
    history: "查看更新历史记录",
    settings: "更改设置",
    installed: "已安装的更新",
    pick: "选择更新",
    hidden: "还原隐藏的更新",
    faq: "常见问题",
    allow: "允许的程序",
    switch: "自定义设置",
    reset: "还原默认设置",
    restore: "重新安装",
    features: "Windows 功能",
  };
  const crumbs = [
    "控制面板",
    up ? "所有控制面板项" : fw ? "系统和安全" : "程序",
    title,
    ...(page ? [pages[page]] : []),
  ];
  function step(offset: number) {
    if (pos + offset < 0) {
      openApp("controlpanel");
      return;
    }
    drop("");
    find("");
    confirm(false);
    pick("");
    move(pos + offset);
  }
  const programs = !fw && !up;
  const glass = (
    <div className="m7-address">
      <button className="win7-nav-orb" title="后退" onClick={() => step(-1)} />
      <button
        className="win7-nav-orb is-forward"
        title="前进"
        disabled={pos >= trail.length - 1}
        onClick={() => step(1)}
      />
      <small>▼</small>
      <div className="win7-breadcrumb-bar">
        <img width="16" src={win.icon} />
        {crumbs.map((c, i) => (
          <React.Fragment key={i}>
            <span>▸</span>
            <button
              onClick={() =>
                i < 2 ? openApp("controlpanel") : i === 2 ? nav() : find("")
              }
            >
              {c}
            </button>
          </React.Fragment>
        ))}
        <img
          src={shell("refresh")}
          title="刷新"
          onClick={() => {
            find("");
            pick("");
            drop("");
          }}
        />
      </div>
      <div className="win7-explorer-search">
        <input
          aria-label="搜索"
          value={query}
          placeholder={programs ? "搜索程序和功能" : "搜索控制面板"}
          onChange={(e) => {
            find(e.target.value);
            pick("");
          }}
        />
        <img src={shell("search")} />
      </div>
    </div>
  );
  const helpIcon = (
    <img className="m7-help" title="帮助" onClick={help} src={shell("help")} />
  );
  const menus: Record<string, React.ReactNode> = {
    "文件(F)": link("关闭", () => closeWindow(win.id)),
    "编辑(E)": link("查找", () =>
      document
        .querySelector<HTMLInputElement>(
          '[data-program="' + app + '"] .m7-address input',
        )
        ?.focus(),
    ),
    "查看(V)": link("刷新", () => find("")),
    "工具(T)": link("控制面板", () => openApp("controlpanel")),
    "帮助(H)": link("查看帮助", help),
    组织: (
      <>
        {link("按名称排序", () => order({ col: 0, dir: 1 }))}
        {link("按安装时间排序", () => order({ col: 2, dir: -1 }))}
      </>
    ),
  };
  const item = (name: string) => (
    <span
      key={name}
      className="m7-menuitem"
      onClick={(e) => {
        e.stopPropagation();
        drop(name === menu ? "" : name);
      }}
    >
      {name}
      {name === "组织" ? "　▾" : ""}
      {menu === name && <div className="m7-popup">{menus[name]}</div>}
    </span>
  );
  return (
    <Win7Window win={win} useWin7BodyControls glassHeader={glass}>
      <div className={"m7-root " + app} onClick={() => drop("")}>
        {!up && (
          <div className="m7-menubar">
            {Object.keys(menus).slice(0, 5).map(item)}
          </div>
        )}
        <section className="m7">
          <aside>
            <div className="m7-home">
              {link("控制面板主页", () => openApp("controlpanel"))}
            </div>
            {page && link(title, () => nav())}
            {sidebar}
            {!programs && (
              <div className="m7-see">
                <span>另请参阅</span>
                {up ? (
                  <>
                    {link("安装更新", () => nav("installed"))}
                    <div className="m7-shield">
                      <img src={shell("anytime")} />
                      {link("Windows Anytime Upgrade", () => openApp("system"))}
                    </div>
                  </>
                ) : (
                  <>
                    {link("操作中心", () => openApp("system"))}
                    {link("网络和共享中心", () => openApp("networkcenter"))}
                  </>
                )}
              </div>
            )}
          </aside>
          <main
            className={programs && page !== "features" ? "m7-programs" : ""}
          >
            {!programs && helpIcon}
            {!programs && query ? (
              <>
                <h2>搜索结果</h2>
                {Object.entries(pages)
                  .filter(
                    ([id, t]) =>
                      t.includes(query) &&
                      (up
                        ? [
                            "history",
                            "settings",
                            "installed",
                            "pick",
                            "hidden",
                            "faq",
                          ]
                        : ["allow", "switch", "reset"]
                      ).includes(id),
                  )
                  .map(([id, t]) => (
                    <p key={id}>{link(t, () => nav(id))}</p>
                  ))}
                {link("清除搜索", () => find(""))}
              </>
            ) : up ? (
              <>
                <h2>
                  {page === "history"
                    ? "查看更新历史记录"
                    : page === "settings"
                      ? "选择 Windows 安装更新的方式"
                      : page === "installed"
                        ? "卸载更新"
                        : page === "pick"
                          ? "选择要安装的更新"
                          : pages[page] || "Windows Update"}
                </h2>
                {page === "faq" ? (
                  <>
                    <h3>如何检查更新？</h3>
                    <p>
                      单击左侧的“检查更新”，然后选择要安装的更新。部分更新需要重新启动计算机。
                    </p>
                    {link("查看更新历史记录", () => nav("history"))}
                  </>
                ) : page === "hidden" ? (
                  <p>没有隐藏的更新可供还原。</p>
                ) : page === "settings" ? (
                  <>
                    <h3>重要更新</h3>
                    <select
                      value={auto}
                      onChange={(e) => choose(e.target.value)}
                    >
                      {choices.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                    <p>自动安装时间　每天　3:00</p>
                    <button
                      onClick={() => {
                        update({ automatic: auto });
                        nav();
                      }}
                    >
                      确定
                    </button>
                  </>
                ) : page === "installed" || page === "history" ? (
                  <>
                    {page === "history" ? (
                      <table>
                        <thead>
                          <tr>
                            <th>名称</th>
                            <th>状态</th>
                            <th>安装日期</th>
                          </tr>
                        </thead>
                        <tbody>
                          {m.history.map((x, i) => {
                            const [date, status, id] = x.split("　");
                            return (
                              <tr key={i}>
                                <td>Windows 7 ({id})</td>
                                <td>{status}</td>
                                <td>{date}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    ) : (
                      patches
                        .filter(([id]) => m.updates.includes(id))
                        .map(([id, name]) => (
                          <p key={id}>
                            {name} ({id}){" "}
                            <button
                              onClick={() => {
                                update({
                                  updates: m.updates.filter((x) => x !== id),
                                  history: [
                                    stamp() + "　已卸载　" + id,
                                    ...m.history,
                                  ],
                                  pending: true,
                                });
                                tick([...checks, id]);
                                record(
                                  entry(
                                    "WindowsUpdateClient",
                                    20,
                                    "已卸载 " + id,
                                  ),
                                );
                              }}
                            >
                              卸载
                            </button>
                          </p>
                        ))
                    )}
                    {!(page === "history" ? m.history : m.updates).length && (
                      <p>没有可显示的记录。</p>
                    )}
                  </>
                ) : !service || !connected ? (
                  header(
                    "065",
                    "Windows 无法搜索新更新",
                    <>
                      {!service
                        ? "Windows Update 服务未运行。"
                        : "请检查网络连接和防火墙设置。"}
                      <br />
                      错误代码　{!service ? "80070422" : "80072EE7"}
                    </>,
                    false,
                  )
                ) : busy ? (
                  header(
                    "062",
                    "正在" + busy + "更新...",
                    <>
                      <div role="progressbar" className="m7-progress" />
                      <button className="m7-cancel" onClick={() => work("")}>
                        取消
                      </button>
                    </>,
                  )
                ) : m.pending ? (
                  header(
                    "063",
                    "请重新启动计算机以完成更新安装",
                    <button onClick={() => setPowerMode("restarting")}>
                      立即重新启动
                    </button>,
                  )
                ) : !m.checked ? (
                  header(
                    "062",
                    "检查计算机的更新",
                    <>
                      <p>始终安装最新的更新，以增强计算机的安全性和性能。</p>
                      <button onClick={scan}>检查更新</button>
                    </>,
                  )
                ) : pending.length ? (
                  <>
                    {page === "pick"
                      ? pending.map(([id, name, mb]) => (
                          <p key={id}>
                            <label>
                              <input
                                type="checkbox"
                                checked={checks.includes(id)}
                                onChange={(e) =>
                                  tick(
                                    e.target.checked
                                      ? [...checks, id]
                                      : checks.filter((x) => x !== id),
                                  )
                                }
                              />
                              {name} ({id})　{mb} MB
                            </label>
                          </p>
                        ))
                      : header(
                          "064",
                          "更新可用",
                          link(pending.length + " 个重要更新可用", () =>
                            nav("pick"),
                          ),
                        )}
                    <p>
                      已选择 {chosen.length} 个更新，共{" "}
                      {chosen.reduce((n, p) => n + Number(p[2]), 0).toFixed(1)}{" "}
                      MB。　
                      <button
                        disabled={!chosen.length}
                        onClick={() => work("安装")}
                      >
                        安装更新
                      </button>
                    </p>
                  </>
                ) : (
                  header(
                    "063",
                    "Windows 是最新的",
                    <button onClick={scan}>检查更新</button>,
                  )
                )}
                {!page && (
                  <>
                    <div className="m7-info">
                      <span>最近检查更新的时间:</span>
                      <span>
                        {m.checkedAt || (m.checked ? "今天" : "从未")}
                      </span>
                      <span>安装更新的时间:</span>
                      <span>
                        {m.history[0]?.slice(0, 16) ?? "从未"}　
                        {!!m.history.length &&
                          link("查看更新历史记录", () => nav("history"))}
                      </span>
                      <span>接收更新:</span>
                      <span>仅适用于 Windows。</span>
                    </div>
                    <div className="m7-more">
                      获取其他 Microsoft 产品的更新。
                      {link("查找详细信息", () => nav("faq"))}
                    </div>
                  </>
                )}
              </>
            ) : fw ? (
              <>
                <h2>
                  {page === "allow"
                    ? "允许程序通过 Windows 防火墙进行通信"
                    : page === "switch"
                      ? "自定义每类网络的设置"
                      : page === "reset"
                        ? "还原默认设置"
                        : "使用 Windows 防火墙帮助保护您的计算机"}
                </h2>
                {!service ? (
                  header(
                    "071",
                    "Windows 防火墙服务未运行",
                    link("打开服务", () => openApp("services")),
                    false,
                  )
                ) : page === "reset" ? (
                  <>
                    <p>将删除对所有网络位置所做的防火墙设置更改。</p>
                    <button
                      onClick={() => {
                        update({
                          private: true,
                          public: true,
                          silent: [],
                          blocked: [],
                        });
                        nav();
                      }}
                    >
                      还原默认设置
                    </button>
                  </>
                ) : page === "allow" ? (
                  <>
                    <p>
                      选择允许访问网络的程序。取消选中将阻止此程序在相应网络上连接。
                    </p>
                    <table>
                      <thead>
                        <tr>
                          <th>名称</th>
                          <th>家庭/工作</th>
                          <th>公用</th>
                        </tr>
                      </thead>
                      <tbody>
                        {firewallApps
                          .filter(([id]) => !m.removed.includes(id))
                          .map(([id, name]) => (
                            <tr key={id}>
                              <td>
                                <img
                                  src={
                                    id === "chrome"
                                      ? icons.chrome
                                      : id === "ie"
                                        ? icons.ie
                                        : shell("icon")
                                  }
                                />
                                {name}
                              </td>
                              {profiles.map(([key]) => {
                                const flag = key + "-" + id;
                                return (
                                  <td key={key}>
                                    <input
                                      type="checkbox"
                                      aria-label={name + " " + key}
                                      checked={!m.blocked.includes(flag)}
                                      onChange={(e) => {
                                        update({
                                          blocked: e.target.checked
                                            ? m.blocked.filter(
                                                (x) => x !== flag,
                                              )
                                            : [...m.blocked, flag],
                                        });
                                        record(
                                          entry(
                                            "Windows Firewall",
                                            4947,
                                            "更改规则 " + name,
                                          ),
                                        );
                                      }}
                                    />
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </>
                ) : (
                  <>
                    {!page && (
                      <>
                        <p>
                          Windows 防火墙可以帮助阻止黑客或恶意软件通过 Internet
                          或网络访问您的计算机。
                        </p>
                        <p>{link("防火墙如何帮助保护计算机?", help)}</p>
                        <p>
                          {link("什么是网络位置?", () =>
                            openApp("networkcenter"),
                          )}
                        </p>
                      </>
                    )}
                    {profiles.map(([key, label]) => {
                      const active =
                          settings.wifiConnected && key === m.profile,
                        home = key === "private";
                      const visible = page === "switch" || expanded[key];
                      return (
                        <details
                          className="m7-profile"
                          key={key}
                          open={visible}
                        >
                          <summary
                            className={"m7-summary " + (!m[key] ? "off" : "")}
                            onClick={(e) => {
                              e.preventDefault();
                              expand({ ...expanded, [key]: !expanded[key] });
                            }}
                          >
                            <img
                              width="24"
                              src={
                                "/edition/" + (m[key] ? "074" : "071") + ".png"
                              }
                            />
                            {home ? "家庭或工作(专用)网络(O)" : "公用网络(P)"}
                            <span>{active ? "已连接" : "未连接"}</span>
                            <img
                              width="20"
                              src={shell(visible ? "collapse" : "expand")}
                            />
                          </summary>
                          {visible &&
                            (page === "switch" ? (
                              <div className="m7-toggle">
                                {[true, false].map((on) => (
                                  <p key={String(on)}>
                                    <label>
                                      <input
                                        type="radio"
                                        name={key}
                                        checked={m[key] === on}
                                        onChange={() => {
                                          update({ [key]: on });
                                          record(
                                            entry(
                                              "Windows Firewall",
                                              4950,
                                              label + (on ? "开启" : "关闭"),
                                            ),
                                          );
                                        }}
                                      />
                                      {on
                                        ? "启用 Windows 防火墙"
                                        : "关闭 Windows 防火墙（不推荐）"}
                                    </label>
                                  </p>
                                ))}
                                <label>
                                  <input
                                    type="checkbox"
                                    disabled={!m[key]}
                                    checked={!(m.silent || []).includes(key)}
                                    onChange={(e) =>
                                      update({
                                        silent: e.target.checked
                                          ? (m.silent || []).filter(
                                              (k) => k !== key,
                                            )
                                          : [...(m.silent || []), key],
                                      })
                                    }
                                  />
                                  Windows 防火墙阻止新程序时通知我
                                </label>
                              </div>
                            ) : (
                              <>
                                <div className="m7-network">
                                  {home
                                    ? "家庭或工作网络，在这些网络中，您知道并信任这些人和设备"
                                    : "公共场所(例如机场或咖啡店)中的网络"}
                                </div>
                                <div className="m7-facts">
                                  <span>Windows 防火墙状态:</span>
                                  <span>{m[key] ? "启用" : "关闭"}</span>
                                  <span>传入连接:</span>
                                  <span>
                                    {m[key]
                                      ? "阻止所有与未在允许程序列表中的程序的连接"
                                      : "允许"}
                                  </span>
                                  <span>
                                    活动的{home ? "专用" : "公用"}网络:
                                  </span>
                                  <div>
                                    {active ? (
                                      <>
                                        <img src={icons.netHouse} />
                                        　网络
                                      </>
                                    ) : (
                                      link("切换到此网络位置", () => {
                                        update({ profile: key });
                                        expand({
                                          private: home,
                                          public: !home,
                                        });
                                      })
                                    )}
                                  </div>
                                  <span>通知状态:</span>
                                  <span>
                                    {m.silent?.includes(key)
                                      ? "不通知我"
                                      : "Windows 防火墙阻止新程序时通知我"}
                                  </span>
                                </div>
                              </>
                            ))}
                        </details>
                      );
                    })}
                  </>
                )}
                {page && <button onClick={() => nav()}>确定</button>}
              </>
            ) : page === "features" ? (
              <>
                <h2>打开或关闭 Windows 功能</h2>
                <p>若要启用或禁用服务，请打开服务管理器。</p>
                {link("服务", () => openApp("services"))}
              </>
            ) : (
              <>
                <div className="m7-description">
                  <h2>{restore ? "重新安装已卸载的程序" : "卸载或更改程序"}</h2>
                  <p>
                    {restore
                      ? "请选择要恢复的程序。"
                      : "若要卸载程序，请从列表中将其选中，然后单击“卸载”、“更改”或“修复”。"}
                  </p>
                </div>
                <div className="m7-tools">
                  {item("组织")}
                  {current &&
                    link(restore ? "重新安装" : "卸载/更改", () =>
                      confirm(true),
                    )}
                  <img
                    src={shell("views")}
                    title="更改视图"
                    onClick={() => density(!compact)}
                  />
                  ▾　{helpIcon}
                </div>
                <div className="m7-list">
                  <table className={compact ? "" : "large"}>
                    <thead>
                      <tr>
                        {["名称", "发布者", "安装时间", "大小", "版本"].map(
                          (t, i) => (
                            <th
                              key={i}
                              aria-sort={
                                sort.col !== i
                                  ? "none"
                                  : sort.dir === 1
                                    ? "ascending"
                                    : "descending"
                              }
                              onClick={() =>
                                order({
                                  col: i,
                                  dir: sort.col === i ? -sort.dir : 1,
                                })
                              }
                            >
                              {t}
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map(
                        ([id, name, publisher, version, size, icon, date]) => (
                          <tr
                            key={id}
                            tabIndex={0}
                            className={selected === id ? "picked" : ""}
                            onClick={() => pick(id)}
                            onDoubleClick={() => {
                              pick(id);
                              confirm(true);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === "Delete") {
                                pick(id);
                                confirm(true);
                              }
                            }}
                          >
                            <td title={name}>
                              <img src={icon} />
                              {name}
                            </td>
                            <td>{publisher}</td>
                            <td>{date}</td>
                            <td>{size} MB</td>
                            <td>{version}</td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                  {!rows.length && (
                    <p className="text-center text-gray-500">
                      {query
                        ? "没有与搜索条件匹配的项。"
                        : "没有可显示的程序。"}
                    </p>
                  )}
                </div>
                <div className="m7-details">
                  <img src={current?.[5] || "/edition/079.png"} width="42" />
                  <div>
                    {current ? (
                      <>
                        {current[2]}　<span>产品版本:</span> {current[3]}
                        <br />
                        {current[1]}　　 <span>大小:</span> {current[4]} MB
                      </>
                    ) : (
                      <>
                        {restore ? "可重新安装的程序" : "当前安装的程序"}　
                        <span>总大小:</span>{" "}
                        {listed
                          .reduce((n, v) => n + Number(v[4]), 0)
                          .toFixed(1)}{" "}
                        MB
                        <br />
                        {listed.length} 个程序
                      </>
                    )}
                  </div>
                </div>
                {ask && current && (
                  <div className="m7-confirm">
                    <div className="window active">
                      <div className="title-bar">
                        <div className="title-bar-text">程序和功能</div>
                      </div>
                      <div className="window-body">
                        <p>
                          确定要{restore ? "重新安装" : "卸载"} {current[1]}{" "}
                          吗？
                        </p>
                        {!restore && (
                          <p>
                            该程序会关闭。未保存的更改将丢失，已保存的文档将保留。
                          </p>
                        )}
                        <button onClick={install}>是(Y)</button>{" "}
                        <button onClick={() => confirm(false)}>否(N)</button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </main>
        </section>
      </div>
    </Win7Window>
  );
}
