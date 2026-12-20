import React, { useState } from "react";
import {
  Frame,
  Grid,
  Split,
  Icon,
  Dialog,
  useMenu,
  type Action,
  exportText,
} from "./ui";
import {
  partition,
  partitions,
  mb,
  free,
  letters,
  type Operation,
} from "./partitions";
import { useOS } from "../OSContext";
import { entry } from "./model";
import type { VfsNode } from "../types";
const gb = (size: number) =>
  size < 1024 ? size + " MB" : (size / 1024).toFixed(2) + " GB";
const volume = (n: VfsNode) =>
  (n.volumeLabel || "") + " (" + n.driveLetter + ")";
const state = (n: VfsNode) =>
  n.id === "drive_c"
    ? "状态良好 (系统, 启动, 页面文件, 活动, 故障转储, 主分区)"
    : "状态良好 (主分区)";
const cols: [string, number][] = [
  ["卷", 109],
  ["布局", 75],
  ["类型", 68],
  ["文件系统", 86],
  ["状态", 77],
  ["容量", 96],
  ["可用空间", 74],
  ["% 可用", 87],
  ["容错", 49],
  ["开销", 62],
];
const fields = (n: VfsNode) => [
  volume(n),
  "简单",
  "基本",
  "NTFS",
  state(n),
  gb(mb(n)),
  gb(free(n)),
  Math.floor((100 * free(n)) / mb(n)) + " %",
  "否",
  "0 %",
];
export function Volumes() {
  const { vfs, commitFiles, record, openVfsNode } = useOS(),
    menu = useMenu();
  const drives = partitions(vfs),
    lettersFree = letters(vfs);
  const [chosen, pick] = useState("drive_c"),
    [dialog, set] = useState<Operation>(),
    [amount, size] = useState(0),
    [letter, assign] = useState(""),
    [label, rename] = useState(""),
    [error, fail] = useState("");
  const [table, show] = useState(true);
  const [tree, showTree] = useState(false);
  const drive = drives.find((n) => n.id === chosen) || drives[0];
  function edit(n: VfsNode, op: Operation) {
    pick(n.id);
    fail("");
    set(op);
    size(
      op === "压缩卷"
        ? Math.max(1, Math.min(10240, free(n) - 2))
        : n.gapMb || 0,
    );
    assign(lettersFree[0] || "");
    rename(op === "新建简单卷" ? "新加卷" : n.volumeLabel || "");
  }
  function actions(n: VfsNode): Action[] {
    return [
      ["打开(O)", () => openVfsNode(n), "open", true],
      [
        "更改驱动器号和路径(C)...",
        n.id !== "drive_c" ? () => edit(n, "更改驱动器号和路径") : undefined,
      ],
      ["扩展卷(X)...", n.gapMb ? () => edit(n, "扩展卷") : undefined],
      ["压缩卷(H)...", () => edit(n, "压缩卷")],
      ["新建简单卷(I)...", n.gapMb ? () => edit(n, "新建简单卷") : undefined],
      [
        "删除卷(D)...",
        n.userVolume ? () => edit(n, "删除卷") : undefined,
        "delete",
        true,
      ],
      ["属性(P)", () => edit(n, "属性"), "props"],
    ];
  }
  function apply() {
    try {
      const next = partition(
        vfs,
        drive.id,
        dialog!,
        amount,
        label.trim(),
        letter,
      );
      commitFiles(next);
      record(entry("Disk", 1001, volume(drive) + " " + dialog + " 已完成。"));
      set(undefined);
      if (dialog === "删除卷") pick("drive_c");
    } catch (e) {
      fail((e as Error).message);
    }
  }
  const list = (
    <Grid classic cols={cols}>
      {drives.map((n) => (
        <tr
          key={n.id}
          className={drive === n ? "sel" : ""}
          onClick={() => pick(n.id)}
          onDoubleClick={() => openVfsNode(n)}
          onContextMenu={(e) => {
            pick(n.id);
            menu(e, actions(n));
          }}
        >
          {fields(n).map((s, i) => (
            <td key={i} title={s}>
              <span>{s}</span>
            </td>
          ))}
        </tr>
      ))}
    </Grid>
  );
  const chart = (
    <div className="mc-scroll mc-chart">
      <div>
        <aside>
          <b>
            <Icon id="drive" /> 磁盘 0
          </b>
          <br />
          基本
          <br />
          {gb(drives.reduce((a, n) => a + mb(n) + (n.gapMb || 0), 0))}
          <br />
          联机
        </aside>
        {drives.map((n) => (
          <React.Fragment key={n.id}>
            <div
              className={"mc-part " + (drive === n ? "sel" : "")}
              style={{ flex: mb(n) + " 1 0" }}
              onClick={() => pick(n.id)}
              onDoubleClick={() => openVfsNode(n)}
              onContextMenu={(e) => {
                pick(n.id);
                menu(e, actions(n));
              }}
              title={n.name + " " + state(n)}
            >
              <div>
                <b>{volume(n)}</b>
                <br />
                <span>{gb(mb(n))} NTFS</span>
                <br />
                <span>{state(n)}</span>
              </div>
            </div>
            {!!n.gapMb && (
              <div
                className="mc-part gap"
                style={{ flex: n.gapMb + " 1 0" }}
                onContextMenu={(e) =>
                  menu(e, [["新建简单卷(I)...", () => edit(n, "新建简单卷")]])
                }
                onDoubleClick={() => edit(n, "新建简单卷")}
              >
                <div>
                  {gb(n.gapMb)}
                  <br />
                  未分配
                </div>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
      <div>
        <aside>
          <b>
            <Icon id="dvd" /> CD-ROM 0
          </b>
          <br />
          DVD (E:)
          <br />
          无媒体
        </aside>
      </div>
    </div>
  );
  const act = actions(drive);
  return (
    <Frame
      tree={() => showTree(!tree)}
      actions={act}
      view={[[table ? "隐藏卷列表" : "显示卷列表", () => show(!table)]]}
      file={[
        [
          "导出列表...",
          () =>
            exportText(
              "卷.txt",
              drives.map((n) => fields(n).join("\t")).join("\r\n"),
            ),
        ],
      ]}
      toolbar={[
        ["刷新", () => pick(drive.id), "refresh"],
        act[5],
        act[6],
        act[0],
        ["浏览", () => openVfsNode(drive), "find"],
        ["重新扫描磁盘", () => pick("drive_c"), "scan"],
      ]}
    >
      {tree && (
        <div className="mc-tree" style={{ flex: "0 0 130px", marginRight: 4 }}>
          <Icon id="disk" />
          磁盘管理
        </div>
      )}
      <div className="mc-col mc-vol">
        {table ? (
          <Split vertical size={173} min={77}>
            {list}
            {chart}
          </Split>
        ) : (
          chart
        )}
        <div style={{ padding: "2px 6px", height: 22 }}>
          <i /> 未分配　
          <i style={{ background: "#000080" }} /> 主分区
        </div>
      </div>
      {dialog && (
        <Dialog
          title={
            dialog === "新建简单卷"
              ? "新建简单卷向导"
              : dialog + " " + volume(drive)
          }
          icon="disk"
          close={() => set(undefined)}
          ok={apply}
          submit={
            dialog === "压缩卷"
              ? "压缩"
              : dialog === "新建简单卷"
                ? "完成"
                : "确定"
          }
        >
          {dialog === "删除卷" ? (
            <p>要删除这个空卷并释放未分配空间吗？</p>
          ) : (
            <>
              <p>{dialog === "新建简单卷" ? "磁盘 0　未分配" : drive.name}</p>
              <p>
                可用空间　
                {gb(
                  ["新建简单卷", "扩展卷"].includes(dialog)
                    ? drive.gapMb || 0
                    : free(drive),
                )}
              </p>
            </>
          )}
          {["压缩卷", "扩展卷", "新建简单卷"].includes(dialog) && (
            <label>
              {dialog === "压缩卷" ? "输入压缩空间量" : "卷大小"}(MB)
              <input
                data-no-ime
                type="number"
                min={1}
                value={amount}
                onChange={(e) => size(+e.target.value)}
              />
            </label>
          )}
          {["更改驱动器号和路径", "新建简单卷"].includes(dialog) && (
            <label>
              分配以下驱动器号
              <select value={letter} onChange={(e) => assign(e.target.value)}>
                {lettersFree.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
          )}
          {["属性", "新建简单卷"].includes(dialog) && (
            <>
              <label>
                卷标
                <input
                  data-no-ime
                  maxLength={32}
                  value={label}
                  onChange={(e) => rename(e.target.value)}
                />
              </label>
              <p>文件系统　NTFS</p>
            </>
          )}
          {error && (
            <p role="alert" style={{ color: "darkred" }}>
              {error}
            </p>
          )}
        </Dialog>
      )}
    </Frame>
  );
}
