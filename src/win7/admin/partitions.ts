import type { VfsNode } from "../types";
import { stamp, descendants } from "../cmd/files";
import { WIN7_ICONS } from "../assets";
export const partitions = (nodes: VfsNode[]) =>
  nodes.filter((n) => n.type === "drive" && n.id !== "drive_e");
export const mb = (n: VfsNode) => Math.round((n.driveTotalGb ?? 0) * 1024);
export const free = (n: VfsNode) =>
  Math.floor(mb(n) - (n.driveUsedGb ?? 0) * 1024);
export const letters = (nodes: VfsNode[]) =>
  Array.from("DFGHIJKLMNOPQRSTUVWXYZ", (c) => c + ":").filter(
    (l) => !nodes.some((n) => n.driveLetter === l),
  );
export type Operation =
  "压缩卷" | "扩展卷" | "新建简单卷" | "删除卷" | "更改驱动器号和路径" | "属性";
export function partition(
  nodes: VfsNode[],
  id: string,
  op: Operation,
  amount: number,
  label: string,
  letter: string,
) {
  const drives = partitions(nodes),
    n = drives.find((d) => d.id === id);
  if (!n) throw Error("找不到卷。");
  const gap = n.gapMb || 0;
  const patch = (p: Partial<VfsNode>) =>
    nodes.map((d) => (d.id === id ? { ...d, ...p } : d));
  if (op === "删除卷") {
    if (
      !n.userVolume ||
      nodes.some((d) => d.parentId === id || d.originalParentId === id)
    )
      throw Error("只能删除新建且为空的卷。");
    const prev = drives[drives.indexOf(n) - 1];
    return nodes
      .filter((d) => d !== n)
      .map((d) =>
        d === prev ? { ...d, gapMb: (prev.gapMb || 0) + mb(n) + gap } : d,
      );
  }
  if (op === "属性") {
    if (/[\\/:*?"<>|]/.test(label) || label.length > 32)
      throw Error("卷标无效。");
    return patch({
      volumeLabel: label,
      name: (label || "本地磁盘") + " (" + n.driveLetter + ")",
    });
  }
  if (op === "更改驱动器号和路径" || op === "新建简单卷") {
    if (!letters(nodes).includes(letter)) throw Error("请选择可用的驱动器号。");
    if (op === "更改驱动器号和路径") {
      if (n.id === "drive_c") throw Error("不能修改系统卷的驱动器号。");
      return patch({
        name: (n.volumeLabel || "本地磁盘") + " (" + letter + ")",
        driveLetter: letter,
      });
    }
  }
  if (!Number.isSafeInteger(amount) || amount < 1)
    throw Error("请输入正整数。");
  if (op === "压缩卷") {
    const ids = descendants(nodes, n.id);
    const files = nodes.reduce(
      (sum, file) => (ids.has(file.id) ? sum + file.sizeBytes : sum),
      0,
    );
    if (amount > free(n) - 1 - Math.ceil(files / 1048576))
      throw Error("空间不足，请保留卷内已有的数据。");
    return patch({
      driveTotalGb: (mb(n) - amount) / 1024,
      gapMb: gap + amount,
    });
  }
  if (amount > gap) throw Error("没有足够的连续可用空间。");
  if (op === "扩展卷")
    return patch({
      driveTotalGb: (mb(n) + amount) / 1024,
      gapMb: gap - amount,
    });
  if (/[\\/:*?"<>|]/.test(label) || label.length > 32)
    throw Error("卷标无效。");
  const result = patch({ gapMb: 0 });
  result.splice(nodes.indexOf(n) + 1, 0, {
    id: "vol_" + Date.now() + "_" + letter[0],
    parentId: "root_computer",
    driveLetter: letter,
    name: (label || "新加卷") + " (" + letter + ")",
    volumeLabel: label || "新加卷",
    icon: WIN7_ICONS.driveD,
    type: "drive",
    driveTotalGb: amount / 1024,
    driveUsedGb: 0,
    readonly: true,
    userVolume: true,
    modifiedAt: stamp(),
    sizeBytes: 0,
    gapMb: gap - amount,
  });
  return result;
}
