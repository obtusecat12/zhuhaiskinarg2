import React, { useEffect, useRef, useState } from "react";
import { useOS } from "../OSContext";
import { entry } from "../admin/model";
import { freeName, stamp } from "../cmd/files";
import { WIN7_ICONS as icons } from "../assets";
import { blocked, running, type ToolID } from "../maintenance";
import "./maintenance.css";
export { Keyboard } from "./Keyboard";

const packages = [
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
  view,
}: {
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
  const [page, show] = useState(view || ""),
    [selected, pick] = useState(""),
    [ask, confirm] = useState(false),
    [busy, work] = useState(""),
    [query, find] = useState("");
  const [checks, tick] = useState(patches.map((p) => p[0]));
  const [auto, choose] = useState(m.automatic);
  function update(p: Partial<typeof m>) {
    setSystem((s) => ({ ...s, maintenance: { ...s.maintenance, ...p } }));
  }
  useEffect(() => {
    if (view) show(view);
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
        update({ checked: true });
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
      show("");
    }, 1250);
    return () => clearTimeout(timer);
  }, [busy, service, connected]);
  function nav(s = "") {
    pick("");
    confirm(false);
    show(s);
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
  const listed = packages.filter(([id]) => m.removed.includes(id) === restore);
  const current = listed.find((p) => p[0] === selected);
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
    <div
      className="m7-banner"
      style={{ borderLeftColor: ok ? "#66a929" : "#c22" }}
    >
      <img width="45" src={"/edition/" + img + ".png"} />
      <div>
        <h3>{text}</h3>
        {body}
      </div>
    </div>
  );
  const sidebar = up
    ? [
        link("检查更新", scan),
        link("更改设置", () => nav("settings")),
        link("查看更新历史记录", () => nav("history")),
        link("已安装的更新", () => nav("installed")),
      ]
    : fw
      ? [
          link("允许程序或功能通过 Windows 防火墙", () => nav("allow")),
          link("打开或关闭 Windows 防火墙", () => nav("switch")),
          link("还原默认设置", () => nav("reset")),
          link("高级设置", () => nav("allow")),
        ]
      : [
          link("查看已安装的更新", () =>
            openApp("update", { view: "installed" }),
          ),
          link(restore ? "卸载程序" : "重新安装已卸载的程序", () =>
            nav(restore ? "" : "restore"),
          ),
        ];
  return (
    <section className="m7">
      <aside>
        {link("控制面板主页", () => openApp("controlpanel"))}
        <br />
        {page &&
          link(
            up ? "Windows Update" : fw ? "Windows 防火墙" : "程序和功能",
            () => nav(),
          )}
        {sidebar}
        <div style={{ marginTop: "auto" }}>
          另请参阅{link("服务", () => openApp("services"))}
          {link("操作中心 · 系统", () => openApp("system"))}
        </div>
      </aside>
      <main>
        {up ? (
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
                      : "获取计算机的更新"}
            </h2>
            {page === "settings" ? (
              <>
                <h3>重要更新</h3>
                <select value={auto} onChange={(e) => choose(e.target.value)}>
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
                {page === "history"
                  ? m.history.map((x, i) => <p key={i}>{x}</p>)
                  : patches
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
                      ))}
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
                "正在" + busy + "更新…",
                <>
                  <progress />
                  <button onClick={() => work("")}>取消</button>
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
              <div style={{ marginTop: 28, lineHeight: "26px" }}>
                最近检查更新的时间　　 {m.checked ? "今天" : "从未"}
                <br />
                更新安装时间　　　　　 {m.history[0]?.slice(0, 16) ?? "从未"}　
                {link("查看更新历史记录", () => nav("history"))}
                <br />
                接收更新　　　　　　　 {m.automatic}
              </div>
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
                    update({ private: true, public: true, blocked: [] });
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
                          <td>{name}</td>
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
                                        ? m.blocked.filter((x) => x !== flag)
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
                <p>
                  Windows 防火墙可以帮助阻止黑客或恶意软件通过 Internet
                  或网络访问您的计算机。
                </p>
                {profiles.map(([key, label]) => {
                  const active = settings.wifiConnected && key === m.profile;
                  return (
                    <div
                      key={key}
                      className="m7-profile"
                      style={{ borderLeftColor: m[key] ? "#64ae22" : "#c22" }}
                    >
                      <div>
                        <img
                          width="24"
                          src={"/edition/" + (m[key] ? "074" : "071") + ".png"}
                        />
                        {label}
                        <span style={{ marginLeft: "auto" }}>
                          {active ? "已连接" : "未连接"}
                        </span>
                      </div>
                      {page === "switch" ? (
                        [true, false].map((on) => (
                          <p key={String(on)}>
                            <label>
                              <input
                                name={key}
                                type="radio"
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
                        ))
                      ) : active ? (
                        <p>
                          Windows 防火墙状态　　　　　{" "}
                          {m[key] ? "启用" : "关闭"}
                          <br />
                          传入连接　　　　　　　　　　{" "}
                          {m[key] ? "阻止未在允许列表中的程序" : "允许"}
                          <br />
                          活动网络　　　　　　　　　　 网络
                        </p>
                      ) : (
                        <p>
                          {link("切换到此网络位置", () =>
                            update({ profile: key }),
                          )}
                        </p>
                      )}
                    </div>
                  );
                })}
              </>
            )}
            {page && <button onClick={() => nav()}>确定</button>}
          </>
        ) : (
          <>
            <h2>{restore ? "重新安装已卸载的程序" : "卸载或更改程序"}</h2>
            <p>
              {restore
                ? "请选择要恢复的程序。"
                : "若要卸载程序，请从列表中将其选中，然后单击“卸载”或“更改”。"}
            </p>
            <div className="m7-list">
              <div className="m7-tools">
                组织 ▾　│　
                {current &&
                  link(restore ? "重新安装" : "卸载/更改", () => confirm(true))}
                <input
                  placeholder="搜索程序和功能"
                  value={query}
                  onChange={(e) => {
                    find(e.target.value);
                    pick("");
                  }}
                />
              </div>
              <table>
                <thead>
                  <tr>
                    {["名称", "发布者", "安装时间", "大小", "版本"].map((n) => (
                      <th key={n}>{n}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {listed
                    .filter((p) =>
                      p.join(" ").toLowerCase().includes(query.toLowerCase()),
                    )
                    .map(([id, name, publisher, version, size, icon], i) => (
                      <tr
                        key={id}
                        className={id === selected ? "picked" : ""}
                        onClick={() => pick(id)}
                        onDoubleClick={() => {
                          pick(id);
                          confirm(true);
                        }}
                      >
                        <td>
                          <img src={icon} />
                          {name}
                        </td>
                        <td>{publisher}</td>
                        <td>
                          2016/1{Math.floor(i / 3)}/{12 + i}
                        </td>
                        <td>{size} MB</td>
                        <td>{version}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <div className="m7-details">
              <img src={current?.[5] || "/edition/079.png"} width="40" />
              {current
                ? current[1] + "　产品版本 " + current[3]
                : "当前安装的程序　" +
                  listed.length +
                  " 个程序　总大小 " +
                  listed.reduce((n, p) => n + Number(p[4]), 0).toFixed(1) +
                  " MB"}
            </div>
            {ask && current && (
              <div className="m7-confirm">
                <div className="window active">
                  <div className="title-bar">
                    <div className="title-bar-text">程序和功能</div>
                  </div>
                  <div className="window-body">
                    <p>
                      确定要{restore ? "重新安装" : "卸载"} {current[1]} 吗？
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
  );
}
