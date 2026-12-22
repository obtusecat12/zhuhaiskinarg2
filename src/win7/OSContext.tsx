import {fitWindow} from "./workArea";
import { adminApps, newSystem, available, appendEvent, entry, type SystemData, type LogEntry } from './admin/model'
import {useBoot,useAutoSave,type Snapshot,type Positions} from './admin/save'
import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import {
  AppId,
  ContextMenuItem,
  DesktopSettings,
  PowerScreenMode,
  SystemNotification,
  VfsNode,
  WinWindow,
} from './types';
import { descendants, Disk, validName, freeName, stamp } from './cmd/files';
import { INITIAL_VFS } from './vfs';
import { WIN7_AERO_COLORS, WIN7_ICONS, WIN7_THEMES, WIN7_WALLPAPERS } from './assets';
import { win7Sound } from './sounds';

export interface AppDefaultConfig {
  title: string;
  icon: string;
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  resizable?: boolean;
  canMaximize?: boolean;
  customTitleBar?: boolean;
  singleton?: boolean;
}

import {utilities,type ToolID} from './maintenance'
export const APP_CONFIGS: Record<AppId, AppDefaultConfig> = {
  ...Object.fromEntries(utilities.map(({id,name,icon,width,height})=>[id,{title:name,icon,width,height,minWidth:id==='osk'?610:520,minHeight:id==='osk'?224:340,singleton:true,canMaximize:id!=='osk'}])) as Record<ToolID, AppDefaultConfig>,
  ...Object.fromEntries(adminApps.map(({id,name,icon,width,height})=>[id,{title:name,icon,width,height,minWidth:440,minHeight:320,singleton:true}])) as Record<import('./admin/model').ConsoleID, AppDefaultConfig>,
  winrar: { title: 'WinRAR', icon: '/winrar/rar.png', width: 750, height: 521, minWidth: 540, minHeight: 375, singleton: false },
  chrome: {
    title: 'Google Chrome',
    icon: WIN7_ICONS.chrome,
    width: 1120,
    height: 680,
    minWidth: 520,
    minHeight: 380,
    resizable: true,
    canMaximize: true,
    customTitleBar: true,
    singleton: true,
  },
  ie: {
    title: 'Internet Explorer',
    icon: WIN7_ICONS.ie,
    width: 1020,
    height: 640,
    minWidth: 500,
    minHeight: 360,
    resizable: true,
    canMaximize: true,
    singleton: true,
  },
  mail: {
    title: 'Windows Live Mail - 收件箱',
    icon: WIN7_ICONS.mail,
    width: 1050,
    height: 620,
    minWidth: 680,
    minHeight: 420,
    resizable: true,
    canMaximize: true,
    singleton: true,
  },
  explorer: {
    title: '计算机',
    icon: WIN7_ICONS.explorer,
    width: 820,
    height: 540,
    minWidth: 480,
    minHeight: 340,
    resizable: true,
    canMaximize: true,
    singleton: false,
  },
  notepad: {
    title: '无标题 - 记事本',
    icon: WIN7_ICONS.notepad,
    width: 640,
    height: 460,
    minWidth: 340,
    minHeight: 240,
    resizable: true,
    canMaximize: true,
    singleton: false,
  },
  cmd: {
    title: 'C:\\Windows\\system32\\cmd.exe',
    icon: WIN7_ICONS.cmd,
    width: 680,
    height: 420,
    minWidth: 420,
    minHeight: 260,
    resizable: true,
    canMaximize: true,
    singleton: false,
  },
  calc: {
    title: '计算器',
    icon: WIN7_ICONS.calc,
    width: 259,
    height: 362,
    minWidth: 259,
    minHeight: 362,
    resizable: false,
    canMaximize: false,
    singleton: true,
  },
  paint: {
    title: '无标题 - 画图',
    icon: WIN7_ICONS.paint,
    width: 1040,
    height: 620,
    minWidth: 640,
    minHeight: 420,
    resizable: true,
    canMaximize: true,
    singleton: true,
  },
  wmp: {
    title: 'Windows Media Player',
    icon: WIN7_ICONS.wmp,
    width: 860,
    height: 560,
    minWidth: 620,
    minHeight: 400,
    resizable: true,
    canMaximize: true,
    singleton: true,
  },
  photoviewer: {
    title: 'Windows 照片查看器',
    icon: WIN7_ICONS.photoViewer,
    width: 760,
    height: 540,
    minWidth: 460,
    minHeight: 340,
    resizable: true,
    canMaximize: true,
    singleton: true,
  },
  guard: { title: '360安全卫士', icon: '/guard/guard.png', width: 920, height: 580, minWidth: 460, minHeight: 290, resizable: false, canMaximize: false, singleton: true },
  snipping: {
    title: '截图工具',
    icon: WIN7_ICONS.snipping,
    width: 356,
    height: 138,
    minWidth: 320,
    minHeight: 92,
    resizable: true,
    canMaximize: false,
    singleton: true,
  },
  minesweeper: {
    title: '扫雷',
    icon: WIN7_ICONS.games,
    width: 380,
    height: 430,
    minWidth: 340,
    minHeight: 390,
    resizable: false,
    canMaximize: false,
    singleton: true,
  },
  solitaire: {
    title: '纸牌',
    icon: WIN7_ICONS.solitaire,
    width: 720,
    height: 560,
    minWidth: 640,
    minHeight: 480,
    resizable: true,
    canMaximize: true,
    singleton: true,
  },
  wordpad: {
    title: '文档 - 写字板',
    icon: WIN7_ICONS.wordpad,
    width: 900,
    height: 600,
    minWidth: 620,
    minHeight: 420,
    resizable: true,
    canMaximize: true,
    singleton: true,
  },
  soundrecorder: {
    title: '录音机',
    icon: WIN7_ICONS.soundRecorder,
    width: 382,
    height: 118,
    minWidth: 360,
    minHeight: 110,
    resizable: false,
    canMaximize: false,
    singleton: true,
  },
  controlpanel: {
    title: '控制面板',
    icon: WIN7_ICONS.controlPanel,
    width: 860,
    height: 560,
    minWidth: 620,
    minHeight: 420,
    resizable: true,
    canMaximize: true,
    singleton: true,
  },
  personalize: {
    title: '个性化',
    icon: WIN7_ICONS.personalize,
    width: 840,
    height: 560,
    minWidth: 620,
    minHeight: 420,
    resizable: true,
    canMaximize: true,
    singleton: true,
  },
  display: {
    title: '屏幕分辨率',
    icon: WIN7_ICONS.display,
    width: 680,
    height: 480,
    minWidth: 520,
    minHeight: 400,
    resizable: true,
    canMaximize: false,
    singleton: true,
  },
  system: {
    title: '系统',
    icon: WIN7_ICONS.systemProps,
    width: 760,
    height: 520,
    minWidth: 560,
    minHeight: 400,
    resizable: true,
    canMaximize: true,
    singleton: true,
  },
  networkcenter: {
    title: '网络和共享中心',
    icon: WIN7_ICONS.networkCenter,
    width: 780,
    height: 510,
    minWidth: 560,
    minHeight: 400,
    resizable: true,
    canMaximize: true,
    singleton: true,
  },
  soundsettings: {
    title: '声音',
    icon: WIN7_ICONS.sound,
    width: 440,
    height: 480,
    minWidth: 420,
    minHeight: 440,
    resizable: false,
    canMaximize: false,
    singleton: true,
  },
  datetime: {
    title: '日期和时间',
    icon: WIN7_ICONS.datetime,
    width: 440,
    height: 430,
    minWidth: 420,
    minHeight: 400,
    resizable: false,
    canMaximize: false,
    singleton: true,
  },
  wps: { title: 'WPS Office 2016', icon: '/office/wps.png', width: 1080, height: 680, minWidth: 540, minHeight: 375, singleton: false },
  taskmgr: {
    title: 'Windows 任务管理器',
    icon: WIN7_ICONS.performance,
    width: 520,
    height: 480,
    minWidth: 420,
    minHeight: 380,
    resizable: true,
    canMaximize: true,
    singleton: true,
  },
  run: {
    title: '运行',
    icon: WIN7_ICONS.runDialog,
    width: 410,
    height: 204,
    minWidth: 380,
    minHeight: 196,
    resizable: false,
    canMaximize: false,
    singleton: true,
  },
  winver: {
    title: '关于 Windows',
    icon: WIN7_ICONS.win7Flag,
    width: 460,
    height: 378,
    minWidth: 440,
    minHeight: 360,
    resizable: false,
    canMaximize: false,
    singleton: true,
  },
  gadgets: {
    title: '桌面小工具库',
    icon: WIN7_ICONS.themes,
    width: 580,
    height: 400,
    minWidth: 460,
    minHeight: 340,
    resizable: true,
    canMaximize: false,
    singleton: true,
  },
  properties: {
    title: '属性',
    icon: WIN7_ICONS.info,
    width: 390,
    height: 456,
    minWidth: 370,
    minHeight: 420,
    resizable: false,
    canMaximize: false,
    singleton: false,
  },
  taskbarprops: {
    title: '任务栏和「开始」菜单属性',
    icon: WIN7_ICONS.controlPanel,
    width: 430,
    height: 468,
    minWidth: 410,
    minHeight: 430,
    resizable: false,
    canMaximize: false,
    singleton: true,
  },
  help: {
    title: 'Windows 帮助和支持',
    icon: WIN7_ICONS.help,
    width: 680,
    height: 490,
    minWidth: 480,
    minHeight: 360,
    resizable: true,
    canMaximize: true,
    singleton: true,
  },
};

export const DEFAULT_SETTINGS: DesktopSettings = {
  wallpaperId: 'harmony',
  wallpaperFit: 'cover',
  aeroColorId: 'sky',
  colorIntensity: 72,
  glassTransparency: true,
  iconSize: 'medium',
  autoArrange: false,
  alignToGrid: true,
  showDesktopIcons: true,
  showGadgets: true,
  brightness: 100,
  powerPlan: 'balanced',
  volume: 65,
  muted: false,
  soundEnabled: true,
  activeWifi: 'dlink',
  wifiConnected: true,
  taskbarLocked: true,
  taskbarSmallIcons: false,
  resolution: '1366 × 768 (推荐)',
  imeMode: 'CH',
  activeGadgets: ['clock', 'weather', 'cpu', 'sticky'],
  stickyNoteText: '今日待办：\n- 整理电脑文件\n- 检查 Windows Update\n- 回复新邮件',
  stickyNoteColor: 'yellow',
};

interface ClipboardState {
  mode: 'copy' | 'cut';
  nodeIds: string[];
}

interface ContextMenuState {
  x: number;
  y: number;
  items: ContextMenuItem[];
}

export interface SnapPreview {
  mode: 'left' | 'right' | 'max';
}

interface OSContextValue {
  windows: WinWindow[];
  activeWindowId: string | null;
  openApp: (appId: AppId, payload?: Record<string, any>) => string;
  openVfsNode: (node: VfsNode) => void;
  toggleAlwaysOnTop: (id: string) => void;
  focusQQ: () => void;
  focusWindow: (id: string) => void;
  closeWindow: (id: string, force?: boolean) => void;
  minimizeWindow: (id: string) => void;
  toggleMaximizeWindow: (id: string) => void;
  updateWindowBounds: (id: string, bounds: Partial<Pick<WinWindow, 'x' | 'y' | 'width' | 'height'>>) => void;
  updateWindowPayload: (id: string, patch: Record<string, any>) => void;
  setWindowTitle: (id: string, title: string, icon?: string) => void;
  snapWindow: (id: string, mode: 'left' | 'right' | 'max') => void;
  cascadeWindows: () => void;
  stackWindows: () => void;
  sideBySideWindows: () => void;
  toggleShowDesktop: () => void;
  minimizeAllWindows: () => void;
  snapPreview: SnapPreview | null;
  setSnapPreview: (p: SnapPreview | null) => void;

  // VFS
  system:SystemData
  setSystem:React.Dispatch<React.SetStateAction<SystemData>>
  record:(log:LogEntry)=>void
  save:ReturnType<typeof useAutoSave>
  positions:Positions
  setPositions:React.Dispatch<React.SetStateAction<Positions>>
  vfs: VfsNode[];
  commitFiles: (nodes: VfsNode[]) => void;
  schedulePower: (action: 'shutdown' | 'restarting' | 'cancel', seconds: number) => void;
  createFolder: (parentId: string, baseName?: string) => VfsNode;
  createTextFile: (parentId: string, baseName?: string, content?: string) => VfsNode;
  updateFileContent: (nodeId: string, content: string) => void;
  renameNode: (nodeId: string, newName: string) => void;
  deleteNode: (nodeId: string) => void;
  restoreNode: (nodeId: string) => void;
  emptyRecycleBin: () => void;
  clipboard: ClipboardState | null;
  setClipboard: (c: ClipboardState | null) => void;
  pasteClipboard: (targetParentId: string) => void;

  // Settings & Theme
  settings: DesktopSettings;
  updateSettings: (patch: Partial<DesktopSettings>) => void;
  applyTheme: (themeId: string) => void;
  refreshDesktop: () => void;
  desktopRefreshTick: number;

  // Context Menu
  contextMenu: ContextMenuState | null;
  openContextMenu: (x: number, y: number, items: ContextMenuItem[]) => void;
  closeContextMenu: () => void;

  // Notifications & Action Center
  notifications: SystemNotification[];
  activeToast: SystemNotification | null;
  notify: (title: string, message: string, icon?: string) => void;
  dismissToast: () => void;
  clearNotifications: () => void;

  // Power & Lock Screen
  powerMode: PowerScreenMode;
  setPowerMode: (mode: PowerScreenMode) => void;

  // Pinned taskbar apps
  pinnedApps: (AppId | 'qq')[];
  togglePinApp: (app: AppId | 'qq') => void;

  // QQ & Mail integration state
  isQQLoggedIn: boolean;
  setIsQQLoggedIn: (v: boolean) => void;
  isQQChatOpen: boolean;
  setIsQQChatOpen: (v: boolean) => void;
  unreadMailCount: number;
  setUnreadMailCount: (n: number) => void;

  // Aero Peek & Alt+Tab
  setAeroPeek: (active: boolean) => void;
  altTabOpen: boolean;
  setAltTabOpen: (open: boolean) => void;
}

const OSContext = createContext<OSContextValue | null>(null);

export const useOS = () => {
  const ctx = useContext(OSContext);
  if (!ctx) throw new Error('useOS must be used within OSProvider');
  return ctx;
};

export const OSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const boot=useBoot()
  if(!boot)return null
  return <Session initial={boot.snapshot} failed={!!boot.failed}>{children}</Session>
}

const Session:React.FC<{children:React.ReactNode,initial?:Snapshot,failed:boolean}>=({children,initial,failed})=>{
  const [system,setSystem]=useState<SystemData>(()=>initial?.system??newSystem())
  const [positions,setPositions]=useState<Positions>(initial?.positions??{})
  const record=useCallback((log:LogEntry)=>setSystem(prev=>appendEvent(prev,log)),[])
  const [windows, setWindows] = useState<WinWindow[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  useEffect(() => {
    // Keep both the caption buttons and the restored window inside the work area.
    const resize = () => {
      setWindows(prev => prev.map(w => ({
        ...w, ...fitWindow(w),
        prevBounds: w.prevBounds && fitWindow(w.prevBounds),
      })));
    };
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  const zCounter = useRef(200);
  const cascadeOffset = useRef(0);

  const nextPid = useRef(3120);
  const [vfs, setVfs] = useState<VfsNode[]>(initial?.vfs??INITIAL_VFS);
  const [clipboard, setClipboard] = useState<ClipboardState | null>(null);
  const [settings, setSettings] = useState<DesktopSettings>({...DEFAULT_SETTINGS,...initial?.settings});
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [snapPreview, setSnapPreview] = useState<SnapPreview | null>(null);
  const [desktopRefreshTick, setDesktopRefreshTick] = useState(0);
  const [powerMode, setPowerMode] = useState<PowerScreenMode>('desktop');
  const [pinnedApps, setPinnedApps] = useState<(AppId | 'qq')[]>(initial?.pinnedApps??[
    'ie',
    'explorer',
    'wmp',
    'chrome',
    'mail',
    'qq',
  ]);
  const save=useAutoSave({system,positions,vfs,settings,pinnedApps},failed)
  const audio=available(system,'sound0','AudioSrv')&&available(system,'sound0','AudioEndpointBuilder')
  const network=available(system,'net0','WlanSvc')&&available(system,'net0','Dhcp')
  const effective=React.useMemo(()=>({...settings,wifiConnected:network&&settings.wifiConnected,muted:!audio||settings.muted}),[settings,audio,network])
  const lastMode=useRef(powerMode)
  useEffect(()=>{
    if(lastMode.current===powerMode)return
    lastMode.current=powerMode
    if(powerMode==='restarting')setSystem(s=>({...s,maintenance:{...s.maintenance,pending:false}}))
    if(powerMode==='bsod')record(entry('Microsoft-Windows-Kernel-Power',41,'系统在未先正常关机的情况下重新启动。停止代码 0x000000F4。','关键'))
    if(powerMode==='restarting'||powerMode==='shutdown')record(entry('USER32',1074,powerMode==='restarting'?'用户发起重新启动。':'用户发起关机。'))
    if(powerMode==='desktop')record(entry('Security-Auditing',4624,'已成功登录帐户。','信息','安全'))
  },[powerMode,record])
  const [isQQLoggedIn, setIsQQLoggedIn] = useState(false);
  const [isQQChatOpen, setIsQQChatOpen] = useState(false);
  const [unreadMailCount, setUnreadMailCount] = useState(3);
  const [altTabOpen, setAltTabOpen] = useState(false);

  const [notifications, setNotifications] = useState<SystemNotification[]>([
    {
      id: 'init-1',
      title: 'Windows Update',
      message: '您的计算机已是最新状态 (Windows 7 旗舰版 SP1)。',
      icon: WIN7_ICONS.securityOk,
      time: '07:20',
    },
    {
      id: 'init-2',
      title: 'Windows 防火墙',
      message: '家庭或工作(专用)网络与公用网络均已开启保护。',
      icon: WIN7_ICONS.securityOk,
      time: '07:20',
    },
  ]);
  const [activeToast, setActiveToast] = useState<SystemNotification | null>(null);
  const toastTimer = useRef<number | null>(null);

  // Sync Aero theme variables to :root
  useEffect(() => {
    const color = WIN7_AERO_COLORS.find(c => c.id === settings.aeroColorId) || WIN7_AERO_COLORS[0];
    const root = document.documentElement;
    root.style.setProperty('--w7-w-bg', color.hex);
    root.style.setProperty('--w7-aero-tint', color.hex);
    root.style.setProperty('--w7-taskbar-top', color.taskbarTop);
    root.style.setProperty('--w7-taskbar-mid', color.taskbarMid);
    root.style.setProperty('--w7-taskbar-bot', color.taskbarBot);
    root.style.setProperty('--w7-aero-alpha', String(settings.colorIntensity / 100));
  }, [settings.aeroColorId, settings.colorIntensity]);

  // Sync sound manager settings
  useEffect(() => {
    win7Sound.setVolume(settings.volume);
    win7Sound.setMuted(effective.muted);
    win7Sound.setEnabled(settings.soundEnabled);
  }, [settings.volume, effective.muted, settings.soundEnabled]);

  const notify = useCallback((title: string, message: string, icon?: string) => {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const item: SystemNotification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      message,
      icon: icon || WIN7_ICONS.info,
      time,
    };
    setNotifications(prev => [item, ...prev].slice(0, 20));
    setActiveToast(item);
    win7Sound.play('balloon');
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setActiveToast(null), 4200);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setActiveToast(null);
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const openContextMenu = useCallback((x: number, y: number, items: ContextMenuItem[]) => {
    setContextMenu({ x, y, items });
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  const focusQQ = useCallback(()=>setActiveWindowId(null), []);
  const focusWindow = useCallback((id: string) => {
    zCounter.current += 1;
    const nextZ = zCounter.current;
    setWindows(prev =>
      prev.map(w => (w.id === id ? { ...w, zIndex: nextZ, isMinimized: false } : w))
    );
    setActiveWindowId(id);
  }, []);

  const toggleAlwaysOnTop = useCallback((id:string) => {
    const zIndex = ++zCounter.current;
    setWindows(prev => prev.map(w => w.id === id
      ? {...w, alwaysOnTop: !w.alwaysOnTop, isMinimized: false, zIndex}
      : w));
    setActiveWindowId(id);
  }, []);

  const openApp = useCallback((appId: AppId, payload?: Record<string, any>): string => {
    const cfg = APP_CONFIGS[appId];
    if(system.maintenance.removed.includes(appId)){notify('Windows',cfg.title+' 已卸载。可在“程序和功能”中重新安装。');return ''}
    const pid = appId === 'taskmgr' ? 2680 : (nextPid.current += 4);
    const candidateId = `win_${appId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    let targetId = candidateId;
    const nextZ = ++zCounter.current;

    setWindows(prev => {
      if (cfg.singleton) {
        const existing = prev.find(w => w.appId === appId);
        if (existing) {
          targetId = existing.id;
          return prev.map(w =>
            w.id === existing.id
              ? {
                  ...w,
                  isMinimized: false,
                  zIndex: nextZ,
                  payload: payload ? { ...w.payload, ...payload } : w.payload,
                }
              : w
          );
        }
      }

      const offset = (cascadeOffset.current % 7) * 26;
      cascadeOffset.current += 1;

      const vw = window.innerWidth;
      const vh = window.innerHeight - 40;
      const scale = appId === 'guard' ? Math.min(1, (vw - 24) / cfg.width, (vh - 24) / cfg.height) : 1;
      const w = Math.min(Math.round(cfg.width * scale), vw - 24);
      const h = Math.min(Math.round(cfg.height * scale), vh - 24);
      const x = Math.max(12, Math.min(vw - w - 12, Math.round((vw - w) / 2) + offset - 60));
      const y = appId==='osk'?vh-h-12: Math.max(12, Math.min(vh - h - 12, Math.round((vh - h) / 2) + offset - 40));

      let title = cfg.title;
      let icon = cfg.icon;
      if (appId === 'explorer' && payload?.folderId) {
        if (payload.folderId === 'root_network') {
          title = '网络';
          icon = WIN7_ICONS.network;
        } else if (payload.folderId === 'root_recycle') {
          title = '回收站';
          icon = WIN7_ICONS.recycleFull;
        } else if (payload.title) {
          title = payload.title;
        }
      }
      if (appId === 'notepad' && payload?.fileName) {
        title = `${payload.fileName} - 记事本`;
      }
      if (appId === 'properties' && payload?.nodeName) {
        title = `${payload.nodeName} 属性`;
      }

      const newWin: WinWindow = {
        id: candidateId,
        pid,
        alwaysOnTop: !!settings.pinNewWindows,
        appId,
        title,
        icon,
        x,
        y,
        width: w,
        height: h,
        minWidth: cfg.minWidth,
        minHeight: cfg.minHeight,
        zIndex: nextZ,
        isMinimized: false,
        isMaximized: false,
        resizable: cfg.resizable !== false,
        canMaximize: cfg.canMaximize !== false,
        customTitleBar: !!cfg.customTitleBar,
        payload,
      };
      return [...prev, newWin];
    });

    // Defer activeWindowId update slightly so targetId is resolved cleanly even for singleton focus
    queueMicrotask(() => setActiveWindowId(targetId));
    win7Sound.play('navStart');
    return targetId;
  }, [system.maintenance.removed,notify,settings.pinNewWindows]);

  const openVfsNode = useCallback(
    (node: VfsNode) => {
      if(node.targetApp&&system.maintenance.removed.includes(node.targetApp))return notify('Windows','该程序已卸载。请打开“程序和功能”重新安装。');
      if (node.targetApp === 'qq') {
        if ((window as any).openQQApplet) (window as any).openQQApplet();
        return;
      }
      if (node.targetApp) {
        openApp(node.targetApp, node.targetPayload);
        return;
      }
      if (node.type === 'folder' || node.type === 'drive' || node.type === 'system') {
        openApp('explorer', { folderId: node.id, title: node.name });
        return;
      }
      if (node.type === 'document' || node.type === 'archive') {
        const ext = (node.mediaUrl||node.name).toLowerCase().split('.').pop() || '';
        openApp(node.type === 'archive' ? 'winrar' : 'wps', {
          mode: ['docx', 'xlsx', 'pptx'].indexOf(ext),
          fileId: node.id, bytes: node.bytes, fileName: node.name, resource: node.mediaUrl, folderId: node.parentId,
        });
        return;
      }
      if(node.type==='binary')return notify('Windows','请右键选择“另存到本机”以导出此文件。');
      if (node.type === 'text') {
        openApp('notepad', { fileId: node.id, fileName: node.name });
        return;
      }
      if (node.type === 'image') {
        openApp('photoviewer', { fileId: node.id, folderId: node.parentId });
        return;
      }
      if (node.type === 'video' || node.type === 'audio') {
        openApp('wmp', { fileId: node.id, trackId: node.targetPayload?.trackId });
        return;
      }
      openApp('notepad', { fileId: node.id, fileName: node.name });
    },
    [openApp]
  );

  const closeWindow = useCallback((id: string, force = false) => {
    if (!force && !window.dispatchEvent(new CustomEvent('desktop:closing',{detail:id,cancelable:true}))) return;
    setWindows(prev => {
      const next = prev.filter(w => w.id !== id);
      setActiveWindowId(cur => {
        if (cur !== id) return cur;
        const visible = next.filter(w => !w.isMinimized);
        if (visible.length === 0) return null;
        visible.sort((a, b) => Number(!!b.alwaysOnTop) - Number(!!a.alwaysOnTop) || b.zIndex - a.zIndex);
        return visible[0].id;
      });
      return next;
    });
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    win7Sound.play('minimize');
    setWindows(prev => {
      const next = prev.map(w => (w.id === id ? { ...w, isMinimized: true } : w));
      setActiveWindowId(cur => {
        if (cur !== id) return cur;
        const visible = next.filter(w => !w.isMinimized);
        if (visible.length === 0) return null;
        visible.sort((a, b) => Number(!!b.alwaysOnTop) - Number(!!a.alwaysOnTop) || b.zIndex - a.zIndex);
        return visible[0].id;
      });
      return next;
    });
  }, []);

  const toggleMaximizeWindow = useCallback((id: string) => {
    setWindows(prev =>
      prev.map(w => {
        if (w.id !== id || !w.canMaximize) return w;
        if (w.isMaximized) {
          win7Sound.play('restore');
          const b = w.prevBounds || { x: 100, y: 60, width: 820, height: 540 };
          return { ...w, isMaximized: false, ...fitWindow(b) };
        }
        return {
          ...w,
          isMaximized: true,
          prevBounds: { x: w.x, y: w.y, width: w.width, height: w.height },
          x: 0,
          y: 0,
          width: window.innerWidth,
          height: window.innerHeight - 40,
        };
      })
    );
  }, []);

  const updateWindowBounds = useCallback(
    (id: string, bounds: Partial<Pick<WinWindow, 'x' | 'y' | 'width' | 'height'>>) => {
      setWindows(prev => prev.map(w => (w.id === id ? { ...w, ...fitWindow({...w, ...bounds}), isMaximized: false } : w)));
    },
    []
  );

  const updateWindowPayload = useCallback((id: string, patch: Record<string, any>) => {
    setWindows(prev =>
      prev.map(w => (w.id === id ? { ...w, payload: { ...(w.payload || {}), ...patch } } : w))
    );
  }, []);

  const setWindowTitle = useCallback((id: string, title: string, icon?: string) => {
    setWindows(prev =>
      prev.map(w => (w.id === id ? { ...w, title, ...(icon ? { icon } : {}) } : w))
    );
  }, []);

  const snapWindow = useCallback((id: string, mode: 'left' | 'right' | 'max') => {
    const vw = window.innerWidth;
    const vh = window.innerHeight - 40;
    setWindows(prev =>
      prev.map(w => {
        if (w.id !== id) return w;
        const prevBounds = w.isMaximized
          ? w.prevBounds
          : { x: w.x, y: w.y, width: w.width, height: w.height };
        if (mode === 'max') {
          if (!w.canMaximize) return w;
          return { ...w, isMaximized: true, prevBounds, x: 0, y: 0, width: vw, height: vh };
        }
        if (mode === 'left') {
          return { ...w, isMaximized: false, prevBounds, x: 0, y: 0, width: Math.floor(vw / 2), height: vh };
        }
        return {
          ...w,
          isMaximized: false,
          prevBounds,
          x: Math.floor(vw / 2),
          y: 0,
          width: Math.ceil(vw / 2),
          height: vh,
        };
      })
    );
  }, []);

  const cascadeWindows = useCallback(() => {
    setWindows(prev => {
      let idx = 0;
      return prev.map(w => {
        if (w.isMinimized) return w;
        const x = 44 + idx * 32;
        const y = 32 + idx * 30;
        idx++;
        zCounter.current += 1;
        return {
          ...w,
          isMaximized: false,
          ...fitWindow({x, y, width: Math.min(w.width, innerWidth - 48), height: Math.min(w.height, innerHeight - 80)}),
          zIndex: zCounter.current,
        };
      });
    });
  }, []);

  const stackWindows = useCallback(() => {
    setWindows(prev => {
      const visible = prev.filter(w => !w.isMinimized);
      if (visible.length === 0) return prev;
      const vh = window.innerHeight - 40;
      const eachH = Math.max(1, Math.floor(vh / visible.length));
      let idx = 0;
      return prev.map(w => {
        if (w.isMinimized) return w;
        const y = idx * eachH;
        idx++;
        return { ...w, isMaximized: false, x: 0, y, width: window.innerWidth, height: eachH };
      });
    });
  }, []);

  const sideBySideWindows = useCallback(() => {
    setWindows(prev => {
      const visible = prev.filter(w => !w.isMinimized);
      if (visible.length === 0) return prev;
      const vw = window.innerWidth;
      const vh = window.innerHeight - 40;
      const eachW = Math.max(1, Math.floor(vw / visible.length));
      let idx = 0;
      return prev.map(w => {
        if (w.isMinimized) return w;
        const x = idx * eachW;
        idx++;
        return { ...w, isMaximized: false, x, y: 0, width: eachW, height: vh };
      });
    });
  }, []);

  const minimizeAllWindows = useCallback(() => {
    win7Sound.play('minimize');
    setWindows(prev => prev.map(w => ({ ...w, isMinimized: true })));
    setActiveWindowId(null);
  }, []);

  const toggleShowDesktop = useCallback(() => {
    setWindows(prev => {
      const anyVisible = prev.some(w => !w.isMinimized);
      if (anyVisible) {
        win7Sound.play('minimize');
        setActiveWindowId(null);
        return prev.map(w => ({ ...w, isMinimized: true }));
      }
      win7Sound.play('restore');
      return prev.map(w => ({ ...w, isMinimized: false }));
    });
  }, []);

  // VFS Operations
  // Allocate the id before queueing React state. Editors use it immediately on save.
  const createItem = useCallback((parentId: string, baseName: string, content?: string): VfsNode => {
    const folder = content === undefined;
    const created: VfsNode = {
      id: (folder ? 'fld_' : 'txt_') + Date.now() + '_' + Math.random().toString(36).slice(2),
      parentId,
      name: freeName(vfs, parentId, baseName, folder),
      type: folder ? 'folder' : 'text',
      icon: folder ? WIN7_ICONS.folder : WIN7_ICONS.notepadDoc,
      sizeBytes: folder ? 0 : new Blob([content]).size,
      modifiedAt: stamp(),
      content,
    };
    setVfs(prev => [...prev, { ...created, name: freeName(prev, parentId, baseName, folder) }]);
    return created;
  }, [vfs]);

  const createFolder = useCallback((parentId: string, baseName = '新建文件夹') =>
    createItem(parentId, baseName), [createItem]);

  const createTextFile = useCallback((parentId: string, baseName = '新建文本文档.txt', content = '') =>
    createItem(parentId, baseName, content), [createItem]);

  const updateFileContent = useCallback((nodeId: string, content: string) => {
    setVfs(prev =>
      prev.map(n =>
        n.id === nodeId
          ? { ...n, content, sizeBytes: new Blob([content]).size, modifiedAt: stamp() }
          : n
      )
    );
  }, []);

  const renameNode = useCallback((nodeId: string, newName: string) => {
    const trimmed = newName.trim();
    const target = vfs.find(n => n.id === nodeId);
    if (!target || !validName(trimmed) || vfs.some(n => n.parentId === target.parentId &&
        n.id !== nodeId && n.name.toLowerCase() === trimmed.toLowerCase())) return;
    setVfs(prev => prev.map(n => (n.id === nodeId && !n.readonly ? { ...n, name: trimmed } : n)));
  }, [vfs]);

  const deleteNode = useCallback((nodeId: string) => {
    win7Sound.play('recycle');
    setVfs(prev => {
      const target = prev.find(n => n.id === nodeId);
      if (!target || target.readonly) return prev;
      if (target.parentId === 'root_recycle') {
        const removed = descendants(prev, nodeId);
        return prev.filter(n => !removed.has(n.id));
      }
      return prev.map(n =>
        n.id === nodeId
          ? { ...n, originalParentId: n.parentId, parentId: 'root_recycle', deletedAt: stamp() }
          : n
      );
    });
  }, []);

  const restoreNode = useCallback((nodeId: string) => {
    win7Sound.play('restore');
    setVfs(prev => {
      const removed = descendants(prev, 'root_recycle');
      return prev.map(n => {
        if (n.id !== nodeId || n.parentId !== 'root_recycle') return n;
        const parentId = n.originalParentId && !removed.has(n.originalParentId) &&
          prev.some(p => p.id === n.originalParentId) ? n.originalParentId : 'folder_desktop';
        return { ...n, parentId, name: freeName(prev, parentId, n.name, n.type === 'folder'),
          originalParentId: undefined, deletedAt: undefined };
      });
    });
  }, []);

  const emptyRecycleBin = useCallback(() => {
    win7Sound.play('recycle');
    setVfs(prev => {
      const removed = descendants(prev, 'root_recycle');
      return prev.filter(n => n.id === 'root_recycle' || !removed.has(n.id));
    });
  }, []);

  const pasteClipboard = useCallback(
    (targetParentId: string) => {
      if (!clipboard || clipboard.nodeIds.length === 0) return;
      setVfs(prev => {
        const disk = new Disk(prev, targetParentId);
        try {
          for (const id of clipboard.nodeIds) {
            const src = disk.byId(id);
            if (!src || src.readonly || descendants(prev, id).has(targetParentId)) continue;
            if (clipboard.mode === 'cut' && src.parentId === targetParentId) continue;
            const name = freeName(disk.nodes, targetParentId, src.name, src.type === 'folder', true);
            disk.transfer(src, name, clipboard.mode === 'cut' ? 'move' : 'xcopy');
          }
          return disk.nodes;
        } catch {
          return prev;
        }
      });
      if (clipboard.mode === 'cut') setClipboard(null);
    },
    [clipboard]
  );

  // Settings & Theme
  const updateSettings = useCallback((patch: Partial<DesktopSettings>) => {
    setSettings(prev => ({ ...prev, ...patch }));
  }, []);

  const applyTheme = useCallback((themeId: string) => {
    const theme = WIN7_THEMES.find(t => t.id === themeId);
    if (!theme) return;
    setSettings(prev => ({
      ...prev,
      wallpaperId: theme.wallpaperId,
      aeroColorId: theme.colorId,
      glassTransparency: theme.glassTransparency,
      soundEnabled: theme.soundScheme === 'default',
    }));
    win7Sound.play('ding');
  }, []);

  const refreshDesktop = useCallback(() => {
    setDesktopRefreshTick(t => t + 1);
  }, []);

  const togglePinApp = useCallback((app: AppId | 'qq') => {
    setPinnedApps(prev => (prev.includes(app) ? prev.filter(a => a !== app) : [...prev, app]));
  }, []);

  const setAeroPeek = useCallback((active: boolean) => {
    if (active) {
      document.documentElement.classList.add('win7-aero-peek');
    } else {
      document.documentElement.classList.remove('win7-aero-peek');
    }
  }, []);

  const powerTimer = useRef<number | undefined>(undefined);
  const schedulePower = (action: 'shutdown' | 'restarting' | 'cancel', seconds: number) => {
    clearTimeout(powerTimer.current);
    powerTimer.current = undefined;
    if (action === 'cancel') return;
    if (!seconds) setPowerMode(action);
    else powerTimer.current = window.setTimeout(() => setPowerMode(action), seconds * 1000);
  };
  useEffect(() => {
    if (powerMode !== 'desktop') {
      clearTimeout(powerTimer.current);
      setContextMenu(null);
      setAltTabOpen(false);
      (document.activeElement as HTMLElement)?.blur?.();
    }
    return () => clearTimeout(powerTimer.current);
  }, [powerMode]);

  // Global keyboard shortcuts (Win+R simulated via Alt+R, Alt+Tab switcher, Escape closes menus)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (powerMode !== 'desktop') return;
      if (e.key === 'Escape') {
        setContextMenu(null);
        setAltTabOpen(false);
      }
      if (e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        openApp('run');
      }
      if (e.ctrlKey && e.altKey && e.code === 'KeyT' && activeWindowId && !e.repeat) {
        e.preventDefault();
        toggleAlwaysOnTop(activeWindowId);
      }
      if(e.altKey&&e.key==="F4"&&activeWindowId){
        e.preventDefault();closeWindow(activeWindowId);
      }
      if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        setAltTabOpen(prev => !prev);
      }
      if (e.ctrlKey && e.shiftKey && e.key === 'Escape') {
        e.preventDefault();
        openApp('taskmgr');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openApp, powerMode, activeWindowId, closeWindow, toggleAlwaysOnTop]);

  // Keep recycle bin icon in sync (empty vs full)
  const recycleHasItems = vfs.some(n => n.parentId === 'root_recycle');
  const syncedVfs = React.useMemo(() => {
    const recycleIcon = recycleHasItems ? WIN7_ICONS.recycleFull : WIN7_ICONS.recycleEmpty;
    return vfs.map(n =>
      n.id === 'desk_recycle' || n.id === 'root_recycle' ? { ...n, icon: recycleIcon } : n
    );
  }, [vfs, recycleHasItems]);

  return (
    <OSContext.Provider
      value={{
        windows,
        activeWindowId,
        openApp,
        openVfsNode,
        focusQQ,
        focusWindow,
        toggleAlwaysOnTop,
        closeWindow,
        minimizeWindow,
        toggleMaximizeWindow,
        updateWindowBounds,
        updateWindowPayload,
        setWindowTitle,
        snapWindow,
        cascadeWindows,
        stackWindows,
        sideBySideWindows,
        toggleShowDesktop,
        minimizeAllWindows,
        snapPreview,
        setSnapPreview,
        vfs: syncedVfs,
        commitFiles: setVfs,
        schedulePower,
        createFolder,
        createTextFile,
        updateFileContent,
        renameNode,
        deleteNode,
        restoreNode,
        emptyRecycleBin,
        clipboard,
        setClipboard,
        pasteClipboard,
        settings:effective, system,setSystem,record,save,positions,setPositions,
        updateSettings,
        applyTheme,
        refreshDesktop,
        desktopRefreshTick,
        contextMenu,
        openContextMenu,
        closeContextMenu,
        notifications,
        activeToast,
        notify,
        dismissToast,
        clearNotifications,
        powerMode,
        setPowerMode,
        pinnedApps,
        togglePinApp,
        isQQLoggedIn,
        setIsQQLoggedIn,
        isQQChatOpen,
        setIsQQChatOpen,
        unreadMailCount,
        setUnreadMailCount,
        setAeroPeek,
        altTabOpen,
        setAltTabOpen,
      }}
    >
      {children}
    </OSContext.Provider>
  );
};

export function getWallpaperUrl(wallpaperId: string): string {
  if (/^\/(?:keepsakes|win7)\/[a-zA-Z0-9_./-]+$/i.test(wallpaperId)) return wallpaperId;
  return (WIN7_WALLPAPERS.find(w => w.id === wallpaperId) || WIN7_WALLPAPERS[0]).url;
}
