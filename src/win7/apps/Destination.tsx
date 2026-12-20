import React from "react";
import { getNodePathString, getNodePath } from "../vfs";
import { useOS } from "../OSContext";
export function Destination({
  id,
  change,
}: {
  id: string;
  change: (id: string) => void;
}) {
  const { vfs } = useOS();
  const folders = vfs.filter(
    (n) =>
      ["folder", "drive"].includes(n.type) &&
      !getNodePath(vfs, n.id).some((p) =>
        ["root_recycle", "drive_e"].includes(p.id),
      ),
  );
  const quick = [
    "folder_desktop",
    "folder_documents",
    "folder_downloads",
    "folder_pictures",
  ];
  return (
    <div style={{ margin: "12px 0", width: "100%" }}>
      目标位置
      <select
        aria-label="目标位置"
        value={id}
        onChange={(e) => change(e.target.value)}
        style={{ display: "block", width: "100%", marginTop: 5 }}
      >
        {folders
          .sort(
            (a, b) =>
              Number(quick.includes(b.id)) - Number(quick.includes(a.id)),
          )
          .map((n) => (
            <option value={n.id} key={n.id}>
              {getNodePathString(vfs, n.id)}
            </option>
          ))}
      </select>
    </div>
  );
}
