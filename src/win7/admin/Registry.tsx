import React, { useState } from "react";
import {
  Frame,
  Split,
  Node,
  Dialog,
  Icon,
  Grid,
  useMenu,
  useOrder,
  type Action,
  exportText,
} from "./ui";
import { useOS } from "../OSContext";
import {
  getRegistry,
  advancedKey,
  desktopKey,
  servicePath,
  value,
  entry,
  registry,
  type RegValue,
  type Registry,
} from "./model";
const sep = String.fromCharCode(92),
  builtins = registry();
const numeric = (t: string) => t === "REG_DWORD" || t === "REG_QWORD";
export function numberData(input: string, type: string, hex: boolean) {
  if (!(hex ? /^[a-f\d]+$/i : /^\d+$/).test(input))
    throw Error("请输入有效的数值。");
  const n = BigInt((hex ? "0x" : "") + input);
  if (n >= 1n << BigInt(type === "REG_DWORD" ? 32 : 64))
    throw Error("数值超出范围。");
  return String(n);
}
const dataText = (v: RegValue) =>
  numeric(v.type)
    ? "0x" +
      BigInt(v.data)
        .toString(16)
        .padStart(v.type === "REG_DWORD" ? 8 : 16, "0") +
      " (" +
      v.data +
      ")"
    : v.data;
const pathOf = (key: string) => "计算机" + (key ? sep + key : "");
const ancestors = (path: string) =>
  path.split(sep).map((_, i, list) => list.slice(0, i).join(sep));
const types = [
  "REG_SZ",
  "REG_BINARY",
  "REG_DWORD",
  "REG_QWORD",
  "REG_MULTI_SZ",
  "REG_EXPAND_SZ",
] as const;
const labels = [
  "字符串值",
  "二进制值",
  "DWORD (32 位)值",
  "QWORD (64 位)值",
  "多字符串值",
  "可扩充字符串值",
];
const fields = (v: RegValue) => [v.name || "(默认)", v.type, dataText(v)];
export function RegistryEditor() {
  const { system, setSystem, updateSettings, settings, record, notify } =
      useOS(),
    menu = useMenu(),
    order = useOrder();
  const reg = getRegistry(system, settings);
  const scope = React.useRef<HTMLDivElement>(null);
  const [path, select] = useState(
      Object.hasOwn(reg, system.lastKey) ? system.lastKey : "",
    ),
    [expanded, set] = useState<string[]>(["", ...ancestors(path)]);
  const [selected, pick] = useState<string | null>(null),
    [dialog, open] = useState(""),
    [draft, edit] = useState<RegValue>(value("", "")),
    [name, rename] = useState(""),
    [error, fail] = useState(""),
    [hex, base] = useState(true),
    [term, query] = useState(""),
    [status, display] = useState(true);
  const keys = Object.keys(reg);
  const rows = path ? [...(reg[path] || [])] : [];
  const missing = path && !rows.some((v) => !v.name);
  if (missing) rows.unshift(value("", "(数值未设置)"));
  rows.sort((a, b) => order.compare(fields(a), fields(b)));
  const current = rows.find((v) => v.name === selected);
  function go(key: string, item: string | null = null) {
    select(key);
    pick(item);
    set((exp) => [...new Set([...exp, ...ancestors(key)])]);
    setSystem((s) => ({ ...s, lastKey: key }));
  }
  function tree(parent: string, depth: number): React.ReactNode {
    const list = keys.filter(
      (k) => k.split(sep).slice(0, -1).join(sep) === parent,
    );
    if (depth > 24) return null;
    return (parent ? list.sort((a, b) => a.localeCompare(b)) : list).map(
      (k) => {
        const child = keys.some((s) => s.startsWith(k + sep)),
          shown = expanded.includes(k);
        return (
          <React.Fragment key={k}>
            <Node
              id="folder"
              depth={depth}
              name={k.split(sep).at(-1)!}
              expanded={child ? shown : undefined}
              active={path === k}
              toggle={
                child
                  ? () =>
                      set(
                        shown
                          ? expanded.filter((x) => x !== k)
                          : [...expanded, k],
                      )
                  : undefined
              }
              select={() => go(k)}
              context={(e) => {
                go(k);
                menu(e, actions(k, null));
              }}
            />
            {shown && tree(k, depth + 1)}
          </React.Fragment>
        );
      },
    );
  }
  function begin(kind: string, v?: RegValue, key = path) {
    fail("");
    base(true);
    rename(kind === "重命名项" ? key.split(sep).at(-1)! : v?.name || "");
    if (v)
      edit({
        ...v,
        data: numeric(v.type)
          ? BigInt(v.data).toString(16)
          : v.data === "(数值未设置)"
            ? ""
            : v.data,
      });
    open(kind);
  }
  function actions(key: string, v: RegValue | null): Action[] {
    const bound =
      key.startsWith(servicePath) &&
      system.services.some((s) => key === servicePath + s.name);
    const custom = key && !Object.hasOwn(builtins, key) && !bound;
    if (v) {
      const locked =
        (key === desktopKey && v.name === "Wallpaper") ||
        (key === advancedKey &&
          ["TaskbarSmallIcons", "HideIcons"].includes(v.name)) ||
        (bound && ["Start", "DisplayName"].includes(v.name));
      return [
        [
          "修改(M)...",
          bound && v.name === "DisplayName"
            ? undefined
            : () => begin("编辑", v),
        ],
        ["删除(D)", locked ? undefined : () => begin("删除值", v)],
        [
          "重命名(R)",
          locked || !v.name ? undefined : () => begin("重命名值", v),
        ],
      ];
    }
    return [
      ["新建项(K)", key ? () => begin("新建项") : undefined, "folder"],
      ...types.map((t, i): Action => [
        "新建" + labels[i],
        key
          ? () => begin("新建值", value("", numeric(t) ? "0" : "", t))
          : undefined,
      ]),
      [
        "重命名(R)",
        custom ? () => begin("重命名项", undefined, key) : undefined,
      ],
      ["删除(D)", custom ? () => begin("删除项") : undefined],
      ["查找(F)...", () => begin("查找"), "search"],
    ];
  }
  const action = actions(path, current || null);
  function find() {
    const q = term.trim().toLowerCase();
    if (!q) return;
    const results = keys.flatMap((k) => [
      ...(k.split(sep).at(-1)!.toLowerCase().includes(q)
        ? [{ k, v: null }]
        : []),
      ...reg[k]
        .filter((v) => (v.name + " " + v.data).toLowerCase().includes(q))
        .map((v) => ({ k, v: v.name })),
    ]);
    if (!results.length) {
      fail("已完成对注册表的搜索。");
      return;
    }
    const next =
      results[
        (results.findIndex((r) => r.k === path && r.v === selected) + 1) %
          results.length
      ];
    go(next.k, next.v);
    open("");
    requestAnimationFrame(() =>
      scope.current
        ?.querySelector(".mc-node.sel")
        ?.scrollIntoView({ block: "nearest" }),
    );
  }
  function apply() {
    fail("");
    if (dialog === "查找") {
      find();
      return;
    }
    const updated: Registry = { ...system.reg };
    const clean = name.trim();
    let target = path,
      focus: string | null = null;
    const needName = ["新建项", "新建值", "重命名项", "重命名值"].includes(
      dialog,
    );
    if (needName && (!clean || clean.includes(sep) || clean.length > 128)) {
      fail("名称无效。");
      return;
    }
    if (dialog.endsWith("项")) {
      const prefix =
        dialog === "新建项" ? path : path.split(sep).slice(0, -1).join(sep);
      target = prefix + sep + clean;
      if (
        dialog !== "删除项" &&
        keys.some((k) => k.toLowerCase() === target.toLowerCase())
      ) {
        fail("该项已存在。");
        return;
      }
      if (target.split(sep).length > 24) {
        fail("路径过长。");
        return;
      }
      if (dialog === "新建项") updated[target] = [];
      else {
        for (const k of keys.filter(
          (k) => k === path || k.startsWith(path + sep),
        )) {
          if (dialog === "重命名项")
            updated[target + k.slice(path.length)] = reg[k];
          delete updated[k];
        }
        if (dialog === "删除项") target = prefix;
      }
    } else {
      const list = reg[path] || [];
      if (
        needName &&
        list.some((v) => v.name.toLowerCase() === clean.toLowerCase())
      ) {
        fail("该名称已存在。");
        return;
      }
      const name = needName ? clean : draft.name;
      const values = list.filter(
        (v) => dialog === "新建值" || v.name !== draft.name,
      );
      if (dialog !== "删除值") {
        let data = draft.data;
        if (numeric(draft.type)) {
          try {
            data = numberData(data, draft.type, hex);
          } catch (e) {
            fail((e as Error).message);
            return;
          }
        }
        if (
          draft.type === "REG_BINARY" &&
          !/^(?:[\da-f]{2}\s*)*$/i.test(data)
        ) {
          fail("请按十六进制字节输入。");
          return;
        }
        if (path === desktopKey && name === "Wallpaper")
          updateSettings({ wallpaperId: data });
        if (path === advancedKey && name === "HideIcons")
          updateSettings({ showDesktopIcons: data === "0" });
        if (path === advancedKey && name === "TaskbarSmallIcons")
          updateSettings({ taskbarSmallIcons: data !== "0" });
        if (path.startsWith(servicePath) && name === "Start") {
          if (!["2", "3", "4"].includes(data)) {
            fail("支持自动 (2)、手动 (3)、禁用 (4)。");
            return;
          }
          setSystem((s) => ({
            ...s,
            services: s.services.map((row) =>
              servicePath + row.name === path
                ? {
                    ...row,
                    mode:
                      data === "2" ? "自动" : data === "3" ? "手动" : "禁用",
                  }
                : row,
            ),
          }));
        }
        values.push({ ...draft, name, data });
        focus = name;
      }
      updated[path] = values;
    }
    setSystem((s) => ({
      ...s,
      reg: updated,
      favorites: s.favorites.filter(
        (k) => Object.hasOwn(updated, k) || k.startsWith(servicePath),
      ),
    }));
    record(
      entry(
        "Regedit",
        1000,
        dialog + "　" + pathOf(target),
        "信息",
        "应用程序",
      ),
    );
    go(target, focus);
    open("");
  }
  function exportBranch() {
    const result = ["Windows Registry Editor Version 5.00", ""];
    for (const k of keys.filter(
      (k) => !path || path === k || k.startsWith(path + sep),
    )) {
      result.push("[" + k + "]");
      for (const v of reg[k]) {
        const encoded =
          v.type === "REG_DWORD"
            ? "dword:" + Number(v.data).toString(16).padStart(8, "0")
            : v.type === "REG_SZ"
              ? JSON.stringify(v.data)
              : v.type === "REG_BINARY"
                ? "hex:" +
                  (v.data.replace(/\s/g, "").match(/../g) || []).join(",")
                : v.type + ":" + JSON.stringify(v.data);
        result.push((v.name ? JSON.stringify(v.name) : "@") + "=" + encoded);
      }
      result.push("");
    }
    // Text snapshot only. Never generate a host-executable registry import.
    exportText("注册表备份.txt", result.join("\r\n"));
  }
  const favorite = system.favorites.includes(path);
  return (
    <Frame
      reg
      file={[["导出为文本(E)...", exportBranch, "save"]]}
      actions={
        current ? [...action, ["查找(F)...", () => begin("查找")]] : action
      }
      favorites={[
        [
          favorite ? "删除收藏夹" : "添加到收藏夹(A)...",
          path
            ? () =>
                setSystem((s) => ({
                  ...s,
                  favorites: favorite
                    ? s.favorites.filter((k) => k !== path)
                    : [...s.favorites, path],
                }))
            : undefined,
        ],
        ...system.favorites
          .filter((k) => Object.hasOwn(reg, k))
          .map((k): Action => [k.split(sep).at(-1)!, () => go(k)]),
      ]}
      status={pathOf(path)}
      hideStatus={!status}
      view={[["状态栏(S)", () => display(!status)]]}
      onKey={(e) => {
        if (e.ctrlKey && e.key === "f") {
          e.preventDefault();
          begin("查找");
        }
        if (e.key === "F3") {
          e.preventDefault();
          term ? find() : begin("查找");
        }
        if (e.key === "ArrowRight" && path && !expanded.includes(path))
          set([...expanded, path]);
        if (e.key === "ArrowLeft" && path) {
          if (expanded.includes(path)) set(expanded.filter((k) => k !== path));
          else go(path.split(sep).slice(0, -1).join(sep));
        }
        if (["ArrowUp", "ArrowDown"].includes(e.key) && selected !== null) {
          e.preventDefault();
          const next =
            rows[
              rows.findIndex((v) => v.name === selected) +
                (e.key === "ArrowDown" ? 1 : -1)
            ];
          if (next) pick(next.name);
        }
        if (e.key === "Enter" && current) action[0][1]?.();
        if (e.key === "Delete") action.find((a) => a[0] === "删除(D)")?.[1]?.();
        if (e.key === "F2") action.find((a) => a[0] === "重命名(R)")?.[1]?.();
      }}
    >
      <div className="mc-flex mc-reg" ref={scope}>
        <Split size={300} min={110} max={0.74}>
          <div className="mc-tree">
            <Node
              id="computer"
              name="计算机"
              select={() => go("")}
              active={!path}
              toggle={() => set(expanded.includes("") ? [] : [""])}
              expanded={expanded.includes("")}
            />
            {expanded.includes("") && tree("", 1)}
          </div>
          <div
            className="mc-col"
            onClick={() => pick(null)}
            onContextMenu={(e) => {
              pick(null);
              menu(e, actions(path, null));
            }}
          >
            <Grid
              cols={[
                ["名称", 155],
                ["类型", 126],
                ["数据", 300],
              ]}
              {...order}
            >
              {rows.map((v) => (
                <tr
                  key={v.name}
                  className={v.name === selected ? "sel" : ""}
                  onClick={(e) => {
                    e.stopPropagation();
                    pick(v.name);
                  }}
                  onDoubleClick={actions(path, v)[0][1]}
                  onContextMenu={(e) => {
                    pick(v.name);
                    menu(e, actions(path, v));
                  }}
                >
                  {fields(v).map((s, i) => (
                    <td key={i} title={s}>
                      {!i && (
                        <Icon id={v.type.includes("SZ") ? "str" : "dword"} />
                      )}
                      {s}
                    </td>
                  ))}
                </tr>
              ))}
            </Grid>
          </div>
        </Split>
      </div>
      {dialog && (
        <Dialog
          icon="regedit"
          title={
            dialog === "编辑"
              ? "编辑" + labels[types.indexOf(draft.type)]
              : dialog
          }
          close={() => open("")}
          ok={apply}
          submit={dialog === "查找" ? "查找下一个" : "确定"}
        >
          {dialog === "查找" ? (
            <label>
              查找目标
              <input
                autoFocus
                data-no-ime
                value={term}
                onChange={(e) => query(e.target.value)}
              />
            </label>
          ) : dialog.startsWith("删除") ? (
            <p>
              确定要删除所选{dialog === "删除项" ? "项及其所有子项" : "值"}吗？
            </p>
          ) : (
            <>
              <label>
                名称(N)
                <input
                  data-no-ime
                  autoFocus={dialog !== "编辑"}
                  readOnly={dialog === "编辑"}
                  value={name}
                  onChange={(e) => rename(e.target.value)}
                />
              </label>
              {["编辑", "新建值"].includes(dialog) && (
                <>
                  <label>
                    数值数据(V)
                    <input
                      data-no-ime
                      autoFocus={dialog === "编辑"}
                      value={draft.data}
                      onChange={(e) => edit({ ...draft, data: e.target.value })}
                    />
                  </label>
                  {numeric(draft.type) && (
                    <fieldset>
                      <legend>基数</legend>
                      {["十六进制(H)", "十进制(D)"].map((s, i) => (
                        <label key={s}>
                          <input
                            type="radio"
                            name="base"
                            checked={hex === (i === 0)}
                            onChange={() => {
                              try {
                                edit({
                                  ...draft,
                                  data: BigInt(
                                    numberData(draft.data, draft.type, hex),
                                  ).toString(i ? 10 : 16),
                                });
                                base(!i);
                                fail("");
                              } catch {
                                fail("请输入有效的数值。");
                              }
                            }}
                          />
                          {s}
                        </label>
                      ))}
                    </fieldset>
                  )}
                </>
              )}
            </>
          )}
          {error && (
            <p role="alert" style={{ color: "darkred" }}>
              {error}
            </p>
          )}
        </Dialog>
      )}
    </Frame>
  );
}
