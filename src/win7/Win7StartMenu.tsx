import {descendants} from "./cmd/files";
import {utilities} from './maintenance'
import {adminApps} from './admin/model'
import React, { useState, useMemo } from 'react';
import { useOS } from './OSContext';
import { WIN7_ICONS } from './assets';
import { AppId } from './types';

interface Win7StartMenuProps {
  onClose: () => void;
}

interface StartAppItem {
  id: string;
  name: string;
  icon: string;
  action: () => void;
  jumpItems?: { label: string; icon?: string; action: () => void }[];
}

export const Win7StartMenu: React.FC<Win7StartMenuProps> = ({ onClose }) => {
  const {system}=useOS()
  const removed=system.maintenance.removed
  const { openApp, openVfsNode, vfs, setPowerMode, notify } = useOS();
  const [resultIndex,highlight]=useState(0)
  const hidden=useMemo(()=>descendants(vfs,"root_recycle"),[vfs])
  const [search, setSearch] = useState('');
  const [allProgramsMode, setAllProgramsMode] = useState(false);
  const [expandedFolder, setExpandedFolder] = useState<string | null>('accessories');
  const [hoveredJumpId, setHoveredJumpId] = useState<string | null>(null);
  const [hoveredRightIcon, setHoveredRightIcon] = useState<string | null>(null);
  const [powerMenuOpen, setPowerMenuOpen] = useState(false);

  const launch = (fn: () => void) => {
    fn();
    onClose();
  };

  const pinnedList: StartAppItem[] = useMemo(
    () => [
      {
        id: 'chrome',
        name: 'Google Chrome',
        icon: WIN7_ICONS.chrome,
        action: () => openApp('chrome'),
        jumpItems: [
          {
            label: 'Google (google.com)',
            icon: WIN7_ICONS.favorites,
            action: () => openApp('chrome', { initialUrl: 'https://www.google.com/' }),
          },
          {
            label: '百度 (baidu.com)',
            icon: WIN7_ICONS.favorites,
            action: () => openApp('chrome', { initialUrl: 'https://www.baidu.com/' }),
          },
          {
            label: '打开新标签页',
            icon: WIN7_ICONS.chrome,
            action: () => openApp('chrome', { initialUrl: 'chrome://newtab' }),
          },
        ],
      },
      {
        id: 'mail',
        name: 'Windows Live Mail',
        icon: WIN7_ICONS.mail,
        action: () => openApp('mail'),
        jumpItems: [
          { label: '收件箱 (未读邮件)', icon: WIN7_ICONS.mail, action: () => openApp('mail', { folder: 'inbox' }) },
          { label: '撰写新邮件', icon: WIN7_ICONS.notepadDoc, action: () => openApp('mail', { compose: true }) },
        ],
      },
      {
        id: 'qq',
        name: '腾讯 QQ 2016',
        icon: WIN7_ICONS.qq,
        action: () => {
          if ((window as any).openQQApplet) (window as any).openQQApplet();
        },
      },
      {
        id: 'explorer',
        name: '文件资源管理器',
        icon: WIN7_ICONS.explorer,
        action: () => openApp('explorer', { folderId: 'root_computer', title: '计算机' }),
        jumpItems: [
          { label: '杂七杂八 (桌面)', icon: WIN7_ICONS.folderStudy, action: () => openApp('explorer', { folderId: 'desk_misc', title: '杂七杂八' }) },
          { label: '文档', icon: WIN7_ICONS.folderDocs, action: () => openApp('explorer', { folderId: 'folder_documents', title: '文档' }) },
          { label: '下载', icon: WIN7_ICONS.folderDownloads, action: () => openApp('explorer', { folderId: 'folder_downloads', title: '下载' }) },
          { label: '回收站', icon: WIN7_ICONS.recycleFull, action: () => openApp('explorer', { folderId: 'root_recycle', title: '回收站' }) },
        ],
      },
      {
        id: 'notepad',
        name: '记事本',
        icon: WIN7_ICONS.notepad,
        action: () => openApp('notepad'),
        jumpItems:vfs.filter(n=>n.type==="text"&&!hidden.has(n.id)).sort((a,b)=>b.modifiedAt.localeCompare(a.modifiedAt)).slice(0,7).map(n=>({label:n.name,icon:WIN7_ICONS.notepadDoc,action:()=>openVfsNode(n)}))
      },
      {
        id: 'wmp',
        name: 'Windows Media Player',
        icon: WIN7_ICONS.wmp,
        action: () => openApp('wmp'),
        jumpItems: [
          { label: 'MOV_20140819.MP4', icon: WIN7_ICONS.fileVideo, action: () => openApp('wmp', { trackId: 'camera2014' }) },
          { label: 'Windows 7 启动音效.wav', icon: WIN7_ICONS.fileMusic, action: () => openApp('wmp', { trackId: 'win7_logon' }) },
        ],
      },
      { id: 'calc', name: '计算器', icon: WIN7_ICONS.calc, action: () => openApp('calc') },
      { id: 'paint', name: '画图', icon: WIN7_ICONS.paint, action: () => openApp('paint') },
      { id: 'cmd', name: '命令提示符', icon: WIN7_ICONS.cmd, action: () => openApp('cmd') },
      { id: 'snipping', name: '截图工具', icon: WIN7_ICONS.snipping, action: () => openApp('snipping') },
    ],
    [openApp,vfs,hidden,openVfsNode]
  );

  const fullList: { id: string; name: string; icon: string; appId?: AppId; onClick?: () => void }[] = useMemo(
    () => [
      { id: 'winrar', name: 'WinRAR', icon: '/winrar/rar.png', appId: 'winrar' },
      { id: 'ie', name: 'Internet Explorer', icon: WIN7_ICONS.ie, appId: 'ie' },
      { id: 'chrome', name: 'Google Chrome', icon: WIN7_ICONS.chrome, appId: 'chrome' },
      { id: 'mail', name: 'Windows Live Mail', icon: WIN7_ICONS.mail, appId: 'mail' },
      { id: 'guard', name: '360安全卫士', icon: '/guard/guard.png', appId: 'guard' },
      { id: 'wmp', name: 'Windows Media Player', icon: WIN7_ICONS.wmp, appId: 'wmp' },
      { id: 'photoviewer', name: 'Windows 照片查看器', icon: WIN7_ICONS.photoViewer, appId: 'photoviewer' },
      { id: 'gadgets', name: '桌面小工具库', icon: WIN7_ICONS.themes, appId: 'gadgets' },
      { id: 'wps', name: 'WPS Office 2016', icon: '/office/wps.png', appId: 'wps' },
      ...adminApps,...utilities,
      { id: 'winver', name: '关于 Windows', icon: WIN7_ICONS.win7Flag, appId: 'winver' },
    ],
    []
  );

  const pinnedApps=pinnedList.filter(a=>!removed.includes(a.id))
  const allProgramApps=fullList.filter(a=>!removed.includes(a.id))
  const accessoryItems = [
    {name:'屏幕键盘',icon:'/edition/shell/osk.png',action:()=>openApp('osk')},
    { name: '记事本', icon: WIN7_ICONS.notepad, action: () => openApp('notepad') },
    { name: '写字板', icon: WIN7_ICONS.wordpad, action: () => openApp('wordpad') },
    { name: '计算器', icon: WIN7_ICONS.calc, action: () => openApp('calc') },
    { name: '画图', icon: WIN7_ICONS.paint, action: () => openApp('paint') },
    { name: '截图工具', icon: WIN7_ICONS.snipping, action: () => openApp('snipping') },
    { name: '录音机', icon: WIN7_ICONS.soundRecorder, action: () => openApp('soundrecorder') },
    { name: '命令提示符', icon: WIN7_ICONS.cmd, action: () => openApp('cmd') },
    { name: '运行', icon: WIN7_ICONS.runDialog, action: () => openApp('run') },
    { name: 'Windows 任务管理器', icon: WIN7_ICONS.performance, action: () => openApp('taskmgr') },
  ];

  const gameItems = [
    { name: '纸牌 (Solitaire)', icon: WIN7_ICONS.solitaire, action: () => openApp('solitaire') },
    { name: '扫雷 (Minesweeper)', icon: WIN7_ICONS.games, action: () => openApp('minesweeper') },
  ];

  // Search results combining apps + VFS files
  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    const matchedApps = [
      ...pinnedApps,
      ...allProgramApps.map(a => ({
        id: a.id,
        name: a.name,
        icon: a.icon,
        action: () => (a.appId ? openApp(a.appId) : a.onClick?.()),
      })),
      { id: 'solitaire', name: '纸牌 (Solitaire)', icon: WIN7_ICONS.solitaire, action: () => openApp('solitaire') },
      { id: 'wordpad', name: '写字板 (WordPad)', icon: WIN7_ICONS.wordpad, action: () => openApp('wordpad') },
      { id: 'soundrecorder', name: '录音机 (Sound Recorder)', icon: WIN7_ICONS.soundRecorder, action: () => openApp('soundrecorder') },
      { id: 'minesweeper', name: '扫雷', icon: WIN7_ICONS.games, action: () => openApp('minesweeper') },
      { id: 'controlpanel', name: '控制面板', icon: WIN7_ICONS.controlPanel, action: () => openApp('controlpanel') },
      { id: 'personalize', name: '个性化 / 主题', icon: WIN7_ICONS.personalize, action: () => openApp('personalize') },
      { id: 'display', name: '屏幕分辨率', icon: WIN7_ICONS.display, action: () => openApp('display') },
      { id: 'taskmgr', name: '任务管理器', icon: WIN7_ICONS.performance, action: () => openApp('taskmgr') },
      { id: 'run', name: '运行 (Run)', icon: WIN7_ICONS.runDialog, action: () => openApp('run') },
    ].filter((a, i, arr) => arr.findIndex(x => x.id === a.id) === i && (a.name.toLowerCase().includes(q)||a.id===q.replace(/\.exe$/,"")||[...adminApps,...utilities].some(app=>app.id===a.id&&app.command.includes(q))));

    const matchedFiles = vfs
      .filter(n => !hidden.has(n.id) && (n.name.toLowerCase().includes(q)||(n.type==="text"&&n.content?.slice(0,65536).toLowerCase().includes(q))))
      .slice(0, 8);

    return { matchedApps, matchedFiles };
  }, [search, pinnedApps, allProgramApps, vfs, openApp]);

  const activeJumpApp = pinnedApps.find(a => a.id === hoveredJumpId && a.jumpItems);

  const rightLinks = [
    {
      label: 'Administrator',
      icon: WIN7_ICONS.logonAvatar,
      isUser: true,
      dividerAfter: true,
      action: () => openApp('explorer', { folderId: 'user_home', title: 'Administrator' }),
    },
    {
      label: '文档',
      icon: WIN7_ICONS.folderDocs,
      action: () => openApp('explorer', { folderId: 'folder_documents', title: '文档' }),
    },
    {
      label: '图片',
      icon: WIN7_ICONS.folderPictures,
      action: () => openApp('explorer', { folderId: 'folder_pictures', title: '图片' }),
    },
    {
      label: '音乐',
      icon: WIN7_ICONS.folderMusic,
      action: () => openApp('explorer', { folderId: 'folder_music', title: '音乐' }),
    },
    {
      label: '游戏',
      icon: WIN7_ICONS.folderGames,
      dividerAfter: true,
      action: () => openApp('minesweeper'),
    },
    {
      label: '计算机',
      icon: WIN7_ICONS.computer,
      dividerAfter: true,
      action: () => openApp('explorer', { folderId: 'root_computer', title: '计算机' }),
    },
    {
      label: '控制面板',
      icon: WIN7_ICONS.controlPanel,
      action: () => openApp('controlpanel'),
    },
    {
      label: '设备和打印机',
      icon: WIN7_ICONS.devices,
      action: () => openApp('controlpanel', { page: 'devices' }),
    },
    {
      label: '默认程序',
      icon: WIN7_ICONS.defaultPrograms,
      action: () => openApp('controlpanel', { page: 'defaults' }),
    },
    {
      label: '帮助和支持',
      icon: WIN7_ICONS.help,
      action: () => openApp('help'),
    },
  ];

  const displayTopIcon = hoveredRightIcon || WIN7_ICONS.logonAvatar;
  const isShowingUserPic = !hoveredRightIcon || hoveredRightIcon === WIN7_ICONS.logonAvatar;

  return (
    <div
      className="win7-start-menu"
      onClick={e => e.stopPropagation()}
      onContextMenu={e => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {/* LEFT WHITE PANE */}
      <div className="win7-start-left">
        <div className="flex-1 overflow-y-auto has-scrollbar p-1.5 bg-white">
          {searchResults ? (
            <div className="flex flex-col gap-0.5">
              <div className="text-[11px] font-semibold text-[#1e395b] px-2 py-1 border-b border-[#d8e6f4] mb-1">
                程序 ({searchResults.matchedApps.length})
              </div>
              {searchResults.matchedApps.map((a,i) => (
                <div
                  key={a.id}
                  className={"win7-start-item cursor-pointer "+(resultIndex===i?"start-match":"")}
                  onClick={() => launch(a.action)}
                >
                  <img src={a.icon} alt="" className="w-5 h-5 object-contain" />
                  <span className="truncate">{a.name}</span>
                </div>
              ))}
              {searchResults.matchedFiles.length > 0 && (
                <>
                  <div className="text-[11px] font-semibold text-[#1e395b] px-2 py-1 border-b border-[#d8e6f4] mt-2 mb-1">
                    文件 ({searchResults.matchedFiles.length})
                  </div>
                  {searchResults.matchedFiles.map((n,i) => (
                    <div
                      key={n.id}
                      className={"win7-start-item cursor-pointer "+(resultIndex===i+searchResults.matchedApps.length?"start-match":"")}
                      onClick={() => launch(() => openVfsNode(n))}
                    >
                      <img src={n.icon} alt="" className="w-5 h-5 object-contain" />
                      <span className="truncate">{n.name}</span>
                    </div>
                  ))}
                </>
              )}
              {searchResults.matchedApps.length === 0 && searchResults.matchedFiles.length === 0 && (
                <div className="text-[12px] text-gray-500 p-4 text-center">没有与您的搜索匹配的项目。</div>
              )}
            </div>
          ) : allProgramsMode ? (
            <div className="flex flex-col gap-0.5 text-[12px]">
              {allProgramApps.map(app => (
                <div
                  key={app.id}
                  className="win7-start-item cursor-pointer !py-1"
                  onClick={() => launch(() => (app.appId ? openApp(app.appId) : app.onClick?.()))}
                >
                  <img src={app.icon} alt="" className="w-4 h-4 object-contain" />
                  <span className="truncate">{app.name}</span>
                </div>
              ))}

              {/* Folder: 附件 */}
              <div
                className="win7-start-item cursor-pointer !py-1 mt-1 font-medium"
                onClick={() => setExpandedFolder(expandedFolder === 'accessories' ? null : 'accessories')}
              >
                <img src={WIN7_ICONS.folder} alt="" className="w-4 h-4 object-contain" />
                <span className="flex-1">附件</span>
                <span className="text-[10px] text-gray-500">{expandedFolder === 'accessories' ? '▾' : '▸'}</span>
              </div>
              {expandedFolder === 'accessories' && (
                <div className="pl-5 flex flex-col gap-0.5">
                  {accessoryItems.map(item => (
                    <div
                      key={item.name}
                      className="win7-start-item cursor-pointer !py-1"
                      onClick={() => launch(item.action)}
                    >
                      <img src={item.icon} alt="" className="w-4 h-4 object-contain" />
                      <span className="truncate">{item.name}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Folder: 游戏 */}
              <div
                className="win7-start-item cursor-pointer !py-1 font-medium"
                onClick={() => setExpandedFolder(expandedFolder === 'games' ? null : 'games')}
              >
                <img src={WIN7_ICONS.folderGames} alt="" className="w-4 h-4 object-contain" />
                <span className="flex-1">游戏</span>
                <span className="text-[10px] text-gray-500">{expandedFolder === 'games' ? '▾' : '▸'}</span>
              </div>
              {expandedFolder === 'games' && (
                <div className="pl-5 flex flex-col gap-0.5">
                  {gameItems.map(item => (
                    <div
                      key={item.name}
                      className="win7-start-item cursor-pointer !py-1"
                      onClick={() => launch(item.action)}
                    >
                      <img src={item.icon} alt="" className="w-4 h-4 object-contain" />
                      <span className="truncate">{item.name}</span>
                    </div>
                  ))}
                </div>
              )}

              {!removed.includes('qq')&&<>
              <div
                className="win7-start-item cursor-pointer !py-1 font-medium"
                onClick={() => setExpandedFolder(expandedFolder === 'tencent' ? null : 'tencent')}
              >
                <img src={WIN7_ICONS.folder} alt="" className="w-4 h-4 object-contain" />
                <span className="flex-1">腾讯软件</span>
                <span className="text-[10px] text-gray-500">{expandedFolder === 'tencent' ? '▾' : '▸'}</span>
              </div>
              {expandedFolder === 'tencent' && (
                <div className="pl-5 flex flex-col gap-0.5">
                  <div
                    className="win7-start-item cursor-pointer !py-1"
                    onClick={() =>
                      launch(() => {
                        if ((window as any).openQQApplet) (window as any).openQQApplet();
                      })
                    }
                  >
                    <img src={WIN7_ICONS.qq} alt="" className="w-4 h-4 object-contain" />
                    <span>腾讯 QQ 2016</span>
                  </div>
                </div>
              )}</>}
            </div>
          ) : (
            <div className="flex flex-col gap-[1px]">
              {pinnedApps.map((app, idx) => (
                <React.Fragment key={app.id}>
                  <div
                    className="win7-start-item cursor-pointer"
                    onMouseEnter={() => setHoveredJumpId(app.jumpItems ? app.id : null)}
                    onClick={() => launch(app.action)}
                  >
                    <img src={app.icon} alt="" className="w-[24px] h-[24px] object-contain flex-shrink-0" draggable={false} />
                    <span className="flex-1 truncate text-[12px]">{app.name}</span>
                    {app.jumpItems && (
                      <span className="text-[8.5px] text-gray-500 pl-2 pr-0.5">▶</span>
                    )}
                  </div>
                  {idx === 2 && <div className="my-1 mx-2 border-t border-[#e2e6ec]" />}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {/* All Programs Toggle */}
        <div
          className="px-2.5 py-1 border-t border-[#dce4ee] bg-white hover:bg-[#e1f0fc] cursor-pointer flex items-center gap-2 text-[12px] text-[#111]"
          onMouseEnter={() => setHoveredJumpId(null)}
          onClick={() => {
            setSearch('');
            setAllProgramsMode(!allProgramsMode);
          }}
        >
          <span className="text-[9px] text-[#1c5998] pl-1">{allProgramsMode ? '◀' : '▶'}</span>
          <span>{allProgramsMode ? '返回' : '所有程序'}</span>
        </div>

        {/* Instant Search Box */}
        <div className="px-2 py-1.5 border-t border-[#ccd9e8] bg-[#eef3fa]">
          <div className="relative flex items-center">
            <div className="win7 w-full">
              <input
                type="search"
                value={search}
                onChange={e => {setSearch(e.target.value);highlight(0)}}
                onKeyDown={e=>{
                  if(e.nativeEvent.isComposing)return
                  if(e.key==="Escape"){e.preventDefault();if(search)setSearch("");else onClose();return}
                  if(!searchResults)return
                  const {matchedFiles,matchedApps}=searchResults
                  const total=matchedFiles.length+matchedApps.length
                  if(!total)return
                  if(e.key==="Enter"){
                    e.preventDefault()
                    const file=matchedFiles[resultIndex-matchedApps.length]
                    if(matchedApps[resultIndex])launch(matchedApps[resultIndex].action)
                    else if(file)launch(()=>openVfsNode(file))
                  }else if(e.key==="ArrowDown"||e.key==="ArrowUp"){
                    e.preventDefault();highlight((resultIndex+(e.key==="ArrowDown"?1:-1)+total)%total)
                    requestAnimationFrame(()=>document.querySelector(".start-match")?.scrollIntoView({block:"nearest"}))
                  }
                }}
                placeholder="搜索程序和文件"
                autoFocus
                className="w-full !h-[22px] !text-[12px] !pr-6 italic placeholder:italic"
              />
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT DARK AERO GLASS PANE OR JUMP LIST OVERLAY */}
      <div className="win7-start-right">
        {/* Floating Avatar Frame (or bare floating 3D icon on hover, matching real Win7 start_menu.png!) */}
        {isShowingUserPic ? (
          <div className="absolute -top-[26px] left-1/2 -translate-x-1/2 w-[58px] h-[58px] flex items-center justify-center z-20 pointer-events-none">
            <img
              src={WIN7_ICONS.logonAvatar}
              alt="Administrator"
              className="w-[46px] h-[46px] object-cover rounded-[2px]"
              draggable={false}
            />
            <img
              src={WIN7_ICONS.logonFrame}
              alt=""
              className="absolute inset-0 w-full h-full object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.55)]"
              draggable={false}
            />
          </div>
        ) : (
          <div className="absolute -top-[26px] left-1/2 -translate-x-1/2 w-[58px] h-[58px] flex items-center justify-center z-20 pointer-events-none">
            <img
              src={displayTopIcon}
              alt=""
              className="w-[50px] h-[50px] object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]"
              draggable={false}
            />
          </div>
        )}

        {/* Jump List Flyout over right pane if hovering an app with jump items */}
        {activeJumpApp && activeJumpApp.jumpItems ? (
          <div
            className="flex-1 bg-white rounded-[4px] border border-black/40 shadow-lg p-1.5 flex flex-col -mt-4 mb-2 overflow-y-auto"
            onMouseLeave={() => setHoveredJumpId(null)}
          >
            <div className="text-[11px] font-semibold text-[#1e395b] px-2 py-1 border-b border-[#d8e6f4] mb-1">
              常用 / 任务 - {activeJumpApp.name}
            </div>
            {activeJumpApp.jumpItems.map((ji, idx) => (
              <div
                key={idx}
                className="win7-start-item cursor-pointer !min-h-[24px] !py-1"
                onClick={() => launch(ji.action)}
              >
                {ji.icon && <img src={ji.icon} alt="" className="w-4 h-4 object-contain flex-shrink-0" />}
                <span className="truncate text-[11.5px]">{ji.label}</span>
              </div>
            ))}
          </div>
        ) : (
          <div
            className="flex-1 flex flex-col gap-[1px]"
            onMouseLeave={() => setHoveredRightIcon(null)}
          >
            {rightLinks.map(item => (
              <React.Fragment key={item.label}>
                <div
                  className="win7-start-right-link cursor-pointer"
                  onMouseEnter={() => setHoveredRightIcon(item.icon)}
                  onClick={() => launch(item.action)}
                >
                  {item.label}
                </div>
                {item.dividerAfter && <div className="win7-start-sep" />}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* Authentic Dark Aero Glass Split Shutdown Button */}
        <div className="mt-auto pb-[3px] pr-1 flex items-center justify-end relative">
          <div className="win7-shutdown-group">
            <button
              type="button"
              className="win7-shutdown-btn"
              onClick={() => launch(() => setPowerMode('shutdown'))}
            >
              关机
            </button>
            <button
              type="button"
              className="win7-shutdown-btn"
              title="更多电源选项"
              onClick={e => {
                e.stopPropagation();
                setPowerMenuOpen(!powerMenuOpen);
              }}
            >
              ▸
            </button>
          </div>

          {powerMenuOpen && (
            <div className="win7" style={{ position: 'absolute', bottom: '28px', right: 0, zIndex: 30 }}>
              <ul
                role="menu"
                className="can-hover"
                style={{ width: '132px' }}
              >
                <li role="menuitem">
                  <button type="button" onClick={() => launch(() => setPowerMode('locked'))}>
                    切换用户
                  </button>
                </li>
                <li role="menuitem">
                  <button
                    type="button"
                    onClick={() =>
                      launch(() => {
                        notify('Windows', '已注销当前会话。');
                        setPowerMode('locked');
                      })
                    }
                  >
                    注销
                  </button>
                </li>
                <li role="menuitem" className="has-divider">
                  <button type="button" onClick={() => launch(() => setPowerMode('locked'))}>
                    锁定
                  </button>
                </li>
                <li role="menuitem">
                  <button type="button" onClick={() => launch(() => setPowerMode('restarting'))}>
                    重新启动
                  </button>
                </li>
                <li role="menuitem">
                  <button type="button" onClick={() => launch(() => setPowerMode('sleep'))}>
                    睡眠
                  </button>
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
