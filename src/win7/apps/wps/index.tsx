import { Destination } from "../Destination";
import { Disk } from "../../cmd/files";
import { writeFile } from "../../storage";
import { exportFile } from "../../keepsakes";
import { openBundledFile } from "../../keepsakes";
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
import { classic } from "./classic";
function face(name: string, placed = false): React.CSSProperties {
  const [x, y, width, height, left, top] = classic[name];
  return {
    width,
    height,
    backgroundPosition: -x + "px " + -y + "px",
    ...(placed ? { position: "absolute", left, top } : {}),
  };
}

const programs = ["WPS 文字", "WPS 表格", "WPS 演示"];
const firstNames = ["文档1", "工作簿1", "演示文稿1"];
const icons = ["wps", "et", "wpp"].map((k) => "/office/" + k + ".png");
const tabs = [
  "开始 插入 页面布局 引用 审阅 视图 章节 开发工具 特色功能",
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
  const { vfs, commitFiles } = useOS();
  const latest = useRef(vfs);
  latest.current = vfs;
  const [bound, bind] = useState<string>(),
    [folder, dest] = useState<string>(
      win.payload?.folderId || "folder_documents",
    ),
    [draft, setDraft] = useState("");
  const saving = useRef(false);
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
  async function load(file: File, fileId?: string) {
    try {
      const next = await read(file, mode);
      change(next);
      bind(fileId);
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
  useEffect(() => {
    const data = win.payload;
    if (data?.bytes) {
      load(new File([data.bytes], data.fileName), data.fileId);
      return;
    }
    if (data?.resource)
      return openBundledFile(
        data.resource,
        data.fileName,
        (file) => load(file, data.fileId),
        () => speak("无法载入文档。"),
      );
  }, [win.payload]);
  const showSave = () => {
    setDraft(filename);
    popup("另存为");
  };
  const download = async (as = false, local = false) => {
    if (saving.current) return;
    const origin = vfs.find((n) => n.id === bound);
    if (!as && (!origin || origin.deletedAt)) return showSave();
    const folderId = as ? folder : origin.parentId;
    const stem = (as ? draft : origin.name)
      .trim()
      .replace(/\.(docx|pptx|xlsx)$/i, "");
    const full = stem + "." + extensions[mode];
    if (!stem) return speak("请填写文件名。");
    const old = new Disk(vfs, folderId).child(folderId, full);
    if (
      !local &&
      old &&
      old.id !== bound &&
      (!as ||
        old.type !== "document" ||
        !window.confirm("是否替换已有文档 " + full + "？"))
    )
      return speak("未替换同名文件。");
    saving.current = true;
    try {
      const data = await save(
        { ...book, text: editor.current?.innerText || "" },
        mode,
        word ? writeParagraphs(editor.current) : undefined,
      );
      const d = new Disk(latest.current, folderId);
      if (local) {
        exportFile({
          ...vfs[0],
          mediaUrl: undefined,
          name: full,
          bytes: new Uint8Array(data),
        });
        return;
      }
      if (old && old !== d.byId(old.id))
        throw Error("目标已改变，请重新保存。");
      const file = writeFile(d, folderId, full, data, old?.id);
      commitFiles(d.nodes);
      bind(file.id);
      dest(folderId);
      name(stem);
      mark(false);
      popup("");
      status("已保存 " + full);
    } catch (e) {
      speak(String(e));
    } finally {
      saving.current = false;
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
        return showSave();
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
  // Keep each original control keyboard-addressable. Only the artwork is raster.
  function control(
    name: string,
    fn?: () => void,
    placed = false,
    label = name,
  ) {
    return (
      <button
        type="button"
        className="o-classic"
        key={name}
        title={fn ? label : label + "（界面演示）"}
        aria-label={label}
        style={face(name, placed)}
        onMouseDown={(e) => e.preventDefault()}
        disabled={!fn}
        onClick={fn}
      >
        <span className="sr-only">{label}</span>
      </button>
    );
  }
  function selectFace(
    name: string,
    options: string[],
    value: string,
    onChange: (s: string) => void,
  ) {
    const standard = value === options[0] && !(et && name === "字号");
    return (
      <label
        className={"o-classic o-select" + (standard ? "" : " edited")}
        style={face(et ? "et" + name : name, true)}
        title={name}
      >
        <select
          aria-label={name}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
    );
  }
  const formatCommands: Record<string, string> = {
    删除线: "strikeThrough",
    上标: "superscript",
    下标: "subscript",
    清除格式: "removeFormat",
    编号: "insertOrderedList",
    减少缩进: "outdent",
    增加缩进: "indent",
    两端对齐: "justifyFull",
  };
  const controls: Record<string, () => void> = {
    右对齐: () => format("justifyRight"),
    红色字体: () => format("foreColor", "#cf2424"),

    ...(word
      ? {
          突出显示: () => format("hiliteColor", "#ffff00"),
          项目符号和编号: () => popup("编号"),
        }
      : {}),
  };
  if (word)
    for (const [name, cmd] of Object.entries(formatCommands))
      controls[name] = () => format(cmd);
  for (const i of [7, 8, 9, 11, 12, 13, 14, 15, 16, 17])
    controls[tools[i]] = () => act(i);
  const formatBar = (
    <div className={et ? "o-formats o-cell-formats" : "o-formats"}>
      {selectFace(
        "字体",
        [
          "宋体",
          "微软雅黑",
          "黑体",
          "楷体",
          "仿宋",
          "Arial",
          "Times New Roman",
        ],
        font,
        (s) => {
          setFont(s);
          format("fontName", s);
        },
      )}
      {selectFace(
        "字号",
        ["五号", "1", "2", "3", "4", "5", "6", "7"],
        size,
        (s) => {
          setSize(s);
          format("fontSize", s === "五号" ? "3" : s);
        },
      )}
      {(et
        ? "粘贴 剪切 复制 格式刷 增大字号 减小字号 上对齐 垂直居中 下对齐 减少缩进 增加缩进 加粗 倾斜 下划线 边框 绘图边框 填充 红色字体 清除格式 左对齐 居中 右对齐 两端对齐 分散对齐"
        : "粘贴 剪切 复制 格式刷 加粗 倾斜 下划线 删除线 上标 下标 文本效果 突出显示 红色字体 字符底纹 左对齐 居中 右对齐 两端对齐 分散对齐 行距 底纹 边框 增大字号 减小字号 清除格式 拼音指南 项目符号和编号 编号 减少缩进 增加缩进 分散 排序 显示标记 表格边框"
      )
        .split(" ")
        .map((name) =>
          control(et ? "et" + name : name, controls[name], true, name),
        )}
    </div>
  );
  const insertDate = () =>
    word
      ? format("insertText", new Date().toLocaleDateString())
      : editSlide({ body: current.body + new Date().toLocaleDateString() });
  const ribbon = () => {
    if (tab === "开始")
      return (
        <>
          {ppt && control("新建幻灯片", () => act(22))}
          {formatBar}
          {et &&
            ["合并居中", "自动换行", "数值格式", "条件格式", "表格样式"].map(
              (n) => control(n),
            )}
          {word ? (
            <div className="o-styles">
              {control("正文", () => format("formatBlock", "p"))}
              {["标题 1", "标题 2", "标题 3"].map((s, i) => (
                <button
                  key={s}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => format("formatBlock", "h" + (i + 1))}
                >
                  <small>AaBbCcDd</small>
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
              <button onClick={() => put("")}>清除内容</button>
            </>
          ) : (
            <>
              {tool(23, true, "删除", book.slides.length === 1)}
              {command(28)}
              <button onClick={() => addSlide(true)}>复制幻灯片</button>
            </>
          )}
          {command(25)}

          {
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => format("foreColor", "#191919")}
            >
              自动颜色
            </button>
          }
        </>
      );
    if (tab === "插入")
      return (
        <>
          {ppt ? (
            "新建幻灯片 图片 在线图片 截屏 形状 图表 表格 文本框 艺术字 符号 公式 页眉和页脚 日期和时间 附件 声音 背景音乐 影片"
              .split(" ")
              .map((n) =>
                control(
                  n,
                  n === "新建幻灯片"
                    ? () => act(22)
                    : n === "日期和时间"
                      ? insertDate
                      : undefined,
                ),
              )
          ) : (
            <>
              {et && command(20)}
              {"分页 空白页 插入表格 本地图片 屏幕截图 绘图 SmartArt 页眉 页码 水印 批注"
                .split(" ")
                .map((n) =>
                  control(
                    n,
                    word && n === "插入表格" ? () => act(18) : undefined,
                    false,
                    n === "插入表格" ? "表格" : n,
                  ),
                )}
              {word && (
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={insertDate}
                >
                  日期和时间
                </button>
              )}
            </>
          )}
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
    if (e.ctrlKey && ["s", "o", "f"].includes(e.key.toLowerCase())) {
      e.preventDefault();
      act({ s: e.shiftKey ? 29 : 2, o: 1, f: 25 }[e.key.toLowerCase()]);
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
            className="win7-no-drag o-brand o-classic"
            style={face("brand" + mode)}
            onClick={() => popup(menu ? "" : "文件")}
            aria-label={programs[mode]}
            title="文件"
          >
            <span className="sr-only">{programs[mode]}</span>
          </button>
          <span>
            <i className="o-classic" style={face("doc" + mode)} />
            {title}
          </span>
          <div className="win7-no-drag o-utils">
            {["未登录", "换肤", "反馈", "帮助"].map((s) => control(s))}
            {control(
              "收起",
              () => hide(!hidden),
              false,
              hidden ? "展开功能区" : "收起功能区",
            )}
          </div>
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
              style={word && tab === "开始" ? face(s) : undefined}
              className={
                (tab === s ? "active " : "") +
                (word && tab === "开始" ? "o-classic" : "")
              }
              onClick={() => {
                choose(s);
                hide(false);
              }}
              onDoubleClick={() => hide(true)}
            >
              {word && tab === "开始" ? (
                <span className="sr-only">{s}</span>
              ) : (
                s
              )}
            </button>
          ))}
        </nav>
        {!hidden && <header data-tab={tab}>{ribbon()}</header>}
        <div className="o-qat">
          {control("打开", () => act(1))}
          {control("保存", () => act(2))}
          {control("输出PDF")}
          {control("打印", () => act(4))}
          {[4, 5, 6].map((n) => control(tools[n], () => act(n)))}
          {control("自定义", () => popup("文件"))}
          <span className="o-doc">
            <i className="o-classic" style={face("doc" + mode)} />
            {filename}
            {dirty ? " *" : ""}
            <button title="关闭文档" onClick={() => closeWindow(win.id)}>
              ×
            </button>
          </span>
          {control("新建", newFile, false, "新建文档")}
          <div className="o-utils">
            {["稻壳", "历史记录", "窗口管理"].map((n) => control(n))}
          </div>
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
                <div style={{ width: 315, maxWidth: "100%" }}>
                  <Destination id={folder} change={dest} />
                  文件名{" "}
                  <input
                    aria-label="文件名"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") download(true);
                    }}
                  />{" "}
                  .{extensions[mode]}
                  <div style={{ marginTop: 12 }}>
                    <button onClick={() => download(true)}>保存</button>
                    <button onClick={() => download(true, true)}>
                      另存到本机
                    </button>
                  </div>
                </div>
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
