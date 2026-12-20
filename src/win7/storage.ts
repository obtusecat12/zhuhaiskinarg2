import type { VfsNode } from "./types";
import { Disk, validName, stamp, freeName } from "./cmd/files";
import { WIN7_ICONS as icons } from "./assets";

export function destination(d: Disk, id: string) {
  const n = d.byId(id);
  if (!n) throw Error("找不到目标文件夹。");
  d.writable(n);
  return n;
}
function imageUrl(data: Uint8Array, ext: string) {
  let str = "";
  for (let i = 0; i < data.length; i += 16384)
    str += String.fromCharCode(...data.subarray(i, i + 16384));
  return (
    "data:image/" + (ext === "jpg" ? "jpeg" : ext) + ";base64," + btoa(str)
  );
}
export function writeFile(
  d: Disk,
  id: string,
  name: string,
  data: Uint8Array,
  replaceId?: string,
) {
  const parent = destination(d, id);
  if (!validName(name)) throw Error("文件名无效。");
  const existing = d.child(id, name);
  if (existing && (existing.id !== replaceId || existing.type !== "document"))
    throw Error("该位置已有同名文件，请更改名称。");
  const ext = name.split(".").pop()!.toLowerCase();
  const slot = ["docx", "xlsx", "pptx"].indexOf(ext);
  const n = existing ?? d.add(parent, name, "text");
  const patch: Partial<VfsNode> = {
    type: "binary",
    sizeBytes: data.length,
    bytes: new Uint8Array(data),
    mediaUrl: undefined,
    modifiedAt: stamp(),
    icon: icons.notepadDoc,
  };
  if (slot >= 0)
    Object.assign(patch, {
      type: "document",
      icon: "/office/" + ["wps", "et", "wpp"][slot] + ".png",
    });
  else if (["zip", "rar"].includes(ext))
    Object.assign(patch, { type: "archive", icon: "/winrar/rar.png" });
  else if (["jpg", "jpeg", "png", "gif", "webp", "bmp"].includes(ext)) {
    patch.type = "image";
    patch.mediaUrl = patch.icon = imageUrl(data, ext);
    patch.bytes = undefined;
  } else if (["txt", "log", "csv", "ini", "md", "json"].includes(ext)) {
    try {
      const content = new TextDecoder("utf-8", {
        fatal: true,
        ignoreBOM: true,
      }).decode(data);
      Object.assign(patch, { type: "text", content, bytes: undefined });
    } catch {
      /* Keep non UTF-8 originals intact. */
    }
  }
  d.update(n, patch);
  return d.byId(n.id)!;
}
export interface Extraction {
  existing: "rename" | "skip" | "replace" | "ask";
  update: "all" | "fresh" | "newer";
  flat: boolean;
  display: boolean;
  keepTime: boolean;
}
// Work on an immutable snapshot. Only the caller publishes a successful extraction.
export function extract(
  nodes: VfsNode[],
  folder: string,
  subfolder: string,
  entries: { name: string; data: Uint8Array; modified?: string }[],
  options?: Extraction,
) {
  if (!entries.length) throw Error("没有可解压的文件。");
  const d = new Disk(nodes, folder);
  let base = destination(d, folder);
  if (subfolder)
    base = d.add(base, freeName(nodes, folder, subfolder, true), "folder");
  entriesLoop: for (const item of entries) {
    const parts = item.name.split(/[\\/]/);
    if (parts.length > 64 || !parts.every(validName))
      throw Error("无效的压缩路径：" + item.name);
    const leaf = parts.pop()!;
    let dir = base;
    for (const part of options?.flat ? [] : parts) {
      if (options?.update === "fresh" && !d.child(dir.id, part))
        continue entriesLoop;
      dir = d.child(dir.id, part) ?? d.add(dir, part, "folder");
      if (dir.type !== "folder") throw Error("同名文件占用了文件夹。");
    }
    const old = d.child(dir.id, leaf);
    if (!old && options?.update === "fresh") continue;
    if (old && options) {
      if (options.existing === "skip") continue;
      if (
        options.update !== "all" &&
        (!item.modified || old.modifiedAt >= item.modified)
      )
        continue;
      if (options.existing !== "rename") {
        if (
          !["image", "document", "text", "binary", "archive"].includes(old.type)
        )
          throw Error("不能覆盖 " + old.name);
        if (
          options.existing === "ask" &&
          !window.confirm("是否替换已有文件 " + leaf + "？")
        )
          continue;
        d.remove(old, false);
      }
    }
    const file = writeFile(
      d,
      dir.id,
      freeName(d.nodes, dir.id, leaf),
      item.data,
    );
    if (options?.keepTime && item.modified)
      d.update(file, { modifiedAt: item.modified });
  }
  return { nodes: d.nodes, base };
}
