import React, { useLayoutEffect, useRef } from "react";
import type { WinWindow } from "./types";

// Keep previews out of document selectors, tab order and the application's event tree.
// Share the page's bundled styles across snapshots, including CSS loaded by Vite.
let mirrors: CSSStyleSheet[] = [];
let signature = "";
function styles() {
  const sources = Array.from(document.styleSheets).filter(
    (s) => !s.href || new URL(s.href).origin === location.origin,
  );
  const key = sources.map((s) => s.href || s.cssRules.length).join("|");
  if (signature !== key) {
    mirrors = sources.map((sheet) => {
      const copy = new CSSStyleSheet();
      copy.replaceSync(Array.from(sheet.cssRules, (r) => r.cssText).join("\n"));
      return copy;
    });
    signature = key;
  }
  return mirrors;
}
export function AeroPreview({ win }: { win: WinWindow }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const host = ref.current;
    const live = document.getElementById(win.id);
    if (!host || !live) return;
    const shadow = host.shadowRoot ?? host.attachShadow({ mode: "open" });
    shadow.adoptedStyleSheets = styles();
    const width = live.offsetWidth,
      height = live.offsetHeight;
    if (!width || !height) return;
    const scale = Math.min(
      (host.clientWidth - 2) / width,
      (host.clientHeight - 2) / height,
    );
    const clone = live.cloneNode(true) as HTMLElement;
    clone.inert = true;
    clone.classList.remove("win7-minimized");
    clone
      .querySelectorAll("iframe,video,audio,script,object,embed")
      .forEach((n) => n.remove());
    clone
      .querySelectorAll("[autofocus]")
      .forEach((n) => n.removeAttribute("autofocus"));
    clone
      .querySelectorAll("input[type=password]")
      .forEach((n: HTMLInputElement) => (n.value = ""));
    Object.assign(clone.style, {
      left: "50%",
      top: "50%",
      margin: 0,
      width: width + "px",
      height: height + "px",
      transformOrigin: "center",
      transform: "translate(-50%, -50%) scale(" + scale + ")",
      animation: "none",
      transition: "none",
      opacity: 1,
    });
    clone.style.setProperty("position", "absolute", "important");
    shadow.replaceChildren(clone);
    const surfaces = live.querySelectorAll("canvas");
    clone.querySelectorAll("canvas").forEach((c, i) => {
      const src = surfaces[i];
      if (src?.width && src.height) c.getContext("2d")?.drawImage(src, 0, 0);
    });
    const scrolls = live.querySelectorAll(
      "textarea,.has-scrollbar,.retro-search",
    );
    clone
      .querySelectorAll("textarea,.has-scrollbar,.retro-search")
      .forEach((c, i) => {
        if (scrolls[i]) {
          c.scrollTop = scrolls[i].scrollTop;
          c.scrollLeft = scrolls[i].scrollLeft;
        }
      });
    return () => shadow.replaceChildren();
  }, [win]);
  return <div className="aero-sample" aria-hidden="true" ref={ref} />;
}
