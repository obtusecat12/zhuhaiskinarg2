import { writeParagraphs } from "./word";
import React, { useState, useRef, useEffect } from "react";
import { Win7Window } from "../../Win7Window";
import { useOS } from "../../OSContext";
import { WinWindow } from "../../types";
import {
  read,
  save,
  empty,
  extensions,
  blankSlide,
  address,
  Book,
  Slide,
} from "./formats";
import { calculate } from "./formula";
import "./office.css";

const programs = ["WPS 文字", "WPS 表格", "WPS 演示"];
const firstNames = ["文档1", "工作簿1", "演示文稿1"];
const icons = ["wps", "et", "wpp"].map((k) => "/office/" + k + ".png");
const tabs = [
  "开始 插入 页面布局 引用 审阅 视图 章节 开发工具",
  "开始 插入 页面布局 公式 数据 审阅 视图 开发工具 云服务",
  "开始 插入 设计 动画 幻灯片放映 审阅 视图 开发工具 特色功能",
];
const colors = [
  "#ffffff",
  "#e0f0fe",
  "#c7e8dc",
  "#ffebc4",
  "#f5d8df",
  "#ded9f6",
];
const tools = [
  "新建",
  "打开",
  "保存",
  "打印",
  "打印预览",
  "撤销",
  "恢复",
  "粘贴",
  "复制",
  "剪切",
  "格式刷",
  "加粗",
  "倾斜",
  "下划线",
  "增大字号",
  "减小字号",
  "左对齐",
  "居中",
  "表格",
  "筛选",
  "自动求和",
  "图片",
  "新建幻灯片",
  "删除幻灯片",
  "从当前开始",
  "查找",
  "批注",
  "文本框",
  "背景",
  "另存为",
];
const rows = Array.from({ length: 100 }, (_, i) => i + 1),
  cols = rows.slice(0, 26).map((n) => String.fromCharCode(n + 64));
const color = ["#437ec5", "#60a43c", "#e26c26"];
export const Office: React.FC<{ win: WinWindow }> = ({ win }) => {
  const mode: number = win.payload?.mode ?? 0;
  const word = mode === 0,
    et = mode === 1,
    ppt = mode === 2;
  const { openApp, closeWindow, setWindowTitle, notify } = useOS();
  const [filename, name] = useState(firstNames[mode]),
    [tab, choose] = useState("开始"),
    [menu, popup] = useState(""),
    [zoom, scale] = useState(100),
    [hidden, hide] = useState(false);
  const [book, change] = useState<Book>(empty),
    [id, setId] = useState("A1"),
    [index, slide] = useState(0),
    [show, present] = useState(false);
  const [font, setFont] = useState("宋体"),
    [size, setSize] = useState("五号"),
    [wide, landscape] = useState(false),
    [styles, style] = useState<Record<string, React.CSSProperties>>({}),
    [dirty, mark] = useState(false);
  const [count, words] = useState(0),
    [search, find] = useState(""),
    [replace, substitute] = useState(""),
    [message, status] = useState("");
  const editor = useRef<HTMLDivElement>(null),
    picker = useRef<HTMLInputElement>(null),
    screen = useRef<HTMLDivElement>(null),
    root = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState(""),
    [column, filterBy] = useState("A");
  const current = book.slides[index];
  const memo = new Map<string, string>();
  const matches = rows.filter(
    (r) =>
      !filter ||
      calculate(book.cells, column + r, [], memo)
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  const nextRow = (r: number) => matches.find((n) => n > r) || r;

  const undo = useRef<Book[]>([]),
    redo = useRef<Book[]>([]);
  const title = filename + (dirty ? " *" : "") + " - " + programs[mode];
  useEffect(() => {
    setWindowTitle(win.id, title, icons[mode]);
  }, [title]);
  const update = (next: Book) => {
    undo.current = [...undo.current.slice(-39), book];
    redo.current = [];
    mark(true);
    change(next);
  };
  function history(back: boolean) {
    if (word) {
      editor.current?.focus();
      document.execCommand(back ? "undo" : "redo");
      return;
    }
    const from = back ? undo : redo,
      to = back ? redo : undo;
    if (!from.current.length) return;
    to.current.push(book);
    const next = from.current.pop();
    slide(Math.min(index, next.slides.length - 1));
    change(next);
    mark(true);
  }
  const point = (s: string) => {
    setId(s);
    root.current
      ?.querySelector<HTMLInputElement>('[data-cell="' + s + '"]')
      ?.focus();
  };
  const put = (value: string, key = id) =>
    update({ ...book, cells: { ...book.cells, [key]: value } });
  const editSlide = (values: Partial<Slide>) =>
    update({
      ...book,
      slides: book.slides.map((s, i) =>
        i === index ? { ...s, ...values } : s,
      ),
    });
  function addSlide(copy = false) {
    if (book.slides.length >= 100) return status("最多 100 张");
    const next = [...book.slides];
    next.splice(index + 1, 0, copy ? { ...current } : blankSlide());
    update({ ...book, slides: next });
    slide(index + 1);
  }
  const removeSlide = () => {
    if (book.slides.length > 1) {
      slide(Math.max(0, index - 1));
      update({ ...book, slides: book.slides.filter((_, i) => i !== index) });
    }
  };
  const speak = (s: string) => {
    status(s);
    notify(programs[mode], s, icons[mode]);
  };
  async function load(file: File) {
    try {
      const next = await read(file, mode);
      change(next);
      slide(0);
      setId("A1");
      style({});
      setFilter("");
      name(file.name.replace(/\.[^.]+$/, ""));
      mark(false);
      undo.current = [];
      redo.current = [];
      if (word) {
        if (next.fragment) editor.current.replaceChildren(next.fragment);
        else editor.current.innerText = next.text;
        words(next.text.length);
      }
      status("已读取基础内容，复杂排版可能有差异");
    } catch {
      speak("无法打开文件，请检查格式及大小。");
    }
  }
  const download = async () => {
    popup("");
    try {
      await save(
        { ...book, text: editor.current?.innerText || "" },
        mode,
        filename,
        word ? writeParagraphs(editor.current) : undefined,
      );
      mark(false);
      status("已导出 " + filename + "." + extensions[mode] + "（基础内容）");
    } catch {
      speak("保存失败，请检查文件内容。");
    }
  };
  const format = (cmd: string, value?: string) => {
    if (word) {
      editor.current?.focus();
      document.execCommand(cmd, false, value);
      return;
    }
    const k = et ? id : "slide" + index;
    const old = styles[k] || {};
    const patch: React.CSSProperties =
      cmd === "bold"
        ? { fontWeight: old.fontWeight ? "" : "bold" }
        : cmd === "italic"
          ? { fontStyle: old.fontStyle ? "" : "italic" }
          : cmd === "underline"
            ? { textDecoration: old.textDecoration ? "" : "underline" }
            : cmd === "fontName"
              ? { fontFamily: value }
              : cmd === "foreColor"
                ? { color: value }
                : cmd === "fontSize"
                  ? { fontSize: +value * 4 + 6 + "px" }
                  : {
                      textAlign:
                        cmd === "justifyCenter"
                          ? "center"
                          : cmd === "justifyRight"
                            ? "right"
                            : "left",
                    };
    style({ ...styles, [k]: { ...old, ...patch } });
  };
  const formula = (op: string) => {
    if (+id.slice(1) < 2) return status("请在数据下方选取一个单元格");
    put("=" + op + "(" + id[0] + "1:" + id[0] + (+id.slice(1) - 1) + ")");
  };
  const zoomBy = (x: number) => scale(Math.min(180, Math.max(40, x)));
  const newFile = () => openApp("wps", { mode });
  const play = (start = 0) => {
    slide(start);
    present(true);
    requestAnimationFrame(() => screen.current?.focus());
  };
  function act(n: number) {
    popup("");
    switch (n) {
      case 0:
        return newFile();
      case 1:
        return picker.current?.click();
      case 2:
        return download();
      case 4:
        return popup("预览");
      case 5:
      case 6:
        return history(n === 5);
      case 7:
        navigator.clipboard
          ?.readText()
          .then((s) => {
            if (word) format("insertText", s);
            else if (et) put(s);
            else editSlide({ body: current.body + s });
          })
          .catch(() => status("请按 Ctrl+V 粘贴"));
        return;
      case 8:
      case 9:
        if (word) {
          document.execCommand(n === 8 ? "copy" : "cut");
          return;
        }
        navigator.clipboard
          ?.writeText(et ? book.cells[id] || "" : current.body)
          .then(() => {
            if (n === 9) et ? put("") : editSlide({ body: "" });
          })
          .catch(() => status("请使用键盘复制"));
        return;
      case 11:
      case 12:
      case 13:
        return format(["bold", "italic", "underline"][n - 11]);
      case 14:
      case 15: {
        const s = Math.max(1, Math.min(7, (+size || 3) + (n === 14 ? 1 : -1)));
        setSize(String(s));
        format("fontSize", String(s));
        return;
      }
      case 16:
      case 17:
        return format(n === 16 ? "justifyLeft" : "justifyCenter");
      case 18:
        if (word)
          return format(
            "insertHTML",
            '<table border="1">' +
              ("<tr>" + "<td>&nbsp;</td>".repeat(3) + "</tr>").repeat(3) +
              "</table><p><br></p>",
          );
        return;
      case 19:
        filterBy(id[0]);
        setFilter("");
        return popup("筛选");
      case 20:
        return formula("SUM");
      case 22:
        return addSlide();
      case 23:
        return removeSlide();
      case 24:
        return play(index);
      case 25:
        return popup("查找");
      case 28:
        choose("设计");
        return;
      case 29:
        return popup("另存为");
    }
  }
  function tool(n: number, big = false, caption = "", disabled = false) {
    return (
      <button
        key={n}
        title={tools[n]}
        aria-label={tools[n]}
        className={big ? "large" : ""}
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => act(n)}
      >
        <i style={{ backgroundPositionX: -(big ? 24 : 16) * n }} />
        {caption}
      </button>
    );
  }
  const theme = { "--office": color[mode] } as React.CSSProperties;
  const command = (n: number) => tool(n, true, tools[n]);
  const formatting = (
    <>
      <div className="o-group">
        <div>
          <select
            aria-label="字体"
            value={font}
            onChange={(e) => {
              setFont(e.target.value);
              format("fontName", e.target.value);
            }}
          >
            {[
              "宋体",
              "微软雅黑",
              "黑体",
              "楷体",
              "仿宋",
              "Arial",
              "Times New Roman",
            ].map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
          <select
            aria-label="字号"
            value={size}
            onChange={(e) => {
              setSize(e.target.value);
              format(
                "fontSize",
                e.target.value === "五号" ? "3" : e.target.value,
              );
            }}
          >
            {["五号", "1", "2", "3", "4", "5", "6", "7"].map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
          {tool(14)}
          {tool(15)}
        </div>
        <div>
          {[11, 12, 13].map((n) => tool(n))}
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => format("foreColor", "#cf2424")}
            title="红色字体"
          >
            <b style={{ borderBottom: "3px solid #d11" }}>A</b> ▾
          </button>
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => format("foreColor", "#191919")}
          >
            A ▾
          </button>
          {word && (
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => format("removeFormat")}
            >
              清除格式
            </button>
          )}
        </div>
      </div>
      <div className="o-group">
        <div>
          {tool(16)}
          {tool(17)}
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => format("justifyRight")}
          >
            右对齐
          </button>
        </div>
        <div>
          {word ? (
            <>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => format("insertUnorderedList")}
              >
                • 列表
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => format("insertOrderedList")}
              >
                1. 编号
              </button>
              <button
                title="项目符号和编号"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => popup("编号")}
              >
                ▾
              </button>
            </>
          ) : et ? (
            <button onClick={() => put("")}>清除内容</button>
          ) : (
            <button onClick={() => addSlide(true)}>复制幻灯片</button>
          )}
        </div>
      </div>
    </>
  );
  const ribbon = () => {
    if (tab === "开始")
      return (
        <>
          {ppt && command(22)}
          {command(7)}
          <div className="o-group">
            {tool(9, false, "剪切")}
            {tool(8, false, "复制")}
          </div>
          {formatting}
          {word ? (
            <div className="o-styles">
              {["正文", "标题 1", "标题 2"].map((s, i) => (
                <button
                  key={s}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => format("formatBlock", ["p", "h1", "h2"][i])}
                >
                  {s}
                </button>
              ))}
            </div>
          ) : et ? (
            <>
              {command(20)}
              {command(19)}
              {filter && (
                <button onClick={() => setFilter("")}>清除筛选</button>
              )}
            </>
          ) : (
            <>
              {tool(23, true, "删除", book.slides.length === 1)}
              {command(28)}
            </>
          )}
          {command(25)}
        </>
      );
    if (tab === "插入")
      return (
        <>
          {ppt && command(22)}
          {word && command(18)}
          {!et && (
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                word
                  ? format("insertText", new Date().toLocaleDateString())
                  : editSlide({
                      body: current.body + new Date().toLocaleDateString(),
                    })
              }
            >
              日期和时间
            </button>
          )}
          {et && command(20)}
          {[21, 27, 26].map((n) => tool(n, true, tools[n], true))}
          {"★※→√●◆".split("").map((c) => (
            <button
              key={c}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                word
                  ? format("insertText", c)
                  : et
                    ? put(c)
                    : editSlide({ body: current.body + c })
              }
            >
              {c}
            </button>
          ))}
        </>
      );
    if (tab === "设计")
      return colors.map((c) => (
        <button
          key={c}
          style={{
            background: c,
            width: 78,
            height: 40,
            border: "1px solid #bbb",
          }}
          onClick={() => editSlide({ color: c })}
        >
          Aa
        </button>
      ));
    if (tab === "幻灯片放映")
      return (
        <>
          <button onClick={() => play()}>从头开始　F5</button>
          {command(24)}
        </>
      );
    if (tab === "公式")
      return ["SUM", "AVERAGE", "MAX", "MIN"].map((op) => (
        <button key={op} onClick={() => formula(op)}>
          {op} ▾
        </button>
      ));
    if (tab === "数据")
      return (
        <>
          {command(20)}
          {command(25)}
          <button onClick={() => put("")}>清除内容</button>
        </>
      );
    if (tab === "视图" || tab === "页面布局")
      return (
        <>
          {command(4)}
          <button onClick={() => scale(100)}>100%</button>
          <button onClick={() => scale(75)}>缩放到 75%</button>
          {word && <button onClick={() => landscape(!wide)}>纸张方向 ▾</button>}
        </>
      );
    return (
      <>
        {command(25)}
        {command(4)}
        <span>　字数统计　{count}</span>
      </>
    );
  };
  const navigate = (e: React.KeyboardEvent) => {
    if (show) {
      if (e.key === "Escape") present(false);
      else if (["ArrowLeft", "ArrowUp"].includes(e.key))
        slide(Math.max(0, index - 1));
      else if (["ArrowRight", "ArrowDown", " "].includes(e.key))
        index + 1 === book.slides.length ? present(false) : slide(index + 1);
      e.preventDefault();
      return;
    }
    if (e.key === "Escape") popup("");
    if (e.key === "F5" && ppt) {
      e.preventDefault();
      play();
    }
    if (e.ctrlKey && ["s", "o", "f"].includes(e.key)) {
      e.preventDefault();
      act({ s: 2, o: 1, f: 25 }[e.key]);
    }
  };
  function doFind(all = false) {
    if (!search) return;
    if (word) {
      const t = editor.current.innerText;
      if (!t.includes(search)) return status("找不到指定内容");
      if (all) {
        editor.current.focus();
        document.execCommand("selectAll");
        format(
          "insertText",
          t.replaceAll(search, () => replace),
        );
      } else {
        const walker = document.createTreeWalker(
          editor.current,
          NodeFilter.SHOW_TEXT,
        );
        let n: Node;
        while ((n = walker.nextNode())) {
          const at = n.textContent.indexOf(search);
          if (at < 0) continue;
          const range = document.createRange();
          range.setStart(n, at);
          range.setEnd(n, at + search.length);
          const sel = getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          break;
        }
      }
    } else if (et) {
      const found = Object.keys(book.cells).find((k) =>
        book.cells[k].includes(search),
      );
      if (!found) return status("未找到匹配项");
      if (all)
        update({
          ...book,
          cells: Object.fromEntries(
            Object.keys(book.cells).map((k) => [
              k,
              book.cells[k].replaceAll(search, () => replace),
            ]),
          ),
        });
      point(found);
    } else {
      const i = book.slides.findIndex(
        (s) => s.title.includes(search) || s.body.includes(search),
      );
      if (i < 0) return status("未找到匹配项");
      slide(i);
      if (all)
        update({
          ...book,
          slides: book.slides.map((s) => ({
            ...s,
            title: s.title.replaceAll(search, () => replace),
            body: s.body.replaceAll(search, () => replace),
          })),
        });
    }
    popup("");
  }
  return (
    <Win7Window
      win={win}
      titleBarClassName={"o-title o" + mode}
      customTitleBarContent={
        <>
          <button
            className="win7-no-drag o-brand"
            style={theme}
            onClick={() => popup(menu ? "" : "文件")}
          >
            {programs[mode]}　▾
          </button>
          <span>
            <img src={icons[mode]} />
            {title}
          </span>
          <button className="win7-no-drag" onClick={() => hide(!hidden)}>
            {hidden ? "﹀" : "︿"}
          </button>
        </>
      }
    >
      <div
        className={"o-main o" + mode}
        style={theme}
        ref={root}
        onKeyDown={navigate}
        onPointerDown={() => {
          if (menu === "文件") popup("");
        }}
      >
        <input
          hidden
          type="file"
          ref={picker}
          accept={"." + extensions[mode] + (word ? ",.txt" : "")}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) load(f);
            e.target.value = "";
          }}
        />
        {menu === "文件" && (
          <aside className="o-menu" onPointerDown={(e) => e.stopPropagation()}>
            {[0, 1, 2, 29, 4].map((n) => tool(n, false, tools[n]))}
            <button onClick={() => closeWindow(win.id)}>关闭</button>
          </aside>
        )}
        <nav>
          {tabs[mode].split(" ").map((s) => (
            <button
              disabled={[
                "引用",
                "章节",
                "开发工具",
                "云服务",
                "动画",
                "特色功能",
              ].includes(s)}
              key={s}
              className={tab === s ? "active" : ""}
              onClick={() => {
                choose(s);
                hide(false);
              }}
              onDoubleClick={() => hide(true)}
            >
              {s}
            </button>
          ))}
        </nav>
        {!hidden && <header>{ribbon()}</header>}
        <div className="o-qat">
          {[0, 1, 2, 4, 5, 6].map((n) => tool(n))}
          <button onClick={() => popup("文件")}>▾</button>
          <span>
            <img src={icons[mode]} />
            {filename}
            {dirty ? " *" : ""}
            <button title="关闭文档" onClick={() => closeWindow(win.id)}>
              ×
            </button>
          </span>
          <button title="新建文档" onClick={newFile}>
            ＋
          </button>
        </div>
        {word && (
          <div className="o-paperbox">
            <div
              className={"o-paper " + (wide ? "wide" : "")}
              ref={editor}
              style={{ fontFamily: "宋体", zoom: zoom + "%" }}
              contentEditable
              suppressContentEditableWarning
              spellCheck={false}
              onPaste={(e) => {
                e.preventDefault();
                format("insertText", e.clipboardData.getData("text/plain"));
              }}
              onInput={(e) => {
                words(e.currentTarget.innerText.length);
                mark(true);
              }}
            />
            <aside>
              {["新建", "样式", "查找", "预览"].map((s, i) => (
                <button
                  key={s}
                  onClick={() =>
                    i === 1 ? choose("开始") : act([0, 0, 25, 4][i])
                  }
                >
                  {s}
                </button>
              ))}
            </aside>
          </div>
        )}
        {et && (
          <>
            <div className="o-formula">
              <b>{id}</b>
              <em>ƒx</em>
              <input
                data-no-ime
                value={book.cells[id] || ""}
                onChange={(e) => put(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") point(id);
                }}
              />
            </div>
            <div className="o-grid">
              <table style={{ zoom: zoom + "%" }}>
                <thead>
                  <tr>
                    <th />
                    {cols.map((c) => (
                      <th key={c} className={id[0] === c ? "on" : ""}>
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matches.map((r) => (
                    <tr key={r}>
                      <th className={+id.slice(1) === r ? "on" : ""}>{r}</th>
                      {cols.map((_, c) => {
                        const k = address(c, r);
                        return (
                          <td key={k} className={id === k ? "cur" : ""}>
                            <input
                              data-cell={k}
                              data-no-ime
                              style={styles[k]}
                              value={
                                id === k
                                  ? book.cells[k] || ""
                                  : calculate(book.cells, k, [], memo)
                              }
                              onChange={(e) => put(e.target.value, k)}
                              onFocus={() => setId(k)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  point(address(c, nextRow(r)));
                                }
                              }}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="o-sheets">
              ◀　▶　　 <b>Sheet1</b>
            </div>
          </>
        )}
        {ppt && (
          <div className="o-deck">
            <aside>
              {book.slides.map((s, i) => (
                <button
                  key={i}
                  className={i === index ? "chosen" : ""}
                  onClick={() => slide(i)}
                >
                  {i + 1}
                  <div style={{ background: s.color }}>{s.title}</div>
                </button>
              ))}
              <button onClick={() => addSlide()}>＋ 添加幻灯片</button>
            </aside>
            <section>
              <div
                className="o-slide"
                style={{
                  background: current.color,
                  zoom: zoom + "%",
                  ...styles["slide" + index],
                }}
              >
                <textarea
                  placeholder="单击此处添加标题"
                  value={current.title}
                  onChange={(e) => editSlide({ title: e.target.value })}
                />
                <textarea
                  placeholder="单击此处添加副标题"
                  value={current.body}
                  onChange={(e) => editSlide({ body: e.target.value })}
                />
              </div>
            </section>
          </div>
        )}
        {show && (
          <div
            className="o-play"
            tabIndex={0}
            ref={screen}
            onClick={() =>
              index + 1 === book.slides.length
                ? present(false)
                : slide(index + 1)
            }
            style={{ background: current.color }}
          >
            <h1>{current.title}</h1>
            <p>{current.body}</p>
            <button
              onClick={(e) => {
                e.stopPropagation();
                present(false);
              }}
            >
              退出放映　Esc
            </button>
          </div>
        )}
        <footer>
          {word
            ? "页码　1　　字数　" + count
            : et
              ? "就绪　 " + id
              : "幻灯片　" + (index + 1) + " / " + book.slides.length}
          <span>{message}</span>
          {ppt && <button onClick={() => play()}>▶ 放映</button>}
          <button onClick={() => zoomBy(zoom - 10)}>⊖</button>
          <input
            type="range"
            min={40}
            max={180}
            value={zoom}
            onChange={(e) => scale(+e.target.value)}
          />
          <button onClick={() => zoomBy(zoom + 10)}>⊕</button> {zoom}%
        </footer>
        {menu === "编号" && (
          <div className="o-lists" onMouseDown={(e) => e.preventDefault()}>
            {Array.from({ length: 16 }, (_, i) => (
              <button
                key={i}
                style={{
                  backgroundPosition:
                    -70 * (i % 8) + "px " + (i < 8 ? 0 : -70) + "px",
                }}
                onClick={() => {
                  format(i < 8 ? "insertUnorderedList" : "insertOrderedList");
                  const parent = window
                    .getSelection()
                    ?.anchorNode?.parentElement?.closest(
                      "ul,ol",
                    ) as HTMLElement;
                  if (parent) {
                    parent.style.listStyleType =
                      i < 8
                        ? [
                            "disc",
                            "square",
                            '"◆ "',
                            ' "❖ "',
                            ' "➢ "',
                            ' "✓ "',
                            ' "✧ "',
                            "circle",
                          ][i]
                        : [
                            "none",
                            "lower-alpha",
                            "decimal",
                            "decimal",
                            "decimal",
                            "decimal",
                            "decimal",
                            "lower-alpha",
                          ][i - 8];
                  }
                  popup("");
                }}
              />
            ))}
          </div>
        )}
        {menu && menu !== "文件" && menu !== "编号" && (
          <div className="o-shade">
            <div className="o-box win7">
              <strong>{menu}</strong>
              {menu === "另存为" ? (
                <>
                  <input
                    value={filename}
                    onChange={(e) => name(e.target.value)}
                  />
                  .{extensions[mode]} <button onClick={download}>保存</button>
                </>
              ) : menu === "筛选" ? (
                <>
                  <label>
                    第 {column} 列包含
                    <input
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    />
                  </label>
                  <button
                    onClick={() => {
                      setFilter("");
                      popup("");
                    }}
                  >
                    全部显示
                  </button>
                  <button onClick={() => popup("")}>确定</button>
                </>
              ) : menu === "查找" ? (
                <>
                  <input
                    value={search}
                    placeholder="查找内容"
                    onChange={(e) => find(e.target.value)}
                  />
                  <input
                    value={replace}
                    placeholder="替换为"
                    onChange={(e) => substitute(e.target.value)}
                  />
                  <button onClick={() => doFind()}>查找</button>
                  <button onClick={() => doFind(true)}>全部替换</button>
                </>
              ) : (
                <pre>
                  {word
                    ? editor.current?.innerText
                    : et
                      ? Object.keys(book.cells)
                          .map(
                            (k) =>
                              k + "　" + calculate(book.cells, k, [], memo),
                          )
                          .join("\n")
                      : current.title + "\n" + current.body}
                </pre>
              )}
              <button onClick={() => popup("")}>关闭</button>
            </div>
          </div>
        )}
      </div>
    </Win7Window>
  );
};
