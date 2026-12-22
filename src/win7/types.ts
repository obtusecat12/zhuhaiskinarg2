export type AppId = import('./maintenance').ToolID | import('./admin/model').ConsoleID
  | 'winrar'
  | 'chrome'
  | 'ie'
  | 'mail'
  | 'explorer'
  | 'notepad'
  | 'cmd'
  | 'calc'
  | 'paint'
  | 'wmp'
  | 'photoviewer'
  | 'guard'
  | 'snipping'
  | 'minesweeper'
  | 'solitaire'
  | 'wordpad'
  | 'soundrecorder'
  | 'controlpanel'
  | 'personalize'
  | 'display'
  | 'system'
  | 'networkcenter'
  | 'soundsettings'
  | 'datetime'
  | 'wps'
  | 'taskmgr'
  | 'run'
  | 'winver'
  | 'gadgets'
  | 'properties'
  | 'taskbarprops'
  | 'help';

export interface WinWindow {
  alwaysOnTop?: boolean;
  pid: number;
  id: string;
  appId: AppId;
  title: string;
  icon: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  prevBounds?: { x: number; y: number; width: number; height: number };
  resizable?: boolean;
  canMaximize?: boolean;
  /** Chrome uses integrated Aero tabs inside the title bar */
  customTitleBar?: boolean;
  /** Payload passed to the app instance (e.g., folder path, file id, initial url, control panel page) */
  payload?: Record<string, any>;
}

export type VfsNodeType = 'folder' | 'text' | 'image' | 'video' | 'audio' | 'shortcut' | 'system' | 'drive' | 'exe' | 'document' | 'archive' | 'binary';

export interface VfsNode {
  id: string;
  parentId: string | null;
  name: string;
  type: VfsNodeType;
  icon: string;
  isShortcut?: boolean;
  sizeBytes: number;
  modifiedAt: string;
  content?: string;
  bytes?: Uint8Array<ArrayBuffer>;
  mediaUrl?: string;
  targetApp?: AppId | 'qq';
  targetPayload?: Record<string, any>;
  /** For recycled items so they can be restored */
  originalParentId?: string | null;
  deletedAt?: string;
  readonly?: boolean;
  /** Drive-specific metadata */
  driveTotalGb?: number;
  driveUsedGb?: number;
  driveLetter?: string;
  gapMb?: number;
  volumeLabel?: string;
  userVolume?: boolean;
}

export interface ContextMenuItem {
  id?: string;
  label?: string;
  icon?: string;
  shortcut?: string;
  bold?: boolean;
  disabled?: boolean;
  checked?: boolean;
  radio?: boolean;
  dividerAfter?: boolean;
  onClick?: () => void;
  submenu?: ContextMenuItem[];
}

export interface DesktopSettings {
  pinNewWindows?: boolean;
  disableAds?: boolean;
  wallpaperId: string;
  wallpaperFit: 'cover' | 'contain' | 'stretch' | 'tile' | 'center';
  aeroColorId: string;
  colorIntensity: number; // 30..100
  glassTransparency: boolean;
  iconSize: 'large' | 'medium' | 'small';
  autoArrange: boolean;
  alignToGrid: boolean;
  showDesktopIcons: boolean;
  showGadgets: boolean;
  brightness: number; // 35..100
  powerPlan: 'balanced' | 'powersaver' | 'highperf';
  volume: number; // 0..100
  muted: boolean;
  soundEnabled: boolean;
  activeWifi: string;
  wifiConnected: boolean;
  taskbarLocked: boolean;
  taskbarSmallIcons: boolean;
  resolution: string;
  imeMode: 'CH' | 'EN';
  activeGadgets: string[];
  stickyNoteText: string;
  stickyNoteColor: 'yellow' | 'blue' | 'pink' | 'green';
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  icon?: string;
  time: string;
}

export type PowerScreenMode = 'desktop' | 'locked' | 'shutdown' | 'restarting' | 'sleep' | 'bsod';
