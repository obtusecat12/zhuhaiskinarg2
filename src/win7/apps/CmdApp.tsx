import React, { useRef, useState, useEffect } from "react";
import { useOS } from "../OSContext";
import type { WinWindow } from "../types";
import { Shell, banner } from "../cmd/shell";
import { Disk, promptPath } from "../cmd/files";
const palette = [
  "000000",
  "000080",
  "008000",
  "008080",
  "800000",
  "800080",
  "808000",
  "c0c0c0",
  "808080",
  "0000ff",
  "00ff00",
  "00ffff",
  "ff0000",
  "ff00ff",
  "ffff00",
  "ffffff",
];
export function CmdApp({ win }: { win: WinWindow }) {
  const os = useOS();
  const [shell] = useState(() => new Shell());
  const [lines, print] = useState(banner);
  const [input, setInput] = useState("");
  const pos = useRef(0),
    box = useRef<HTMLInputElement>(null);
  const here = promptPath(os.vfs, shell.cwd);
  useEffect(() => {
    box.current?.scrollIntoView({ block: "nearest" });
  }, [lines]);
  useEffect(() => {
    if (os.activeWindowId === win.id && os.powerMode === "desktop")
      box.current?.focus();
  }, [os.activeWindowId, win.id, os.powerMode]);
  const run = (raw: string) => {
    const result = shell.run(raw, os, win);
    print((prev) =>
      [
        ...(shell.clear ? [] : [...prev, here + ">" + raw]),
        ...(result ? [result, ""] : []),
      ].slice(-250),
    );
    setInput("");
    pos.current = shell.history.length;
  };
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") run(input);
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      pos.current = Math.max(
        0,
        Math.min(
          shell.history.length,
          pos.current + (e.key === "ArrowUp" ? -1 : 1),
        ),
      );
      setInput(shell.history[pos.current] || "");
    } else if (e.key === "Tab") {
      const match = input.match(/("[^"]*|[^\s"]*)$/)?.[0] || "";
      const disk = new Disk(os.vfs, shell.cwd);
      try {
        const raw = match.replace(/^"/, ""),
          { parent, name } = disk.split(raw);
        const items = disk
          .children(parent.id)
          .filter((n) => n.name.toLowerCase().startsWith(name.toLowerCase()));
        if (items.length) {
          const choice = raw.slice(0, raw.length - name.length) + items[0].name;
          setInput(
            input.slice(0, input.length - match.length) +
              (/\s/.test(choice) ? '"' + choice + '"' : choice),
          );
        }
      } catch {
        /* No valid completion for this path. */
      }
    } else if (e.key === "Escape") setInput("");
    else if (e.ctrlKey && e.key === "c" && !window.getSelection()?.toString()) {
      print((prev) => [...prev, here + ">" + input + "^C"]);
      setInput("");
    } else return;
    e.preventDefault();
  };
  return (
    <div
      className="win7-cmd w-full h-full overflow-y-auto has-scrollbar select-text"
      style={{
        background: "#" + palette[parseInt(shell.color[0], 16)],
        color: "#" + palette[parseInt(shell.color[1], 16)],
        padding: "3px 5px",
        font: '14px/1.24 Consolas,"Lucida Console","SimSun",monospace',
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere",
      }}
      onClick={() => {
        if (!window.getSelection()?.toString()) box.current?.focus();
      }}
    >
      {lines.map((line, i) => (
        <div key={i}>{line || "\u00a0"}</div>
      ))}
      <div style={{ display: "flex", alignItems: "baseline" }}>
        <span>{here}&gt;</span>
        <input
          ref={box}
          aria-label="命令行"
          data-no-ime
          autoFocus
          maxLength={4096}
          autoComplete="off"
          spellCheck={false}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          style={{
            minWidth: 20,
            flex: 1,
            font: "inherit",
            background: "transparent",
            color: "inherit",
            padding: 0,
            margin: 0,
            border: 0,
            outline: "none",
            boxShadow: "none",
          }}
        />
      </div>
    </div>
  );
}
