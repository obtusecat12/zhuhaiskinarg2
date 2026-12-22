import React, { useEffect, useState, useRef } from "react";
import { useOS } from "../OSContext";
import raw from "./words.json";
import "./skin.css";

const words: Record<string, string[]> = raw;
function choices(code: string): string[] {
  if (!code) return [];
  const result = [...(words[code] || [])];
  // Compose longer phrases with the fewest dictionary segments.
  const best: string[][] = Array.from({ length: code.length + 1 }, () => []);
  for (let i = code.length - 1; i >= 0; i--) {
    for (let end = code.length; end > i; end--) {
      const item = words[code.slice(i, end)]?.[0];
      if (!item || (end < code.length && !best[end].length)) continue;
      if (!best[i].length || best[end].length + 1 < best[i].length)
        best[i] = [item, ...best[end]];
    }
  }
  if (best[0].length > 1) result.unshift(best[0].join(""));
  if (!result.length)
    for (const k of Object.keys(words)) {
      if (k.startsWith(code)) result.push(words[k][0]);
      if (result.length === 20) break;
    }
  return result;
}
function editable() {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement) || el.closest("[data-no-ime],.sg16")) return;
  if (el.isContentEditable) return el;
  if (
    el instanceof HTMLTextAreaElement ||
    (el instanceof HTMLInputElement && ["text", "search"].includes(el.type))
  ) {
    if (
      !el.readOnly &&
      !el.disabled &&
      el.inputMode !== "numeric" &&
      !el.closest('[class*="address"],[class*="url"],[class*="cmd"]')
    )
      return el;
  }
}
function insert(s: string) {
  if (editable()) document.execCommand("insertText", false, s);
}
const punct: Record<string, string> = {
  ",": "，",
  ".": "。",
  "?": "？",
  "!": "！",
  ":": "：",
  ";": "；",
  "(": "（",
  ")": "）",
  "[": "【",
  "]": "】",
  "<": "《",
  ">": "》",
  "\\": "、",
};
const keyboard = ["1234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm,."];
const clamp = (n: number, max: number) => Math.max(0, Math.min(n, max));
export function Sogou() {
  const { settings, updateSettings, powerMode } = useOS();
  const cn = settings.imeMode === "CH";
  const [full, setFull] = useState(false),
    [chinese, setChinese] = useState(true),
    [hidden, hide] = useState(false);
  const [panel, show] = useState(""),
    [code, setCode] = useState(""),
    [page, setPage] = useState(0);
  const [pos, move] = useState({ x: innerWidth - 158, y: innerHeight - 78 });
  const [at, anchor] = useState({ x: 0, y: 0 });
  const drag = useRef<number[]>(null),
    shift = useRef(false);
  const list = React.useMemo(() => choices(code), [code]);
  const reset = () => {
    setCode("");
    setPage(0);
  };
  const swap = () => {
    reset();
    updateSettings({ imeMode: cn ? "EN" : "CH" });
  };
  const commit = (s: string) => {
    insert(s);
    reset();
  };
  const type = (key: string) => {
    if (cn && /^[a-z]$/.test(key)) {
      if (!code) {
        const el = editable();
        if (!el) return;
        const r = el.getBoundingClientRect(),
          sel = window.getSelection();
        const caret =
          el.isContentEditable && sel?.rangeCount
            ? sel.getRangeAt(0).getBoundingClientRect()
            : null;
        anchor({
          x: clamp(caret?.x || r.left + 6, innerWidth - 390),
          y: clamp((caret?.bottom || r.top + 24) + 3, innerHeight - 120),
        });
      }
      setCode((code + key).slice(0, 40));
      setPage(0);
    } else if (code && key === "Backspace") {
      setCode(code.slice(0, -1));
      setPage(0);
    } else if (code && key === "Escape") reset();
    else if (code && key === "Enter") commit(code);
    else if (code && ["=", "-", "PageDown", "PageUp"].includes(key))
      setPage(
        clamp(
          page + (["=", "PageDown"].includes(key) ? 1 : -1),
          Math.ceil(list.length / 5) - 1,
        ),
      );
    else if (code && /^[1-5 ]$/.test(key)) {
      const s = list[page * 5 + (key === " " ? 0 : +key - 1)];
      if (s || key === " ") commit(s || code);
    } else if (
      key.length === 1 &&
      (code || full || (cn && chinese && punct[key]))
    ) {
      const char =
        (cn && chinese && punct[key]) ||
        (full && /^[ -~]$/.test(key)
          ? key === " "
            ? "　"
            : String.fromCharCode(key.charCodeAt(0) + 65248)
          : key);
      commit((code ? list[page * 5] || code : "") + char);
    } else return false;
    return true;
  };
  useEffect(() => {
    let width=innerWidth,height=innerHeight;
    const resize = () => {
      const dx=innerWidth-width,dy=innerHeight-height;
      width=innerWidth;height=innerHeight;
      move((p) => ({
        x: clamp(p.x+dx, innerWidth - 142),
        y: clamp(p.y+dy, innerHeight - 72),
      }));
      show("");
    };
    const restore = () => hide(false);
    const outside = (e: Event) => {
      if (!(e.target as Element)?.closest?.(".sg16, .osk7")) {
        show("");
        reset();
      }
    };
    window.addEventListener("resize", resize);
    window.addEventListener("sogou:show", restore);
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("sogou:show", restore);
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("blur", reset);
    };
  }, []);
  useEffect(() => {
    reset();
  }, [cn, powerMode]);
  useEffect(() => {
    if (powerMode !== "desktop") return;
    const down = (e: KeyboardEvent & {directInput?:boolean}) => {
      if(e.directInput){reset();return}
      shift.current = e.key === "Shift" && !e.repeat;
      if (e.isComposing || e.key === "Process" || e.keyCode === 229) {
        reset();
        return;
      }
      if (!editable() || e.altKey || e.metaKey) return;
      if (e.shiftKey && e.key === " ") {
        setFull((v) => !v);
      } else if (e.ctrlKey && e.key === ".") {
        setChinese((v) => !v);
      } else if (e.ctrlKey || !type(e.key)) {
        if (["Tab", "ArrowLeft", "ArrowRight"].includes(e.key)) reset();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "Shift" && shift.current && editable() && !e.isComposing)
        swap();
      shift.current = false;
    };
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
    };
  });
  if (powerMode !== "desktop") return null;
  const toggle = (name: string) => show(panel === name ? "" : name);
  const button = (row: number, x: number, title: string, fn: () => void) => (
    <button
      title={title}
      aria-label={title}
      onClick={fn}
      style={{ left: x, backgroundPositionY: -22 * row }}
    />
  );
  return (
    <div
      className="sg16"
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle("menu");
      }}
    >
      {!hidden && (
        <div className="sgbar" style={{ left: pos.x, top: pos.y }}>
          <button
            title="搜狗拼音输入法"
            className="sg-logo"
            onPointerDown={(e) => {
              drag.current = [e.clientX - pos.x, e.clientY - pos.y];
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (drag.current)
                move({
                  x: clamp(e.clientX - drag.current[0], innerWidth - 142),
                  y: clamp(e.clientY - drag.current[1], innerHeight - 72),
                });
            }}
            onLostPointerCapture={() => (drag.current = null)}
            onDoubleClick={() => toggle("menu")}
          />
          {button(cn ? 0 : 1, 31, "中英文切换 (Shift)", swap)}
          {button(full ? 3 : 2, 52, "全角/半角 (Shift+空格)", () =>
            setFull(!full),
          )}
          {button(chinese ? 4 : 5, 73, "中英文标点 (Ctrl+.)", () =>
            setChinese(!chinese),
          )}
          {button(6, 95, "软键盘", () => toggle("keys"))}
          {button(7, 116, "菜单", () => toggle("menu"))}
        </div>
      )}
      {panel && (
        <div
          className={"sg-pop " + panel}
          style={{
            left: clamp(
              pos.x + 142 - (panel === "keys" ? 304 : 174),
              innerWidth - (panel === "keys" ? 304 : 174),
            ),
            ...(pos.y > 205
              ? { bottom: innerHeight - pos.y + 3 }
              : { top: pos.y + 31 }),
          }}
        >
          {panel === "keys" ? (
            <>
              <header>
                搜狗软键盘　 PC 键盘 <button onClick={() => show("")}>×</button>
              </header>
              {keyboard.map((row) => (
                <div key={row}>
                  {[...row].map((k) => (
                    <button
                      key={k}
                      onClick={() => {
                        if (!type(k)) insert(k);
                      }}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              ))}
              <button
                onClick={() =>
                  !type("Backspace") &&
                  editable() &&
                  document.execCommand("delete")
                }
              >
                退格
              </button>
              <button
                style={{ width: 140 }}
                onClick={() => !type(" ") && insert(" ")}
              >
                空格
              </button>
              <button onClick={() => !type("Enter") && insert("\n")}>
                回车
              </button>
            </>
          ) : (
            <>
              <header>搜狗拼音输入法</header>
              <button onClick={swap}>
                {cn ? "✓" : "　"}　中文输入　　Shift
              </button>
              <button onClick={() => setFull(!full)}>
                {full ? "✓" : "　"}　全角输入
              </button>
              <button onClick={() => setChinese(!chinese)}>
                {chinese ? "✓" : "　"}　中文标点
              </button>
              <button onClick={() => show("keys")}>　　软键盘</button>
              <button
                onClick={() => {
                  hide(true);
                  show("");
                }}
              >
                　　隐藏状态栏
              </button>
              <button
                onClick={() => {
                  move({ x: innerWidth - 158, y: innerHeight - 78 });
                  show("");
                }}
              >
                　　恢复默认位置
              </button>
            </>
          )}
        </div>
      )}
      {code && (
        <div className="sg-pop sg-candidates" style={{ left: at.x, top: at.y }}>
          <div>
            {code}│
            <button
              aria-label="上一页"
              disabled={!page}
              onClick={() => setPage(page - 1)}
            />
            <button
              aria-label="下一页"
              disabled={list.length <= (page + 1) * 5}
              onClick={() => setPage(page + 1)}
            />
          </div>
          {(list.length ? list.slice(page * 5, page * 5 + 5) : [code]).map(
            (s, i) => (
              <button key={i} onClick={() => commit(s)}>
                {i + 1}.{s}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}
