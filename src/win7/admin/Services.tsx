import React, { useState } from "react";
import {
  Frame,
  Split,
  Node,
  Icon,
  Grid,
  Tabs,
  Dialog,
  useOrder,
  useMenu,
  type Action,
  exportText,
} from "./ui";
import { entry, type Service, type Mode } from "./model";
import { useOS } from "../OSContext";
const account = (s: Service) =>
  [
    "AudioSrv",
    "AudioEndpointBuilder",
    "FontCache",
    "EventLog",
    "UxSms",
    "Power",
    "WinDefend",
  ].includes(s.name)
    ? "本地系统"
    : s.group === "NetworkService"
      ? "网络服务"
      : s.group.startsWith("LocalService")
        ? "本地服务"
        : "本地系统";
const fields = (s: Service) => [
  s.desc,
  s.description,
  s.status === "正在运行" ? "已启动" : s.status === "已暂停" ? "已暂停" : "",
  s.mode,
  account(s),
];
const cols: [string, number][] = [
  ["名称", 251],
  ["描述", 49],
  ["状态", 49],
  ["启动类型", 73],
  ["登录为", 91],
];
export function Services() {
  const { system, setSystem, record } = useOS(),
    order = useOrder(),
    menu = useMenu();
  const [selected, pick] = useState(""),
    [extended, expand] = useState(true),
    [tree, toggle] = useState(true);
  const [dialog, open] = useState(false),
    [tab, setTab] = useState(0),
    [mode, setMode] = useState<Mode>("手动");
  const rows = [...system.services].sort((a, b) =>
    order.compare(fields(a), fields(b)),
  );
  const choice = rows.find((s) => s.name === selected);
  function change(s: Service, patch: Partial<Service>, restart = false) {
    setSystem((prev) => ({
      ...prev,
      services: prev.services.map((row) =>
        row.name === s.name ? { ...row, ...patch } : row,
      ),
    }));
    if (restart)
      record(
        entry(
          "Service Control Manager",
          7036,
          s.desc + " 服务处于 已停止 状态。",
        ),
      );
    record(
      entry(
        "Service Control Manager",
        patch.mode ? 7040 : 7036,
        s.desc +
          (patch.mode
            ? " 服务启动类型已更改为 " + patch.mode
            : " 服务处于 " + patch.status + " 状态。"),
      ),
    );
  }
  function actions(s?: Service): Action[] {
    const running = s?.status === "正在运行",
      paused = s?.status === "已暂停",
      enabled = s && s.mode !== "禁用";
    const protect =
      s &&
      ["RpcSs", "DcomLaunch", "PlugPlay", "Power", "EventLog"].includes(s.name);
    return [
      [
        "启动(S)",
        enabled && !running && !paused
          ? () => change(s, { status: "正在运行" })
          : undefined,
        "play",
      ],
      [
        "停止(O)",
        s && !protect && (running || paused)
          ? () => change(s, { status: "已停止" })
          : undefined,
        "stop",
      ],
      [
        "暂停(U)",
        s && !protect && running
          ? () => change(s, { status: "已暂停" })
          : undefined,
        "pause",
      ],
      [
        "恢复(M)",
        enabled && paused ? () => change(s, { status: "正在运行" }) : undefined,
        "resume",
      ],
      [
        "重新启动(E)",
        enabled && !protect && running
          ? () => change(s, { status: "正在运行" }, true)
          : undefined,
        "refresh",
        true,
      ],
      [
        "属性(R)",
        s
          ? () => {
              pick(s.name);
              setTab(0);
              setMode(s.mode);
              open(true);
            }
          : undefined,
        "props",
      ],
    ];
  }
  const action = actions(choice),
    save: Action = [
      "导出列表...",
      () =>
        exportText(
          "服务.txt",
          [cols.map((c) => c[0]), ...rows.map(fields)]
            .map((row) => row.join("\t"))
            .join("\r\n"),
        ),
      "export",
    ];
  const content = (
    <div className="mc-col mc-services">
      <div className="mc-service-head">
        <Icon id="services" /> 服务(本地)
      </div>
      <div className="mc-flex">
        {extended && (
          <aside className="mc-scroll">
            <b>{choice?.desc || "选择一个项目查看它的描述。"}</b>
            {choice && (
              <>
                <div style={{ margin: "22px 0 36px" }}>
                  {action.slice(0, 5).map(
                    ([label, click]) =>
                      click && (
                        <div key={label}>
                          <a onClick={click}>{label.split("(")[0]}</a>此服务
                        </div>
                      ),
                  )}
                </div>
                <div>描述:</div>
                {choice.description}
              </>
            )}
          </aside>
        )}
        <div className="mc-col mc-svc-list">
          <Grid cols={cols} {...order}>
            {rows.map((s) => (
              <tr
                key={s.name}
                className={choice === s ? "sel" : ""}
                onClick={() => pick(s.name)}
                onContextMenu={(e) => {
                  pick(s.name);
                  menu(e, actions(s));
                }}
                onDoubleClick={actions(s)[5][1]}
              >
                {fields(s).map((f, i) => (
                  <td key={i} title={f}>
                    {i === 0 && <Icon id="services" />}
                    {f}
                  </td>
                ))}
              </tr>
            ))}
          </Grid>
        </div>
      </div>
      <div className="mc-service-tabs">
        {["扩展", "标准"].map((v, i) => (
          <button
            className={extended === (i === 0) ? "sel" : ""}
            key={v}
            onClick={() => expand(!i)}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <Frame
      tree={() => toggle(!tree)}
      file={[save]}
      actions={[...action, save]}
      view={[[extended ? "标准" : "扩展", () => expand(!extended)]]}
      before={[
        ["属性", action[5][1], "print"],
        ["刷新", () => pick(selected), "svcRefresh"],
        save,
      ]}
      toolbar={action.slice(0, 4)}
      onKey={(e) => {
        if (e.key === "Enter") action[5][1]?.();
        if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
          const row = rows.find((s) =>
            s.desc.toLowerCase().startsWith(e.key.toLowerCase()),
          );
          if (row) {
            pick(row.name);
            e.currentTarget
              .querySelectorAll("tbody tr")
              [rows.indexOf(row)]?.scrollIntoView({ block: "nearest" });
          }
        }
      }}
    >
      {tree ? (
        <Split size={122} min={60}>
          <div className="mc-tree">
            <Node
              id="services"
              name="服务(本地)"
              active
              select={() => pick("")}
            />
          </div>
          {content}
        </Split>
      ) : (
        content
      )}
      {choice && dialog && (
        <Dialog
          title={choice.desc + " 的属性(本地计算机)"}
          icon="services"
          close={() => open(false)}
          ok={() => {
            if (mode !== choice.mode) change(choice, { mode });
            open(false);
          }}
          extra={
            <button
              type="button"
              style={{ order: 1 }}
              disabled={choice.mode === mode}
              onClick={() => change(choice, { mode })}
            >
              应用(A)
            </button>
          }
        >
          <Tabs
            tabs={["常规", "登录", "恢复", "依存关系"]}
            index={tab}
            set={setTab}
          />
          <section>
            {tab === 0 ? (
              <>
                <p>服务名称　　{choice.name}</p>
                <p>显示名称　　{choice.desc}</p>
                <label>
                  描述(D)　
                  <textarea readOnly rows={3} value={choice.description} />
                </label>
                <p>可执行文件的路径</p>
                <div style={{ userSelect: "text" }}>
                  C:\Windows\System32\
                  {choice.name === "Spooler"
                    ? "spoolsv.exe"
                    : choice.name === "WSearch"
                      ? "SearchIndexer.exe"
                      : "svchost.exe -k " + choice.group}
                </div>
                <label>
                  启动类型(E)　
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as Mode)}
                  >
                    {["自动(延迟启动)", "自动", "手动", "禁用"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <hr />
                <p>服务状态　　{choice.status}</p>
                <div style={{ display: "flex", gap: 4 }}>
                  {action.slice(0, 4).map(([label, click]) => (
                    <button
                      type="button"
                      key={label}
                      disabled={!click}
                      onClick={click}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </>
            ) : tab === 1 ? (
              <p>登录身份　{account(choice)}</p>
            ) : tab === 2 ? (
              <p>
                第一次失败　重新启动服务
                <br />
                第二次失败　重新启动服务
                <br />
                后续失败　　不操作
              </p>
            ) : (
              <>
                <p>此服务依赖下列系统组件</p>
                {choice.name !== "RpcSs" && (
                  <p>
                    <Icon id="services" /> Remote Procedure Call (RPC)
                  </p>
                )}
                {choice.name === "AudioSrv" && (
                  <p>
                    <Icon id="services" />
                    Windows Audio Endpoint Builder
                  </p>
                )}
              </>
            )}
          </section>
        </Dialog>
      )}
    </Frame>
  );
}
