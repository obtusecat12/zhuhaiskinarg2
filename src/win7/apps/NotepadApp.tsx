import React, { useState, useEffect, useRef } from "react";
import { useOS } from "../OSContext";
import type { WinWindow, VfsNode } from "../types";
import { WIN7_ICONS as icons } from "../assets";
import { Disk, validName, stamp } from "../cmd/files";
import { exportFile } from "../keepsakes";
import { Frame, SaveDialog } from "./FileDialogs";
import "./notepad.css";

type Intent = "new" | "open" | "close";
type Panel =
  | ""
  | "save"
  | "open"
  | "confirm"
  | "查找"
  | "替换"
  | "转到"
  | "字体"
  | "关于记事本"
  | "打印预览";
const fonts = [
  "宋体",
  "新宋体",
  "微软雅黑",
  "黑体",
  "楷体",
  "Arial",
  "Consolas",
  "Courier New",
  "Times New Roman",
];
const styles = ["常规", "倾斜", "粗体", "粗斜体"];
const defaults = {
  wrap: false,
  status: true,
  font: "宋体",
  style: 0,
  size: 11,
};
const prefs = "desktop2016.notepad";
function readPrefs() {
  try {
    return {
      ...defaults,
      ...JSON.parse(localStorage.getItem(prefs) || "{}"),
    } as typeof defaults;
  } catch {
    return defaults;
  }
}
export const NotepadApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const {
    vfs,
    commitFiles,
    closeWindow,
    focusWindow,
    setWindowTitle,
    openApp,
    notify,
  } = useOS();
  const [id, bind] = useState<string>(win.payload?.fileId || ""),
    file = vfs.find((n) => n.id === id),
    name = file?.name || "无标题";
  const [text, write] = useState(() => file?.content || ""),
    [original, baseline] = useState(text);
  const dirty = original !== text;
  const findInput = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const [folder, go] = useState(file?.parentId || "folder_documents"),
    [draft, rename] = useState("");
  const [overwrite, ask] = useState<VfsNode>(),
    [panel, show] = useState<Panel>(""),
    [menu, drop] = useState(-1);
  const pending = useRef<Intent | null>(null);
  const [config, configure] = useState(readPrefs),
    [font, stage] = useState(config);
  const [query, search] = useState(""),
    [replacement, substitute] = useState(""),
    [sensitive, match] = useState(false),
    [up, direction] = useState(false),
    [line, jump] = useState("1"),
    [error, message] = useState("");
  const [cursor, move] = useState([1, 1]);
  const stats = () => {
    const el = area.current;
    if (!el) return;
    const lines = el.value.slice(0, el.selectionEnd).split("\n");
    move([lines.length, lines.at(-1).length + 1]);
  };
  const select = (a: number, b = a) => {
    const el = area.current;
    el.focus();
    el.setSelectionRange(a, b);
    stats();
  };
  const reset = () => {
    show("");
    message("");
    ask(undefined);
    pending.current = null;
    requestAnimationFrame(() => area.current?.focus());
  };
  const dialog = (p: Panel) => {
    message("");
    show(p);
    drop(-1);
  };
  const load = (n?: VfsNode) => {
    const body = n?.content || "";
    bind(n?.id || "");
    write(body);
    baseline(body);
    if (n?.parentId) go(n.parentId);
    reset();
    requestAnimationFrame(() => {
      if (area.current) {
        select(0);
        area.current.scrollTop = 0;
      }
    });
  };
  const proceed = (intent: Intent | null) => {
    pending.current = null;
    if (intent === "close") return closeWindow(win.id, true);
    if (intent === "new") return load();
    if (intent === "open") {
      rename("");
      dialog("open");
      return;
    }
    reset();
  };
  const request = (intent: Intent) => {
    if (!dirty) return proceed(intent);
    pending.current = intent;
    dialog("confirm");
  };
  useEffect(() => {
    setWindowTitle(win.id, name + " - 记事本");
  }, [win.id, name, setWindowTitle]);
  useEffect(() => {
    try {
      localStorage.setItem(prefs, JSON.stringify(config));
    } catch {}
  }, [config]);
  useEffect(() => {
    const closing = (e: CustomEvent<string>) => {
      if (e.detail === win.id && dirty) {
        e.preventDefault();
        focusWindow(win.id);
        request("close");
      }
    };
    window.addEventListener("desktop:closing", closing);
    return () => window.removeEventListener("desktop:closing", closing);
  }, [dirty, win.id, focusWindow]);
  useEffect(() => {
    if (menu < 0) return;
    const cancel = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest(".np-menu")) drop(-1);
    };
    document.addEventListener("pointerdown", cancel, true);
    return () => document.removeEventListener("pointerdown", cancel, true);
  }, [menu]);
  const saveAs = () => {
    rename(file?.name || "*.txt");
    if (file?.parentId && !file.deletedAt) go(file.parentId);
    dialog("save");
  };
  function save(as = false, local = false, confirmed?: VfsNode) {
    if (!as && (!file || file.deletedAt || file.readonly)) return saveAs();
    try {
      const parentId = as ? folder : file.parentId,
        d = new Disk(vfs, parentId);
      const base = as ? draft.trim() : file.name;
      if (!validName(base)) throw Error("请输入有效的文件名。");
      const full = as && !base.includes(".") ? base + ".txt" : base;
      if (local) {
        exportFile({
          ...vfs[0],
          type: "text",
          name: full,
          content: text,
          mediaUrl: undefined,
          bytes: undefined,
        });
        reset();
        return;
      }
      const parent = d.byId(parentId);
      d.writable(parent);
      const old = d.child(parentId, full);
      if (old && (old.type !== "text" || old.readonly))
        throw Error("无法替换此文件。");
      if (
        old &&
        old !== confirmed &&
        (old.id !== id || old.content !== original)
      ) {
        if (!as) {
          go(parentId);
          rename(full);
          dialog("save");
        }
        ask(old);
        return;
      }
      const n = old || d.add(parent, full, "text");
      d.update(n, {
        content: text,
        modifiedAt: stamp(),
        sizeBytes: new Blob([text]).size,
        icon: icons.notepadDoc,
        bytes: undefined,
      });
      commitFiles(d.nodes);
      bind(n.id);
      baseline(text);
      ask(undefined);
      proceed(pending.current);
    } catch (e) {
      notify("记事本", String(e), icons.notepad);
      message((e as Error).message);
    }
  }
  function open() {
    const d = new Disk(vfs, folder),
      n = d.child(folder, draft) || d.child(folder, draft + ".txt");
    if (n?.type === "text") load(n);
    else message("找不到文件，请确认文件名是否正确。");
  }
  function insert(value: string) {
    const el = area.current;
    el.focus();
    if (!document.execCommand(value ? "insertText" : "delete", false, value)) {
      el.setRangeText(value, el.selectionStart, el.selectionEnd, "end");
      write(el.value);
    }
    stats();
  }
  const cmp = (s: string) => (sensitive ? s : s.toLowerCase());
  function find(reverse = up) {
    if (!query) return dialog("查找");
    const el = area.current,
      key = cmp(query),
      body = cmp(el.value);
    const pos = reverse
      ? el.selectionStart >= key.length
        ? body.lastIndexOf(key, el.selectionStart - key.length)
        : -1
      : body.indexOf(key, el.selectionEnd);
    if (pos < 0) {
      if (!panel) dialog("查找");
      message("找不到“" + query + "”。");
      findInput.current?.focus();
      return;
    }
    message("");
    select(pos, pos + key.length);
    findInput.current?.focus();
    const row = body.slice(0, pos).split("\n").length - 1;
    el.scrollTop = Math.max(
      0,
      row * parseFloat(getComputedStyle(el).lineHeight) - el.clientHeight / 2,
    );
  }
  const replaceAll = () => {
    if (!query) return;
    const re = new RegExp(
      query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      sensitive ? "g" : "gi",
    );
    const next = text.replace(re, () => replacement);
    if (next === text) return message("没有需要替换的内容。");
    select(0, text.length);
    insert(next);
    select(0);
    message("");
    findInput.current?.focus();
  };
  const time = () => {
    const now = new Date();
    insert(
      stamp().slice(11) + " 2016/" + (now.getMonth() + 1) + "/" + now.getDate(),
    );
  };
  const edit = (cmd: string) => {
    area.current.focus();
    document.execCommand(cmd);
  };
  const format = (c: typeof config) => ({
    fontFamily: '"' + c.font + '",SimSun,"Noto Serif CJK SC",monospace',
    fontStyle: c.style % 2 ? "italic" : "normal",
    fontWeight: c.style >= 2 ? 700 : 400,
    fontSize: c.size + "pt",
  });
  type Item = [string, string, () => void, boolean?, boolean?];
  const menus: [string, Item[]][] = [
    [
      "文件(F)",
      [
        ["新建(N)", "Ctrl+N", () => request("new")],
        ["打开(O)...", "Ctrl+O", () => request("open")],
        ["保存(S)", "Ctrl+S", () => save()],
        ["另存为(A)...", "Ctrl+Shift+S", saveAs],
        ["打印预览(P)...", "Ctrl+P", () => dialog("打印预览")],
        ["退出(X)", "Alt+F4", () => closeWindow(win.id)],
      ],
    ],
    [
      "编辑(E)",
      [
        ["撤消(U)", "Ctrl+Z", () => edit("undo")],
        ["剪切(T)", "Ctrl+X", () => edit("cut")],
        ["复制(C)", "Ctrl+C", () => edit("copy")],
        [
          "粘贴(P)",
          "Ctrl+V",
          () => {
            area.current.focus();
            if (!document.execCommand("paste"))
              notify(
                "记事本",
                "请按 Ctrl+V 粘贴剪贴板中的内容。",
                icons.notepad,
              );
          },
        ],
        ["删除(L)", "Del", () => edit("delete")],
        ["查找(F)...", "Ctrl+F", () => dialog("查找")],
        ["查找下一个(N)", "F3", () => find()],
        ["替换(R)...", "Ctrl+H", () => dialog("替换")],
        [
          "转到(G)...",
          "Ctrl+G",
          () => {
            jump(String(cursor[0]));
            dialog("转到");
          },
          config.wrap,
        ],
        ["全选(A)", "Ctrl+A", () => area.current.select()],
        ["时间/日期(D)", "F5", time],
      ],
    ],
    [
      "格式(O)",
      [
        [
          "自动换行(W)",
          "",
          () => configure({ ...config, wrap: !config.wrap }),
          false,
          config.wrap,
        ],
        [
          "字体(F)...",
          "",
          () => {
            stage(config);
            dialog("字体");
          },
        ],
      ],
    ],
    [
      "查看(V)",
      [
        [
          "状态栏(S)",
          "",
          () => configure({ ...config, status: !config.status }),
          config.wrap,
          config.status && !config.wrap,
        ],
      ],
    ],
    [
      "帮助(H)",
      [
        ["查看帮助(H)", "F1", () => openApp("help")],
        ["关于记事本(A)", "", () => dialog("关于记事本")],
      ],
    ],
  ];
  function onKey(e: React.KeyboardEvent) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Tab") {
      e.preventDefault();
      insert("\t");
      return;
    }
    if (e.key === "Escape") {
      drop(-1);
      return;
    }
    if (e.key === "F3") {
      e.preventDefault();
      find(e.shiftKey);
      return;
    }
    const key =
      (e.ctrlKey ? "Ctrl+" : "") +
      (e.shiftKey ? "Shift+" : "") +
      e.key.toUpperCase();
    const command = menus.flatMap((x) => x[1]).find((i) => i[1] === key);
    if (
      command &&
      !["Ctrl+Z", "Ctrl+C", "Ctrl+X", "Ctrl+V", "Ctrl+A"].includes(key)
    ) {
      e.preventDefault();
      if (!command[3]) command[2]();
    }
  }
  const goto = () => {
    const rows = text.split("\n"),
      n = Number(line);
    if (!Number.isInteger(n) || n < 1 || n > rows.length)
      return message("行号超出了总行数。");
    reset();
    select(rows.slice(0, n - 1).reduce((a, r) => a + r.length + 1, 0));
  };
  return (
    <div className="np7">
      <div className="np-menu">
        {menus.map(([label, items], i) => (
          <div
            key={i}
            onMouseEnter={() => {
              if (menu >= 0) drop(i);
            }}
          >
            <button
              className={i === menu ? "np-active" : ""}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => drop(menu === i ? -1 : i)}
            >
              {label}
            </button>
            {i === menu && (
              <div className="np-popup">
                {items.map(([t, k, run, disabled, checked]) => (
                  <React.Fragment key={t}>
                    {[
                      "剪切(T)",
                      "查找(F)...",
                      "全选(A)",
                      "打印预览(P)...",
                      "退出(X)",
                      "关于记事本(A)",
                    ].includes(t) && <hr />}
                    <button
                      disabled={disabled}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        drop(-1);
                        run();
                      }}
                    >
                      <i>{checked ? "✓" : ""}</i>
                      {t}
                      <span>{k}</span>
                    </button>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <textarea
        ref={area}
        autoFocus
        value={text}
        spellCheck={false}
        aria-label="文本编辑区"
        wrap={config.wrap ? "soft" : "off"}
        style={{
          ...format(config),
          whiteSpace: config.wrap ? "pre-wrap" : "pre",
        }}
        onSelect={stats}
        onChange={(e) => {
          write(e.target.value);
          stats();
        }}
        onKeyDown={onKey}
        onContextMenu={(e) => e.stopPropagation()}
      />
      {config.status && !config.wrap && (
        <div className="np-status">
          <span>
            第 {cursor[0]} 行，第 {cursor[1]} 列
          </span>
        </div>
      )}
      {(panel === "save" || panel === "open") && (
        <SaveDialog
          textMode={panel}
          mode={0}
          close={reset}
          id={folder}
          change={go}
          draft={draft}
          setDraft={(v) => {
            rename(v);
            message("");
          }}
          overwrite={overwrite?.name}
          decision={(yes) =>
            yes ? save(true, false, overwrite) : ask(undefined)
          }
          submit={(local) => (panel === "open" ? open() : save(true, local))}
          error={error}
        />
      )}
      {panel && panel !== "save" && panel !== "open" && (
        <Frame
          title={panel === "confirm" ? "记事本" : panel}
          icon={icons.notepad}
          close={reset}
          kind={
            "np-box " +
            (panel === "字体"
              ? "np-font"
              : panel === "打印预览"
                ? "np-paper"
                : "")
          }
        >
          <div className="win7-aero-body win7">
            {panel === "confirm" ? (
              <>
                <h3>是否将更改保存到 {name}?</h3>
                <div className="np-bottom">
                  <button autoFocus onClick={() => save()}>
                    保存(S)
                  </button>
                  <button onClick={() => proceed(pending.current)}>
                    不保存(N)
                  </button>
                  <button onClick={reset}>取消</button>
                </div>
              </>
            ) : panel === "查找" || panel === "替换" ? (
              <div className="np-find">
                <div>
                  <label>
                    查找内容(N):
                    <input
                      ref={findInput}
                      autoFocus
                      type="text"
                      value={query}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        search(e.target.value);
                        message("");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") find();
                      }}
                    />
                  </label>
                  {panel === "替换" && (
                    <label>
                      替换为(P):
                      <input
                        type="text"
                        value={replacement}
                        onChange={(e) => substitute(e.target.value)}
                      />
                    </label>
                  )}
                  <div>
                    <button onClick={() => match(!sensitive)}>
                      {sensitive ? "☑" : "☐"} 区分大小写(C)
                    </button>{" "}
                    <button onClick={() => direction(!up)}>
                      方向　{up ? "向上" : "向下"}
                    </button>
                  </div>
                  <p>{error}</p>
                </div>
                <section>
                  <button onClick={() => find()} disabled={!query}>
                    查找下一个(F)
                  </button>
                  {panel === "替换" && (
                    <>
                      <button
                        disabled={!query}
                        onClick={() => {
                          const el = area.current;
                          if (
                            cmp(
                              el.value.slice(
                                el.selectionStart,
                                el.selectionEnd,
                              ),
                            ) === cmp(query)
                          )
                            insert(replacement);
                          find();
                        }}
                      >
                        替换(R)
                      </button>
                      <button disabled={!query} onClick={replaceAll}>
                        全部替换(A)
                      </button>
                    </>
                  )}
                  <button onClick={reset}>取消</button>
                </section>
              </div>
            ) : panel === "转到" ? (
              <div className="np-jump">
                行号(L):
                <input
                  autoFocus
                  type="text"
                  value={line}
                  onChange={(e) => jump(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") goto();
                  }}
                />
                <p>{error}</p>
                <button onClick={goto}>转到(G)</button>{" "}
                <button onClick={reset}>取消</button>
              </div>
            ) : panel === "字体" ? (
              <div className="np-type">
                <div>
                  {[
                    fonts,
                    styles,
                    [
                      8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48,
                      72,
                    ],
                  ].map((opts, i) => (
                    <label key={i}>
                      {["字体(F):", "字形(Y):", "大小(S):"][i]}
                      <select
                        size={8}
                        aria-label={["字体", "字形", "大小"][i]}
                        value={[font.font, font.style, font.size][i]}
                        onChange={(e) =>
                          stage({
                            ...font,
                            [["font", "style", "size"][i]]: i
                              ? Number(e.target.value)
                              : e.target.value,
                          })
                        }
                      >
                        {opts.map((v, j) => (
                          <option key={j} value={i === 1 ? j : v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
                <fieldset>
                  <legend>示例</legend>
                  <div style={format(font)}>AaBbYyZz 微软中文</div>
                </fieldset>
                <div className="np-bottom">
                  <button
                    onClick={() => {
                      configure(font);
                      reset();
                    }}
                  >
                    确定
                  </button>
                  <button onClick={reset}>取消</button>
                </div>
              </div>
            ) : panel === "打印预览" ? (
              <>
                <pre style={format(config)}>{text}</pre>
                <div className="np-bottom">
                  <button onClick={reset}>关闭</button>
                </div>
              </>
            ) : (
              <div className="np-jump">
                <img src={icons.notepad} width="42" />
                记事本
                <br />
                Microsoft Windows 7<br />
                版本 6.1 (内部版本 7601: Service Pack 1)
                <div className="np-bottom">
                  <button autoFocus onClick={reset}>
                    确定
                  </button>
                </div>
              </div>
            )}
          </div>
        </Frame>
      )}
    </div>
  );
};
