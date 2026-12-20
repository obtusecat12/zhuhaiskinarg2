import test from "node:test";
import assert from "node:assert/strict";
import { INITIAL_VFS, getNodePathString } from "../src/win7/vfs";
import { Disk } from "../src/win7/cmd/files";
import {
  adminApps,
  commands,
  newSystem,
  entry,
  appendEvent,
  servicePath,
  advancedKey,
  getRegistry,
  available,
} from "../src/win7/admin/model";
import { partition, partitions, mb } from "../src/win7/admin/partitions";
import type { VfsNode, DesktopSettings } from "../src/win7/types";
import { statSync } from "node:fs";
const total = (vfs: VfsNode[]) =>
  partitions(vfs).reduce((a, n) => a + mb(n) + (n.gapMb || 0), 0);
test("管理工具均注册命令与本地窗口图标", () => {
  for (const app of adminApps) {
    assert.equal(commands[app.command], app.id);
    assert.ok(statSync("public" + app.icon).size > 0);
  }
});
test("压缩、分配、改盘符、删除及扩展守恒，CMD 解析盘符而非内部 ID", () => {
  const original = total(INITIAL_VFS);
  const shrink = partition(INITIAL_VFS, "drive_d", "压缩卷", 8192, "", "");
  const add = partition(shrink, "drive_d", "新建简单卷", 4096, "照片", "F:");
  const f = add.find((n) => n.driveLetter === "F:")!;
  const change = partition(add, f.id, "更改驱动器号和路径", 0, "", "H:");
  const disk = new Disk(change, "user_home");
  assert.equal(disk.path("H:").id, f.id);
  assert.equal(getNodePathString(change, f.id), "H:");
  assert.throws(() => disk.path("F:"));
  disk.write("H:\\demo.txt", "hello", false);
  assert.throws(() => partition(disk.nodes, f.id, "删除卷", 0, "", ""));
  const del = partition(change, f.id, "删除卷", 0, "", "");
  const extend = partition(del, "drive_d", "扩展卷", 8192, "", "");
  for (const list of [shrink, add, change, del, extend])
    assert.equal(total(list), original);
  assert.equal(extend.find((n) => n.id === "drive_d")!.driveTotalGb, 346);
});
test("拒绝无效容量、冲突盘符以及删除内置卷", () => {
  const shrink = partition(INITIAL_VFS, "drive_c", "压缩卷", 128, "", "");
  for (const size of [0, -1, 1.2, 129, NaN])
    assert.throws(() =>
      partition(shrink, "drive_c", "新建简单卷", size, "照片", "F:"),
    );
  assert.throws(() =>
    partition(shrink, "drive_c", "新建简单卷", 64, "照片", "D:"),
  );
  assert.throws(() => partition(shrink, "drive_d", "删除卷", 0, "", ""));
  assert.throws(() =>
    partition(shrink, "drive_c", "更改驱动器号和路径", 0, "", "F:"),
  );
});
test("设备与服务状态共同控制音频和网络，注册表投影读取当前状态", () => {
  const sys = newSystem();
  assert.ok(available(sys, "net0", "WlanSvc"));
  sys.devices.net0 = { disabled: true };
  assert.ok(!available(sys, "net0", "WlanSvc"));
  const sound = sys.services.find((s) => s.name === "AudioSrv")!;
  sound.mode = "手动";
  sound.status = "已停止";
  assert.ok(!available(sys, "sound0", "AudioSrv"));
  const reg = getRegistry(sys, {
    taskbarSmallIcons: true,
    showDesktopIcons: true,
  } as DesktopSettings);
  assert.equal(
    reg[servicePath + "AudioSrv"].find((v) => v.name === "Start")?.data,
    "3",
  );
  assert.equal(
    reg[advancedKey].find((v) => v.name === "TaskbarSmallIcons")?.data,
    "1",
  );
  assert.ok(available(newSystem(), "sound0", "AudioSrv"));
});
test("事件记录按序号保留最新 1000 项且可结构化克隆", () => {
  let sys = newSystem();
  const event = entry("Service Control Manager", 7036, "服务状态更改");
  for (let i = 0; i < 1010; i++) sys = appendEvent(sys, event);
  const restored = structuredClone(sys);
  assert.equal(restored.events.length, 1000);
  assert.equal(restored.sequence, restored.events[0].seq);
  assert.equal(new Set(restored.events.map((e) => e.seq)).size, 1000);
});
