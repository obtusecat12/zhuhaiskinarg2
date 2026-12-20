import { useOS } from "../OSContext";
import React, { useEffect, useRef, useState } from "react";
const rows = [
  "Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 PrtSc ScrLk Pause",
  "\u0060 1 2 3 4 5 6 7 8 9 0 - = Backspace Home",
  "Tab q w e r t y u i o p [ ] \\ PgUp",
  "Caps a s d f g h j k l ; ' Enter PgDn",
  "Shift z x c v b n m , . / Shift ↑ End",
  "Ctrl Win Alt Space Alt Ctrl ← ↓ → Del 拼音 数字",
];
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
        (el.matches("input,textarea") || el.isContentEditable)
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
      {rows.map((row, i) => (
        <div key={i}>
          {(
            row +
            (num
              ? [
                  " Num / * -",
                  " 7 8 9 +",
                  " 4 5 6 +",
                  " 1 2 3 Enter",
                  " 0 0 . Enter",
                  "",
                ][i]
              : "")
          )
            .split(" ")
            .map((k, j) => (
              <button
                type="button"
                disabled={
                  k === "拼音" && system.maintenance.removed.includes("sogou")
                }
                tabIndex={-1}
                key={j}
                aria-label={k}
                aria-pressed={
                  !!{
                    Shift: shift,
                    Caps: caps,
                    Alt: alt,
                    Ctrl: ctrl,
                    数字: num,
                    拼音: ime,
                  }[k]
                }
                style={{
                  flex:
                    k === "Space"
                      ? 6
                      : k.length > 5
                        ? 2.2
                        : k.length > 2
                          ? 1.52
                          : 1,
                }}
                onClick={() => tap(k)}
              >
                {k === "Win" ? (
                  <img src="/win7/icons/win7_flag.png" width={17} />
                ) : k === "Space" ? (
                  ""
                ) : k.length === 1 ? (
                  keyOf(k)
                ) : (
                  k
                )}
              </button>
            ))}
        </div>
      ))}
    </div>
  );
}
