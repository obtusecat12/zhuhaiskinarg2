import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { Disk, freeName } from "../src/win7/cmd/files";
import { Shell } from "../src/win7/cmd/shell";
import { INITIAL_VFS } from "../src/win7/vfs";
import { keepsakes } from "../src/win7/keepsakes";
import type { VfsNode, WinWindow } from "../src/win7/types";

function desktop() {
  const shell = new Shell();
  const win = { id: "terminal", pid: 3112, appId: "cmd" } as WinWindow;
  const events: unknown[] = [];
  const os = {
    vfs: INITIAL_VFS,
    settings: { wifiConnected: true },
    windows: [win, { id: "editor", pid: 3120, appId: "notepad" }],
    commitFiles(nodes: VfsNode[]) {
      os.vfs = nodes;
    },
    openVfsNode(n: VfsNode) {
      events.push(n.name);
    },
    openApp(id: string) {
      events.push(id);
    },
    closeWindow(id: string) {
      events.push(id);
    },
    setPowerMode(mode: string) {
      events.push(mode);
    },
    schedulePower(mode: string, seconds: number) {
      events.push([mode, seconds]);
    },
    updateSettings(patch: object) {
      Object.assign(os.settings, patch);
    },
  };
  return {
    events,
    os,
    shell,
    run: (line: string) =>
      shell.run(line, os as unknown as Parameters<Shell["run"]>[1], win),
  };
}
test("附带资源都有父目录、唯一名称和实际数据", () => {
  const ids = new Set(INITIAL_VFS.map((n) => n.id));
  assert.equal(ids.size, INITIAL_VFS.length);
  for (const n of keepsakes) {
    assert.ok(ids.has(n.parentId!));
    assert.equal(
      INITIAL_VFS.filter((p) => p.parentId === n.parentId && p.name === n.name)
        .length,
      1,
    );
    assert.equal(
      n.sizeBytes,
      n.mediaUrl
        ? statSync("public" + n.mediaUrl).size
        : Buffer.byteLength(n.content || ""),
    );
  }
});
test("路径、环境变量、重定向、管道和程序打开共用同一目录", () => {
  const { run, events } = desktop();
  run('cd %userprofile%\\DESKTOP && md "周末 资料" && cd "周末 资料"');
  run("set msg=下雨 && echo %msg% > 日记.txt && echo Rain >> 日记.txt");
  assert.equal(run("type 日记.TXT"), "下雨\r\nRain\r\n");
  assert.equal(run('type 日记.txt | find /i "rain"'), "Rain");
  assert.equal(run("dir /b *.txt"), "日记.txt");
  run('start "" 日记.txt & start calc.exe');
  assert.deepEqual(events, ["日记.txt", "calc"]);
  run("pushd D:\\Backup");
  assert.equal(run("cd"), "D:\\Backup");
  run("popd && cd..");
  assert.match(run("cd"), /桌面$/);
});
test("复制、移动、重命名、删除和回收站", () => {
  const { run, os } = desktop();
  run("md a\\b && echo apple > a\\b\\1.txt && xcopy a D:\\Copy /e");
  run(
    "copy D:\\Copy\\b\\1.txt . && ren 1.txt note.txt && move note.txt Documents",
  );
  assert.equal(run("type 文档\\note.txt"), "apple\r\n");
  run("del Documents\\note.txt && rd /s /q a");
  assert.equal(
    os.vfs.filter(
      (n) =>
        n.parentId === "root_recycle" && ["a", "note.txt"].includes(n.name),
    ).length,
    2,
  );
  assert.equal(run("type D:\\Copy\\b\\1.txt"), "apple\r\n");
  assert.equal(
    freeName(os.vfs, "folder_desktop", "未命名.jpg", false, true),
    "未命名 - 副本.jpg",
  );
});
test("无效操作不会留下半份目录、空文件或循环", () => {
  const { run, os, shell } = desktop();
  const before = os.vfs;
  for (const op of [
    "mkdir ok\\con",
    "move Pictures Pictures\\手机导出",
    "echo no > Pictures\\IMG_0473.JPG",
    "rd /s C:\\Windows",
    "copy Desktop\\未命名.jpg Desktop",
  ]) {
    run(op);
    assert.equal(shell.error, 1, op);
    assert.equal(os.vfs, before);
  }
  assert.match(run("cd 不存在 && echo bad || echo good"), /good$/);
  assert.equal(new Disk(os.vfs, "user_home").path("pictures").name, "图片");
});
test("命令和任务管理器使用同样的 PID，结束进程只请求关闭虚拟窗口", () => {
  const { run, events } = desktop();
  assert.match(
    run('tasklist /fi "imagename eq notepad.exe"'),
    /notepad.exe\s+3120/,
  );
  run("taskkill /pid 3120");
  assert.deepEqual(events, ["editor"]);
  run("bsod");
  assert.equal(events.at(-1), "bsod");
});
test("设置、延时重启和取消作用于模拟系统", () => {
  const { run, events, os } = desktop();
  run("wifi off & volume 43 & wallpaper Pictures\\IMG_0473.JPG");
  assert.deepEqual(os.settings, {
    wifiConnected: false,
    volume: 43,
    muted: false,
    wallpaperId: "/keepsakes/river.jpg",
  });
  run("shutdown /r /t 12");
  run("shutdown /a");
  assert.deepEqual(events, [
    ["restarting", 12],
    ["cancel", 0],
  ]);
});
