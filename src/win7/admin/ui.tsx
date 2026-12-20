import React, { useRef, useState } from "react";
import { tools, type Glyph } from "./icons";
import type { ContextMenuItem as Item } from "../types";
import { useOS } from "../OSContext";
import { adminApps } from "./model";
export const ConsoleTree = React.createContext<React.ReactNode>(null);
export type Action = [string, (() => void)?, Glyph?, boolean?];
export function Icon({ id }: { id: Glyph }) {
  return (
    <i
      aria-hidden
      className="mc-ico"
      style={{ backgroundPosition: -16 * tools.indexOf(id) + "px 0" }}
    />
  );
}
export function useMenu() {
  const { openContextMenu } = useOS();
  return (e: React.MouseEvent, actions: Action[], under = false) => {
    e.preventDefault();
    e.stopPropagation();
    const box = e.currentTarget.getBoundingClientRect();
    const items: Item[] = actions.map(
      ([label, onClick, icon, dividerAfter]) => ({
        label,
        onClick,
        disabled: !onClick,
        dividerAfter,
        icon:
          icon &&
          ["services", "dev", "event", "regedit", "disk", "computer"].includes(
            icon,
          )
            ? "/win7/admin/" + icon + ".png"
            : undefined,
      }),
    );
    openContextMenu(
      under ? box.left : e.clientX,
      under ? box.bottom : e.clientY,
      items,
    );
  };
}
export function Split({
  children,
  size = 160,
  min = 76,
  vertical = false,
  max = 0.7,
}: {
  children: [React.ReactNode, React.ReactNode];
  size?: number;
  min?: number;
  vertical?: boolean;
  max?: number;
}) {
  const [width, set] = useState(size);
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className={"mc-split " + (vertical ? "vert" : "")} ref={ref}>
      <div
        style={{
          flex: "0 0 " + width + "px",
          ...(vertical
            ? { maxHeight: max * 100 + "%" }
            : { maxWidth: max * 100 + "%" }),
        }}
      >
        {children[0]}
      </div>
      <div
        className="mc-grip"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const r = ref.current!.getBoundingClientRect();
          set(
            Math.max(
              min,
              Math.min(
                max * (vertical ? r.height : r.width),
                vertical ? e.clientY - r.y : e.clientX - r.x,
              ),
            ),
          );
        }}
      />
      <div style={{ flex: 1 }}>{children[1]}</div>
    </div>
  );
}
export function Dialog({
  title,
  icon,
  children,
  close,
  width = 404,
  ok,
  submit = "确定",
  extra,
  disabled = false,
}: {
  title: string;
  icon: Glyph;
  children: React.ReactNode;
  close: () => void;
  width?: number;
  ok?: () => void;
  submit?: string;
  extra?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <div
      className="mc-shade"
      onContextMenu={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") close();
      }}
    >
      <section
        className="mc-dialog"
        role="dialog"
        aria-label={title}
        style={{ width }}
      >
        <div className="mc-caption">
          <Icon id={icon} />
          <b>{title}</b>
          <button type="button" aria-label="关闭" onClick={close}>
            ×
          </button>
        </div>
        <form
          data-no-ime
          className="win7"
          onSubmit={(e) => {
            e.preventDefault();
            if (!disabled) (ok ?? close)();
          }}
        >
          <div>{children}</div>
          <footer>
            {extra}
            <button disabled={disabled} type="submit">
              {submit}
            </button>
            {ok && (
              <button type="button" onClick={close}>
                取消
              </button>
            )}
          </footer>
        </form>
      </section>
    </div>
  );
}
export function Tabs({
  tabs,
  index,
  set,
}: {
  tabs: string[];
  index: number;
  set: (n: number) => void;
}) {
  return (
    <div className="mc-tabs">
      {tabs.map((name, i) => (
        <button
          key={name}
          type="button"
          className={index === i ? "sel" : ""}
          onClick={() => set(i)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
export function Node({
  name,
  id,
  depth = 0,
  expanded,
  toggle,
  select,
  active,
  context,
  open,
  dim = false,
}: {
  key?: string;
  name: string;
  id: Glyph;
  depth?: number;
  expanded?: boolean;
  toggle?: () => void;
  select: () => void;
  active?: boolean;
  context?: (e: React.MouseEvent) => void;
  open?: () => void;
  dim?: boolean;
}) {
  return (
    <div
      className="mc-row"
      role="treeitem"
      aria-expanded={expanded}
      aria-selected={!!active}
      style={{ paddingLeft: depth * 17 }}
      onContextMenu={context}
      onDoubleClick={() => (open ? open() : toggle?.())}
    >
      <span
        className={
          "mc-arrow " + (toggle ? (expanded ? "expanded" : "closed") : "")
        }
        onClick={toggle}
        onDoubleClick={(e) => e.stopPropagation()}
      />
      <span
        className={"mc-node " + (active ? "sel " : "") + (dim ? "dim" : "")}
        onClick={select}
      >
        <Icon id={id} />
        {name}
      </span>
    </div>
  );
}
export function Grid({
  cols,
  children,
  sort,
  index,
  desc = false,
  classic = false,
}: {
  cols: [string, number][];
  children: React.ReactNode;
  sort?: (i: number) => void;
  index?: number;
  desc?: boolean;
  classic?: boolean;
}) {
  const [widths, set] = useState<Record<number, number>>({});
  const sizes = cols.map((c, i) => widths[i] || c[1]);
  return (
    <div className={"mc-grid " + (classic ? "classic" : "")}>
      <table style={{ width: sizes.reduce((a, b) => a + b, 0) }}>
        <colgroup>
          {sizes.map((w, i) => (
            <col key={i} style={{ width: w }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {cols.map(([name], i) => (
              <th key={i} onClick={() => sort?.(i)}>
                {name}
                {index === i && <i className={desc ? "down" : ""} />}
                <span
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    e.currentTarget.dataset.delta = String(
                      e.clientX - sizes[i],
                    );
                  }}
                  onPointerMove={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId))
                      set({
                        ...widths,
                        [i]: Math.max(
                          32,
                          e.clientX - Number(e.currentTarget.dataset.delta),
                        ),
                      });
                  }}
                />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function useOrder(initial = 0) {
  const [index, set] = useState(initial),
    [desc, reverse] = useState(false);
  return {
    index,
    desc,
    sort: (i: number) => {
      set(i);
      reverse(i === index ? !desc : false);
    },
    compare: (a: (number | string)[], b: (number | string)[]) =>
      String(a[index]).localeCompare(String(b[index]), "zh-CN", {
        numeric: true,
      }) * (desc ? -1 : 1),
  };
}
export function Frame({
  children,
  actions,
  before = [],
  toolbar = [],
  view = [],
  refresh,
  status = "",
  reg = false,
  file = [],
  favorites = [],
  onKey,
  history,
  tree,
  hideStatus = false,
}: {
  children: React.ReactNode;
  actions: Action[];
  before?: Action[];
  toolbar?: (Action | null)[];
  view?: Action[];
  refresh?: () => void;
  status?: string;
  reg?: boolean;
  file?: Action[];
  favorites?: Action[];
  onKey?: (e: React.KeyboardEvent) => void;
  history?: [(() => void) | undefined, (() => void) | undefined];
  tree?: () => void;
  hideStatus?: boolean;
}) {
  const { openApp, closeWindow, activeWindowId } = useOS(),
    menu = useMenu();
  const navigation = React.useContext(ConsoleTree);
  const [visible, toggle] = useState(true);
  const [show, set] = useState(true),
    [busy, spin] = useState(false);
  const [help, explain] = useState(false);
  const reload = () => {
    refresh?.();
    spin(true);
    setTimeout(() => spin(false), 330);
  };
  const helpAction: Action = ["帮助主题(H)", () => explain(true), "help"];
  const menus: [string, Action[]][] = [
    ["文件(F)", [...file, ["退出(X)", () => closeWindow(activeWindowId!)]]],
    [reg ? "编辑(E)" : "操作(A)", actions],
    [
      "查看(V)",
      [
        ...view,
        ...(!reg
          ? [[show ? "隐藏工具栏" : "显示工具栏", () => set(!show)] as Action]
          : []),
        ["刷新(R)     F5", reload, "refresh"],
      ],
    ],
    ...(reg ? [["收藏夹(A)", favorites] as [string, Action[]]] : []),
    ["帮助(H)", [helpAction, ["关于 Windows", () => openApp("winver")]]],
  ];
  const bars: (Action | null)[] = [
    ["后退", history?.[0], history?.[0] ? "prev" : "back"],
    ["前进", history?.[1], history?.[1] ? "next" : "forward"],
    null,
    ["显示/隐藏控制台树", navigation ? () => toggle(!visible) : tree, "tree"],
    ...before,
    null,
    helpAction,
    [
      "显示/隐藏操作窗格",
      view.find((a) => a[0].includes("操作窗格"))?.[1],
      "pane",
    ],
    null,
    ...toolbar,
  ];
  return (
    <div
      className="mc"
      data-no-ime
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "F5") {
          e.preventDefault();
          reload();
        } else if (e.key === "F1") {
          e.preventDefault();
          explain(true);
        } else onKey?.(e);
      }}
    >
      <div className="mc-menu">
        {menus.map(([label, list]) => (
          <button key={label} onClick={(e) => menu(e, list, true)}>
            {label}
          </button>
        ))}
      </div>
      {show && !reg && (
        <div className="mc-bar">
          {bars.map((a, i) =>
            a ? (
              <button
                type="button"
                key={i}
                title={a[0]}
                aria-label={a[0]}
                disabled={!a[1]}
                onClick={a[1]}
              >
                <Icon id={a[2] || "props"} />
              </button>
            ) : (
              <span key={i} />
            ),
          )}
        </div>
      )}
      <div className="mc-main">
        {navigation && visible ? (
          <Split size={188} max={0.45}>
            {navigation}
            <div className="mc-col">{children}</div>
          </Split>
        ) : (
          children
        )}
      </div>
      {!hideStatus && (
        <div className="mc-foot">{busy ? "正在刷新..." : status}</div>
      )}
      {help && (
        <Dialog title="帮助主题" icon="help" close={() => explain(false)}>
          <p>
            单击左侧项目查看内容，右键打开操作菜单。双击项目查看属性，按 F5
            刷新。
          </p>
          {adminApps.map((a) => (
            <p key={a.id}>
              <a
                onClick={() => {
                  explain(false);
                  openApp(a.id);
                }}
              >
                {a.name}
              </a>
              　{a.command}
            </p>
          ))}
        </Dialog>
      )}
    </div>
  );
}
export function exportText(filename: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" }),
  );
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function useTrail(initial: string) {
  const [trail, set] = useState([initial]),
    [index, at] = useState(0);
  const go = (key: string) => {
    if (trail[index] === key) return;
    set([...trail.slice(0, index + 1), key]);
    at(index + 1);
  };
  const history: [(() => void) | undefined, (() => void) | undefined] = [
    index ? () => at(index - 1) : undefined,
    index < trail.length - 1 ? () => at(index + 1) : undefined,
  ];
  return { key: trail[index], go, history };
}
