import { useOS } from "../OSContext";
import React, { useEffect, useRef, useState } from "react";
// Key positions in the 808 x 194 client bitmap, measured at 96 DPI.
// Each key is a button. Alternate labels are rendered for the Fn and numeric layers.
const rows = [
  [
    "Esc \u0060 1 2 3 4 5 6 7 8 9 0 - = Backspace Home PgUp",
    [59, ...Array(13).fill(38), 59],
  ],
  ["Tab q w e r t y u i o p [ ] \\ Del End PgDn", [80, ...Array(14).fill(38)]],
  [
    "Caps a s d f g h j k l ; ' Enter Insert Pause",
    [101, ...Array(11).fill(38), 101],
  ],
  [
    "Shift z x c v b n m , . / ↑ Shift PrtSc ScrLk",
    [122, ...Array(11).fill(38), 80],
  ],
  [
    "Ctrl Win Alt Space Alt Menu Ctrl ← ↓ → Fn 选项 帮助",
    [59, 38, 38, 206, 38, 38, 59, 38, 38, 38, 38],
  ],
] as const;
const keys = rows.flatMap(([row, widths], i) => {
  let x = 0;
  return row.split(" ").map((k, j) => {
    const width = widths[j] ?? 64;
    if (j === widths.length) x = 676;
    const rect = {
      k,
      x,
      y: [0, 40, 80, 120, 159][i],
      width,
      height: i < 3 ? 36 : 35,
    };
    x += width + 4;
    return rect;
  });
});
const numbers: Record<string, string> = {
  Home: "7",
  PgUp: "8",
  End: "4",
  PgDn: "5",
  Insert: "1",
  Pause: "2",
  PrtSc: "0",
  ScrLk: ".",
  "7": "7",
  "8": "8",
  "9": "9",
  u: "4",
  i: "5",
  o: "6",
  j: "1",
  k: "2",
  l: "3",
  m: "0",
};
const plain = "\u00601234567890-=[]\\;',./",
  upper = '~!@#$%^&*()_+{}|:"<>?';
const aliases: Record<string, string> = {
  Space: " ",
  Del: "Delete",
  "↑": "ArrowUp",
  "↓": "ArrowDown",
  "←": "ArrowLeft",
  "→": "ArrowRight",
  Esc: "Escape",
  PgDn: "PageDown",
  PgUp: "PageUp",
};
export function Keyboard() {
  const { updateSettings, system } = useOS();
  const [ime, compose] = useState(false);
  const [fn, layer] = useState(false),
    [panel, open] = useState("");
  const ref = useRef<HTMLElement>(null);
  const [shift, toggle] = useState(false),
    [caps, lock] = useState(false),
    [ctrl, control] = useState(false),
    [alt, setAlt] = useState(false),
    [num, pad] = useState(false);
  useEffect(() => {
    function track() {
      const el = document.activeElement;
      if (
        el instanceof HTMLElement &&
        !el.closest(".osk7") &&
        (el.matches("input:not([type=checkbox]):not([type=radio]),textarea") ||
          el.isContentEditable)
      )
        ref.current = el;
    }
    track();
    document.addEventListener("focusin", track);
    return () => document.removeEventListener("focusin", track);
  }, []);
  function keyOf(k: string) {
    if (/^[a-z]$/.test(k)) return shift !== caps ? k.toUpperCase() : k;
    if (shift && plain.includes(k)) return upper[plain.indexOf(k)];
    return aliases[k] ?? k;
  }
  function tap(k: string) {
    if (k === "Fn") return layer(!fn);
    if (["选项", "帮助"].includes(k)) return open(k);
    if (k === "数字") return pad(!num);
    if (k === "拼音") {
      if (system.maintenance.removed.includes("sogou")) return;
      if (!ime) updateSettings({ imeMode: "CH" });
      compose(!ime);
      return;
    }
    if (k === "Shift") return toggle(!shift);
    if (k === "Caps") return lock(!caps);
    if (k === "Ctrl") return control(!ctrl);
    if (k === "Alt") return setAlt(!alt);
    if (k === "Win") {
      document
        .querySelector<HTMLButtonElement>(".win7-start-orb-slot")
        ?.click();
      return;
    }
    if (k === "Menu") {
      ref.current?.dispatchEvent(
        new MouseEvent("contextmenu", { bubbles: true }),
      );
      return;
    }
    const key = keyOf(k),
      target = ref.current;
    toggle(false);
    control(false);
    setAlt(false);
    if (!target?.isConnected || !target.getClientRects().length) return;
    target.focus();
    const opt = {
      key,
      bubbles: true,
      cancelable: true,
      ctrlKey: ctrl,
      shiftKey: shift,
      altKey: alt,
    };
    const event = new KeyboardEvent("keydown", opt);
    if (!ime) Object.assign(event, { directInput: true });
    if (target.dispatchEvent(event)) {
      if (ctrl) {
        const command = (
          {
            a: "selectAll",
            c: "copy",
            x: "cut",
            v: "paste",
            z: "undo",
            y: "redo",
          } as Record<string, string>
        )[key.toLowerCase()];
        if (command) document.execCommand(command);
      } else if (!alt) {
        if (key === "Enter" && target instanceof HTMLInputElement)
          target.form?.requestSubmit();
        else if (key === "Backspace" || key === "Delete")
          document.execCommand(
            key === "Backspace" ? "delete" : "forwardDelete",
          );
        else if (key === "Enter") document.execCommand("insertLineBreak");
        else if (key.length === 1 || key === "Tab")
          document.execCommand("insertText", false, key === "Tab" ? "\t" : key);
        else if (
          (target instanceof HTMLInputElement ||
            target instanceof HTMLTextAreaElement) &&
          target.selectionStart !== null
        ) {
          const i = target.selectionStart,
            t = target.value,
            b = t.lastIndexOf("\n", i - 1) + 1,
            e = t.indexOf("\n", i),
            next = e === -1 ? t.length : e + 1,
            prev = t.lastIndexOf("\n", b - 2) + 1;
          const pos = (
            {
              Home: b,
              End: e < 0 ? t.length : e,
              ArrowLeft: Math.max(0, i - 1),
              ArrowRight: target.selectionEnd + 1,
              ArrowUp: Math.max(0, Math.min(b - 1, prev + i - b)),
              ArrowDown: Math.min(next + i - b, (t + "\n").indexOf("\n", next)),
              PageUp: 0,
              PageDown: t.length,
            } as Record<string, number>
          )[key];
          if (pos !== undefined) target.setSelectionRange(pos, pos);
        }
      }
    }
    target.dispatchEvent(new KeyboardEvent("keyup", opt));
  }
  return (
    <div
      className="osk7"
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onMouseDown={(e) => e.preventDefault()}
    >
      {keys.map(({ k, x, y, width, height }, index) => {
        const fkeys = [
          "1",
          "2",
          "3",
          "4",
          "5",
          "6",
          "7",
          "8",
          "9",
          "0",
          "-",
          "=",
        ];
        const actual =
          fn && fkeys.includes(k)
            ? "F" + (1 + fkeys.indexOf(k))
            : num && numbers[k]
              ? numbers[k]
              : k;
        const label =
          actual !== k ||
          k === "选项" ||
          k === "帮助" ||
          (shift !== caps && /^[a-z]$/.test(k)) ||
          (ime && k === "Menu");
        const on = !!{
          Fn: fn,
          Shift: shift,
          Caps: caps,
          Alt: alt,
          Ctrl: ctrl,
          Menu: ime,
          选项: !!panel,
        }[k];
        return (
          <button
            type="button"
            key={index}
            aria-label={actual}
            title={k === "选项" ? "选项（拼音、数字键盘）" : actual}
            aria-pressed={on}
            tabIndex={-1}
            className={label ? "substitute" : ""}
            onClick={() => tap(actual)}
            style={{
              left: (x / 808) * 100 + "%",
              top: (y / 194) * 100 + "%",
              width: (width / 808) * 100 + "%",
              height: (height / 194) * 100 + "%",
              ...(label
                ? {}
                : {
                    backgroundSize:
                      (808 / width) * 100 + "% " + (194 / height) * 100 + "%",
                    backgroundPosition:
                      (x / (808 - width)) * 100 +
                      "% " +
                      (y / (194 - height)) * 100 +
                      "%",
                  }),
            }}
          >
            {label ? (k === "Menu" ? "拼" : keyOf(actual)) : null}
          </button>
        );
      })}
      {panel && (
        <div className="win7 osk-pane">
          <div className="window active">
            <div className="title-bar">
              <div className="title-bar-text">屏幕键盘 - {panel}</div>
              <div className="title-bar-controls">
                <button aria-label="Close" onClick={() => open("")} />
              </div>
            </div>
            <div className="window-body">
              {panel === "选项" ? (
                <>
                  <input
                    type="checkbox"
                    id="osk-ime"
                    checked={ime}
                    disabled={system.maintenance.removed.includes("sogou")}
                    onChange={() => tap("拼音")}
                  />
                  <label htmlFor="osk-ime">使用搜狗拼音输入中文</label>
                  <br />
                  <input
                    type="checkbox"
                    id="osk-numbers"
                    checked={num}
                    onChange={() => tap("数字")}
                  />
                  <label htmlFor="osk-numbers">打开数字键区</label>
                </>
              ) : (
                <p>
                  先单击要输入的位置，再单击相应的按键。
                  <br />按 Fn 显示 F1 至 F12。可在“选项”里打开拼音和数字键区。
                </p>
              )}
              <div style={{ textAlign: "right", marginTop: 10 }}>
                <button onClick={() => open("")}>确定</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
