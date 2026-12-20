import React, { useState } from "react";
import { Devices } from "./Devices";
import { RegistryEditor } from "./Registry";
import { EventViewer } from "./Events";
import { Volumes } from "./Volumes";
import { Services } from "./Services";
import { Node, ConsoleTree } from "./ui";
import { adminApps, type ConsoleID } from "./model";
import type { WinWindow } from "../types";
import "./console.css";
const modules = {
  devmgmt: Devices,
  regedit: RegistryEditor,
  services: Services,
  diskmgmt: Volumes,
  eventvwr: EventViewer,
};
export function Admin({ app }: { app: ConsoleID; win: WinWindow }) {
  const [current, set] = useState<keyof typeof modules>("devmgmt");
  const View = modules[app === "compmgmt" ? current : app];
  if (app !== "compmgmt") return <View />;
  const navigation = (
    <div className="mc-tree mc-comp">
      <Node
        id="computer"
        name="计算机管理(本地)"
        select={() => set("devmgmt")}
      />
      {(
        [
          ["系统工具", "device", ["eventvwr", "devmgmt", "regedit"]],
          ["存储", "drive", ["diskmgmt"]],
          ["服务和应用程序", "servicesnode", ["services"]],
        ] as const
      ).map(([name, id, keys]) => (
        <React.Fragment key={name}>
          <Node name={name} id={id} depth={1} select={() => set(keys[0])} />
          {keys.map((k) => (
            <Node
              key={k}
              name={adminApps.find((a) => a.id === k)!.name}
              id={
                (
                  {
                    devmgmt: "dev",
                    regedit: "regedit",
                    services: "services",
                    diskmgmt: "disk",
                    eventvwr: "event",
                  } as const
                )[k]
              }
              depth={2}
              select={() => set(k)}
              active={current === k}
            />
          ))}
        </React.Fragment>
      ))}
    </div>
  );
  return (
    <ConsoleTree.Provider value={navigation}>
      <View key={current} />
    </ConsoleTree.Provider>
  );
}
