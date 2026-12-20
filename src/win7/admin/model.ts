import {initialMaintenance,utilities,type ToolID} from '../maintenance'
import type { Glyph } from "./icons";
import type { DesktopSettings } from "../types";
export const consoles = [
  ["devmgmt", "设备管理器", "dev", "devmgmt.msc", 560, 566],
  ["regedit", "注册表编辑器", "regedit", "regedit.exe", 765, 523],
  ["eventvwr", "事件查看器", "event", "eventvwr.msc", 1000, 717],
  ["diskmgmt", "磁盘管理", "disk", "diskmgmt.msc", 720, 515],
  ["services", "服务", "services", "services.msc", 960, 634],
  ["compmgmt", "计算机管理", "computer", "compmgmt.msc", 972, 660],
] as const;
export type ConsoleID = (typeof consoles)[number][0];
export const adminApps = consoles.map(
  ([id, name, icon, command, width, height]) => ({
    id,
    name,
    icon: "/win7/admin/" + icon + ".png",
    command,
    width,
    height,
    appId: id,
  }),
);
export const commands = Object.fromEntries(
  [...adminApps,...utilities].flatMap((a) => [
    [a.command, a.id],
    [a.id, a.id],
  ]),
) as Record<string, ConsoleID|ToolID>;

export type Mode = "自动" | "自动(延迟启动)" | "手动" | "禁用";
export type Service = {
  name: string;
  desc: string;
  mode: Mode;
  pid: number;
  group: string;
  description: string;
  status: "正在运行" | "已停止" | "已暂停";
};
function svc(
  name: string,
  desc: string,
  description: string,
  pid = 948,
  mode: Mode = "自动",
  group = "LocalServiceNetworkRestricted",
  running = true,
): Service {
  return {
    name,
    desc,
    mode,
    pid,
    group,
    description,
    status: running ? "正在运行" : "已停止",
  };
}
const services = [
  svc(
    "AeLookupSvc",
    "Application Experience",
    "处理应用程序启动时的应用程序兼容性缓存请求。",
    1120,
    "手动",
    "netsvcs",
  ),
  svc(
    "AppIDSvc",
    "Application Identity",
    "确定并验证应用程序的标识。",
    1120,
    "手动",
    "netsvcs",
    false,
  ),
  svc(
    "Appinfo",
    "Application Information",
    "使用辅助管理权限运行交互式应用程序。",
    1120,
    "手动",
    "netsvcs",
  ),
  svc(
    "AudioEndpointBuilder",
    "Windows Audio Endpoint Builder",
    "管理 Windows 音频服务的音频终结点。",
    948,
  ),
  svc(
    "AudioSrv",
    "Windows Audio",
    "管理基于 Windows 的程序的音频。如果此服务被停止，音频设备和效果将不能正常工作。",
  ),
  svc(
    "BFE",
    "Base Filtering Engine",
    "管理防火墙和 Internet 协议安全策略。",
    832,
    "自动",
    "LocalService",
  ),
  svc(
    "BITS",
    "Background Intelligent Transfer Service",
    "在后台使用空闲的网络带宽传输文件。",
    1120,
    "自动(延迟启动)",
    "netsvcs",
  ),
  svc(
    "bthserv",
    "Bluetooth Support Service",
    "支持远程蓝牙设备的发现和关联。",
    832,
    "手动",
    "LocalService",
    false,
  ),
  svc(
    "Browser",
    "Computer Browser",
    "维护网络上计算机的更新列表。",
    1120,
    "手动",
    "netsvcs",
    false,
  ),
  svc(
    "CryptSvc",
    "Cryptographic Services",
    "提供系统目录和证书管理服务。",
    832,
    "自动",
    "NetworkService",
  ),
  svc(
    "DcomLaunch",
    "DCOM Server Process Launcher",
    "启动 COM 和 DCOM 服务器。",
    744,
    "自动",
    "DcomLaunch",
  ),
  svc("Dhcp", "DHCP Client", "为此计算机注册并更新 IP 地址和 DNS 记录。"),
  svc(
    "Dnscache",
    "DNS Client",
    "缓存域名系统名称并注册该计算机的完整名称。",
    832,
    "自动",
    "NetworkService",
  ),
  svc(
    "EFS",
    "Encrypting File System (EFS)",
    "提供用于存储加密文件的文件加密技术。",
    596,
    "手动",
    "LocalSystem",
    false,
  ),
  svc(
    "EventLog",
    "Windows Event Log",
    "管理事件和事件日志。支持记录、查询和订阅事件。",
  ),
  svc("EventSystem", "COM+ Event System", "支持系统事件通知服务。", 832),
  svc(
    "FontCache",
    "Windows Font Cache",
    "通过缓存常用字体数据优化应用程序性能。",
  ),
  svc(
    "LanmanServer",
    "Server",
    "支持此计算机通过网络的文件、打印和命名管道共享。",
    1120,
    "自动",
    "netsvcs",
  ),
  svc(
    "LanmanWorkstation",
    "Workstation",
    "创建并维护客户端网络连接。",
    832,
    "自动",
    "NetworkService",
  ),
  svc(
    "MpsSvc",
    "Windows Firewall",
    "帮助保护计算机，防止未经授权的用户通过网络访问。",
    832,
  ),
  svc(
    "msiserver",
    "Windows Installer",
    "添加、修改和删除由 Windows Installer 程序包提供的应用程序。",
    1120,
    "手动",
    "netsvcs",
    false,
  ),
  svc(
    "NlaSvc",
    "Network Location Awareness",
    "收集并存储网络的配置信息。",
    832,
    "自动",
    "NetworkService",
  ),
  svc(
    "PlugPlay",
    "Plug and Play",
    "使计算机能够识别并适应硬件更改。",
    744,
    "自动",
    "DcomLaunch",
  ),
  svc("Power", "Power", "管理电源策略和电源策略通知。", 744),
  svc(
    "ProfSvc",
    "User Profile Service",
    "负责加载和卸载用户配置文件。",
    1120,
    "自动",
    "netsvcs",
  ),
  svc(
    "RasMan",
    "Remote Access Connection Manager",
    "管理拨号和虚拟专用网络连接。",
    1120,
    "手动",
    "netsvcs",
    false,
  ),
  svc(
    "TermService",
    "Remote Desktop Services",
    "允许用户以交互方式连接到远程计算机。",
    832,
    "手动",
    "NetworkService",
  ),
  svc(
    "RpcSs",
    "Remote Procedure Call (RPC)",
    "为分布式应用程序提供端点映射和对象激活。",
    832,
    "自动",
    "NetworkService",
  ),
  svc(
    "RemoteRegistry",
    "Remote Registry",
    "使远程用户能修改此计算机上的注册表设置。",
    832,
    "禁用",
    "LocalService",
    false,
  ),
  svc(
    "RpcEptMapper",
    "RPC Endpoint Mapper",
    "将 RPC 接口标识符解析为传输端点。",
    832,
  ),
  svc(
    "seclogon",
    "Secondary Logon",
    "允许使用备用凭据启动进程。",
    1120,
    "手动",
    "netsvcs",
    false,
  ),
  svc(
    "wscsvc",
    "Security Center",
    "监视计算机上的安全设置。",
    948,
    "自动(延迟启动)",
  ),
  svc(
    "Spooler",
    "Print Spooler",
    "将文件加载到内存以便稍后打印。如果关闭此服务，将无法查看打印机。",
    1288,
    "自动",
    "LocalSystem",
  ),
  svc(
    "ShellHWDetection",
    "Shell Hardware Detection",
    "为自动播放硬件事件提供通知。",
    1120,
    "自动",
    "netsvcs",
  ),
  svc(
    "SCardSvr",
    "Smart Card",
    "管理对此计算机读取的智能卡的访问。",
    832,
    "手动",
    "LocalService",
    false,
  ),
  svc(
    "Schedule",
    "Task Scheduler",
    "允许用户配置和计划自动任务。",
    1120,
    "自动",
    "netsvcs",
  ),
  svc(
    "Themes",
    "Themes",
    "为用户提供使用主题的管理。",
    1120,
    "自动",
    "netsvcs",
  ),
  svc(
    "UxSms",
    "Desktop Window Manager Session Manager",
    "提供桌面窗口管理器启动和维护服务。",
  ),
  svc(
    "WinDefend",
    "Windows Defender",
    "帮助保护用户免受间谍软件和其他可能不需要的软件的危害。",
    1120,
    "手动",
    "secsvcs",
    false,
  ),
  svc(
    "Winmgmt",
    "Windows Management Instrumentation",
    "提供公共接口和对象模型，以访问操作系统、设备和应用程序的管理信息。",
    1120,
    "自动",
    "netsvcs",
  ),
  svc(
    "W32Time",
    "Windows Time",
    "维护网络上所有客户端和服务器的日期和时间同步。",
    832,
    "手动",
    "LocalService",
    false,
  ),
  svc(
    "WerSvc",
    "Windows Error Reporting Service",
    "允许报告程序停止工作或没有响应时发生的错误。",
    1120,
    "手动",
    "netsvcs",
    false,
  ),
  svc(
    "WbioSrvc",
    "Windows Biometric Service",
    "提供对生物识别数据的处理。",
    1120,
    "手动",
    "netsvcs",
    false,
  ),
  svc(
    "WMPNetworkSvc",
    "Windows Media Player Network Sharing Service",
    "与其他网络播放器和媒体设备共享媒体库。",
    832,
    "手动",
    "NetworkService",
    false,
  ),
  svc(
    "WdiServiceHost",
    "Diagnostic Service Host",
    "承载诊断策略服务需要运行的诊断。",
    832,
    "手动",
    "LocalService",
  ),
  svc(
    "TrkWks",
    "Distributed Link Tracking Client",
    "维护计算机内或网络域中计算机之间的 NTFS 文件链接。",
    1120,
    "自动",
    "netsvcs",
  ),
  svc(
    "SENS",
    "System Event Notification Service",
    "监视系统事件并通知订户。",
    1120,
    "自动",
    "netsvcs",
  ),
  svc("SysMain", "Superfetch", "维护和提高系统性能。", 1120, "自动", "netsvcs"),
  svc(
    "stisvc",
    "Windows Image Acquisition (WIA)",
    "为扫描仪和照相机提供图像采集服务。",
    1120,
    "手动",
    "netsvcs",
  ),
  svc(
    "TabletInputService",
    "Tablet PC Input Service",
    "启用 Tablet PC 笔和墨迹功能。",
    1120,
    "手动",
    "netsvcs",
    false,
  ),
  svc(
    "TrustedInstaller",
    "Windows Modules Installer",
    "启用 Windows 更新和可选组件的安装、修改和删除。",
    1120,
    "手动",
    "netsvcs",
    false,
  ),
  svc(
    "WSearch",
    "Windows Search",
    "为文件、电子邮件和其他内容提供索引和搜索结果。",
    1840,
    "自动(延迟启动)",
    "LocalSystem",
  ),
  svc(
    "WlanSvc",
    "WLAN AutoConfig",
    "为无线局域网提供配置、发现、连接和断开连接的逻辑。",
    1120,
    "自动",
    "netsvcs",
  ),
  svc(
    "wuauserv",
    "Windows Update",
    "启用 Windows 和其他程序的更新检测、下载和安装。",
    1120,
    "自动(延迟启动)",
    "netsvcs",
  ),
];
export const hardware: [Glyph, string, string[]][] = [
  ["dvdrw", "DVD/CD-ROM 驱动器", ["HL-DT-ST DVDRAM GU90N ATA Device"]],
  [
    "ide",
    "IDE ATA/ATAPI 控制器",
    ["Intel(R) 8 Series Chipset Family SATA AHCI Controller"],
  ],
  ["device", "便携设备", ["WPD 文件系统卷驱动程序"]],
  ["cpu", "处理器", Array(4).fill("Intel(R) Core(TM) i5-4210M CPU @ 2.60GHz")],
  ["hdd", "磁盘驱动器", ["WDC WD5000LPVX-22V0TT0 ATA Device"]],
  [
    "battery",
    "电池",
    ["Microsoft AC 适配器", "Microsoft ACPI 兼容的控制方法电池"],
  ],
  ["port", "端口 (COM 和 LPT)", ["通信端口 (COM1)", "打印机端口 (LPT1)"]],
  ["pc", "计算机", ["基于 x64 的电脑"]],
  ["monitor", "监视器", ["通用即插即用监视器"]],
  ["key", "键盘", ["标准 PS/2 键盘", "HID Keyboard Device"]],
  [
    "bluetooth",
    "蓝牙无线电收发器",
    ["Generic Bluetooth Adapter", "Microsoft Bluetooth Enumerator"],
  ],
  [
    "hid",
    "人体学输入设备",
    ["USB 输入设备", "HID-compliant consumer control device"],
  ],
  ["camera", "图像设备", ["USB2.0 HD UVC WebCam"]],
  [
    "sound",
    "声音、视频和游戏控制器",
    ["Realtek High Definition Audio", "Intel(R) 显示器音频"],
  ],
  [
    "mouse",
    "鼠标和其他指针设备",
    ["HID-compliant mouse", "Synaptics PS/2 Port TouchPad"],
  ],
  [
    "usb",
    "通用串行总线控制器",
    [
      "Intel(R) USB 3.0 可扩展主机控制器",
      "USB Composite Device",
      "USB Root Hub",
      "USB Root Hub",
    ],
  ],
  [
    "net",
    "网络适配器",
    [
      "Qualcomm Atheros AR9485 Wireless Network Adapter",
      "Realtek PCIe GBE Family Controller",
      "Microsoft Virtual WiFi Miniport Adapter",
    ],
  ],
  [
    "chip",
    "系统设备",
    [
      "ACPI 电源按钮",
      "ACPI 固定功能按钮",
      "Microsoft ACPI-Compliant System",
      "PCI 总线",
      "高精度事件计时器",
      "系统 CMOS/实时时钟",
      "系统计时器",
    ],
  ],
  ["vga", "显示适配器", ["Intel(R) HD Graphics 4600", "NVIDIA GeForce 840M"]],
];
export type Device = {
  disabled?: boolean;
  removed?: boolean;
  updated?: boolean;
};
export const channels = ["应用程序", "安全", "Setup", "系统", "转发事件"];
export type LogEntry = {
  channel: string;
  level: "信息" | "警告" | "错误" | "关键";
  code: number;
  time: string;
  source: string;
  message: string;
  seq: number;
};
export function entry(
  source: string,
  code: number,
  message: string,
  level: LogEntry["level"] = "信息",
  channel = "系统",
): LogEntry {
  const d = new Date();
  d.setFullYear(2016);
  return {
    source,
    code,
    message,
    level,
    channel,
    time: d.toLocaleDateString("zh-CN") + " " + d.toTimeString().slice(0, 8),
    seq: 0,
  };
}
const examples = [
  entry("Microsoft-Windows-DNS-Client", 1014, "名称解析超时。", "警告"),
  entry("Winlogon", 7001, "用户登录通知。"),
  entry(
    "WindowsUpdateClient",
    19,
    "安装成功。Windows 已成功安装以下更新。",
    "信息",
    "Setup",
  ),
  entry(
    "Wininit",
    1001,
    "Windows 已检查文件系统并且没有发现问题。",
    "信息",
    "应用程序",
  ),
  entry("Security-Auditing", 4624, "已成功登录帐户。", "信息", "安全"),
  entry(
    "Service Control Manager",
    7000,
    "由于设备没有连接到系统，驱动程序未能启动。",
    "错误",
  ),
  entry(
    "MsiInstaller",
    1033,
    "Windows Installer 已完成安装产品。",
    "信息",
    "应用程序",
  ),
  entry("EventLog", 6005, "事件日志服务已启动。"),
  entry("Kernel-General", 12, "操作系统已启动。"),
];
const seed = [
  ...services
    .slice(0, 31)
    .filter((s) => s.status === "正在运行")
    .map((s) =>
      entry(
        "Service Control Manager",
        7036,
        s.desc + " 服务处于 正在运行 状态。",
      ),
    ),
];
seed.splice(4, 0, ...examples.slice(0, 3));
seed.splice(14, 0, ...examples.slice(3, 7));
seed.push(...examples.slice(7));
export type RegValue = {
  name: string;
  type:
    | "REG_SZ"
    | "REG_DWORD"
    | "REG_BINARY"
    | "REG_EXPAND_SZ"
    | "REG_MULTI_SZ"
    | "REG_QWORD";
  data: string;
};
export type Registry = Record<string, RegValue[]>;
export const hkcu = "HKEY_CURRENT_USER",
  hklm = "HKEY_LOCAL_MACHINE",
  desktopKey = hkcu + "\\Control Panel\\Desktop",
  advancedKey =
    hkcu + "\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced";
export const value = (
  name: string,
  data: string,
  type: RegValue["type"] = "REG_SZ",
): RegValue => ({ name, type, data });
export function registry() {
  const r: Registry = {};
  function put(key: string, ...v: RegValue[]) {
    const path: string[] = [];
    for (const part of key.split("\\")) {
      path.push(part);
      r[path.join("\\")] ??= [];
    }
    r[key] = v;
  }
  for (const root of [
    "HKEY_CLASSES_ROOT",
    hkcu,
    hklm,
    "HKEY_USERS",
    "HKEY_CURRENT_CONFIG",
  ])
    put(root);
  for (const ext of [
    ".bmp",
    ".cmd",
    ".docx",
    ".exe",
    ".gif",
    ".html",
    ".ini",
    ".jpg",
    ".mp3",
    ".png",
    ".txt",
    ".zip",
  ])
    put("HKEY_CLASSES_ROOT\\" + ext, value("", ext.slice(1) + "file"));
  for (const k of [
    "AppEvents",
    "Console",
    "Control Panel\\Colors",
    "Environment",
    "Keyboard Layout",
    "Network",
    "Printers",
    "Software\\Microsoft\\Windows\\CurrentVersion\\Run",
    "Software\\Kingsoft",
    "Software\\Tencent",
    "Software\\Sogou",
    "Volatile Environment",
  ])
    put(hkcu + "\\" + k);
  put(
    desktopKey,
    value("Wallpaper", "harmony"),
    value("MenuShowDelay", "400"),
    value("ScreenSaveActive", "1"),
    value("WallpaperStyle", "10"),
  );
  put(
    advancedKey,
    value("HideIcons", "0", "REG_DWORD"),
    value("TaskbarSmallIcons", "0", "REG_DWORD"),
    value("HideFileExt", "0", "REG_DWORD"),
    value("Hidden", "2", "REG_DWORD"),
  );
  for (const k of [
    "BCD00000000",
    "HARDWARE\\DESCRIPTION\\System",
    "SAM",
    "SECURITY",
    "SOFTWARE\\Classes",
    "SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run",
    "SOFTWARE\\Wow6432Node",
    "SYSTEM\\CurrentControlSet\\Control\\ComputerName\\ComputerName",
    "SYSTEM\\CurrentControlSet\\Services",
  ])
    put(hklm + "\\" + k);
  put(
    hklm + "\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion",
    value("ProductName", "Windows 7 Ultimate"),
    value("CurrentBuild", "7601"),
    value("CSDVersion", "Service Pack 1"),
    value("CurrentVersion", "6.1"),
  );
  put(
    hklm + "\\SYSTEM\\CurrentControlSet\\Control\\ComputerName\\ComputerName",
    value("ComputerName", "WIN7-PC"),
  );
  put(
    hklm + "\\HARDWARE\\DESCRIPTION\\System\\CentralProcessor\\0",
    value("ProcessorNameString", "Intel(R) Core(TM) i5-4210M CPU @ 2.60GHz"),
  );
  put("HKEY_USERS\\.DEFAULT");
  put("HKEY_CURRENT_CONFIG\\System");
  return r;
}
export const servicePath = hklm + "\\SYSTEM\\CurrentControlSet\\Services\\";
export const startup = (s: Mode) =>
  s === "禁用" ? "4" : s === "手动" ? "3" : "2";
export function getRegistry(sys: SystemData, settings: DesktopSettings) {
  const reg = { ...sys.reg };
  function bind(key: string, v: RegValue) {
    const all = reg[key] ?? [];
    reg[key] = [...all.filter((x) => x.name !== v.name), v];
  }
  bind(desktopKey, value("Wallpaper", settings.wallpaperId));
  bind(
    advancedKey,
    value("HideIcons", settings.showDesktopIcons ? "0" : "1", "REG_DWORD"),
  );
  bind(
    advancedKey,
    value(
      "TaskbarSmallIcons",
      settings.taskbarSmallIcons ? "1" : "0",
      "REG_DWORD",
    ),
  );
  for (const s of sys.services) {
    bind(servicePath + s.name, value("DisplayName", s.desc));
    bind(servicePath + s.name, value("Start", startup(s.mode), "REG_DWORD"));
  }
  return reg;
}
export function newSystem() {
  return {
    maintenance:initialMaintenance(),
    devices: {} as Record<string, Device>,
    services: services.map((s) => ({ ...s })),
    reg: registry(),
    favorites: [] as string[],
    lastKey: "",
    events: seed.map((e, i) => ({
      ...e,
      seq: seed.length - i,
      time: "2016/11/23 08:2" + (8 - Math.floor(i / 10)) + ":" + (49 - i),
    })),
    sequence: seed.length,
  };
}
export type SystemData = ReturnType<typeof newSystem>;
export function appendEvent(sys: SystemData, item: LogEntry): SystemData {
  const sequence = sys.sequence + 1;
  return {
    ...sys,
    sequence,
    events: [{ ...item, seq: sequence }, ...sys.events].slice(0, 1000),
  };
}
export function available(sys: SystemData, device: string, service: string) {
  const d = sys.devices[device];
  return (
    !d?.disabled &&
    !d?.removed &&
    sys.services.find((s) => s.name === service)?.status === "正在运行"
  );
}
