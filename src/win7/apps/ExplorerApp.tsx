import { descendants } from '../cmd/files';
import { exportFile } from '../keepsakes';
import React, { useState, useMemo, useEffect } from 'react';
import { Search } from 'lucide-react';
import { useOS } from '../OSContext';
import { WIN7_ICONS } from '../assets';
import { formatFileSize, getNodePath, getNodeTypeLabel } from '../vfs';
import { VfsNode, WinWindow } from '../types';
import { Win7Window } from '../Win7Window';

interface ExplorerAppProps {
  win: WinWindow;
}

export const ExplorerApp: React.FC<ExplorerAppProps> = ({ win }) => {
  const {
    vfs,
    openVfsNode,
    openApp,
    setWindowTitle,
    createFolder,
    createTextFile,
    renameNode,
    deleteNode,
    restoreNode,
    emptyRecycleBin,
    clipboard,
    setClipboard,
    pasteClipboard,
    openContextMenu,
    notify,
  } = useOS();

  const initialFolder = (win.payload?.folderId as string) || 'root_computer';
  const [history, setHistory] = useState<string[]>([initialFolder]);
  const [histIdx, setHistIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'icons' | 'details'>('icons');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');

  const currentFolderId = history[histIdx];
  const currentFolderNode = vfs.find(n => n.id === currentFolderId);

  // A volume may disappear while an Explorer window is still viewing it.
  useEffect(()=>{
    if(!currentFolderNode){setHistory(['root_computer']);setHistIdx(0);setSelectedId(null)}
  },[currentFolderNode])

  useEffect(() => {
    if (win.payload?.folderId && win.payload.folderId !== currentFolderId) {
      navigateTo(win.payload.folderId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.payload?.folderId]);

  useEffect(() => {
    if (currentFolderNode) {
      setWindowTitle(win.id, currentFolderNode.name, currentFolderNode.icon);
    }
  }, [currentFolderNode?.name, currentFolderNode?.icon, win.id, setWindowTitle]);

  const navigateTo = (folderId: string) => {
    if (folderId === currentFolderId) return;
    const next = history.slice(0, histIdx + 1);
    next.push(folderId);
    setHistory(next);
    setHistIdx(next.length - 1);
    setSelectedId(null);
    setSearchQuery('');
  };

  const goBack = () => {
    if (histIdx > 0) {
      setHistIdx(histIdx - 1);
      setSelectedId(null);
    }
  };
  const goForward = () => {
    if (histIdx < history.length - 1) {
      setHistIdx(histIdx + 1);
      setSelectedId(null);
    }
  };

  const items = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const excluded = descendants(vfs, 'root_recycle');
      const scope = currentFolderId === 'root_computer' ? null : descendants(vfs,currentFolderId);
      return vfs.filter(n => n.parentId !== null && (!scope || scope.has(n.id)) && n.id !== currentFolderId &&
        (currentFolderId === 'root_recycle' || !excluded.has(n.id)) && n.name.toLowerCase().includes(q));
    }
    return vfs.filter(n => n.parentId === currentFolderId);
  }, [vfs, currentFolderId, searchQuery]);

  const breadcrumbs = useMemo(() => getNodePath(vfs, currentFolderId), [vfs, currentFolderId]);
  const selectedNode = items.find(i => i.id === selectedId) || null;

  const startRename = (node: VfsNode) => {
    if (node.readonly) return;
    setRenamingId(node.id);
    setRenameText(node.name);
  };

  const commitRename = () => {
    if (renamingId && renameText.trim()) {
      renameNode(renamingId, renameText.trim());
    }
    setRenamingId(null);
  };

  const handleItemContextMenu = (e: React.MouseEvent, node: VfsNode) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedId(node.id);
    if (currentFolderId === 'root_recycle') {
      openContextMenu(e.clientX, e.clientY, [
        { label: '还原(E)', bold: true, onClick: () => restoreNode(node.id) },
        { label: '永久删除(D)', dividerAfter: true, onClick: () => deleteNode(node.id) },
        { label: '属性(R)', onClick: () => openApp('properties', { nodeId: node.id, nodeName: node.name }) },
      ]);
      return;
    }
    openContextMenu(e.clientX, e.clientY, [
      { label: '打开(O)', bold: true, dividerAfter: true, onClick: () => openVfsNode(node) },
      ...(node.type === 'image' ? [{ label: '编辑(E)', onClick: () => openApp('paint', { imageUrl: node.mediaUrl, fileName: node.name }) }] : []),
      ...(node.bytes || node.mediaUrl || node.type === 'text' ? [{ label: '另存到本机…', onClick: () => exportFile(node), dividerAfter: true }] : []),
      { label: '剪切(T)', disabled: !!node.readonly, onClick: () => setClipboard({ mode: 'cut', nodeIds: [node.id] }) },
      { label: '复制(C)', disabled: !!node.readonly, dividerAfter: true, onClick: () => setClipboard({ mode: 'copy', nodeIds: [node.id] }) },
      { label: '删除(D)', disabled: !!node.readonly, onClick: () => deleteNode(node.id) },
      { label: '重命名(M)', disabled: !!node.readonly, dividerAfter: true, onClick: () => startRename(node) },
      { label: '属性(R)', onClick: () => openApp('properties', { nodeId: node.id, nodeName: node.name }) },
    ]);
  };

  const handleBgContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const canWrite = currentFolderId !== 'root_computer' && currentFolderId !== 'root_network' && currentFolderId !== 'root_recycle';
    openContextMenu(e.clientX, e.clientY, [
      {
        label: '查看(V)',
        submenu: [
          { label: '大图标', radio: viewMode === 'icons', onClick: () => setViewMode('icons') },
          { label: '详细信息', radio: viewMode === 'details', onClick: () => setViewMode('details') },
        ],
      },
      { label: '刷新(E)', dividerAfter: true, onClick: () => setSelectedId(null) },
      {
        label: '粘贴(P)',
        disabled: !canWrite || !clipboard,
        dividerAfter: true,
        onClick: () => pasteClipboard(currentFolderId),
      },
      {
        label: '新建(W)',
        disabled: !canWrite,
        dividerAfter: true,
        submenu: [
          { label: '文件夹', icon: WIN7_ICONS.folder, onClick: () => createFolder(currentFolderId) },
          { label: '文本文档', icon: WIN7_ICONS.notepadDoc, onClick: () => createTextFile(currentFolderId) },
        ],
      },
      {
        label: '属性(R)',
        onClick: () =>
          openApp('properties', {
            nodeId: currentFolderId,
            nodeName: currentFolderNode?.name || '文件夹',
          }),
      },
    ]);
  };

  const navSections = [
    {
      title: '收藏夹',
      icon: WIN7_ICONS.favorites,
      items: [
        { id: 'folder_desktop', name: '桌面', icon: WIN7_ICONS.folderDesktop },
        { id: 'folder_downloads', name: '下载', icon: WIN7_ICONS.folderDownloads },
        { id: 'desk_misc', name: '杂七杂八', icon: WIN7_ICONS.folderStudy },
      ],
    },
    {
      title: '库',
      icon: WIN7_ICONS.libraries,
      items: [
        { id: 'folder_documents', name: '文档', icon: WIN7_ICONS.folderDocs },
        { id: 'folder_pictures', name: '图片', icon: WIN7_ICONS.folderPictures },
        { id: 'folder_music', name: '音乐', icon: WIN7_ICONS.folderMusic },
        { id: 'folder_videos', name: '视频', icon: WIN7_ICONS.folderVideos },
      ],
    },
    {
      title: '计算机',
      icon: WIN7_ICONS.computer,
      id: 'root_computer',
      items: [
        ...vfs.filter(n=>n.type==='drive').map(({id,name,icon})=>({id,name,icon})),
        { id: 'root_recycle', name: '回收站', icon: vfs.find(n => n.id === 'root_recycle')?.icon || WIN7_ICONS.recycleFull },
      ],
    },
    {
      title: '网络',
      icon: WIN7_ICONS.network,
      id: 'root_network',
      items: [],
    },
  ];

  const isComputerView = currentFolderId === 'root_computer' && !searchQuery.trim();
  const isNetworkView = currentFolderId === 'root_network' && !searchQuery.trim();
  const isRecycleView = currentFolderId === 'root_recycle';
  const canCreateHere = !isComputerView && !isNetworkView && !isRecycleView;

  const explorerGlassHeader = (
    <div className="flex items-center gap-2 pt-0.5">
      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          type="button"
          className="win7-nav-orb"
          disabled={histIdx === 0}
          onClick={goBack}
          title="后退"
        />
        <button
          type="button"
          className="win7-nav-orb is-forward"
          disabled={histIdx >= history.length - 1}
          onClick={goForward}
          title="前进"
        />
      </div>

      {/* Authentic Aero Glass Breadcrumb Address Bar */}
      <div className="win7-breadcrumb-bar">
        <img
          src={currentFolderNode?.icon || WIN7_ICONS.folder}
          alt=""
          className="w-4 h-4 object-contain mx-1 flex-shrink-0"
        />
        <span className="text-gray-400 text-[9px] pr-0.5">▸</span>
        {breadcrumbs.map((crumb, idx) => (
          <React.Fragment key={crumb.id}>
            {idx > 0 && <span className="text-gray-500 text-[9px] px-0.5">▸</span>}
            <span
              className="px-1.5 py-[1px] rounded-[2px] hover:bg-[#dcebfc] hover:border-[#7da2ce] border border-transparent text-[12px] text-[#111] cursor-pointer truncate"
              onClick={() => navigateTo(crumb.id)}
            >
              {crumb.name}
            </span>
          </React.Fragment>
        ))}
        <span className="ml-auto px-1.5 text-[11px] text-[#556b82] hover:bg-[#dcebfc] h-full flex items-center cursor-pointer border-l border-[#d8e1ec]" title="刷新" onClick={() => setSelectedId(null)}>
          ↻
        </span>
      </div>

      {/* Instant Folder Search */}
      <div className="win7-explorer-search">
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder={`搜索 ${currentFolderNode?.name || ''}`}
          className="flex-1 bg-transparent border-none outline-none text-[12px] text-[#111] italic placeholder:italic"
        />
        <Search size={13} className="text-[#4a6f9c] flex-shrink-0" />
      </div>
    </div>
  );

  return (
    <Win7Window win={win} glassHeader={explorerGlassHeader}>
    <div className="flex flex-col w-full h-full bg-white text-[12px] text-black select-none">
      {/* Windows 7 Glossy Blue Command Bar */}
      <div className="win7-explorer-commandbar">
        <button
          type="button"
          className="win7-cmd-btn"
          onClick={() => openApp('controlpanel')}
        >
          <span>组织 ▾</span>
        </button>

        {isComputerView && (
          <>
            <button type="button" className="win7-cmd-btn" onClick={() => openApp('system')}>
              <img src={WIN7_ICONS.systemProps} alt="" className="w-4 h-4" />
              <span>系统属性</span>
            </button>
            <button type="button" className="win7-cmd-btn" onClick={() => openApp('controlpanel')}>
              <img src={WIN7_ICONS.controlPanel} alt="" className="w-4 h-4" />
              <span>打开控制面板</span>
            </button>
          </>
        )}

        {isRecycleView && (
          <>
            <button
              type="button"
              className="win7-cmd-btn"
              disabled={items.length === 0}
              onClick={emptyRecycleBin}
            >
              <span>清空回收站</span>
            </button>
            <button
              type="button"
              className="win7-cmd-btn"
              disabled={items.length === 0}
              onClick={() => items.forEach(i => restoreNode(i.id))}
            >
              <span>还原所有项目</span>
            </button>
          </>
        )}

        {canCreateHere && (
          <>
            <button
              type="button"
              className="win7-cmd-btn"
              onClick={() => createFolder(currentFolderId)}
            >
              <img src={WIN7_ICONS.newFolder} alt="" className="w-4 h-4" />
              <span>新建文件夹</span>
            </button>
            <button
              type="button"
              className="win7-cmd-btn"
              onClick={() => createTextFile(currentFolderId)}
            >
              <img src={WIN7_ICONS.notepadDoc} alt="" className="w-4 h-4" />
              <span>新建文本文档</span>
            </button>
          </>
        )}

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            className="win7-cmd-btn"
            onClick={() => setViewMode(v => (v === 'icons' ? 'details' : 'icons'))}
            title="切换视图 (大图标 / 详细信息)"
          >
            <span>{viewMode === 'icons' ? '☷ 详细信息' : '⊞ 大图标'}</span>
          </button>
          <button
            type="button"
            className="win7-cmd-btn"
            onClick={() => openApp('help')}
            title="获取帮助"
          >
            <img src={WIN7_ICONS.help} alt="" className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Split Body: Left Navigation Pane + Right Content Pane */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Navigation Pane (compact 21px real Win7 tree rows) */}
        <div className="w-[180px] flex-shrink-0 border-r border-[#d6e0ec] bg-white overflow-y-auto has-scrollbar py-1.5 px-1">
          {navSections.map(sec => (
            <div key={sec.title} className="mb-1.5">
              <div
                className={`flex items-center gap-1.5 px-1.5 h-[22px] rounded-[2px] cursor-pointer text-[12px] ${
                  sec.id && currentFolderId === sec.id
                    ? 'bg-[#d4e9fa] border border-[#7da2ce]'
                    : 'hover:bg-[#eef6fe] border border-transparent'
                }`}
                onClick={() => sec.id && navigateTo(sec.id)}
              >
                <span className="text-[8px] text-[#7a8b9e] w-2 text-center">
                  {sec.items.length > 0 ? '▾' : ''}
                </span>
                <img src={sec.icon} alt="" className="w-4 h-4 object-contain flex-shrink-0" />
                <span className="truncate">{sec.title}</span>
              </div>
              {sec.items.length > 0 && (
                <div className="pl-[18px] flex flex-col">
                  {sec.items.map(it => (
                    <div
                      key={it.id}
                      className={`flex items-center gap-1.5 px-1.5 h-[21px] rounded-[2px] cursor-pointer text-[12px] ${
                        currentFolderId === it.id
                          ? 'bg-[#d4e9fa] border border-[#7da2ce]'
                          : 'hover:bg-[#eef6fe] border border-transparent'
                      }`}
                      onClick={() => navigateTo(it.id)}
                    >
                      <img src={it.icon} alt="" className="w-4 h-4 object-contain flex-shrink-0" />
                      <span className="truncate">{it.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Right Content Area */}
        <div
          className="flex-1 bg-white overflow-y-auto has-scrollbar px-3 py-2.5"
          onClick={() => setSelectedId(null)}
          onContextMenu={handleBgContextMenu}
        >
          {isNetworkView ? (
            <div className="p-2">
              <div className="text-[#1e3287] text-[12px] font-medium mb-2.5 flex items-center">
                <span>▾ 计算机 (2)</span>
                <div className="flex-1 h-px bg-gradient-to-r from-[#cfddee] to-transparent ml-2" />
              </div>
              <div className="flex flex-wrap gap-4 mb-5">
                {[
                  { name: 'WIN7-PC', desc: '本机 (工作组: WORKGROUP)', icon: WIN7_ICONS.computer },
                  { name: 'OFFICE-PC', desc: '局域网共享计算机', icon: WIN7_ICONS.computer },
                ].map(dev => (
                  <div
                    key={dev.name}
                    className="win7-file-item w-[210px] p-2 flex items-center gap-2.5 cursor-pointer"
                    onDoubleClick={() => {
                      if (dev.name === 'WIN7-PC') navigateTo('root_computer');
                      else notify('网络共享', '无法访问 \\\\OFFICE-PC：您可能没有权限使用网络资源。', WIN7_ICONS.warning);
                    }}
                  >
                    <img src={dev.icon} alt="" className="w-10 h-10 object-contain" />
                    <div className="min-w-0">
                      <div className="font-medium truncate">{dev.name}</div>
                      <div className="text-[11px] text-gray-500 truncate">{dev.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-[#1e3287] text-[12px] font-medium mb-2.5 flex items-center">
                <span>▾ 网络基础结构 (1)</span>
                <div className="flex-1 h-px bg-gradient-to-r from-[#cfddee] to-transparent ml-2" />
              </div>
              <div
                className="win7-file-item w-[220px] p-2 flex items-center gap-2.5 cursor-pointer"
                onDoubleClick={() => openApp('networkcenter')}
              >
                <img src={WIN7_ICONS.networkCenter} alt="" className="w-10 h-10 object-contain" />
                <div>
                  <div className="font-medium">D-Link DIR-615 路由器</div>
                  <div className="text-[11px] text-gray-500">192.168.0.1 · 已连接</div>
                </div>
              </div>
            </div>
          ) : isComputerView ? (
            <div className="p-0.5">
              <div className="text-[#1e3287] text-[12px] font-medium mb-2 flex items-center">
                <span>▾ 硬盘驱动器 ({items.filter(d=>d.type==='drive'&&d.id!=='drive_e').length})</span>
                <div className="flex-1 h-px bg-gradient-to-r from-[#cfddee] to-transparent ml-2" />
              </div>
              <div className="flex flex-wrap gap-3 mb-5 pl-2">
                {items
                  .filter(d => d.type==='drive' && d.id!=='drive_e')
                  .map(drive => {
                    const pct = Math.round(((drive.driveUsedGb || 0) / (drive.driveTotalGb || 1)) * 100);
                    const freeGb = ((drive.driveTotalGb || 0) - (drive.driveUsedGb || 0)).toFixed(1);
                    return (
                      <div
                        key={drive.id}
                        className={`win7-file-item w-[238px] px-2 py-1.5 flex items-center gap-2.5 cursor-pointer ${
                          selectedId === drive.id ? 'selected' : ''
                        }`}
                        onClick={e => {
                          e.stopPropagation();
                          setSelectedId(drive.id);
                        }}
                        onDoubleClick={() => navigateTo(drive.id)}
                        onContextMenu={e => handleItemContextMenu(e, drive)}
                      >
                        <img src={drive.icon} alt="" className="w-11 h-11 object-contain flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-[12px] text-[#111] truncate mb-[3px]">{drive.name}</div>
                          <div className="win7">
                            <div
                              role="progressbar"
                              className={pct > 85 ? 'error' : ''}
                              style={{ height: '13px', width: '100%' }}
                            >
                              <div style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                          <div className="text-[11px] text-[#555] mt-[2px]">
                            {freeGb} GB 可用，共 {Number(drive.driveTotalGb?.toFixed(2))} GB
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>

              <div className="text-[#1e3287] text-[12px] font-medium mb-2 flex items-center">
                <span>▾ 有可移动存储的设备 (1)</span>
                <div className="flex-1 h-px bg-gradient-to-r from-[#cfddee] to-transparent ml-2" />
              </div>
              <div className="flex flex-wrap gap-3 pl-2">
                {items
                  .filter(d => d.id==='drive_e')
                  .map(drive => (
                    <div
                      key={drive.id}
                      className={`win7-file-item w-[248px] p-2.5 flex items-center gap-3 cursor-pointer ${
                        selectedId === drive.id ? 'selected' : ''
                      }`}
                      onClick={e => {
                        e.stopPropagation();
                        setSelectedId(drive.id);
                      }}
                      onDoubleClick={() => notify('DVD RW 驱动器 (E:)', '请将光盘插入驱动器 E:。', WIN7_ICONS.driveDvd)}
                    >
                      <img src={drive.icon} alt="" className="w-12 h-12 object-contain" />
                      <div>
                        <div className="font-medium text-[12px]">{drive.name}</div>
                        <div className="text-[11px] text-gray-500">0 字节可用</div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex items-center justify-center text-gray-500 text-[12.5px]">
              {isRecycleView ? '此文件夹为空。' : searchQuery ? '没有与您的搜索条件匹配的项目。' : '此文件夹为空。'}
            </div>
          ) : viewMode === 'details' ? (
            <table className="w-full" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th className="highlighted indicator text-left">名称</th>
                  <th className="text-left">修改日期</th>
                  <th className="text-left">类型</th>
                  <th className="text-right">大小</th>
                </tr>
              </thead>
              <tbody>
                {items.map(node => (
                  <tr
                    key={node.id}
                    className={selectedId === node.id ? 'highlighted' : ''}
                    onClick={e => {
                      e.stopPropagation();
                      setSelectedId(node.id);
                    }}
                    onDoubleClick={() => {
                      if (node.type === 'folder' || node.type === 'drive') navigateTo(node.id);
                      else openVfsNode(node);
                    }}
                    onContextMenu={e => handleItemContextMenu(e, node)}
                  >
                    <td className="flex items-center gap-2">
                      <img src={node.icon} alt="" className="w-4 h-4 object-contain" />
                      <span>{node.name}</span>
                    </td>
                    <td>{node.modifiedAt}</td>
                    <td>{getNodeTypeLabel(node.type)}</td>
                    <td style={{ textAlign: 'right' }}>{formatFileSize(node.sizeBytes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2">
              {items.map(node => (
                <div
                  key={node.id}
                  className={`win7-file-item flex flex-col items-center p-2 cursor-pointer ${
                    selectedId === node.id ? 'selected' : ''
                  }`}
                  onClick={e => {
                    e.stopPropagation();
                    setSelectedId(node.id);
                  }}
                  onDoubleClick={() => {
                    if (node.type === 'folder' || node.type === 'drive') navigateTo(node.id);
                    else openVfsNode(node);
                  }}
                  onContextMenu={e => handleItemContextMenu(e, node)}
                >
                  <div className="relative w-12 h-12 flex items-center justify-center mb-1">
                    <img src={node.icon} alt="" className={node.type === 'image' ? 'max-w-[72px] max-h-[50px] border-2 border-white shadow-md' : 'w-11 h-11 object-contain'} draggable={false} />
                    {node.isShortcut && (
                      <img
                        src={WIN7_ICONS.shortcutArrow}
                        alt=""
                        className="absolute bottom-0 left-0 w-4 h-4"
                        draggable={false}
                      />
                    )}
                  </div>
                  {renamingId === node.id ? (
                    <input
                      type="text"
                      value={renameText}
                      autoFocus
                      onChange={e => setRenameText(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={e => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') setRenamingId(null);
                      }}
                      className="w-full text-[11px] text-center !p-0.5"
                      onClick={e => e.stopPropagation()}
                    />
                  ) : (
                    <span className="text-[11.5px] text-center leading-tight break-words max-w-full line-clamp-2">
                      {node.name}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Details Pane */}
      <div className="win7-explorer-details">
        <img
          src={selectedNode?.icon || currentFolderNode?.icon || WIN7_ICONS.computer}
          alt=""
          className="w-9 h-9 object-contain flex-shrink-0"
        />
        {selectedNode ? (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-0.5 text-[11.5px]">
            <div>
              <div className="font-semibold text-black">{selectedNode.name}</div>
              <div className="text-gray-600">{getNodeTypeLabel(selectedNode.type)}</div>
            </div>
            <div>
              <span className="text-gray-500">修改日期：</span>
              <span>{selectedNode.modifiedAt}</span>
            </div>
            {selectedNode.sizeBytes > 0 && (
              <div>
                <span className="text-gray-500">大小：</span>
                <span>{formatFileSize(selectedNode.sizeBytes)}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-6 text-[11.5px]">
            <div>
              <div className="font-semibold text-black">{items.length} 个项目</div>
              <div className="text-gray-600">{currentFolderNode?.name || '计算机'}</div>
            </div>
            {isComputerView && (
              <div className="text-gray-600">
                处理器：Intel(R) Core(TM) i5-4210M CPU @ 2.60GHz &nbsp;|&nbsp; 内存：8.00 GB
              </div>
            )}
          </div>
        )}
      </div>
    </div>
    </Win7Window>
  );
};
