import { Destination } from "../Destination";
import { Disk, freeName } from "../../cmd/files";
import { extract, writeFile } from "../../storage";
import { openBundledFile } from "../../keepsakes";
import React, { useRef, useState, useEffect } from "react";
import type { Entry } from "./archive.worker";
import { useOS } from "../../OSContext";
import { WinWindow } from "../../types";
import { WIN7_ICONS as icons } from "../../assets";
import "./rar.css";

type Row = Entry & {
  id?: string;
  icon?: string;
  folder?: boolean;
  time?: string;
  drive?: string;
  size?: number;
};
const toolbar = [
  "添加",
  "解压到",
  "测试",
  "查看",
  "删除",
  "查找",
  "向导",
  "信息",
  "扫描病毒",
  "注释",
  "保护",
  "自解压格式",
];
// The file manager has a shorter toolbar than the archive view.
const localTools = [...toolbar.slice(0, 8), "修复"];
const menus: Record<string, string[]> = {
  "文件(F)": ["打开压缩文件", "选择本地文件", "关闭压缩文件", "退出"],
  "命令(C)": toolbar.slice(0, 5),
  "工具(S)": ["查找", "向导", "信息"],
  "收藏夹(O)": ["桌面", "文档", "计算机"],
  "选项(N)": ["显示工具栏", "显示状态栏"],
  "帮助(H)": ["关于 WinRAR"],
};
function download(name: string, data: Uint8Array) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([new Uint8Array(data)]));
  a.download = name.split(/[/\\]/).pop() || "file";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
const bytes = (n: number) => n.toLocaleString("en-US");
const sum = (rows: Row[]) => rows.reduce((n, r) => n + r.data.length, 0);
const readable = (r: Row) => new TextDecoder().decode(r.data.slice(0, 60000));
export function WinRAR({ win }: { win: WinWindow }) {
  const [folderId, dest] = useState<string>(
    win.payload?.folderId || "folder_downloads",
  );
  const [sub, setSub] = useState("");
  const {
    vfs,
    commitFiles,
    openApp,
    setWindowTitle,
    closeWindow,
    openVfsNode,
  } = useOS();
  const latest = useRef(vfs);
  latest.current = vfs;
  const [folder, setFolder] = useState(
      win.payload?.folderId || "folder_desktop",
    ),
    [rows, setRows] = useState<Row[] | null>(null),
    [archive, label] = useState("");
  const [selected, select] = useState<number[]>([]),
    [dialog, setDialog] = useState(""),
    [msg, message] = useState(""),
    [menu, drop] = useState("");
  const [query, find] = useState(""),
    [sort, order] = useState(0),
    [small, hide] = useState(false),
    [status, toggle] = useState(true);
  const [filename, name] = useState("新建压缩文件.zip"),
    [level, method] = useState(6);
  const file = useRef<HTMLInputElement>(null),
    inputs = useRef<HTMLInputElement>(null),
    worker = useRef<Worker>(null);
  const [source, remember] = useState<File | null>(null),
    [password, pass] = useState("");
  const current = vfs.find((n) => n.id === folder);
  const listing: Row[] =
    rows ??
    vfs
      .filter((n) => n.parentId === folder)
      .map((n) => ({
        id: n.id,
        name: n.name,
        icon: n.icon,
        time: n.type === "drive" ? "" : n.modifiedAt,
        drive: n.type === "drive" ? n.name.split(" (")[0] : undefined,
        size: n.sizeBytes,
        folder: ["drive", "folder", "system"].includes(n.type),
        data: new TextEncoder().encode(n.content ?? ""),
      }));
  const visible = listing
    .filter((r) => r.name.toLowerCase().includes(query.toLowerCase()))
    .sort(
      (a, b) =>
        Math.sign(sort) *
        (Math.abs(sort) === 2
          ? (a.size ?? a.data.length) - (b.size ?? b.data.length)
          : a.name.localeCompare(b.name, "zh")),
    );
  const targets = visible.filter((_, i) => selected.includes(i));
  const chosen = targets.length ? targets : visible;
  const valid = chosen.filter(
    (r) => !r.id || vfs.some((n) => n.id === r.id && n.type === "text"),
  );
  const first = chosen[0];
  const reset = () => {
    select([]);
    find("");
    drop("");
    setDialog("");
  };
  const navigate = (id = "folder_desktop") => {
    setFolder(id);
    setRows(null);
    label("");
    remember(null);
    reset();
  };
  const up = () =>
    navigate(rows ? folder : current?.parentId || "folder_desktop");
  const notify = (s: string) => {
    message(s);
    setDialog("提示");
  };
  useEffect(() => {
    setWindowTitle(
      win.id,
      (archive || current?.name || "") + " - WinRAR (评估版本)",
    );
  }, [archive, current?.name]);
  useEffect(() => () => worker.current?.terminate(), []);
  const job = (data: object, done: (result: any) => void) => {
    worker.current?.terminate();
    const w = (worker.current = new Worker(
      new URL("./archive.worker.ts", import.meta.url),
      { type: "module" },
    ));
    setDialog("正在处理");
    w.postMessage(data);
    w.onmessage = (e) => {
      w.terminate();
      const { result, error } = e.data;
      if (error) {
        if (/password/i.test(error)) setDialog("输入密码");
        else notify(error);
        return;
      }
      reset();
      done(result);
    };
    w.onerror = () => {
      w.terminate();
      notify("无法处理压缩文件。");
    };
  };
  const load = (f: File, pw = "") => {
    if (f.size > 32 * 1024 * 1024) return notify("单个压缩包限 32 MB。");
    reset();
    setRows(null);
    label("");
    remember(f);
    pass("");
    job({ file: f, password: pw }, (result) => {
      label(f.name);
      name(f.name.replace(/\.[^.]*$/, "") + ".zip");
      setRows(result);
    });
  };
  useEffect(() => {
    if (win.payload?.bytes) {
      load(new File([win.payload.bytes], win.payload.fileName));
      return;
    }
    if (win.payload?.resource)
      return openBundledFile(
        win.payload.resource,
        win.payload.fileName,
        (file) => load(file),
        () => notify("无法载入压缩文件。"),
      );
  }, [win.payload?.resource]);
  const add = async (fs: File[]) => {
    if (!fs.length) return;
    if (
      fs.length > 800 ||
      fs.reduce((n, f) => n + f.size, 0) > 48 * 1024 * 1024
    )
      return notify("选择的文件过多或过大。");
    try {
      const files = await Promise.all(
        fs.map(async (f) => ({
          name: f.name,
          data: new Uint8Array(await f.arrayBuffer()),
          time: new Date(f.lastModified).toLocaleString(),
        })),
      );
      reset();
      label("待压缩的文件");
      remember(null);
      setRows(files);
      name(fs[0].name.replace(/\.[^.]*$/, "") + ".zip");
      setDialog("添加");
    } catch {
      notify("文件读取失败");
    }
  };
  const pack = (local = false) => {
    if (new Set(valid.map((r) => r.name)).size !== valid.length)
      return notify("列表中存在同名文件，请先重命名。");
    const zipName = filename.replace(/\.zip$/i, "") + ".zip";
    job({ entries: valid, level }, (data) => {
      if (local) return download(zipName, data);
      try {
        const d = new Disk(latest.current, folderId);
        const added = writeFile(
          d,
          folderId,
          freeName(d.nodes, folderId, zipName),
          data,
        );
        commitFiles(d.nodes);
        navigate(folderId);
        notify("已创建 " + added.name);
      } catch (e) {
        notify(String(e));
      }
    });
  };
  const act = (s: string, r = first) => {
    drop("");
    switch (s) {
      case "打开压缩文件":
        return file.current?.click();
      case "选择本地文件":
        return inputs.current?.click();
      case "关闭压缩文件":
      case "桌面":
        return navigate();
      case "计算机":
        return navigate("root_computer");
      case "文档":
        return navigate("folder_documents");
      case "退出":
        return closeWindow(win.id);
      case "显示工具栏":
        return hide(!small);
      case "显示状态栏":
        return toggle(!status);
      case "添加":
        if (!valid.length || (!rows && !targets.length))
          return inputs.current?.click();
        break;
      case "解压到":
        setSub(archive.replace(/\.[^.]+$/, ""));
        if (!rows) return file.current?.click();
        break;
      case "查看":
        if (!r) return;
        if (r.folder && r.id) return navigate(r.id);
        if (r.id && !valid.includes(r))
          return openVfsNode(vfs.find((n) => n.id === r.id));
        break;
      case "测试":
        if (!source || !rows) return file.current?.click();
        return notify("未发现错误。已解压并校验 " + rows.length + " 个文件。");
      case "删除":
        if (!rows || !targets.length)
          return notify("请先选择压缩列表中的文件。");
        break;
    }
    setDialog(s);
  };
  const open = (r: Row, i: number) => {
    select([i]);
    if (r.folder && r.id) navigate(r.id);
    else if (r.id) openVfsNode(vfs.find((n) => n.id === r.id));
    else setDialog("查看");
  };
  const detail = dialog === "添加" || dialog === "向导";
  return (
    <section
      className="rar54"
      tabIndex={0}
      onPointerDown={() => drop("")}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const fs = Array.from<File>(e.dataTransfer.files);
        if (fs.length === 1 && /\.(rar|zip)$/i.test(fs[0].name)) load(fs[0]);
        else add(fs);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          worker.current?.terminate();
          setDialog("");
          drop("");
          return;
        }
        if (dialog || e.target instanceof HTMLInputElement) return;
        if (e.ctrlKey && e.key === "o") {
          e.preventDefault();
          act("打开压缩文件");
        }
        if (e.ctrlKey && e.key === "a") {
          e.preventDefault();
          select(visible.map((_, i) => i));
        }
        if (e.key === "Backspace") up();
        if (e.key === "Delete") act("删除");
        if (e.key === "Enter") act("查看");
      }}
    >
      <input
        hidden
        type="file"
        accept=".zip,.rar"
        ref={file}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) load(f);
          e.target.value = "";
        }}
      />
      <input
        hidden
        multiple
        type="file"
        ref={inputs}
        onChange={(e) => {
          add(Array.from(e.target.files || []));
          e.target.value = "";
        }}
      />
      <nav onPointerDown={(e) => e.stopPropagation()}>
        {Object.keys(menus).map((m) => (
          <div key={m} onMouseEnter={() => menu && drop(m)}>
            <button onClick={() => drop(menu === m ? "" : m)}>{m}</button>
            {menu === m && (
              <aside>
                {menus[m].map((s) => (
                  <button key={s} onClick={() => act(s)}>
                    {s}
                  </button>
                ))}
              </aside>
            )}
          </div>
        ))}
      </nav>
      {!small && (
        <header>
          {(rows ? toolbar : localTools).map((s, i) => (
            <button key={s} title={s} disabled={i >= 8} onClick={() => act(s)}>
              <i
                style={{ backgroundPositionX: -48 * (s === "修复" ? 12 : i) }}
              />
              {s}
            </button>
          ))}
        </header>
      )}
      <div className="rar-path">
        <button title="上一级" onClick={up}>
          <i className="rar-detail" aria-hidden="true" />
        </button>
        <button onClick={() => file.current?.click()} title="打开压缩文件">
          {rows ? (
            <i className="rar-detail archive" />
          ) : (
            <img width="16" src={current?.icon} alt="" />
          )}
          {archive || current?.name}
          {source && rows
            ? " - " +
              source.name.split(".").pop().toUpperCase() +
              " 压缩文件，解包后大小为 " +
              bytes(sum(rows)) +
              " 字节"
            : ""}
          <span>▾</span>
        </button>
      </div>
      <div className="rar-list">
        <table>
          <thead>
            <tr>
              {(rows
                ? ["名称", "大小", "压缩后大小", "类型", "修改时间", "CRC32"]
                : ["名称", "大小", "类型", "修改时间"]
              ).map((s, i) => (
                <th
                  key={s}
                  onClick={() => {
                    if (i < 2) {
                      order(sort === i + 1 ? -sort : i + 1);
                      select([]);
                    }
                  }}
                >
                  {s} {Math.abs(sort) === i + 1 ? (sort > 0 ? "▴" : "▾") : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(rows || folder !== "root_computer") && (
              <tr onDoubleClick={up}>
                <td>
                  <img src={icons.folder} />
                  ..
                </td>
              </tr>
            )}
            {visible.map((r, i) => (
              <tr
                key={i}
                className={selected.includes(i) ? "chosen" : ""}
                onDoubleClick={() => open(r, i)}
                onClick={(e) =>
                  select(
                    e.ctrlKey
                      ? selected.includes(i)
                        ? selected.filter((n) => n !== i)
                        : [...selected, i]
                      : [i],
                  )
                }
              >
                <td title={r.name}>
                  {r.icon ? (
                    <img src={r.icon} alt="" />
                  ) : (
                    <i
                      className={
                        /\.(zip|rar|7z)$/i.test(r.name)
                          ? "rar-detail archive"
                          : "rar-detail file"
                      }
                    />
                  )}
                  {r.name}
                </td>
                <td>{r.folder ? "" : bytes(r.size ?? r.data.length)}</td>
                {rows && <td>{r.packed == null ? "" : bytes(r.packed)}</td>}
                <td>
                  {r.drive ??
                    (r.folder
                      ? "文件夹"
                      : r.name.includes(".")
                        ? r.name.split(".").pop()?.toUpperCase() + " 文件"
                        : "文件")}
                </td>
                <td>{r.time}</td>
                {rows && <td>{r.crc}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {status && (
        <footer>
          <span>
            <i className="rar-detail disk" aria-hidden="true" />
            <i className="rar-detail key" aria-hidden="true" />　
            {query && <button onClick={reset}>清除查找 ×</button>}
            {targets.length ? " 已选择 " + targets.length + " 项" : ""}
          </span>
          {folder === "root_computer" && !rows
            ? "总计 " + visible.length + " 文件夹"
            : "共 " +
              visible.length +
              " 项，" +
              bytes(
                visible.reduce((n, r) => n + (r.size ?? r.data.length), 0),
              ) +
              " 字节"}
        </footer>
      )}
      {dialog && (
        <div className="rar-cover">
          <div className="rar-box">
            <strong>
              {detail ? "压缩文件名和参数" : dialog}
              <button
                onClick={() => {
                  worker.current?.terminate();
                  setDialog("");
                }}
              >
                ×
              </button>
            </strong>
            <div className="win7">
              {detail ? (
                <>
                  <label>
                    压缩文件名(A)
                    <input
                      data-no-ime
                      value={filename}
                      onChange={(e) => name(e.target.value)}
                    />
                  </label>
                  <Destination id={folderId} change={dest} />
                  <fieldset>
                    <legend>压缩文件格式</legend>◯ RAR（只读）　　 ◉ ZIP
                  </fieldset>
                  压缩方式(M)　
                  <select
                    value={level}
                    onChange={(e) => method(+e.target.value)}
                  >
                    {["存储", "最快", "较快", "标准", "较好", "最好"].map(
                      (s, i) => (
                        <option key={s} value={[0, 1, 3, 6, 8, 9][i]}>
                          {s}
                        </option>
                      ),
                    )}
                  </select>
                  <p>
                    将写入 {valid.length} 个文件，{bytes(sum(valid))} 字节
                  </p>
                  <button
                    disabled={!valid.length || !filename.trim()}
                    onClick={() => pack(true)}
                  >
                    另存到本机
                  </button>
                  <button onClick={() => inputs.current?.click()}>
                    选择本地文件…
                  </button>{" "}
                  <button
                    disabled={!valid.length || !filename.trim()}
                    onClick={() => pack()}
                  >
                    确定
                  </button>
                </>
              ) : dialog === "查找" ? (
                <>
                  <input
                    placeholder="要查找的文件名"
                    value={query}
                    onChange={(e) => {
                      find(e.target.value);
                      select([]);
                    }}
                  />
                  <p>匹配 {visible.length} 项</p>
                </>
              ) : dialog === "查看" && first ? (
                <>
                  <p>{first.name}</p>
                  <pre>{readable(first)}</pre>
                  <button onClick={() => download(first.name, first.data)}>
                    另存为
                  </button>
                </>
              ) : dialog === "删除" ? (
                <>
                  <p>从内存列表移除所选项目？原文件保持不变。</p>
                  <button
                    onClick={() => {
                      setRows(rows.filter((r) => !targets.includes(r)));
                      remember(null);
                      label("待压缩的文件");
                      reset();
                    }}
                  >
                    是
                  </button>
                </>
              ) : dialog === "解压到" ? (
                <div style={{ width: 324, maxWidth: "100%" }}>
                  <Destination id={folderId} change={dest} />
                  子文件夹{" "}
                  <input
                    aria-label="子文件夹"
                    value={sub}
                    onChange={(e) => setSub(e.target.value)}
                  />
                  <p>
                    共 {chosen.length}{" "}
                    个文件。同名时自动重命名。留空直接解压到目标位置。
                  </p>
                  <button
                    onClick={() => {
                      try {
                        const { nodes, base } = extract(
                          vfs,
                          folderId,
                          sub,
                          chosen,
                        );
                        commitFiles(nodes);
                        reset();
                        openApp("explorer", {
                          folderId: base.id,
                          title: base.name,
                        });
                      } catch (e) {
                        notify(String(e));
                      }
                    }}
                  >
                    确定
                  </button>
                </div>
              ) : dialog === "信息" ? (
                <p>
                  {archive || current?.name}　{visible.length} 项，
                  {bytes(sum(visible))} 字节
                </p>
              ) : dialog === "输入密码" ? (
                <>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => pass(e.target.value)}
                  />
                  <button onClick={() => load(source, password)}>确定</button>
                </>
              ) : dialog === "关于 WinRAR" ? (
                <p>
                  WinRAR 5.40 中文界面　网页模拟版
                  <br />
                  RARLAB　© Alexander Roshal
                </p>
              ) : (
                <p>{dialog === "正在处理" ? "请稍候…" : msg}</p>
              )}
              <button
                onClick={() => {
                  worker.current?.terminate();
                  setDialog("");
                }}
              >
                {detail || dialog === "正在处理" ? "取消" : "关闭"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
