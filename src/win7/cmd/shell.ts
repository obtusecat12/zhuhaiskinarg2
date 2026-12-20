import {commands} from '../admin/model'
import type { AppId, WinWindow } from "../types";
import type { useOS } from "../OSContext";
import { Disk, isDir, promptPath, stamp, glob, descendants } from "./files";
import { exeName, SYSTEM_PROCESSES, criticalProcess } from "../processes";

type OS = ReturnType<typeof useOS>;
export const programs: Record<string, AppId> = {
  ...commands,
  cmd: "cmd",
  explorer: "explorer",
  calc: "calc",
  notepad: "notepad",
  mspaint: "paint",
  paint: "paint",
  taskmgr: "taskmgr",
  winver: "winver",
  control: "controlpanel",
  chrome: "chrome",
  iexplore: "ie",
  wmplayer: "wmp",
  wlmail: "mail",
  wordpad: "wordpad",
  write: "wordpad",
  snippingtool: "snipping",
  sol: "solitaire",
  solitaire: "solitaire",
  soundrecorder: "soundrecorder",
  winmine: "minesweeper",
  winrar: "winrar",
  "360safe": "guard",
  wps: "wps",
  et: "wps",
  wpp: "wps",
  magnify: "display",
  timedate: "datetime",
};
const aliases: Record<string, string> = {
  chdir: "cd",
  mkdir: "md",
  rmdir: "rd",
  erase: "del",
  rename: "ren",
  more: "type",
  logoff: "lock",
  crash: "bsod",
};
const hints: Record<string, string> = {
  dir: "DIR [路径或通配符] [/b] [/s] [/w] [/ad] [/a-d] [/o:n]",
  cd: "CD [/d] 路径　例如 cd %USERPROFILE%\\Desktop",
  md: "MD 目录名　支持多级目录",
  rd: "RD [/s] 目录名　移到回收站",
  del: "DEL 文件或通配符　移到回收站",
  copy: "COPY 源文件 目标",
  xcopy: "XCOPY 源目录 目标目录 /e",
  ren: "REN 路径 新名称",
  move: "MOVE 源 目标",
  type: "TYPE 文本文件",
  fc: "FC [/c] 文件1 文件2　逐行比较文本",
  tree: "TREE [目录] [/f]",
  echo: "ECHO 内容 > 文件　用 >> 追加",
  find: 'FIND [/i] "文字" 文件',
  findstr: "FINDSTR [/i] 文字 文件　支持管道输入",
  start: 'START 程序、文件或目录　例如 start "" "图片"',
  tasklist: 'TASKLIST [/fi "imagename eq notepad.exe"]',
  taskkill: "TASKKILL /pid 数字 或 /im 映像名　仅限虚拟进程",
  shutdown: "SHUTDOWN /s 或 /r [/t 秒]，/a 取消，/l 锁定",
  bsod: "BSOD　虚拟桌面蓝屏演示。Enter 模拟重启，Esc 直接恢复。",
  set: "SET 名称=值　ECHO %名称%",
  color: "COLOR 0A　背景和前景使用十六进制色号",
  wallpaper: "WALLPAPER 图片路径　更换虚拟桌面背景",
  wifi: "WIFI ON 或 OFF",
  volume: "VOLUME 0-100 或 MUTE",
};
const help = [
  "有关命令的详细信息，请键入 HELP 命令名。仅操作当前网页桌面。",
  "目录  CD  CHDIR  DIR  TREE  MD  MKDIR  RD  RMDIR  PUSHD  POPD  C:  D:",
  "文件  COPY  XCOPY  MOVE  REN  DEL  TYPE  MORE  FIND  FINDSTR  SORT  FC  WHERE",
  "控制  ECHO  SET  PATH  TITLE  COLOR  CLS  DOSKEY /HISTORY  EXIT",
  "系统  VER  WINVER  WHOAMI  HOSTNAME  SYSTEMINFO  DATE  TIME  VOL  CHCP",
  "应用  START  TASKLIST  TASKKILL  EXPLORER  NOTEPAD  CALC  CONTROL  TASKMGR",
  "管理  DEVMGMT.MSC  REGEDIT  EVENTVWR.MSC  DISKMGMT.MSC  SERVICES.MSC  COMPMGMT.MSC",
  "网络  IPCONFIG  PING  NETSTAT  GETMAC  WIFI  （虚拟网络）",
  "桌面  WALLPAPER  VOLUME  LOCK  SHUTDOWN  BSOD",
  "操作符   >  >>  |  &  &&  ||     ↑↓ 历史记录，Tab 补全，Ctrl+C 取消。",
  "例  cd Desktop && echo 备忘 > 临时.txt && start 临时.txt",
].join("\n");
const version = "Microsoft Windows [版本 6.1.7601]";
export const banner = [
  version,
  "版权所有 (c) 2009 Microsoft Corporation。保留所有权利。",
  "",
];
const syntax = "命令语法不正确。";
const required = (s?: string) => {
  if (!s) throw Error(syntax);
  return s;
};
const plain = (s: string) => s.replace(/^"(.*)"$/, "$1");
const tokens = (s: string) =>
  (s.match(/(?:[^\s"]+|"[^"]*")+/g) || []).map(plain);
const lower = (s: string) => s.toLowerCase();
const keyOf = (cmd: string) =>
  Object.hasOwn(aliases, cmd) ? aliases[cmd] : cmd;
// Separate operators only outside quotes. Never pass input to a host shell.
function parts(raw: string) {
  let quoted = false,
    start = 0;
  const result: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === '"') quoted = !quoted;
    if (!quoted && "&|>".includes(raw[i])) {
      result.push(raw.slice(start, i).trim());
      const op = raw[i];
      if (raw[i + 1] === op) {
        result.push(op + op);
        i++;
      } else result.push(op);
      start = i + 1;
    }
  }
  if (quoted) throw Error("引号不成对。");
  result.push(raw.slice(start).trim());
  if (result.some((x) => !x) || result.length > 63) throw Error(syntax);
  return result;
}

export class Shell {
  cwd = "user_home";
  stack: string[] = [];
  history: string[] = [];
  color = "07";
  clear = false;
  error = 0;
  private status = 0;
  env = new Map(
    Object.entries({
      USERNAME: "Administrator",
      COMPUTERNAME: "WIN7-PC",
      USERPROFILE: "C:\\Users\\Administrator",
      SYSTEMROOT: "C:\\Windows",
      WINDIR: "C:\\Windows",
      TEMP: "C:\\Users\\Administrator\\AppData\\Local\\Temp",
      PATH: "C:\\Windows\\system32;C:\\Windows",
      OS: "Windows_NT",
      SYSTEMDRIVE: "C:",
    }),
  );
  expand(line: string, disk: Disk) {
    return line.replace(/%([^%]+)%/g, (full, name) => {
      const k = name.toUpperCase();
      if (k === "CD") return promptPath(disk.nodes, disk.cwd);
      if (k === "ERRORLEVEL") return String(this.error);
      return this.env.get(k) ?? full;
    });
  }
  run(raw: string, os: OS, win: WinWindow) {
    this.clear = false;
    if (!raw.trim()) return "";
    this.history = [...this.history.slice(-99), raw];
    const disk = new Disk(os.vfs, this.cwd);
    if (
      !disk.byId(disk.cwd) ||
      descendants(disk.nodes, "root_recycle").has(disk.cwd)
    )
      disk.cwd = "user_home";
    let result: string[] = [];
    try {
      const seq = parts(raw);
      for (let i = 0; i < seq.length;) {
        const sep = seq[i - 1];
        let end = i + 1;
        while (end < seq.length && [">", ">>", "|"].includes(seq[end]))
          end += 2;
        if (!((sep === "&&" && this.error) || (sep === "||" && !this.error))) {
          const before = disk.nodes,
            old = disk.cwd;
          try {
            this.status = 0;
            let output = this.execute(this.expand(seq[i], disk), disk, os, win);
            for (let j = i + 1; j < end; j += 2) {
              const arg = this.expand(seq[j + 1], disk);
              if (seq[j] === "|") {
                if (!/^(find(str)?|sort|more)\b/i.test(arg))
                  throw Error("管道仅支持 FIND、FINDSTR、SORT 或 MORE。");
                output = this.execute(arg, disk, os, win, output);
              } else {
                disk.write(plain(arg), output + "\r\n", seq[j] === ">>");
                output = "";
              }
            }
            if (this.clear && /^cls$/i.test(seq[i])) result = [];
            if (output) result.push(output);
            this.error = this.status;
          } catch (e) {
            disk.nodes = before;
            disk.cwd = old;
            result.push((e as Error).message);
            this.error = 1;
          }
        }
        i = end + 1;
      }
    } catch (e) {
      result.push((e as Error).message);
      this.error = 1;
    }
    if (disk.nodes !== os.vfs) os.commitFiles(disk.nodes);
    this.cwd = disk.cwd;
    return result.join("\n");
  }
  execute(
    line: string,
    d: Disk,
    os: OS,
    win: WinWindow,
    pipe?: string,
  ): string {
    const [first, ...args] = tokens(
      line.replace(/^(cd|chdir)(?=[.\\/])/i, "$1 "),
    );
    const cmd = keyOf(lower(required(first)).replace(/\.exe$/, ""));
    const flags = args.map(lower);
    const has = (f: string) => flags.includes("/" + f);
    const val = (f: string) => args[flags.indexOf("/" + f) + 1];
    const names = args.filter((s) => !s.startsWith("/"));
    const text = line.slice(first.length).trim();
    const target = names.join(" ");
    const here = () => promptPath(d.nodes, d.cwd);
    const go = (path: string) => {
      const n = d.path(path);
      if (!isDir(n)) throw Error("目录名称无效。");
      d.cwd = n.id;
    };
    const read = (s: string) => {
      if (lower(s) === "nul") return "";
      const n = d.path(s);
      if (n.type !== "text") throw Error("无法显示非文本文件。");
      return n.content || "";
    };
    if (has("?") || cmd === "help")
      return hints[cmd === "help" ? keyOf(lower(args[0] || "")) : cmd] || help;
    if (/^[a-z]:$/.test(cmd)) {
      go(cmd);
      return "";
    }
    switch (cmd) {
      case "cls":
        this.clear = true;
        break;
      case "ver":
        return version;
      case "echo.":
        return " ";
      case "echo":
        return text || "ECHO 处于打开状态。";
      case "title":
        os.setWindowTitle(win.id, text || "命令提示符");
        break;
      case "color": {
        const code = (args[0] || "07").padStart(2, "0");
        if (!/^[a-f\d]{2}$/i.test(code) || lower(code[0]) === lower(code[1]))
          throw Error(hints.color);
        this.color = code;
        break;
      }
      case "doskey":
        return this.history.join("\n");
      case "set":
      case "path": {
        const input =
          cmd === "path" ? (text ? "PATH=" + text : "PATH") : plain(text);
        const eq = input.indexOf("=");
        if (eq < 0)
          return [...this.env]
            .filter(([k]) => k.startsWith(input.toUpperCase()))
            .map(([k, v]) => k + "=" + v)
            .join("\n");
        const k = required(input.slice(0, eq)).toUpperCase(),
          v = input.slice(eq + 1);
        if (v.length > 8192) throw Error("环境变量太长。");
        if (v) this.env.set(k, v);
        else this.env.delete(k);
        break;
      }
      case "cd":
        if (!target) return here();
        go(target);
        break;
      case "pushd": {
        const old = d.cwd;
        go(required(target));
        this.stack.push(old);
        break;
      }
      case "popd": {
        const last = this.stack.pop();
        if (!last || !d.byId(last)) throw Error("目录堆栈为空。");
        d.cwd = last;
        break;
      }
      case "dir": {
        let entries = d.list(target, has("s"));
        if (has("ad") || has("a:d")) entries = entries.filter(isDir);
        if (has("a-d") || has("a:-d"))
          entries = entries.filter((n) => !isDir(n));
        if (has("o:n") || has("on"))
          entries.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
        const name = (n: (typeof entries)[number]) =>
          has("s") ? promptPath(d.nodes, n.id) : n.name;
        if (has("b")) return entries.map(name).join("\n");
        if (has("w")) {
          const out: string[] = [];
          for (let i = 0; i < entries.length; i += 3)
            out.push(
              entries
                .slice(i, i + 3)
                .map((n) =>
                  (isDir(n) ? "[" + name(n) + "]" : name(n)).padEnd(22),
                )
                .join("  "),
            );
          return out.join("\n");
        }
        const files = entries.filter((n) => !isDir(n)),
          total = files.reduce((sum, n) => sum + n.sizeBytes, 0);
        const root = /[*?]/.test(target)
          ? d.split(target).parent
          : d.path(target);
        return [
          " " + promptPath(d.nodes, root.id) + " 的目录",
          "",
          ...entries.map(
            (n) =>
              n.modifiedAt +
              "   " +
              (isDir(n) ? "  <DIR>     " : String(n.sizeBytes).padStart(12)) +
              " " +
              name(n),
          ),
          "        " +
            files.length +
            " 个文件   " +
            total.toLocaleString("en-US") +
            " 字节",
          "        " + (entries.length - files.length) + " 个目录",
        ].join("\n");
      }
      case "tree": {
        const top = d.path(target),
          out = [promptPath(d.nodes, top.id)],
          seen = new Set<string>();
        function walk(id: string, prefix: string) {
          if (seen.has(id) || prefix.length > 128) return;
          seen.add(id);
          const children = d.children(id).filter((n) => isDir(n) || has("f"));
          children.forEach((n, i) => {
            const last = i === children.length - 1;
            out.push(prefix + (last ? "└─" : "├─") + n.name);
            if (isDir(n)) walk(n.id, prefix + (last ? "  " : "│ "));
          });
        }
        walk(top.id, "");
        return out.join("\n");
      }
      case "md":
        required(names[0]);
        for (const s of names) {
          const count = d.nodes.length;
          d.path(s, true);
          if (d.nodes.length === count) throw Error("子目录或文件已经存在。");
        }
        break;
      case "type":
        return pipe ?? (required(names[0]), names.map(read).join("\n"));
      case "find":
      case "findstr": {
        const q = required(names[0]),
          data = pipe ?? read(required(names[1]));
        const cmp = (s: string) => (has("i") ? lower(s) : s);
        const lines = data
          .split(/\r?\n/)
          .filter((s) => cmp(s).includes(cmp(q)) !== has("v"));
        this.status = lines.length ? 0 : 1;
        return has("c") ? String(lines.length) : lines.join("\n");
      }
      case "fc": {
        if (names.length !== 2) throw Error(hints.fc);
        const [a, b] = names.map((s) => read(s).split(/\r?\n/));
        const cmp = (s: string | undefined) =>
          has("c") ? s?.toLowerCase() : s;
        const diff: string[] = [];
        for (let i = 0; i < Math.max(a.length, b.length); i++) {
          if (cmp(a[i]) !== cmp(b[i]))
            diff.push(
              "第 " +
                (i + 1) +
                " 行\n< " +
                (a[i] ?? "") +
                "\n> " +
                (b[i] ?? ""),
            );
          if (diff.length === 100) {
            diff.push("仅显示前 100 处差异。");
            break;
          }
        }
        this.status = diff.length ? 1 : 0;
        return diff.length ? diff.join("\n") : "FC: 找不到差异";
      }
      case "sort":
        return (pipe ?? read(required(target)))
          .split(/\r?\n/)
          .sort()
          .join("\n");
      case "ren":
      case "move":
      case "copy":
      case "xcopy": {
        if (names.length !== 2) throw Error(syntax);
        const [src, dest] = names;
        const matches = /[*?]/.test(src)
          ? d.list(src).filter((n) => !isDir(n))
          : [d.path(src)];
        if (!matches.length) throw Error("找不到文件。");
        for (const n of matches) d.transfer(n, dest, cmd);
        return cmd === "ren"
          ? ""
          : "已" +
              (cmd === "move" ? "移动" : "复制") +
              " " +
              matches.length +
              " 项。";
      }
      case "rd":
      case "del": {
        required(names[0]);
        for (const path of names) {
          const matches =
            cmd === "rd"
              ? [d.path(path)]
              : d.list(path, has("s")).filter((n) => !isDir(n));
          if (!matches.length) throw Error("找不到文件。");
          for (const n of matches) {
            if (cmd === "rd" && !isDir(n)) throw Error("目录名称无效。");
            d.remove(n, has("s"));
          }
        }
        break;
      }
      case "where": {
        const pattern = required(target);
        const match = glob(pattern),
          removed = descendants(d.nodes, "root_recycle");
        const files = d.nodes
          .filter((n) => !removed.has(n.id) && match.test(n.name))
          .map((n) => promptPath(d.nodes, n.id));
        const key = lower(pattern).replace(/\.exe$/, "");
        if (Object.hasOwn(programs, key))
          files.push("C:\\Windows\\System32\\" + key + ".exe");
        if (!files.length) this.status = 1;
        return files.join("\n") || "未找到文件。";
      }
      case "date":
        return stamp().slice(0, 10);
      case "time":
        return (
          stamp().slice(11) +
          ":" +
          String(new Date().getSeconds()).padStart(2, "0")
        );
      case "whoami":
        return "win7-pc\\administrator";
      case "hostname":
        return "WIN7-PC";
      case "systeminfo":
        return "主机名: WIN7-PC\nOS 名称: Microsoft Windows 7 旗舰版\nOS 版本: 6.1.7601 Service Pack 1 Build 7601\n系统型号: ThinkPad E450\n物理内存总量: 8,192 MB\n时区: (UTC+08:00) 北京，重庆，香港特别行政区，乌鲁木齐";
      case "vol":
        return d.path(target || "\\").name;
      case "chcp":
        return "活动代码页: 936";
      case "tasklist":
      case "taskkill":
        return this.process(cmd, os, args);
      case "ipconfig":
        return (
          "Windows IP 配置\n\n无线局域网适配器 无线网络连接:\n" +
          (os.settings.wifiConnected
            ? "   IPv4 地址 . . . . . . . . : 192.168.0.108\n   子网掩码 . . . . . . . . : 255.255.255.0\n   默认网关 . . . . . . . . : 192.168.0.1"
            : "   媒体状态 . . . . . . . . : 媒体已断开")
        );
      case "getmac":
        return "物理地址             传输名称\n02-16-00-07-00-01    无线网络连接";
      case "netstat":
        return (
          "活动连接\n  协议    本地地址                外部地址               状态\n" +
          (os.settings.wifiConnected
            ? "  TCP     192.168.0.108:49512     192.168.0.1:80          ESTABLISHED"
            : "")
        );
      case "ping": {
        const host = required(
            args.filter(
              (s, i) => lower(s) !== "-n" && flags[i - 1] !== "-n",
            )[0],
          ),
          count = flags.includes("-n")
            ? Number(args[flags.indexOf("-n") + 1])
            : 4;
        if (!Number.isInteger(count) || count < 1 || count > 32)
          throw Error("请求次数应在 1 到 32 之间。");
        const ok =
          os.settings.wifiConnected || /^(localhost|127\.0\.0\.1)$/i.test(host);
        return [
          "正在 Ping " + host + " 具有 32 字节的数据:",
          ...Array.from({ length: count }, (_, i) =>
            ok
              ? "来自 " +
                host +
                " 的回复: 字节=32 时间=" +
                (16 + (i % 4)) +
                "ms TTL=54"
              : "请求超时。",
          ),
          "已发送 = " +
            count +
            "，已接收 = " +
            (ok ? count : 0) +
            "，丢失 = " +
            (ok ? 0 : count),
        ].join("\n");
      }
      case "wifi":
        if (!/^(on|off)$/i.test(target)) throw Error(hints.wifi);
        os.updateSettings({ wifiConnected: lower(target) === "on" });
        return "WIFI " + target;
      case "volume":
        if (lower(target) === "mute") os.updateSettings({ muted: true });
        else if (/^\d{1,3}$/.test(target) && +target <= 100)
          os.updateSettings({ volume: +target, muted: false });
        else throw Error(hints.volume);
        break;
      case "wallpaper": {
        const n = d.path(required(target));
        if (n.type !== "image" || !n.mediaUrl) throw Error("请选择图像文件。");
        os.updateSettings({ wallpaperId: n.mediaUrl });
        break;
      }
      case "bsod":
        os.setPowerMode("bsod");
        break;
      case "lock":
        os.setPowerMode("locked");
        break;
      case "shutdown": {
        if (has("a")) {
          os.schedulePower("cancel", 0);
          return "已取消计划的关机。";
        }
        if (has("l")) {
          os.setPowerMode("locked");
          break;
        }
        const sec = has("t") ? Number(val("t")) : 30;
        if (
          has("r") === has("s") ||
          !Number.isInteger(sec) ||
          sec < 0 ||
          sec > 86400
        )
          throw Error(hints.shutdown);
        os.schedulePower(has("r") ? "restarting" : "shutdown", sec);
        return (
          "虚拟计算机将在 " +
          sec +
          " 秒后" +
          (has("r") ? "重新启动" : "关机") +
          "。"
        );
      }
      case "exit":
        os.closeWindow(win.id);
        break;
      default: {
        const launch =
          cmd === "start" ? args.filter(Boolean) : [first, ...args];
        const key = lower(launch[0] || "cmd").replace(/\.exe$/, "");
        const app = Object.hasOwn(programs, key) ? programs[key] : null;
        const path = launch.slice(1).join(" ");
        if (app === "explorer" || (app === "notepad" && path)) {
          const node = d.path(path || ".");
          if (app === "notepad" && node.type !== "text")
            throw Error("请选择文本文件。");
          os.openVfsNode(node);
        } else if (app === "wps")
          os.openApp("wps", { mode: ["wps", "et", "wpp"].indexOf(key) });
        else if (app) os.openApp(app);
        else if (cmd === "start" || cmd.includes("."))
          os.openVfsNode(d.path(launch.join(" ")));
        else
          throw Error(
            "'" +
              first +
              "' 不是内部或外部命令，也不是可运行的程序或批处理文件。",
          );
      }
    }
    return "";
  }
  process(cmd: string, os: OS, args: string[]) {
    const opt = (f: string) => {
      const i = args.map(lower).indexOf("/" + f);
      return i < 0 ? undefined : args[i + 1];
    };
    const rows = [
      ...SYSTEM_PROCESSES.filter((p) => p.pid !== 2680),
      ...os.windows.map((w) => ({
        pid: w.pid,
        name: exeName(w),
        memKb: 24600,
      })),
      ...(os.isQQLoggedIn
        ? [{ pid: 2940, name: "QQ.exe", memKb: 104280 }]
        : []),
    ];
    if (cmd === "tasklist") {
      const filter = opt("fi")?.match(/^(imagename|pid) eq (.+)$/i);
      return [
        "映像名称                     PID      内存使用",
        "========================= ======== ============",
        ...rows
          .filter(
            (p) =>
              !filter ||
              lower(filter[2]) ===
                (lower(filter[1]) === "pid" ? String(p.pid) : lower(p.name)),
          )
          .map(
            (p) =>
              p.name.padEnd(25) +
              String(p.pid).padStart(8) +
              String(p.memKb).padStart(11) +
              " K",
          ),
      ].join("\n");
    }
    const pid = opt("pid"),
      name = opt("im");
    if (!pid && !name) throw Error(hints.taskkill);
    const matches = rows.filter((p) =>
      pid ? String(p.pid) === pid : lower(p.name) === lower(name!),
    );
    if (!matches.length) throw Error("错误: 没有找到该进程。");
    if (
      matches.some((p) => criticalProcess(p.pid)) &&
      args.map(lower).includes("/f")
    ) {
      os.setPowerMode("bsod");
      return "";
    }
    const targets = os.windows.filter((w) =>
      matches.some((p) => p.pid === w.pid),
    );
    if (!targets.length) throw Error("拒绝访问。");
    targets.forEach((w) => os.closeWindow(w.id));
    return targets
      .map((w) => "成功: 已终止 PID 为 " + w.pid + " 的进程。")
      .join("\n");
  }
}
