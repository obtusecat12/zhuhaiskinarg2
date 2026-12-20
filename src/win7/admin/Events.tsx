import React, { useState } from "react";
import { useOS } from "../OSContext";
import {
  Frame,
  Split,
  Node,
  Icon,
  Grid,
  Tabs,
  Dialog,
  useMenu,
  useOrder,
  useTrail,
  type Action,
  exportText,
} from "./ui";
import { channels, entry, type LogEntry } from "./model";
import type { Glyph } from "./icons";

const glyph = { 信息: "info", 警告: "warn", 错误: "err", 关键: "err" } as const;
const fields = (e: LogEntry) => [
  e.level,
  e.time,
  e.source,
  String(e.code),
  "无",
];
const headers: [string, number][] = [
  ["级别", 128],
  ["日期和时间", 174],
  ["来源", 92],
  ["事件 ID", 76],
  ["任务类别", 92],
];
const full = (e: LogEntry) => fields(e).join("\t") + "\t" + e.message;
function Details({ item }: { item: LogEntry }) {
  const [tab, set] = useState(0);
  return (
    <div className="mc-col mc-details">
      <Tabs tabs={["常规", "详细信息"]} index={tab} set={set} />
      <div
        className="mc-page"
        style={{ flex: 1, minHeight: 0, userSelect: "text" }}
      >
        {tab === 0 ? (
          <>
            <div className="mc-message">{item.message}</div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "minmax(82px,1fr) 1.5fr minmax(85px,1fr) 1.5fr",
                rowGap: 6,
              }}
            >
              {[
                "日志名称(M):",
                item.channel,
                "",
                "",
                "来源(S):",
                item.source,
                "记录时间(D):",
                item.time,
                "事件 ID(E):",
                item.code,
                "任务类别(Y):",
                "无",
                "级别(L):",
                item.level,
                "关键字(K):",
                "经典",
                "用户(U):",
                "暂缺",
                "计算机(R):",
                "WIN7-PC",
              ].map((s, i) => (
                <span
                  key={i}
                  title={String(s)}
                  style={{
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {s}
                </span>
              ))}
            </div>
          </>
        ) : (
          <pre style={{ whiteSpace: "pre-wrap" }}>
            {JSON.stringify(item, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}
export function EventViewer() {
  const { system, setSystem, record, notify } = useOS(),
    menu = useMenu(),
    order = useOrder(-1);
  const { key, go, history } = useTrail("系统");
  const [showTree, tree] = useState(true),
    [showPane, pane] = useState(true),
    [details, detail] = useState(true),
    [expand, toggle] = useState(true);
  const [selected, pick] = useState(0),
    [dialog, set] = useState(""),
    [term, query] = useState(""),
    [filter, apply] = useState({ level: "", code: "", source: "" }),
    [draft, edit] = useState(filter);
  const filtered = Object.values(filter).some(Boolean);
  const logs = system.events
    .filter((e) =>
      key === "自定义视图"
        ? e.level !== "信息"
        : key === "事件查看器(本地)" || e.channel === key,
    )
    .filter(
      (e) =>
        (!filter.level || e.level === filter.level) &&
        (!filter.source ||
          e.source.toLowerCase().includes(filter.source.toLowerCase())) &&
        (!filter.code || filter.code.split(/[,， ]+/).includes(String(e.code))),
    );
  if (order.index >= 0)
    logs.sort((a, b) => order.compare(fields(a), fields(b)));
  const chosen = logs.find((e) => e.seq === selected) || logs[0];
  const change = (id: string) => {
    go(id);
    pick(0);
    apply({ level: "", code: "", source: "" });
  };
  const open = () => {
    edit(filter);
    set("筛选当前日志");
  };
  const find = () => set("查找");
  const clear = () => set("清除日志");
  const save = () =>
    exportText(
      key + ".txt",
      [headers.map((c) => c[0]).join("\t") + "\t描述", ...logs.map(full)].join(
        "\r\n",
      ),
    );
  const props = () => set("事件属性");
  const saved = () => set("日志属性");
  const actions: Action[] = [
    ["筛选当前日志...", open, "filter"],
    ...(filtered
      ? [
          [
            "清除筛选器",
            () => apply({ level: "", code: "", source: "" }),
            "delete",
          ] as Action,
        ]
      : []),
    ["属性...", saved, "print"],
    ["查找...", find, "search"],
    ["将所有事件另存为...", save, "save"],
    ...(channels.includes(key)
      ? [["清除日志...", clear, "delete"] as Action]
      : []),
    ["刷新", () => pick(0), "refresh"],
  ];
  const specific = (item: LogEntry): Action[] => [
    ["事件属性", props, "props"],
    [
      "复制",
      () => {
        if (!navigator.clipboard) set("事件属性");
        else
          navigator.clipboard
            .writeText(full(item))
            .catch(() => set("事件属性"));
      },
      "copy",
    ],
    [
      "保存选择的事件...",
      () => exportText("事件" + item.code + ".txt", full(item)),
      "save",
    ],
  ];
  const left = (
    <div className="mc-tree mc-logtree">
      {(
        [
          ["事件查看器(本地)", "eventroot"],
          ["自定义视图", "folderfilter"],
          ["Windows 日志", "logfolder"],
          ["应用程序和服务日志", "windows"],
          ["订阅", "sub"],
        ] as [string, Glyph][]
      ).map(([name, id], i) => (
        <React.Fragment key={name}>
          <Node
            name={name}
            id={id}
            depth={i ? 1 : 0}
            active={key === name}
            select={() => change(name)}
            expanded={i === 2 ? expand : undefined}
            toggle={i === 2 ? () => toggle(!expand) : undefined}
          />
          {i === 2 &&
            expand &&
            channels.map((c) => (
              <Node
                key={c}
                depth={2}
                id={c === "转发事件" ? "forwarded" : "log"}
                name={c}
                active={key === c}
                select={() => change(c)}
              />
            ))}
        </React.Fragment>
      ))}
    </div>
  );
  const list = (
    <Grid cols={headers} {...order}>
      {logs.map((e) => (
        <tr
          key={e.seq}
          data-seq={e.seq}
          className={chosen === e ? "sel" : ""}
          onClick={() => pick(e.seq)}
          onDoubleClick={props}
          onContextMenu={(ev) => {
            pick(e.seq);
            menu(ev, specific(e));
          }}
        >
          {fields(e).map((s, i) => (
            <td key={i} title={s}>
              {i === 0 && <Icon id={glyph[e.level]} />}
              {s}
            </td>
          ))}
        </tr>
      ))}
    </Grid>
  );
  const header = chosen ? "事件 " + chosen.code + "，" + chosen.source : "";
  const center = (
    <div className="mc-col mc-events">
      <div className="mc-title">
        {key}　　
        {key !== "Windows 日志" &&
          (filtered ? "筛选的事件数: " : "事件数: ") + logs.length}
      </div>
      {key === "Windows 日志" ? (
        <Grid
          cols={[
            ["名称", 150],
            ["类型", 90],
            ["事件数", 80],
            ["大小", 110],
          ]}
        >
          {channels.map((c) => {
            const n = system.events.filter((e) => e.channel === c).length;
            return (
              <tr key={c} onDoubleClick={() => change(c)}>
                <td>
                  <Icon id="log" />
                  {c}
                </td>
                <td>管理</td>
                <td>{n}</td>
                <td>{n * 2} KB</td>
              </tr>
            );
          })}
        </Grid>
      ) : details && chosen ? (
        <Split vertical size={310} min={90} max={0.78}>
          {list}
          <div className="mc-col">
            <div className="mc-subhead">
              <button onClick={() => detail(false)}>✕</button>
              {header}
            </div>
            <Details item={chosen} />
          </div>
        </Split>
      ) : (
        list
      )}
    </div>
  );
  const links = (name: string, items: Action[]) => (
    <>
      <div className="mc-actions-title">{name}</div>
      {items.map(([label, fn, id]) => (
        <button key={label} onClick={fn} disabled={!fn}>
          <Icon id={id!} />
          {label}
        </button>
      ))}
    </>
  );
  const main = showTree ? (
    <Split size={189} max={0.5}>
      {left}
      {center}
    </Split>
  ) : (
    center
  );
  return (
    <Frame
      actions={actions}
      history={history}
      tree={() => tree(!showTree)}
      refresh={() => pick(0)}
      view={[
        ["显示/隐藏操作窗格", () => pane(!showPane)],
        ["预览窗格", () => detail(!details)],
      ]}
      toolbar={[
        ["筛选当前日志", open, "filter"],
        ["查找", find, "search"],
      ]}
      onKey={(e) => {
        if (e.ctrlKey && e.key === "f") {
          e.preventDefault();
          find();
        }
        if (e.key === "Enter" && chosen) props();
      }}
    >
      {showPane ? (
        <div className="mc-flex">
          {main}
          <aside className="mc-actions">
            <b>操作</b>
            {links(key, actions)}
            {chosen && links(header, specific(chosen))}
          </aside>
        </div>
      ) : (
        main
      )}
      {dialog === "日志属性" && (
        <Dialog title={"日志属性 - " + key} icon="log" close={() => set("")}>
          <section>
            <p>显示名称　{key}</p>
            <p>日志类型　管理</p>
            <p>
              事件数量　{system.events.filter((e) => e.channel === key).length}
            </p>
            <p>存储位置　此浏览器的虚拟系统存档</p>
            <p>全部日志最多保留 1,000 个事件，达到上限后覆盖最早的记录。</p>
          </section>
        </Dialog>
      )}
      {dialog === "事件属性" && chosen && (
        <Dialog width={530} title={header} icon="event" close={() => set("")}>
          <Details item={chosen} />
        </Dialog>
      )}
      {dialog === "筛选当前日志" && (
        <Dialog
          title={dialog}
          icon="filter"
          close={() => set("")}
          ok={() => {
            apply(draft);
            pick(0);
            set("");
          }}
        >
          <p>日志　{key}</p>
          <label>
            事件级别
            <select
              value={draft.level}
              onChange={(e) => edit({ ...draft, level: e.target.value })}
            >
              <option value="">所有级别</option>
              {Object.keys(glyph).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            事件来源
            <input
              data-no-ime
              value={draft.source}
              onChange={(e) => edit({ ...draft, source: e.target.value })}
            />
          </label>
          <label>
            事件 ID
            <input
              data-no-ime
              placeholder="所有事件 ID"
              value={draft.code}
              onChange={(e) => edit({ ...draft, code: e.target.value })}
            />
          </label>
          <p>可以使用逗号分隔多个事件 ID。</p>
        </Dialog>
      )}
      {dialog === "查找" && (
        <Dialog
          title={dialog}
          icon="search"
          close={() => set("")}
          submit="查找下一个"
          ok={() => {
            const start = logs.indexOf(chosen) + 1;
            const item = [...logs.slice(start), ...logs.slice(0, start)].find(
              (x) => full(x).toLowerCase().includes(term.toLowerCase()),
            );
            if (item) {
              pick(item.seq);
              document
                .querySelector('[data-seq="' + item.seq + '"]')
                ?.scrollIntoView({ block: "nearest" });
              set("");
            } else notify("事件查看器", "未找到指定的事件。");
          }}
        >
          <label>
            查找内容
            <input
              data-no-ime
              autoFocus
              value={term}
              onChange={(e) => query(e.target.value)}
            />
          </label>
        </Dialog>
      )}
      {dialog === "清除日志" && (
        <Dialog
          title={dialog}
          icon="warn"
          close={() => set("")}
          submit="清除"
          ok={() => {
            setSystem((s) => ({
              ...s,
              events: s.events.filter((e) => e.channel !== key),
            }));
            record(entry("EventLog", 104, key + " 日志文件已清除。"));
            set("");
          }}
        >
          确定要清除“{key}”的全部事件吗？
        </Dialog>
      )}
    </Frame>
  );
}
