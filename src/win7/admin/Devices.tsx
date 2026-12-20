import React, { useState } from "react";
import {
  Frame,
  Dialog,
  Node,
  Icon,
  Split,
  Tabs,
  useMenu,
  useTrail,
  type Action,
} from "./ui";
import { hardware, entry, type Device } from "./model";
import { useOS } from "../OSContext";
import type { Glyph } from "./icons";

const parts = hardware.flatMap(([id, label, names]) =>
  names.map((name, i) => ({ key: id + i, id, label, name, index: i })),
);
type Part = (typeof parts)[number];
function vendor(p: Part) {
  return (
    ["Qualcomm", "Realtek", "NVIDIA", "Intel", "Synaptics"].find((v) =>
      p.name.startsWith(v),
    ) || "Microsoft"
  );
}
export function Devices() {
  const { system, setSystem, record, notify } = useOS();
  const [expanded, set] = useState<string[]>([]),
    [hidden, show] = useState(false),
    [root, setRoot] = useState(true),
    [tree, toggleTree] = useState(false);
  const [dialog, prompt] = useState(""),
    [tab, selectTab] = useState(0),
    [field, fieldAt] = useState(0),
    [byBus, bus] = useState(false);
  const { key, go, history } = useTrail("pc-root");
  const part = parts.find((p) => p.key === key);
  const menu = useMenu(),
    state = system.devices[key] || {};
  const status = state.removed
    ? "目前，这个硬件设备没有连接到计算机。 (代码 45)"
    : state.disabled
      ? "这个设备已被禁用。 (代码 22)"
      : "这个设备运转正常。";
  const toggle = (id: string) =>
    set((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
    );
  function apply(patch: Device, label: string) {
    setSystem((old) => ({
      ...old,
      devices: { ...old.devices, [key]: { ...old.devices[key], ...patch } },
    }));
    record(
      entry(
        "Kernel-PnP",
        patch.removed ? 420 : patch.disabled ? 411 : 410,
        part!.name + " " + label,
        patch.disabled ? "警告" : "信息",
      ),
    );
    prompt("");
  }
  function scan() {
    setSystem((old) => ({
      ...old,
      devices: Object.fromEntries(
        Object.entries<Device>(old.devices).map(([k, d]) => [
          k,
          { ...d, removed: false },
        ]),
      ),
    }));
    record(entry("UserPnp", 20001, "硬件扫描已完成，已重新检测连接的设备。"));
    notify("设备管理器", "硬件扫描完成。");
  }
  const props = () => {
    selectTab(0);
    prompt("属性");
  };
  function actions(k: string): Action[] {
    const item = parts.find((p) => p.key === k),
      dev = system.devices[k] || {};
    const scanItem: Action = ["扫描检测硬件改动(A)", scan, "hardware"];
    return item && !dev.removed
      ? [
          ["更新驱动程序软件(P)...", () => prompt("更新驱动程序"), "hardware"],
          [
            dev.disabled ? "启用(E)" : "禁用(D)",
            () => prompt(dev.disabled ? "启用" : "禁用"),
            dev.disabled ? "check" : "deny",
          ],
          ["卸载(U)", () => prompt("卸载"), "delete", true],
          scanItem,
          ["属性(R)", props, "props"],
        ]
      : [scanItem, ["显示隐藏的设备(W)", () => show(!hidden)]];
  }
  const action = actions(key);
  const devices = (id: Glyph) =>
    parts.filter(
      (p) =>
        p.id === id &&
        (hidden ||
          (!system.devices[p.key]?.removed &&
            p.name !== "Microsoft Virtual WiFi Miniport Adapter")),
    );
  const groups: [Glyph, string, Part[]][] = byBus
    ? [
        [
          "pc",
          "Microsoft ACPI-Compliant System",
          parts.filter(
            (p) => !["usb", "hid", "net", "vga", "sound"].includes(p.id),
          ),
        ],
        [
          "chip",
          "PCI 总线",
          parts.filter((p) => ["net", "vga", "sound"].includes(p.id)),
        ],
        [
          "usb",
          "USB Root Hub",
          parts.filter((p) => ["usb", "hid"].includes(p.id)),
        ],
      ]
    : hardware.map(([id, label]) => [id, label, devices(id)]);
  const list = (
    <div role="tree" className="mc-tree">
      <Node
        name="WIN7-PC"
        id="dev"
        active={key === "pc-root"}
        expanded={root}
        toggle={() => setRoot(!root)}
        select={() => go("pc-root")}
        context={(e) => menu(e, actions("pc-root"))}
      />
      {root &&
        groups.map(
          ([id, label, names]) =>
            names.length > 0 && (
              <React.Fragment key={id}>
                <Node
                  name={label}
                  depth={1}
                  id={id}
                  expanded={expanded.includes(id)}
                  toggle={() => toggle(id)}
                  select={() => go(id)}
                  active={key === id}
                  context={(e) => {
                    go(id);
                    menu(e, actions(id));
                  }}
                />
                {expanded.includes(id) &&
                  names.map((p) => {
                    const d = system.devices[p.key];
                    return !hidden && d?.removed ? null : (
                      <Node
                        key={p.key}
                        name={p.name}
                        dim={!!d?.removed}
                        id={
                          d?.disabled
                            ? "deny"
                            : p.id === "net"
                              ? "adapter"
                              : p.id
                        }
                        depth={2}
                        select={() => go(p.key)}
                        active={key === p.key}
                        context={(e) => {
                          go(p.key);
                          menu(e, actions(p.key));
                        }}
                        open={props}
                      />
                    );
                  })}
              </React.Fragment>
            ),
        )}
    </div>
  );
  return (
    <Frame
      actions={action}
      before={[["属性", part ? props : undefined, "print"]]}
      history={history}
      tree={() => toggleTree(!tree)}
      refresh={scan}
      view={[
        [(!byBus ? "● " : "") + "按类型显示设备(T)", () => bus(false)],
        [(byBus ? "● " : "") + "依连接显示设备(C)", () => bus(true)],
        [(hidden ? "✓ " : "") + "显示隐藏的设备(W)", () => show(!hidden)],
      ]}
      toolbar={[
        ["扫描检测硬件改动", scan, "hardware"],
        ...(part ? action.slice(1, 3) : []),
      ]}
      onKey={(e) => {
        if (e.key === "Enter" && part) props();
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          const items = Array.from<HTMLElement>(
            e.currentTarget.querySelectorAll("[role=tree] .mc-node"),
          );
          const next =
            items[
              items.findIndex((node) => node.classList.contains("sel")) +
                (e.key === "ArrowUp" ? -1 : 1)
            ];
          next?.click();
          next?.scrollIntoView({ block: "nearest" });
        }
        if (e.key === "Delete" && part) prompt("卸载");
        if (
          ["ArrowLeft", "ArrowRight"].includes(e.key) &&
          !part &&
          expanded.includes(key) === (e.key === "ArrowLeft")
        )
          toggle(key);
      }}
    >
      {tree ? (
        <Split size={141}>
          <div className="mc-tree">
            <Node
              id="dev"
              name="设备管理器"
              active
              select={() => setRoot(true)}
            />
          </div>
          {list}
        </Split>
      ) : (
        list
      )}
      {part && dialog === "属性" && (
        <Dialog
          title={part.name + " 属性"}
          icon={part.id}
          close={() => prompt("")}
        >
          <Tabs
            tabs={["常规", "驱动程序", "详细信息", "资源"]}
            index={tab}
            set={selectTab}
          />
          <section>
            <p>
              <Icon id={part.id} />
              {part.name}
            </p>
            {tab === 0 && (
              <>
                <p>设备类型　　 {part.label}</p>
                <p>制造商　　　 {vendor(part)}</p>
                <p>位置　　　　 PCI 总线 {part.index + 1}，设备 0，功能 0</p>
                <fieldset>
                  <legend>设备状态</legend>
                  <textarea readOnly rows={4} value={status} />
                </fieldset>
              </>
            )}
            {tab === 1 && (
              <>
                <p>驱动程序提供商　{vendor(part)}</p>
                <p>
                  驱动程序日期　　{state.updated ? "2016/10/12" : "2014/5/20"}
                </p>
                <p>
                  驱动程序版本　　
                  {state.updated ? "6.1.7601.23572" : "6.1.7601.17514"}
                </p>
                <p>数字签名者　　　Microsoft Windows</p>
                {action.slice(0, 3).map(([label, click]) => (
                  <p key={label}>
                    <button type="button" onClick={click}>
                      {label}
                    </button>
                  </p>
                ))}
                {state.updated && (
                  <button
                    type="button"
                    onClick={() => apply({ updated: false }, "已回退驱动程序")}
                  >
                    回退驱动程序(R)
                  </button>
                )}
              </>
            )}
            {tab === 2 && (
              <>
                <label>
                  属性(P)
                  <select
                    value={field}
                    onChange={(e) => fieldAt(+e.target.value)}
                  >
                    {[
                      "设备描述",
                      "硬件 Id",
                      "制造商",
                      "设备类",
                      "设备状态",
                    ].map((label, i) => (
                      <option key={label} value={i}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                值(V)
                <textarea
                  readOnly
                  rows={6}
                  value={
                    [
                      part.name,
                      "ROOT\\" + part.id.toUpperCase() + "\\000" + part.index,
                      vendor(part),
                      part.label,
                      status,
                    ][field]
                  }
                />
              </>
            )}
            {tab === 3 && (
              <>
                <p>资源设置</p>
                <p>IRQ　　　{16 + part.index}</p>
                <p>冲突设备列表</p>
                <textarea readOnly value="没有冲突。" rows={4} />
              </>
            )}
          </section>
        </Dialog>
      )}
      {part && dialog && dialog !== "属性" && (
        <Dialog
          title={dialog + "设备"}
          icon={part.id}
          close={() => prompt("")}
          ok={() =>
            apply(
              dialog === "卸载"
                ? { removed: true }
                : dialog === "更新驱动程序"
                  ? { updated: true }
                  : { disabled: dialog === "禁用" },
              dialog + "完成",
            )
          }
          submit={dialog === "更新驱动程序" ? "安装" : dialog}
        >
          <p>
            <Icon id={part.id} />
            {part.name}
          </p>
          <p>
            {dialog === "更新驱动程序"
              ? "使用虚拟驱动程序库中的兼容驱动程序 6.1.7601.23572。"
              : dialog === "卸载"
                ? "卸载后可通过扫描检测硬件改动重新发现此设备。"
                : "确定要" + dialog + "这个设备吗？"}
          </p>
        </Dialog>
      )}
    </Frame>
  );
}
