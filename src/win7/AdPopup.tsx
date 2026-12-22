import React, { useEffect, useState } from "react";
import { useOS } from "./OSContext";
import { siteUrl } from "./apps/search";
import { files } from "./apps/archive2016.json";

const ads = [
  [74, 4, "限时好礼！手慢无，快来抢！"],
  [80, 4, "新服开启，兄弟就等你了！"],
  [175, 19, "年末出游，看看还有哪些好去处"],
  [107, 15, "年终精选素材，设计师都在用！"],
] as const;

export function AdPopup() {
  const {
    settings,
    updateSettings,
    openApp,
    activeToast,
    powerMode,
    contextMenu,
    windows,
  } = useOS();
  const [current, set] = useState<number | null>(null);
  const enabled =
    !settings.disableAds && settings.wifiConnected && powerMode === "desktop";
  const blocked =
    !!activeToast ||
    !!contextMenu ||
    windows.some(
      (w) => !w.isMinimized && ["run", "properties"].includes(w.appId),
    );
  useEffect(() => {
    if (!enabled) {
      set(null);
      return;
    }
    const hide = () => {
      if (document.hidden) set(null);
    };
    document.addEventListener("visibilitychange", hide);
    let timer: number;
    const schedule = () => {
      timer = window.setTimeout(
        () => {
          if (!document.hidden) set(Math.floor(Math.random() * ads.length));
          schedule();
        },
        120000 + Math.random() * 180000,
      );
    };
    schedule();
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [enabled]);
  useEffect(() => {
    if (current === null) return;
    if (blocked) {
      set(null);
      return;
    }
    const timer = setTimeout(() => set(null), 14000);
    return () => clearTimeout(timer);
  }, [blocked, current]);
  if (current === null || blocked || !enabled) return null;
  const [image, page, title] = ads[current];
  return (
    <aside
      className="win7-promo"
      aria-label="广告"
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.stopPropagation();
        e.preventDefault();
      }}
    >
      <header>
        今日热点 <small>广告</small>
        <button aria-label="关闭广告" onClick={() => set(null)}>
          ×
        </button>
      </header>
      <button
        className="promo-art"
        onClick={() => {
          set(null);
          openApp("chrome", { initialUrl: siteUrl(page) });
        }}
      >
        <img src={files[image].src} alt="" />
        <strong>{title}</strong>
      </button>
      <footer>
        <button onClick={() => updateSettings({ disableAds: true })}>
          不再弹出
        </button>
      </footer>
    </aside>
  );
}
