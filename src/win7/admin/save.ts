import { useEffect, useLayoutEffect, useState } from "react";
import type { AppId, DesktopSettings, VfsNode } from "../types";
import type { SystemData } from "./model";

export type Positions = Record<string, { x: number; y: number }>;
export interface Snapshot {
  vfs: VfsNode[];
  settings: DesktopSettings;
  system: SystemData;
  pinnedApps: (AppId | "qq")[];
  positions: Positions;
}
const name = "desktop-standalone-2016-v1";
let database: Promise<IDBDatabase> | undefined;
function connect() {
  return (database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("desktop");
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("blocked"));
    req.onsuccess = () => resolve(req.result);
  }));
}
export async function readSnapshot() {
  const db = await connect();
  return new Promise<Snapshot | undefined>((resolve, reject) => {
    const request = db
      .transaction("desktop")
      .objectStore("desktop")
      .get("profile");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function writeSnapshot(snapshot?: Snapshot) {
  const db = await connect();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("desktop", "readwrite");
    const store = tx.objectStore("desktop");
    if (snapshot) store.put(snapshot, "profile");
    else store.delete("profile");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}
// Do not mount applications or write defaults until the first read has finished.
export function useBoot() {
  const [boot, set] = useState<{ snapshot?: Snapshot; failed?: boolean }>();
  useEffect(() => {
    let active = true;
    readSnapshot()
      .then((snapshot) => {
        if (active) set({ snapshot });
      })
      .catch(() => {
        if (active) set({ failed: true });
      });
    return () => {
      active = false;
    };
  }, []);
  return boot;
}
export function useAutoSave(data: Snapshot, failed: boolean) {
  const [error, setError] = useState(failed);
  const [stamp, setStamp] = useState("");
  const [resetting, setResetting] = useState(false);
  useLayoutEffect(() => {
    if (failed || resetting) return;
    let active = true;
    writeSnapshot(data)
      .then(() => {
        if (active) {
          setStamp(new Date().toLocaleTimeString("zh-CN"));
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [
    data.vfs,
    data.system,
    data.settings,
    data.pinnedApps,
    data.positions,
    failed,
    resetting,
  ]);
  async function reset() {
    if (
      !window.confirm(
        "确定清除此网页的模拟电脑存档并重新加载吗？所有虚拟文件改动和设置都将丢失。",
      )
    )
      return;
    setResetting(true);
    try {
      await writeSnapshot();
      try {
        for (const key of Object.keys(sessionStorage)) if(key.startsWith("desktop2016.qq.draft."))sessionStorage.removeItem(key);
        for (const key of Object.keys(localStorage))
          if (/^desktop2016\.(qq\.|web\.|ball\.|notepad$)/.test(key)) localStorage.removeItem(key);
      } catch {}
      window.location.reload();
    } catch {
      setError(true);
      setResetting(false);
    }
  }
  return { error, stamp, reset };
}
