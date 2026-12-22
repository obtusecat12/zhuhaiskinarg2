import { simulatedMemory, workingSet } from "../src/win7/processes";
import { WIN7_ICONS } from "../src/win7/assets";
import type { WinWindow } from "../src/win7/types";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { extract, writeFile } from "../src/win7/storage";
import { INITIAL_VFS } from "../src/win7/vfs";
import { Disk } from "../src/win7/cmd/files";
import { newSystem, commands } from "../src/win7/admin/model";
import { blocked, utilities } from "../src/win7/maintenance";
import {
  resolvePage,
  route,
  results,
  rank,
  pages,
} from "../src/win7/apps/search";
import { INITIAL_CONTACTS } from "../src/components/QQ2016/types";

const root = "folder_desktop";
const bytes = Uint8Array.from([0, 1, 2, 255]);
test("解压保留子目录、重名文件和原始二进制内容", () => {
  const { nodes, base } = extract(INITIAL_VFS, root, "资料", [
    { name: "旧资料\\note.txt", data: new TextEncoder().encode("原文") },
    { name: "旧资料/Note.txt", data: new TextEncoder().encode("副本") },
    { name: "旧资料/sample.bin", data: bytes },
    { name: "旧资料/p.png", data: bytes },
    { name: "账本.xlsx", data: bytes },
    { name: "汇总.zip", data: bytes },
  ]);
  const d = new Disk(structuredClone(nodes), base.id);
  assert.equal(d.path("旧资料/note.txt").content, "原文");
  assert.equal(d.path("旧资料/note (2).txt").content, "副本");
  assert.deepEqual(d.path("旧资料/sample.bin").bytes, bytes);
  assert.equal(
    d.path("旧资料/p.png").mediaUrl,
    "data:image/png;base64,AAEC/w==",
  );
  assert.equal(d.path("汇总.zip").type, "archive");
  const original = d.path("账本.xlsx");
  assert.equal(original.type, "document");
  assert.throws(() => writeFile(d, base.id, "账本.xlsx", bytes));
  const copy = writeFile(
    d,
    base.id,
    "账本.xlsx",
    new Uint8Array([123]),
    original.id,
  );
  assert.equal(copy.id, original.id);
  assert.equal(copy.sizeBytes, 1);
  assert.equal(original.sizeBytes, 4);
});
test("拒绝越界目录和保留名称，失败不留下零散文件", () => {
  const before = structuredClone(INITIAL_VFS);
  for (const name of [
    "../坏.txt",
    "安全/../../坏.txt",
    "x\\..\\y",
    "C:\\坏.txt",
    "/bad",
    "AUX.txt",
    "目录./txt",
    "//another/name",
  ]) {
    assert.throws(() =>
      extract(INITIAL_VFS, root, "测试", [
        { name: "ok", data: bytes },
        { name, data: bytes },
      ]),
    );
  }
  assert.deepEqual(INITIAL_VFS, before);
});
test("两个本地搜索引擎只识别精确主机名和支持的路径", () => {
  for (const url of [
    "https://google.com.fake.test",
    "https://www.google.com@unrelated.test/",
    "https://other.test/google.com",
    "file:///a",
    "javascript:alert(1)",
    "https://www.baidu.com/other",
    "https://unknown.example/",
  ])
    assert.equal(resolvePage(url), undefined);
  for (const e of ["google", "baidu"] as const) {
    assert.equal(resolvePage(route("风景 壁纸", e))?.q, "风景 壁纸");
    assert.deepEqual(resolvePage(results(e, "猫 & 狗", true, 2)), {
      engine: e,
      q: "猫 & 狗",
      images: true,
      page: 2,
      doc: null,
    });
  }
  assert.ok(rank("壁纸").length > 6);
  assert.ok(rank("winrar")[0].title.includes("WinRAR"));
  assert.equal(rank("xxyyzz0unknown").length, 0);
});
test("离线图片、头像和系统图标全部落盘", () => {
  for (const src of [
    ...pages.map((p) => p.src),
    ...INITIAL_CONTACTS.map((p) => p.avatar),
    ...utilities.map((t) => t.icon),
  ]) {
    assert.ok(src.startsWith("/"));
    assert.ok(statSync("public" + src).size);
  }
  for (const p of INITIAL_CONTACTS)
    assert.ok(p.messages.some((x) => x.isImage));
  for (const u of utilities) assert.equal(commands[u.command], u.id);
  assert.doesNotMatch(
    readFileSync("src/win7/apps/SearchPage.tsx", "utf8"),
    /<iframe|window\.open|fetch\(/,
  );
});
test("防火墙按活动网络及服务实时生效", () => {
  const s = newSystem();
  s.maintenance.blocked = ["private-ie"];
  assert.equal(blocked(s, "ie"), true);
  assert.equal(blocked(s, "chrome"), false);
  s.maintenance.profile = "public";
  assert.equal(blocked(s, "ie"), false);
  s.maintenance.profile = "private";
  s.maintenance.private = false;
  assert.equal(blocked(s, "ie"), false);
  s.maintenance.private = true;
  s.services.find((x) => x.name === "MpsSvc")!.status = "已停止";
  assert.equal(blocked(s, "ie"), false);
});
test("WinRAR 覆盖策略、文件时间与不解压路径", () => {
  const opts = {
    flat: true,
    display: false,
    keepTime: true,
    existing: "replace",
    update: "all",
  } as const;
  const file = (name: string, content: string, modified: string) => ({
    name,
    data: new TextEncoder().encode(content),
    modified,
  });
  const time = "2016/10/03 10:50";
  const orig = extract(
    INITIAL_VFS,
    root,
    "素材",
    [file("目录/模板.txt", "初稿", time)],
    opts,
  );
  const parent = orig.base.id;
  const replace = file("其他/模板.txt", "二稿", "2016/11/01 10:00");
  const run = (options: Parameters<typeof extract>[4], entries = [replace]) =>
    new Disk(extract(orig.nodes, parent, "", entries, options).nodes, parent);
  assert.equal(run(opts).path("模板.txt").content, "二稿");
  assert.equal(
    run({ ...opts, existing: "skip" }).path("模板.txt").content,
    "初稿",
  );
  assert.equal(
    run({ ...opts, existing: "rename" }).path("模板 (2).txt").content,
    "二稿",
  );
  assert.equal(
    run({ ...opts, update: "newer" }, [
      file("模板.txt", "旧版", "2016/01/12 15:00"),
    ]).path("模板.txt").modifiedAt,
    time,
  );
  const d = run({ ...opts, update: "fresh" }, [
    replace,
    file("新文件.txt", "新建", time),
  ]);
  assert.equal(d.path("模板.txt").content, "二稿");
  assert.equal(d.child(parent, "新文件.txt"), undefined);
  assert.equal(new Disk(orig.nodes, parent).path("模板.txt").content, "初稿");
  assert.throws(() => run(opts, [replace, file("../错误.txt", "出错", time)]));
  assert.equal(new Disk(orig.nodes, parent).path("模板.txt").content, "初稿");
});

test("加速球缺少堆数据时计入虚拟进程，最小化保留占用，关闭后回落", () => {
  const chrome = { appId: "chrome" } as WinWindow;
  const idle = simulatedMemory([], false);
  const running = simulatedMemory([chrome], false);
  assert.ok(running > idle);
  assert.ok(simulatedMemory([chrome], true) > running);
  assert.equal(simulatedMemory([{ ...chrome, isMinimized: true }], false), running);
  assert.equal(simulatedMemory(Array(100).fill(chrome), true), 99);
  assert.ok(workingSet(chrome) > workingSet({ ...chrome, appId: "notepad" }));
});

test("文本文档与记事本程序使用不同的图标，托盘皮肤资源随包提供", () => {
  assert.notEqual(WIN7_ICONS.notepad, WIN7_ICONS.notepadDoc);
  const docs = INITIAL_VFS.filter(n => n.type === "text" && n.name.endsWith(".txt"));
  assert.ok(docs.length > 0);
  for (const doc of docs) assert.equal(doc.icon, WIN7_ICONS.notepadDoc, doc.name);
  const png = readFileSync("public" + WIN7_ICONS.notepadDoc);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [256, 256]);
  for (const name of ["charm", "glass", "tray", "guard", "ui11"]) {
    assert.ok(statSync("public/guard/" + name + ".png").size);
  }
});
