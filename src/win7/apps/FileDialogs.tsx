import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useOS } from "../OSContext";
import { WIN7_ICONS as icons } from "../assets";
import { getNodePath, getNodePathString } from "../vfs";
import { Disk, freeName } from "../cmd/files";
import type { VfsNode } from "../types";
import { extract, type Extraction } from "../storage";
import "./file-dialogs.css";

const shell = "/edition/shell/";
const lib = "/win7/icons/libraries.png";
const quick = [
  "folder_desktop",
  "folder_downloads",
  "folder_documents",
  "folder_pictures",
];
export function Frame({
  title,
  icon,
  close,
  children,
  kind,
  help,
}: {
  title: string;
  icon: string;
  kind: string;
  close: () => void;
  children?: React.ReactNode;
  help?: () => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<number[]>(null);
  return createPortal(
    <div
      className="fd-cover"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") close();
      }}
    >
      <div
        ref={frame}
        role="dialog"
        aria-label={title}
        aria-modal="true"
        className={"win7-aero-window active fd " + kind}
      >
        <div
          className="win7-aero-titlebar"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            const box = frame.current.getBoundingClientRect();
            drag.current = [e.clientX - box.left, e.clientY - box.top];
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onLostPointerCapture={() => (drag.current = null)}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const el = frame.current;
            el.style.left =
              Math.max(
                0,
                Math.min(
                  innerWidth - el.offsetWidth,
                  e.clientX - drag.current[0],
                ),
              ) + "px";
            el.style.top =
              Math.max(
                0,
                Math.min(
                  innerHeight - el.offsetHeight,
                  e.clientY - drag.current[1],
                ),
              ) + "px";
          }}
        >
          <div className="win7-aero-title-text">
            <img width={16} height={16} src={icon} />
            {title}
          </div>
          <div className="win7 win7-caption-host is-active">
            <div className="title-bar active">
              <div className="title-bar-controls">
                {help && (
                  <button aria-label="Help" title="帮助" onClick={help} />
                )}
                <button aria-label="Close" title="关闭" onClick={close} />
              </div>
            </div>
          </div>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
function useFolders(id: string, change: (id: string) => void) {
  const { vfs, commitFiles } = useOS();
  const [newName, rename] = useState<string | null>(null);
  const [err, error] = useState("");
  const folder = vfs.find((n) => n.id === id);
  const children = (parent: string) =>
    vfs.filter(
      (n) =>
        n.parentId === parent &&
        ["folder", "drive"].includes(n.type) &&
        n.id !== "drive_e",
    );
  const start = () => {
    error("");
    rename(freeName(vfs, id, "新建文件夹", true));
  };
  const create = () => {
    if (!newName?.trim()) return error("请输入文件夹名称。");
    try {
      const d = new Disk(vfs, id),
        n = d.add(folder, newName, "folder");
      commitFiles(d.nodes);
      rename(null);
      change(n.id);
    } catch (e) {
      error((e as Error).message);
    }
  };
  const prompt = newName !== null && (
    <div className="fd-ask">
      <div>
        <label>
          新建文件夹
          <input
            aria-label="文件夹名称"
            autoFocus
            onFocus={(e) => e.target.select()}
            value={newName}
            onChange={(e) => rename(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") create();
              if (e.key === "Escape") rename(null);
            }}
          />
        </label>
        <p>{err}</p>
        <div className="win7">
          <button onClick={create}>确定</button>{" "}
          <button onClick={() => rename(null)}>取消</button>
        </div>
      </div>
    </div>
  );
  return { vfs, folder, children, start, prompt };
}
function Row({
  node,
  go,
  selected,
}: {
  node: VfsNode;
  go: () => void;
  selected: boolean;
  key?: string;
}) {
  return (
    <div className={"fd-row " + (selected ? "selected" : "")} onClick={go}>
      <img src={node.icon} />
      {node.name}
    </div>
  );
}
interface Place {
  id: string;
  change: (id: string) => void;
  close: () => void;
}
export function SaveDialog({
  id,
  change,
  close,
  draft,
  setDraft,
  overwrite,
  decision,
  textMode,
  error,
  mode,
  submit,
}: Place & {
  draft: string;
  overwrite?: string;
  decision: (yes: boolean) => void;
  textMode?: "open" | "save";
  error?: string;
  setDraft: (s: string) => void;
  mode: number;
  submit: (local: boolean) => void;
}) {
  const [organize, drop] = useState(false);
  const [history, visit] = useState([id]),
    [idx, index] = useState(0),
    [query, search] = useState(""),
    [local, setLocal] = useState(false);
  const go = (to: string) => {
    if (id !== to) {
      visit([...history.slice(0, idx + 1), to]);
      index(idx + 1);
      change(to);
      search("");
    }
  };
  const { vfs, folder, start, prompt } = useFolders(id, go);
  const ext = textMode ? "txt" : ["docx", "xlsx", "pptx"][mode];
  const rows = vfs.filter(
    (n) =>
      n.parentId === id &&
      n.name.toLowerCase().includes(query.toLowerCase()) &&
      (n.type === "folder" ||
        (textMode
          ? n.type === "text"
          : n.name.toLowerCase().endsWith("." + ext))),
  );
  const icon = textMode
    ? icons.notepad
    : "/office/" + ["wps", "et", "wpp"][mode] + ".png";
  const jump = (n: number) => {
    index(idx + n);
    change(history[idx + n]);
    search("");
  };
  const submitName = () => {
    const dir = rows.find((n) => n.name === draft && n.type === "folder");
    if (dir) go(dir.id);
    else submit(local);
  };
  return (
    <Frame
      kind="fd-save"
      title={textMode === "open" ? "打开" : "另存为"}
      icon={icon}
      close={close}
    >
      <div className="fd-address">
        <button
          className="win7-nav-orb"
          disabled={!idx}
          onClick={() => jump(-1)}
          title="后退"
        />
        <button
          className="win7-nav-orb is-forward"
          disabled={idx === history.length - 1}
          onClick={() => jump(1)}
          title="前进"
        />
        <span>▾</span>
        <div className="win7-breadcrumb-bar">
          <img width={16} src={folder?.icon} />
          {getNodePath(vfs, id)
            .slice(-4)
            .map((n) => (
              <button
                key={n.id}
                disabled={n.type === "system"}
                onClick={() => go(n.id)}
              >
                ▸　{n.name}
              </button>
            ))}
          <img
            src={icons.refresh}
            onClick={() => search("")}
            style={{ marginLeft: "auto", width: 15 }}
          />
        </div>
        <input
          aria-label="搜索目录"
          placeholder={"搜索 " + folder?.name}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <div className="win7-aero-body">
        <div className="fd-tools">
          <div style={{ position: "relative" }}>
            <button onClick={() => drop(!organize)}>组织　▾</button>
            {organize && (
              <div className="fd-organize">
                <button
                  disabled={!idx}
                  onClick={() => {
                    jump(-idx);
                    drop(false);
                  }}
                >
                  返回初始目录
                </button>
                <button
                  onClick={() => {
                    start();
                    drop(false);
                  }}
                >
                  新建文件夹
                </button>
                <button
                  onClick={() => {
                    search("");
                    drop(false);
                  }}
                >
                  刷新
                </button>
              </div>
            )}
          </div>
          <button onClick={start}>新建文件夹</button>
          <span style={{ flex: 1 }} />
          <img width={16} src={icons.fileImage} /> ▾　
          <img src={shell + "help.png"} />
        </div>
        <div className="fd-browser">
          <div className="fd-sidebar">
            {[
              ["收藏夹", icons.favorites, quick.slice(0, 2)],
              [
                "库",
                lib,
                [
                  "folder_documents",
                  "folder_pictures",
                  "folder_music",
                  "folder_videos",
                ],
              ],
              [
                "计算机",
                icons.computer,
                vfs
                  .filter((n) => n.type === "drive" && n.id !== "drive_e")
                  .map((n) => n.id),
              ],
            ].map(([label, img, ids]: [string, string, string[]]) => (
              <React.Fragment key={label}>
                <div className="fd-heading">
                  <img src={img} />
                  {label}
                </div>
                {ids.map((key) => {
                  const node = vfs.find((n) => n.id === key);
                  return (
                    node && (
                      <Row
                        node={node}
                        go={() => go(key)}
                        key={key}
                        selected={key === id}
                      />
                    )
                  );
                })}
              </React.Fragment>
            ))}
            <div className="fd-heading">
              <img src={icons.network} />
              网络
            </div>
          </div>
          <div className="fd-files">
            <div className="fd-columns">
              <span>名称</span>
              <span>修改日期</span>
              <span>类型</span>
              <span>大小</span>
            </div>
            {!rows.length && <p>没有与搜索条件匹配的项。</p>}
            {rows.map((n) => (
              <div
                key={n.id}
                className={
                  "fd-columns file " + (n.name === draft ? "selected" : "")
                }
                onClick={() => {
                  if (n.type === "document" || n.type === "text")
                    setDraft(n.name);
                }}
                onDoubleClick={() =>
                  n.type === "folder" ? go(n.id) : submitName()
                }
              >
                <span>
                  <img src={n.icon} />
                  {n.name}
                </span>
                <span>{n.modifiedAt}</span>
                <span>
                  {n.type === "folder"
                    ? "文件夹"
                    : textMode
                      ? "文本文档"
                      : "WPS " + ["文字", "表格", "演示"][mode] + " 文档"}
                </span>
                <span>
                  {n.sizeBytes ? Math.ceil(n.sizeBytes / 1024) + " KB" : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="fd-fields">
          <label htmlFor="fd-name">文件名(N):</label>
          <input
            id="fd-name"
            aria-label="文件名"
            value={draft}
            autoFocus
            onFocus={(e) => e.target.select()}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitName();
            }}
          />
          <label>{textMode === "open" ? "文件类型(T):" : "保存类型(T):"}</label>
          <select aria-label="保存类型">
            <option>
              {textMode
                ? "文本文档"
                : ["Word 文档", "Excel 工作簿", "PowerPoint 演示文稿"][
                    mode
                  ]}{" "}
              (*.
              {ext})
            </option>
          </select>
        </div>
        <div className="fd-footer win7">
          {textMode !== "open" && (
            <button onClick={() => setLocal(!local)}>
              {local ? "保存到虚拟磁盘" : "另存到本机"}
            </button>
          )}
          <span style={{ flex: 1 }} />
          {error && (
            <span role="alert" style={{ color: "#941900", marginRight: 15 }}>
              {error}
            </span>
          )}
          {textMode && (
            <span style={{ marginRight: 30 }}>
              编码(E):　
              <select aria-label="编码">
                <option>UTF-8</option>
              </select>
            </span>
          )}
          <button className="default" onClick={submitName}>
            {textMode === "open" ? "打开(O)" : local ? "导出" : "保存(S)"}
          </button>
          <button onClick={close}>取消</button>
        </div>
        {prompt}
        {overwrite && (
          <div
            role="alertdialog"
            className="fd-ask"
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Escape") decision(false);
            }}
          >
            <div>
              <div className="flex items-center gap-3">
                <img src={icons.securityWarn} width="32" />
                <span>
                  {overwrite} 已存在。
                  <br />
                  要替换它吗？
                </span>
              </div>
              <div className="win7">
                <button onClick={() => decision(true)}>是(Y)</button>{" "}
                <button autoFocus onClick={() => decision(false)}>
                  否(N)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Frame>
  );
}

type ExtractionProps = Place & {
  sub: string;
  entries: { name: string; data: Uint8Array; modified?: string }[];
  done: (id: string) => void;
};
export function ExtractDialog({
  id,
  change,
  close,
  sub,
  entries,
  done,
}: ExtractionProps) {
  const { commitFiles, openApp, system, setSystem } = useOS();
  const saved = system.maintenance.extractPrefs;
  const [options, set] = useState<Extraction>(
    saved ?? {
      existing: "rename",
      update: "all",
      flat: false,
      display: true,
      keepTime: true,
    },
  );
  const [advanced, tab] = useState(false),
    [hint, info] = useState(""),
    [expanded, expand] = useState<string[]>([
      "folder_desktop",
      "root_computer",
      "lib",
    ]);
  const initial = getNodePathString(useOS().vfs, id);
  const [path, edit] = useState(initial + (sub ? "\\" + sub : ""));
  function go(key: string) {
    change(key);
    edit(getNodePathString(vfs, key) + "\\");
    info("");
  }
  const { vfs, children, start, prompt } = useFolders(id, go);
  const radio = (
    field: "existing" | "update",
    value: string,
    label: string,
    disabled = false,
  ) => (
    <label>
      <input
        type="radio"
        name={field}
        disabled={disabled}
        checked={options[field] === value}
        onChange={() => set({ ...options, [field]: value })}
      />
      {label}
    </label>
  );
  const toggle = (key: "flat" | "display" | "keepTime", label: string) => (
    <label>
      <input
        type="checkbox"
        checked={options[key]}
        onChange={() => set({ ...options, [key]: !options[key] })}
      />
      {label}
    </label>
  );
  function tree(
    n: VfsNode,
    depth = 0,
    alias?: VfsNode[],
    prefix = "",
  ): React.ReactNode {
    const key = prefix + n.id;
    const kids = alias ?? children(n.id),
      opened = expanded.includes(key);
    const flip = () =>
      expand(opened ? expanded.filter((i) => i !== key) : [...expanded, key]);
    return (
      <React.Fragment key={key}>
        <div
          className="fd-branch"
          style={{ paddingLeft: depth * 18 }}
          onDoubleClick={flip}
        >
          <button
            onClick={flip}
            style={{ visibility: kids.length ? "visible" : "hidden" }}
          >
            {opened ? "−" : "+"}
          </button>
          <img src={n.icon} />
          <span
            className={id === n.id ? "picked" : ""}
            onClick={() => {
              if (n.type === "system") flip();
              else go(n.id);
            }}
          >
            {n.name}
          </span>
        </div>
        {opened &&
          kids.map((child) => tree(child, depth + 1, undefined, key + "/"))}
      </React.Fragment>
    );
  }
  const node = (key: string) => vfs.find((n) => n.id === key);
  function submit() {
    try {
      const d = new Disk(vfs, id);
      const text = path.trim();
      if (!text || text.split(/[\\/]/).includes(".."))
        throw Error("请输入正确的目标路径。");
      const parent = d.path(text, true);
      const result = extract(d.nodes, parent.id, "", entries, options);
      commitFiles(result.nodes);
      done(result.base.id);
      if (options.display)
        openApp("explorer", {
          folderId: result.base.id,
          title: result.base.name,
        });
    } catch (e) {
      info((e as Error).message);
    }
  }
  const help = () =>
    info(
      "在目录树中选择位置，或输入完整路径。解压 " +
        entries.length +
        " 个文件。",
    );
  return (
    <Frame
      kind="fd-extract"
      title="解压路径和选项"
      icon="/winrar/rar.png"
      close={close}
      help={help}
    >
      <div className="win7-aero-body">
        <div className="fd-tabs">
          {["常规", "高级"].map((t, i) => (
            <button
              key={t}
              className={Number(advanced) === i ? "on" : ""}
              onClick={() => tab(!!i)}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="fd-page">
          {!advanced ? (
            <>
              <div className="fd-path">
                <div>
                  <label htmlFor="rar-target">
                    目标路径(如果不存在将被创建)(P)
                  </label>
                  <input
                    id="rar-target"
                    aria-label="目标路径"
                    autoFocus
                    value={path}
                    onChange={(e) => edit(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") submit();
                    }}
                  />
                </div>
                <div className="win7">
                  <button
                    onClick={() => {
                      try {
                        const d = new Disk(vfs, id),
                          folder = d.path(path);
                        d.writable(folder);
                        go(folder.id);
                      } catch {
                        info("找不到指定文件夹。");
                      }
                    }}
                  >
                    显示(D)
                  </button>
                  <button onClick={start}>新建文件夹(E)</button>
                </div>
              </div>
              <div className="fd-extraction">
                <div className="fd-groups">
                  <fieldset>
                    <legend>更新方式</legend>
                    {radio("update", "all", "解压并替换文件(R)")}
                    {radio("update", "newer", "解压并更新文件(U)")}
                    {radio("update", "fresh", "仅更新已存在的文件(F)")}
                  </fieldset>
                  <fieldset>
                    <legend>覆盖方式</legend>
                    {radio("existing", "ask", "覆盖前询问(K)")}
                    {radio("existing", "replace", "没有提示直接覆盖(W)")}
                    {radio("existing", "skip", "跳过已经存在的文件(E)")}
                    {radio("existing", "rename", "自动重命名(A)")}
                  </fieldset>
                  <fieldset>
                    <legend>其它</legend>
                    <label>
                      <input type="checkbox" disabled />
                      解压压缩文件到子文件夹(L)
                    </label>
                    <label>
                      <input type="checkbox" disabled />
                      保留损坏的文件(B)
                    </label>
                    {toggle("display", "在资源管理器中显示文件(X)")}
                  </fieldset>
                  <div className="win7">
                    <button
                      onClick={() => {
                        setSystem((s) => ({
                          ...s,
                          maintenance: {
                            ...s.maintenance,
                            extractPrefs: options,
                          },
                        }));
                        info("已保存解压设置。");
                      }}
                    >
                      保存设置(V)
                    </button>
                  </div>
                </div>
                <div className="fd-tree">
                  {tree(node("folder_desktop"), 0, [])}
                  {tree(
                    {
                      ...node("folder_documents"),
                      id: "lib",
                      name: "库",
                      type: "system",
                      icon: lib,
                    },
                    1,
                    [
                      "folder_documents",
                      "folder_videos",
                      "folder_pictures",
                      "folder_music",
                    ].map(node),
                  )}
                  {tree(node("user_home"), 1)}
                  {tree(node("root_computer"), 1)}
                  {tree(node("root_network"), 1)}
                  {children("folder_desktop").map((n) => tree(n, 1))}
                </div>
              </div>
            </>
          ) : (
            <div className="fd-advanced">
              <fieldset>
                <legend>文件时间</legend>
                {toggle("keepTime", "设置修改时间(M)")}
                <label>
                  <input type="checkbox" disabled />
                  设置创建时间(C)
                </label>
                <label>
                  <input type="checkbox" disabled />
                  设置最后访问时间(A)
                </label>
              </fieldset>
              <fieldset>
                <legend>属性</legend>
                <label>
                  <input type="checkbox" disabled />
                  清除“存档”属性
                </label>
                <label>
                  <input type="checkbox" disabled />
                  设置文件安全信息
                </label>
              </fieldset>
              <fieldset>
                <legend>文件路径</legend>
                {toggle("flat", "不解压路径(N)")}
                <p>仅保留文件名，不建立子目录。</p>
              </fieldset>
              <fieldset>
                <legend>删除压缩文件</legend>
                <label>
                  <input type="radio" checked readOnly />
                  从不
                </label>
                <label>
                  <input type="radio" disabled />
                  总是
                </label>
              </fieldset>
            </div>
          )}
        </div>
        <div className="fd-footer win7">
          <button className="default" onClick={submit}>
            确定
          </button>
          <button onClick={close}>取消</button>
          <button onClick={help}>帮助</button>
        </div>
        {hint && (
          <div className="fd-ask">
            <div>
              {hint}
              <div className="win7">
                <button onClick={() => info("")}>确定</button>
              </div>
            </div>
          </div>
        )}
        {prompt}
      </div>
    </Frame>
  );
}
