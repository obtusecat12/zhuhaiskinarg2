import type { VfsNode } from "./types";
import type { SystemData } from "./admin/model";
export const tools = [
  ["update", "Windows Update", "shell/icon", "wuapp", 800, 600],
  ["firewall", "Windows 防火墙", "068", "firewall.cpl", 825, 604],
  ["programs", "程序和功能", "079", "appwiz.cpl", 984, 612],
  ["osk", "屏幕键盘", "shell/osk", "osk", 828, 236],
] as const;
export type ToolID = (typeof tools)[number][0];
export const utilities = tools.map(
  ([id, name, img, command, width, height]) => ({
    id,
    appId: id,
    name,
    icon: "/edition/" + img + ".png",
    command,
    width,
    height,
  }),
);
export function initialMaintenance() {
  return {
    removed: [] as string[],
    shortcuts: [] as VfsNode[],
    extractPrefs: undefined as import("./storage").Extraction | undefined,
    checked: false,
    checkedAt: "",
    silent: [] as string[],
    updates: [] as string[],
    history: [] as string[],
    pending: false,
    automatic: "自动安装更新（推荐）",
    private: true,
    public: true,
    blocked: [] as string[],
    profile: "private" as "private" | "public",
  };
}
export function running(s: SystemData, service: string) {
  return s.services.some((x) => x.name === service && x.status === "正在运行");
}
export function blocked(s: SystemData, app: string) {
  const m = s.maintenance;
  return (
    running(s, "MpsSvc") &&
    m[m.profile] &&
    m.blocked.includes(m.profile + "-" + app)
  );
}
