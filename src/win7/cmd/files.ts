import type { VfsNode as Node } from "../types";
import { WIN7_ICONS } from "../assets";
import { getNodePath, getNodePathString } from "../vfs";

export const libraries: Record<string, string> = {
  desktop: "folder_desktop",
  documents: "folder_documents",
  pictures: "folder_pictures",
  downloads: "folder_downloads",
  videos: "folder_videos",
  music: "folder_music",
  "my documents": "folder_documents",
};
export const isDir = (n?: Node) =>
  n && ["folder", "drive", "system"].includes(n.type);
export function promptPath(nodes: Node[], id: string) {
  const p = getNodePathString(nodes, id);
  return /^[A-Z]:$/i.test(p) ? p + "\\" : p;
}
export function stamp() {
  const d = new Date();
  const [m, day, h, min] = [
    d.getMonth() + 1,
    d.getDate(),
    d.getHours(),
    d.getMinutes(),
  ].map((v) => String(v).padStart(2, "0"));
  return "2016/" + m + "/" + day + " " + h + ":" + min;
}
export function descendants(nodes: Node[], root: string) {
  const ids = new Set([root]);
  for (const id of ids)
    for (const n of nodes) if (n.parentId === id) ids.add(n.id);
  return ids;
}
// A wildcard matcher with no exponential regexp backtracking.
export function glob(pattern: string) {
  const mask = (pattern === "*.*" ? "*" : pattern).toLowerCase();
  return {
    test(name: string) {
      const value = name.toLowerCase();
      let i = 0,
        j = 0,
        star = -1,
        retry = 0;
      while (i < value.length) {
        if (mask[j] === "?" || mask[j] === value[i]) {
          i++;
          j++;
        } else if (mask[j] === "*") {
          star = j++;
          retry = i;
        } else if (star !== -1) {
          j = star + 1;
          i = ++retry;
        } else return false;
      }
      while (mask[j] === "*") j++;
      return j === mask.length;
    },
  };
}
export function freeName(
  nodes: Node[],
  parent: string,
  name: string,
  isFolder = false,
  copy = false,
) {
  const existing = new Set(
    nodes.filter((n) => n.parentId === parent).map((n) => n.name.toLowerCase()),
  );
  if (!existing.has(name.toLowerCase())) return name;
  const dot = isFolder ? -1 : name.lastIndexOf(".");
  const stem = (dot > 0 ? name.slice(0, dot) : name) + (copy ? " - 副本" : "");
  const ext = dot > 0 ? name.slice(dot) : "";
  let i = copy ? 1 : 2;
  for (; ; i++) {
    const next = stem + (i === 1 ? "" : " (" + i + ")") + ext;
    if (!existing.has(next.toLowerCase())) return next;
  }
}
const missing = "系统找不到指定的路径。",
  invalid = "文件名、目录名或卷标语法不正确。",
  denied = "拒绝访问。";
export function validName(s: string) {
  return (
    !!s &&
    s.length <= 255 &&
    !/[\\/:*?"<>|\x00-\x1F]|[ .]$/.test(s) &&
    !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(s)
  );
}
export class Disk {
  constructor(
    public nodes: Node[],
    public cwd: string,
  ) {}
  byId(id: string) {
    return this.nodes.find((n) => n.id === id);
  }
  children(id: string) {
    return this.nodes.filter((n) => n.parentId === id);
  }
  child(pid: string, name: string) {
    const key = name.toLowerCase();
    return this.children(pid).find(
      (n) =>
        n.name.toLowerCase() === key ||
        (pid === "user_home" && n.id === libraries[key]),
    );
  }
  path(raw: string, create = false): Node {
    const arg = raw.replace(/\//g, "\\"),
      drive = arg.match(/^([a-z]):/i);
    let cur = this.byId(this.cwd);
    if(drive)cur=this.nodes.find(n=>n.driveLetter===drive[1].toUpperCase()+":");
    else if (arg.startsWith("\\"))
      cur = getNodePath(this.nodes, this.cwd).find((n) => n.type === "drive");
    for (const part of arg
      .slice(drive ? 2 : 0)
      .split("\\")
      .filter(Boolean)) {
      if (!cur || !isDir(cur)) throw Error(missing);
      if (part === ".") continue;
      if (part === "..") {
        if (cur.type !== "drive" && cur.parentId) cur = this.byId(cur.parentId);
        continue;
      }
      cur =
        this.child(cur.id, part) ??
        (create ? this.add(cur, part, "folder") : undefined);
    }
    if (!cur) throw Error(missing);
    return cur;
  }
  split(raw: string) {
    const s = raw.replace(/\//g, "\\"),
      i = Math.max(s.lastIndexOf("\\"), s[1] === ":" ? 1 : -1);
    const parent = this.path(s.slice(0, i + 1));
    if (!isDir(parent)) throw Error(missing);
    const name = s.slice(i + 1);
    return { parent, name, existing: this.child(parent.id, name) };
  }
  list(raw: string, recursive = false) {
    const { parent, name } = /[*?]/.test(raw)
      ? this.split(raw)
      : { parent: this.path(raw), name: "*" };
    if (!isDir(parent)) return [parent];
    const pattern = glob(name);
    const dirs = recursive
      ? descendants(this.nodes, parent.id)
      : new Set([parent.id]);
    return this.nodes.filter(
      (n) => dirs.has(n.parentId!) && pattern.test(n.name),
    );
  }
  writable(parent: Node) {
    if (
      !["drive", "folder"].includes(parent.type) ||
      getNodePath(this.nodes, parent.id).some((n) =>
        ["drive_e", "root_recycle"].includes(n.id),
      )
    )
      throw Error(denied);
  }
  add(parent: Node, name: string, type: "folder" | "text", src?: Node) {
    this.writable(parent);
    if (!validName(name)) throw Error(invalid);
    if (this.child(parent.id, name)) throw Error("同名文件或目录已存在。");
    if (this.nodes.length >= 4096) throw Error("磁盘空间不足。");
    const n: Node = {
      type,
      icon: type === "folder" ? WIN7_ICONS.folder : WIN7_ICONS.notepadDoc,
      sizeBytes: 0,
      ...src,
      id: "v_" + Date.now() + "_" + Math.random().toString(36).slice(2),
      name,
      parentId: parent.id,
      modifiedAt: stamp(),
    };
    this.nodes = [...this.nodes, n];
    return n;
  }
  update(node: Node, patch: Partial<Node>) {
    if (node.readonly) throw Error(denied);
    this.nodes = this.nodes.map((n) =>
      n.id === node.id ? { ...n, ...patch } : n,
    );
  }
  write(raw: string, value: string, append: boolean) {
    if (/^nul$/i.test(raw)) return;
    const { parent, name, existing } = this.split(raw);
    this.writable(parent);
    if (existing && existing.type !== "text")
      throw Error("无法写入非文本文件。");
    const content = (append ? (existing?.content ?? "") : "") + value;
    const sizeBytes = new TextEncoder().encode(content).length;
    if (sizeBytes > 1048576) throw Error("文本超过 1 MB。");
    this.update(existing ?? this.add(parent, name, "text"), {
      content,
      sizeBytes,
      modifiedAt: stamp(),
    });
  }
  remove(n: Node, recursive: boolean) {
    if (n.type === "drive" || n.type === "system" || n.readonly)
      throw Error(denied);
    if (isDir(n)) {
      if (descendants(this.nodes, n.id).has(this.cwd))
        throw Error("目录正在使用。");
      if (!recursive && this.children(n.id).length)
        throw Error("目录不是空的。");
    }
    this.update(n, {
      parentId: "root_recycle",
      originalParentId: n.parentId,
      deletedAt: stamp(),
    });
  }
  transfer(from: Node, dest: string, mode: string) {
    if (!from.parentId || from.type === "drive" || from.type === "system")
      throw Error(denied);
    if (mode === "ren" && !validName(dest)) throw Error(invalid);
    let { parent, name } =
      mode === "ren"
        ? { parent: this.byId(from.parentId)!, name: dest }
        : this.split(dest);
    if (mode !== "ren" && (name === "." || name === "..")) {
      parent = this.path(dest);
      name = from.name;
    }
    if (!name) name = from.name;
    const found = this.child(parent.id, name);
    if (mode !== "ren" && found && isDir(found)) {
      parent = found;
      name = from.name;
    }
    this.writable(parent);
    if (!validName(name)) throw Error(invalid);
    if (isDir(from) && descendants(this.nodes, from.id).has(parent.id))
      throw Error("不能将目录移入自身。");
    const clash = this.child(parent.id, name);
    if (clash && (clash.id !== from.id || mode === "copy" || mode === "xcopy"))
      throw Error("目标已存在。");
    if (mode === "move" || mode === "ren")
      this.update(from, { name, parentId: parent.id });
    else {
      if (isDir(from) && mode !== "xcopy")
        throw Error("请使用 XCOPY 复制目录。");
      const pairs = [
        [from, this.add(parent, name, "text", { ...from, readonly: false })],
      ];
      for (const [src, copy] of pairs)
        for (const child of this.children(src.id)) {
          pairs.push([
            child,
            this.add(copy, child.name, "text", { ...child, readonly: false }),
          ]);
        }
    }
  }
}
