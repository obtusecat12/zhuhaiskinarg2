import { WIN7_ICONS } from './assets';
import { keepsakes } from './keepsakes';
import { VfsNode } from './types';

export const INITIAL_VFS: VfsNode[] = [
  // Root Virtual Nodes
  {
    id: 'root_computer',
    parentId: null,
    name: '计算机',
    type: 'system',
    icon: WIN7_ICONS.computer,
    sizeBytes: 0,
    modifiedAt: '2016/10/18 09:00',
    readonly: true,
  },
  {
    id: 'root_network',
    parentId: null,
    name: '网络',
    type: 'system',
    icon: WIN7_ICONS.network,
    sizeBytes: 0,
    modifiedAt: '2016/10/18 09:00',
    readonly: true,
  },
  {
    id: 'root_recycle',
    parentId: null,
    name: '回收站',
    type: 'system',
    icon: WIN7_ICONS.recycleFull,
    sizeBytes: 0,
    modifiedAt: '2016/12/12 22:15',
    readonly: true,
  },

  // Drives under Computer
  {
    id: 'drive_c',
    parentId: 'root_computer',
    name: '本地磁盘 (C:)',
    type: 'drive',
    icon: WIN7_ICONS.driveC,
    sizeBytes: 0,
    modifiedAt: '2016/12/13 07:20',
    driveLetter: 'C:',
    driveTotalGb: 119,
    driveUsedGb: 78.4,
    readonly: true,
  },
  {
    id: 'drive_d',
    parentId: 'root_computer',
    name: '本地磁盘 (D:)',
    type: 'drive',
    icon: WIN7_ICONS.driveD,
    sizeBytes: 0,
    modifiedAt: '2016/12/11 19:40',
    driveLetter: 'D:',
    driveTotalGb: 346,
    driveUsedGb: 184.6,
    readonly: true,
  },
  {
    id: 'drive_e',
    parentId: 'root_computer',
    name: 'DVD RW 驱动器 (E:)',
    type: 'drive',
    icon: WIN7_ICONS.driveDvd,
    sizeBytes: 0,
    modifiedAt: '2016/09/01 10:00',
    driveLetter: 'E:',
    driveTotalGb: 4.7,
    driveUsedGb: 0,
    readonly: true,
  },

  // C: standard Windows 7 folders
  {
    id: 'c_windows',
    parentId: 'drive_c',
    name: 'Windows',
    type: 'folder',
    icon: WIN7_ICONS.folder,
    sizeBytes: 0,
    modifiedAt: '2016/11/10 14:22',
    readonly: true,
  },
  {
    id: 'c_program_files',
    parentId: 'drive_c',
    name: 'Program Files',
    type: 'folder',
    icon: WIN7_ICONS.folder,
    sizeBytes: 0,
    modifiedAt: '2016/12/02 18:10',
    readonly: true,
  },
  {
    id: 'c_program_files_x86',
    parentId: 'drive_c',
    name: 'Program Files (x86)',
    type: 'folder',
    icon: WIN7_ICONS.folder,
    sizeBytes: 0,
    modifiedAt: '2016/12/05 11:04',
    readonly: true,
  },
  {
    id: 'c_users',
    parentId: 'drive_c',
    name: 'Users',
    type: 'folder',
    icon: WIN7_ICONS.folder,
    sizeBytes: 0,
    modifiedAt: '2016/09/03 08:30',
    readonly: true,
  },
  {
    id: 'user_home',
    parentId: 'c_users',
    name: 'Administrator',
    type: 'folder',
    icon: WIN7_ICONS.folderUser,
    sizeBytes: 0,
    modifiedAt: '2016/12/13 07:20',
    readonly: true,
  },

  // Standard User Libraries
  {
    id: 'folder_desktop',
    parentId: 'user_home',
    name: '桌面',
    type: 'folder',
    icon: WIN7_ICONS.folderDesktop,
    sizeBytes: 0,
    modifiedAt: '2016/12/13 07:20',
    readonly: true,
  },
  {
    id: 'folder_documents',
    parentId: 'user_home',
    name: '文档',
    type: 'folder',
    icon: WIN7_ICONS.folderDocs,
    sizeBytes: 0,
    modifiedAt: '2016/12/12 23:05',
    readonly: true,
  },
  {
    id: 'folder_pictures',
    parentId: 'user_home',
    name: '图片',
    type: 'folder',
    icon: WIN7_ICONS.folderPictures,
    sizeBytes: 0,
    modifiedAt: '2016/12/08 16:40',
    readonly: true,
  },
  {
    id: 'folder_music',
    parentId: 'user_home',
    name: '音乐',
    type: 'folder',
    icon: WIN7_ICONS.folderMusic,
    sizeBytes: 0,
    modifiedAt: '2016/11/20 21:15',
    readonly: true,
  },
  {
    id: 'folder_videos',
    parentId: 'user_home',
    name: '视频',
    type: 'folder',
    icon: WIN7_ICONS.folderVideos,
    sizeBytes: 0,
    modifiedAt: '2016/10/04 12:30',
    readonly: true,
  },
  {
    id: 'folder_downloads',
    parentId: 'user_home',
    name: '下载',
    type: 'folder',
    icon: WIN7_ICONS.folderDownloads,
    sizeBytes: 0,
    modifiedAt: '2016/12/12 20:10',
    readonly: true,
  },

  // Desktop Items (preserving exact original desktop icons + Mail)
  {
    id: 'desk_computer',
    parentId: 'folder_desktop',
    name: '计算机',
    type: 'system',
    icon: WIN7_ICONS.computer,
    sizeBytes: 0,
    modifiedAt: '2016/09/01 08:00',
    targetApp: 'explorer',
    targetPayload: { folderId: 'root_computer' },
    readonly: true,
  },
  {
    id: 'desk_network',
    parentId: 'folder_desktop',
    name: '网络',
    type: 'system',
    icon: WIN7_ICONS.network,
    sizeBytes: 0,
    modifiedAt: '2016/09/01 08:00',
    targetApp: 'explorer',
    targetPayload: { folderId: 'root_network' },
    readonly: true,
  },
  {
    id: 'desk_recycle',
    parentId: 'folder_desktop',
    name: '回收站',
    type: 'system',
    icon: WIN7_ICONS.recycleFull,
    sizeBytes: 0,
    modifiedAt: '2016/12/12 22:15',
    targetApp: 'explorer',
    targetPayload: { folderId: 'root_recycle' },
    readonly: true,
  },
  {
    id: 'desk_school',
    parentId: 'folder_desktop',
    name: '学业',
    type: 'folder',
    icon: WIN7_ICONS.folderStudy,
    sizeBytes: 0,
    modifiedAt: '2016/12/12 18:42',
  },
  {
    id: 'desk_winrar0',
    parentId: 'folder_desktop',
    name: 'WinRAR',
    type: 'shortcut',
    icon: '/winrar/rar.png',
    isShortcut: true,
    sizeBytes: 1024,
    modifiedAt: '2016/10/26 11:02',
    targetApp: 'winrar',
    targetPayload: { mode: 0 },
  },
  {
    id: 'desk_video',
    parentId: 'folder_desktop',
    name: '阜阳回忆2014.MP4',
    type: 'video',
    icon: WIN7_ICONS.fileVideo,
    sizeBytes: 48291042,
    modifiedAt: '2014/08/19 21:06',
    targetApp: 'wmp',
    targetPayload: { trackId: 'fuyang2014' },
  },
  {
    id: 'desk_chrome',
    parentId: 'folder_desktop',
    name: '谷歌浏览器',
    type: 'shortcut',
    icon: WIN7_ICONS.chrome,
    isShortcut: true,
    sizeBytes: 2048,
    modifiedAt: '2016/09/15 11:20',
    targetApp: 'chrome',
  },
  {
    id: 'desk_guard0',
    parentId: 'folder_desktop',
    name: '360安全卫士',
    type: 'shortcut',
    icon: '/guard/guard.png',
    isShortcut: true,
    sizeBytes: 1024,
    modifiedAt: '2016/10/26 11:02',
    targetApp: 'guard',
    targetPayload: { mode: 0 },
  },
  {
    id: 'desk_ie',
    parentId: 'folder_desktop',
    name: 'Internet Explorer',
    type: 'shortcut',
    icon: WIN7_ICONS.ie,
    isShortcut: true,
    sizeBytes: 1840,
    modifiedAt: '2016/09/01 08:10',
    targetApp: 'ie',
  },
  {
    id: 'desk_qq',
    parentId: 'folder_desktop',
    name: '腾讯QQ',
    type: 'shortcut',
    icon: WIN7_ICONS.qq,
    isShortcut: true,
    sizeBytes: 2450,
    modifiedAt: '2016/10/03 19:33',
    targetApp: 'qq',
  },
  {
    id: 'desk_wps0',
    parentId: 'folder_desktop',
    name: 'WPS 文字',
    type: 'shortcut',
    icon: '/office/wps.png',
    isShortcut: true,
    sizeBytes: 1024,
    modifiedAt: '2016/10/26 11:02',
    targetApp: 'wps',
    targetPayload: { mode: 0 },
  },
  {
    id: 'desk_wps1',
    parentId: 'folder_desktop',
    name: 'WPS 表格',
    type: 'shortcut',
    icon: '/office/et.png',
    isShortcut: true,
    sizeBytes: 1024,
    modifiedAt: '2016/10/26 11:02',
    targetApp: 'wps',
    targetPayload: { mode: 1 },
  },
  {
    id: 'desk_wps2',
    parentId: 'folder_desktop',
    name: 'WPS 演示',
    type: 'shortcut',
    icon: '/office/wpp.png',
    isShortcut: true,
    sizeBytes: 1024,
    modifiedAt: '2016/10/26 11:02',
    targetApp: 'wps',
    targetPayload: { mode: 2 },
  },
  {
    id: 'desk_mail',
    parentId: 'folder_desktop',
    name: 'Windows Live Mail',
    type: 'shortcut',
    icon: WIN7_ICONS.mail,
    isShortcut: true,
    sizeBytes: 1920,
    modifiedAt: '2016/10/04 09:12',
    targetApp: 'mail',
  },

  // Standard clean files inside 桌面\学业
  {
    id: 'study_schedule',
    parentId: 'desk_school',
    name: '2016秋季课程表.txt',
    type: 'text',
    icon: WIN7_ICONS.notepadDoc,
    sizeBytes: 620,
    modifiedAt: '2016/09/05 10:15',
    content: `2016-2017 学年第一学期课程表
周一：1-2节 高等数学 | 5-6节 大学英语
周二：3-4节 数据结构与算法 | 7-8节 体育
周三：1-2节 操作系统原理 | 5-6节 线性代数
周四：3-4节 计算机网络 | 晚自习
周五：1-2节 上机实验`,
  },
  {
    id: 'study_notes',
    parentId: 'desk_school',
    name: '期末复习提纲.txt',
    type: 'text',
    icon: WIN7_ICONS.notepadDoc,
    sizeBytes: 480,
    modifiedAt: '2016/12/10 20:30',
    content: `2016年秋季学期期末复习重点
1. 操作系统：进程调度、死锁检测、虚拟内存分页置换算法
2. 计算机网络：TCP 三次握手与四次挥手、子网划分
3. 线性代数：特征值与特征向量、正交矩阵`,
  },

  // Standard clean files inside 文档
  {
    id: 'doc_readme',
    parentId: 'folder_documents',
    name: '新建文本文档.txt',
    type: 'text',
    icon: WIN7_ICONS.notepadDoc,
    sizeBytes: 128,
    modifiedAt: '2016/11/18 14:20',
    content: 'Windows 7 记事本文档示例。\n可以在此输入并保存文本内容。',
  },

  // Standard Windows 7 Sample Pictures
  {
    id: 'pic_1',
    parentId: 'folder_pictures',
    name: '自然风光.jpg',
    type: 'image',
    icon: WIN7_ICONS.fileImage,
    sizeBytes: 312400,
    modifiedAt: '2009/07/14 01:00',
    mediaUrl: '/win7/wallpapers/nature_1.jpg',
  },
  {
    id: 'pic_2',
    parentId: 'folder_pictures',
    name: '海岸落日.jpg',
    type: 'image',
    icon: WIN7_ICONS.fileImage,
    sizeBytes: 428900,
    modifiedAt: '2009/07/14 01:00',
    mediaUrl: '/win7/wallpapers/landscape_1.jpg',
  },
  {
    id: 'pic_3',
    parentId: 'folder_pictures',
    name: '现代建筑.jpg',
    type: 'image',
    icon: WIN7_ICONS.fileImage,
    sizeBytes: 389100,
    modifiedAt: '2009/07/14 01:00',
    mediaUrl: '/win7/wallpapers/arch_1.jpg',
  },
  {
    id: 'pic_4',
    parentId: 'folder_pictures',
    name: '海湾景色.jpg',
    type: 'image',
    icon: WIN7_ICONS.fileImage,
    sizeBytes: 356200,
    modifiedAt: '2009/07/14 01:00',
    mediaUrl: '/win7/wallpapers/scenes_1.jpg',
  },

  // Standard Windows 7 Sample Music
  {
    id: 'mus_1',
    parentId: 'folder_music',
    name: 'Windows 7 启动音效.wav',
    type: 'audio',
    icon: WIN7_ICONS.fileMusic,
    sizeBytes: 157412,
    modifiedAt: '2009/07/14 01:00',
    mediaUrl: '/win7/sounds/logon.wav',
    targetApp: 'wmp',
    targetPayload: { trackId: 'win7_logon' },
  },
  {
    id: 'mus_2',
    parentId: 'folder_music',
    name: 'Windows 通知音.wav',
    type: 'audio',
    icon: WIN7_ICONS.fileMusic,
    sizeBytes: 228396,
    modifiedAt: '2009/07/14 01:00',
    mediaUrl: '/win7/sounds/notify.wav',
    targetApp: 'wmp',
    targetPayload: { trackId: 'win7_notify' },
  },

  // Videos
  {
    id: 'vid_1',
    parentId: 'folder_videos',
    name: '阜阳回忆2014.MP4',
    type: 'video',
    icon: WIN7_ICONS.fileVideo,
    sizeBytes: 48291042,
    modifiedAt: '2014/08/19 21:06',
    targetApp: 'wmp',
    targetPayload: { trackId: 'fuyang2014' },
  },

  // Downloads
  {
    id: 'dl_1',
    parentId: 'folder_downloads',
    name: 'ChromeSetup.exe',
    type: 'exe',
    icon: WIN7_ICONS.chrome,
    sizeBytes: 44820480,
    modifiedAt: '2016/09/15 11:18',
    targetApp: 'chrome',
  },
  {
    id: 'dl_2',
    parentId: 'folder_downloads',
    name: 'QQ8.4.exe',
    type: 'exe',
    icon: WIN7_ICONS.qq,
    sizeBytes: 61248000,
    modifiedAt: '2016/10/03 19:20',
    targetApp: 'qq',
  },

  // D: Drive folders
  {
    id: 'd_software',
    parentId: 'drive_d',
    name: 'Software',
    type: 'folder',
    icon: WIN7_ICONS.folder,
    sizeBytes: 0,
    modifiedAt: '2016/11/12 15:20',
  },
  {
    id: 'd_backup',
    parentId: 'drive_d',
    name: 'Backup',
    type: 'folder',
    icon: WIN7_ICONS.folder,
    sizeBytes: 0,
    modifiedAt: '2016/11/15 17:02',
  },

  // Normal item in Recycle Bin
  {
    id: 'rec_1',
    parentId: 'root_recycle',
    originalParentId: 'folder_documents',
    name: '临时草稿.txt',
    type: 'text',
    icon: WIN7_ICONS.notepadDoc,
    sizeBytes: 120,
    modifiedAt: '2016/12/08 16:12',
    deletedAt: '2016/12/11 19:02',
    content: '临时记录文件，已删除。',
  },
  ...keepsakes,
];

export function formatFileSize(bytes: number): string {
  if (bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} 字节`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function getNodeTypeLabel(type: VfsNode['type']): string {
  switch (type) {
    case 'folder': return '文件夹';
    case 'text': return '文本文档';
    case 'image': return '图片';
    case 'document': return 'Office 文档';
    case 'archive': return 'ZIP 压缩文件';
    case 'video': return 'MP4 视频';
    case 'audio': return 'WAVE 音频';
    case 'shortcut': return '快捷方式';
    case 'exe': return '应用程序';
    case 'drive': return '本地磁盘';
    case 'system': return '系统文件夹';
    default: return '文件';
  }
}

export function getNodePath(nodes: VfsNode[], nodeId: string): VfsNode[] {
  const map = new Map(nodes.map(n => [n.id, n]));
  const chain: VfsNode[] = [];
  let cur = map.get(nodeId);
  let guard = 0;
  while (cur && guard < 20) {
    chain.unshift(cur);
    cur = cur.parentId ? map.get(cur.parentId) : undefined;
    guard++;
  }
  return chain;
}

export function getNodePathString(nodes: VfsNode[], nodeId: string): string {
  if (nodeId === 'root_computer') return '计算机';
  if (nodeId === 'root_network') return '网络';
  if (nodeId === 'root_recycle') return '回收站';
  const chain = getNodePath(nodes, nodeId);
  const parts = chain.map(n => {
    if (n.id === 'drive_c') return 'C:';
    if (n.id === 'drive_d') return 'D:';
    if (n.id === 'drive_e') return 'E:';
    if (n.id === 'root_computer') return '';
    return n.name;
  }).filter(Boolean);
  return parts.join('\\') || '计算机';
}
