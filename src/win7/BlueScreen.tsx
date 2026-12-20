import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useOS } from "./OSContext";

// Only a display state. Keep application trees mounted so work survives recovery.
export function BlueScreen() {
  const { setPowerMode } = useOS();
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (e.key === "Enter" || e.key === "Escape") {
        e.preventDefault();
        setPowerMode(e.key === "Enter" ? "restarting" : "desktop");
      }
    };
    window.addEventListener("keydown", key, true);
    const timer = setInterval(
      () => setProgress((p) => Math.min(100, p + 2)),
      110,
    );
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", key, true);
    };
  }, [setPowerMode]);
  useEffect(() => {
    if (progress === 100) {
      const t = setTimeout(() => setPowerMode("restarting"), 8000);
      return () => clearTimeout(t);
    }
  }, [progress, setPowerMode]);
  return createPortal(
    <div
      role="alert"
      data-bsod=""
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2147483647,
        background: "#000082",
        color: "#fff",
        overflow: "auto",
        padding: "1.2vh 1.6vw",
        font: 'bold clamp(11px,min(1.65vw,2.35vh),25px)/1.17 "Lucida Console",Consolas,monospace',
        whiteSpace: "pre-wrap",
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {[
        "A problem has been detected and Windows has been shut down to prevent damage",
        "to your computer.",
        "",
        "A process or thread crucial to system operation has unexpectedly exited or been",
        "terminated.",
        "",
        "If this is the first time you've seen this Stop error screen,",
        "restart your computer. If this screen appears again, follow",
        "these steps:",
        "",
        "Check to make sure any new hardware or software is properly installed.",
        "If this is a new installation, ask your hardware or software manufacturer",
        "for any Windows updates you might need.",
        "",
        "If problems continue, disable or remove any newly installed hardware",
        "or software. Disable BIOS memory options such as caching or shadowing.",
        "If you need to use Safe Mode to remove or disable components, restart",
        "your computer, press F8 to select Advanced Startup Options, and then",
        "select Safe Mode.",
        "",
        "Technical information:",
        "",
        "*** STOP: 0x000000F4 (0x0000000000000003,0xFFFFFA8006147B30,",
        "0xFFFFFA8006147E10,0xFFFFF80002F82460)",
        "",
        "Collecting data for crash dump ...",
        "Initializing disk for crash dump ...",
        "Beginning dump of physical memory.",
        progress < 100
          ? "Dumping physical memory to disk: " + progress
          : "Physical memory dump complete.",
      ].join("\n")}
      <div style={{ marginTop: "1.5em", fontSize: ".82em" }}>
        <button onClick={() => setPowerMode("restarting")}>
          [Enter] 模拟重启
        </button>
        {"    "}
        <button onClick={() => setPowerMode("desktop")}>
          [Esc] 返回虚拟桌面
        </button>
      </div>
    </div>,
    document.body,
  );
}
