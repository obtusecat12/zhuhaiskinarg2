import type { WinWindow } from "./types";

type Bounds = Pick<WinWindow, "x" | "y" | "width" | "height">;
export function fitWindow(
  rect: Bounds,
  maxWidth = innerWidth,
  maxHeight = innerHeight - 40,
): Bounds {
  const width = Math.max(1, Math.min(rect.width, maxWidth));
  const height = Math.max(1, Math.min(rect.height, maxHeight));
  return {
    width,
    height,
    x: Math.max(0, Math.min(rect.x, maxWidth - width)),
    y: Math.max(0, Math.min(rect.y, maxHeight - height)),
  };
}

// Use rank rather than the unbounded focus counter so apps never overtake shell menus.
export function windowLayer(win: WinWindow, windows: WinWindow[]) {
  if (win.appId === "osk") return 9900;
  const rank = windows.filter((w) => w.zIndex < win.zIndex).length;
  return (win.alwaysOnTop ? 7000 : 200) + rank;
}
