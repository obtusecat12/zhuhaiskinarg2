import type { WinWindow } from './types';
const APP_EXE_MAP: Record<string, string> = {
  regedit:'regedit.exe', devmgmt:'mmc.exe', services:'mmc.exe', compmgmt:'mmc.exe', eventvwr:'mmc.exe', diskmgmt:'mmc.exe',
  winrar: 'WinRAR.exe', guard: '360Safe.exe',
  chrome: 'chrome.exe',
  ie: 'iexplore.exe',
  mail: 'wlmail.exe',
  explorer: 'explorer.exe',
  notepad: 'notepad.exe',
  cmd: 'cmd.exe',
  calc: 'calc.exe',
  paint: 'mspaint.exe',
  wmp: 'wmplayer.exe',
  photoviewer: 'dllhost.exe',
  snipping: 'SnippingTool.exe',
  minesweeper: 'MineSweeper.exe',
  solitaire: 'Solitaire.exe',
  wordpad: 'wordpad.exe',
  soundrecorder: 'SoundRecorder.exe',
  taskmgr: 'taskmgr.exe',
  controlpanel: 'control.exe',
};

export const SYSTEM_PROCESSES = [
  { pid: 0, name: 'System Idle Process', user: 'SYSTEM', baseCpu: 82, memKb: 24, desc: '处理器空闲时间百分比', system: true },
  { pid: 4, name: 'System', user: 'SYSTEM', baseCpu: 0, memKb: 312, desc: 'NT Kernel & System', system: true },
  { pid: 296, name: 'smss.exe', user: 'SYSTEM', baseCpu: 0, memKb: 1084, desc: 'Windows 会话管理器', system: true },
  { pid: 412, name: 'csrss.exe', user: 'SYSTEM', baseCpu: 0, memKb: 4280, desc: '客户端服务器运行时进程', system: true },
  { pid: 488, name: 'wininit.exe', user: 'SYSTEM', baseCpu: 0, memKb: 4192, desc: 'Windows 启动应用程序', system: true },
  { pid: 524, name: 'winlogon.exe', user: 'SYSTEM', baseCpu: 0, memKb: 6416, desc: 'Windows 登录应用程序', system: true },
  { pid: 580, name: 'services.exe', user: 'SYSTEM', baseCpu: 0, memKb: 8940, desc: '服务和控制器应用', system: true },
  { pid: 596, name: 'lsass.exe', user: 'SYSTEM', baseCpu: 0, memKb: 11264, desc: '本地安全机构进程', system: true },
  { pid: 604, name: 'lsm.exe', user: 'SYSTEM', baseCpu: 0, memKb: 3684, desc: '本地会话管理器服务', system: true },
  { pid: 744, name: 'svchost.exe', user: 'SYSTEM', baseCpu: 0, memKb: 24860, desc: 'Windows 服务主进程 (DcomLaunch)', system: true },
  { pid: 832, name: 'svchost.exe', user: 'NETWORK SERVICE', baseCpu: 0, memKb: 16420, desc: 'Windows 服务主进程 (NetworkService)', system: true },
  { pid: 948, name: 'svchost.exe', user: 'LOCAL SERVICE', baseCpu: 1, memKb: 38912, desc: 'Windows 服务主进程 (AudioSrv/UxSms)', system: true },
  { pid: 1120, name: 'svchost.exe', user: 'SYSTEM', baseCpu: 0, memKb: 62140, desc: 'Windows 服务主进程 (netsvcs)', system: true },
  { pid: 1288, name: 'spoolsv.exe', user: 'SYSTEM', baseCpu: 0, memKb: 9812, desc: '后台处理程序子系统应用', system: true },
  { pid: 1412, name: 'audiodg.exe', user: 'LOCAL SERVICE', baseCpu: 0, memKb: 15248, desc: 'Windows 音频设备图形隔离', system: true },
  { pid: 1840, name: 'SearchIndexer.exe', user: 'SYSTEM', baseCpu: 0, memKb: 28640, desc: 'Microsoft Windows Search 索引器', system: true },
  { pid: 2104, name: 'dwm.exe', user: 'Administrator', baseCpu: 2, memKb: 36840, desc: '桌面窗口管理器', system: false },
  { pid: 2148, name: 'explorer.exe', user: 'Administrator', baseCpu: 1, memKb: 48216, desc: 'Windows 资源管理器', system: false },
  { pid: 2296, name: 'taskhost.exe', user: 'Administrator', baseCpu: 0, memKb: 7420, desc: 'Windows 任务的主机进程', system: false },
  { pid: 2412, name: 'sidebar.exe', user: 'Administrator', baseCpu: 0, memKb: 19684, desc: 'Windows 桌面小工具', system: false },
  { pid: 2680, name: 'taskmgr.exe', user: 'Administrator', baseCpu: 1, memKb: 9124, desc: 'Windows 任务管理器', system: false },
];

export const exeName=(w:WinWindow)=>w.appId==='wps'?['wps.exe','et.exe','wpp.exe'][w.payload?.mode??0]:APP_EXE_MAP[w.appId]||w.appId+'.exe'
export const criticalProcess=(pid:number)=>[296,412,488,524,580,596].includes(pid);

// Virtual working set estimates, shared by the task manager and the accelerator.
export function workingSet(w: WinWindow) {
  return ({chrome:142800,ie:84200,mail:68400,wps:78600,notepad:3476,paint:19264,guard:40112,taskmgr:9124} as Record<string,number>)[w.appId] ?? 24600;
}
export function simulatedMemory(windows: WinWindow[], qq: boolean) {
  const used = 2580 + (qq?102:0) + windows.reduce((sum,w)=>sum+workingSet(w)/1024,0);
  return Math.min(99,Math.round(used/8192*100));
}
