import { AdPopup } from "./win7/AdPopup";
import { exportFile } from './win7/keepsakes';
import React, { useState, useEffect, useMemo } from 'react';
import { OSProvider, useOS, getWallpaperUrl } from './win7/OSContext';
import { WIN7_ICONS } from './win7/assets';
import { VfsNode } from './win7/types';
import { Sogou } from './win7/sogou';
import { Win7Superbar } from './win7/Win7Taskbar';
import { Win7ContextMenu } from './win7/Win7ContextMenu';
import { Win7Gadgets } from './win7/Win7Gadgets';
import { Win7AppHost } from './win7/Win7AppHost';
import { Win7LogonScreen } from './win7/Win7LogonScreen';
import { Win7AltTab } from './win7/Win7AltTab';
import QQ2016Controller from './components/QQ2016';

const DesktopShell: React.FC = () => {
  const {
    vfs,
    openApp,
    openVfsNode,
    createFolder,
    createTextFile,
    renameNode,
    deleteNode,
    emptyRecycleBin,
    clipboard,
    setClipboard,
    pasteClipboard,
    settings,
    updateSettings,
    refreshDesktop,
    desktopRefreshTick,
    openContextMenu,
    closeContextMenu,
    snapPreview,
    activeToast,
    dismissToast,
    pinnedApps,
    togglePinApp,
    system,setIsQQLoggedIn,
    setIsQQChatOpen,
  } = useOS();

  const desktopNodes = useMemo(
    () => vfs.filter(n => n.parentId === 'folder_desktop'),
    [vfs]
  );

  const [viewport, resize] = useState(() => ({width:innerWidth,height:innerHeight-40}));
  React.useLayoutEffect(() => {
    const update = () => {
      resize({width:innerWidth,height:innerHeight-40});
      setDraggingId(null);
      setSelectionBox(null);
    };
    window.addEventListener('resize',update);
    return () => window.removeEventListener('resize',update);
  },[]);
  const compact=viewport.height < 405 || viewport.width < 460;
  const cellDims = compact ? {w:69,h:65,img:33,box:34} :
    settings.iconSize === 'large'
      ? { w: 94, h: 104, img: 58, box: 60 }
      : settings.iconSize === 'small'
      ? { w: 74, h: 74, img: 32, box: 34 }
      : { w: 80, h: 90, img: 46, box: 48 };

  const rows = Math.max(1, Math.floor((viewport.height-8) / cellDims.h));
  const cols = Math.max(1, Math.floor((viewport.width-8) / cellDims.w));
  function cell(index:number){
    return {x:8+(Math.floor(index/rows)%cols)*cellDims.w,y:8+(index%rows)*cellDims.h};
  }
  const {positions:iconPositions,setPositions:setIconPositions,save}=useOS()
  const restored=React.useRef(Object.keys(iconPositions).length>0)

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [selectionBox, setSelectionBox] = useState<{
    startX: number;
    startY: number;
    endX: number;
    endY: number;
  } | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [sortKey, setSortKey] = useState<'default' | 'name' | 'size' | 'type' | 'date'>('default');

  // Arrange icons neatly into columns from top-left whenever new nodes appear, size changes, or sort is requested
  const arrangeNodes = (nodes: VfsNode[], mode: 'name' | 'size' | 'type' | 'date' | 'default') => {
    const ordered = [...nodes];
    if (mode === 'name') ordered.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
    else if (mode === 'size') ordered.sort((a, b) => b.sizeBytes - a.sizeBytes);
    else if (mode === 'type') ordered.sort((a, b) => a.type.localeCompare(b.type));
    else if (mode === 'date') ordered.sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));

    const next: Record<string, { x: number; y: number }> = {};
    ordered.forEach((n, idx) => {next[n.id]=cell(idx)});
    setIconPositions(next);
  };

  // Preserve valid user placements. Re-home only icons outside the work area or colliding after rotation.
  React.useLayoutEffect(() => {
    setIconPositions(prev => {
      const next: Record<string,{x:number,y:number}> = {};
      const free=(pos:{x:number,y:number})=>Object.values(next).every(other=>
          Math.abs(pos.x-other.x)>=cellDims.w-2 || Math.abs(pos.y-other.y)>=cellDims.h-2);
      for(const n of desktopNodes){
        const pos=prev[n.id];
        if(!settings.autoArrange && pos && pos.x>=0 && pos.y>=0 &&
           pos.x+cellDims.w<=viewport.width && pos.y+cellDims.h<=viewport.height && free(pos)) next[n.id]=pos;
      }
      desktopNodes.forEach((n,i)=>{
        if(next[n.id])return;
        let index=0;
        while(index<rows*cols && !free(cell(index)))index++;
        next[n.id]=cell(index<rows*cols?index:i);
      });
      return Object.keys(prev).length===desktopNodes.length && desktopNodes.every(({id})=>
        prev[id]?.x===next[id].x && prev[id]?.y===next[id].y) ? prev : next;
    });
  }, [desktopNodes, viewport,cellDims.w,cellDims.h,settings.autoArrange]);

  // Re-layout cleanly on sort or icon size change
  useEffect(() => {
    if(restored.current && !settings.autoArrange){restored.current=false;return}
    arrangeNodes(desktopNodes, sortKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.iconSize, sortKey]);

  // Global pointer drag & marquee selection handlers
  useEffect(() => {
    if (!draggingId && !selectionBox) return;

    const onMove = (e: PointerEvent) => {
      if (draggingId) {
        const nx = Math.max(0, Math.min(e.clientX - dragOffset.x, window.innerWidth - cellDims.w));
        const ny = Math.max(0, Math.min(e.clientY - dragOffset.y, window.innerHeight - cellDims.h - 42));
        setIconPositions(prev => ({ ...prev, [draggingId]: { x: nx, y: ny } }));
      } else if (selectionBox) {
        setSelectionBox(prev => (prev ? { ...prev, endX: e.clientX, endY: e.clientY } : null));
        const left = Math.min(selectionBox.startX, e.clientX);
        const right = Math.max(selectionBox.startX, e.clientX);
        const top = Math.min(selectionBox.startY, e.clientY);
        const bottom = Math.max(selectionBox.startY, e.clientY);
        const hit: string[] = [];
        desktopNodes.forEach(n => {
          const p = iconPositions[n.id];
          if (!p) return;
          const cx = p.x + cellDims.w / 2;
          const cy = p.y + cellDims.h / 2;
          if (cx >= left && cx <= right && cy >= top && cy <= bottom) hit.push(n.id);
        });
        setSelectedIds(hit);
      }
    };

    const onUp = () => {
      if (draggingId && settings.alignToGrid) {
        setIconPositions(prev => {
          const pos = prev[draggingId];
          if (!pos) return prev;
          let col = Math.min(cols-1, Math.max(0, Math.round((pos.x - 8) / cellDims.w)));
          let row = Math.max(0, Math.round((pos.y - 8) / cellDims.h));
          const maxRows = rows;
          if (row >= maxRows) row = maxRows - 1;
          let sx = 8 + col * cellDims.w;
          let sy = 8 + row * cellDims.h;

          let guard = 0;
          while (guard < rows*cols) {
            const clash = Object.keys(prev).find(
              id =>
                id !== draggingId &&
                Math.abs(prev[id].x - sx) < cellDims.w / 2 &&
                Math.abs(prev[id].y - sy) < cellDims.h / 2
            );
            if (!clash) break;
            row++;
            if (row >= maxRows) {
              row = 0;
              col=(col+1)%cols;
            }
            sx = 8 + col * cellDims.w;
            sy = 8 + row * cellDims.h;
            guard++;
          }
          return { ...prev, [draggingId]: { x: sx, y: sy } };
        });
      }
      setDraggingId(null);
      setSelectionBox(null);
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
    };
  }, [draggingId, dragOffset, selectionBox, iconPositions, desktopNodes, rows,cols,cellDims.w, cellDims.h, settings.alignToGrid]);

  // Route desktop keys only while the desktop itself has keyboard focus.
  const desktop=React.useRef<HTMLDivElement>(null)
  const makeDesktopItem=(folder:boolean)=>{
    const n=folder?createFolder("folder_desktop"):createTextFile("folder_desktop")
    setSelectedIds([n.id]);setRenamingId(n.id);setRenameText(n.name)
  }
  const desktopKeys=(e:React.KeyboardEvent)=>{
    if(e.target!==desktop.current)return
    const key=e.key.toLowerCase()
    const list=desktopNodes.filter(n=>selectedIds.includes(n.id))
    const node=list[0]
    if(key==="f2"&&node&&list.length===1&&!node.readonly){
      setRenamingId(node.id);setRenameText(node.name)
    }else if(key==="delete"){
      list.forEach(n=>{if(!n.readonly)deleteNode(n.id)})
      setSelectedIds([])
    }else if(e.ctrlKey&&key==="a")setSelectedIds(desktopNodes.map(n=>n.id))
    else if(e.ctrlKey&&["x","c"].includes(key))setClipboard({mode:key==="x"?"cut":"copy",nodeIds:list.filter(n=>!n.readonly).map(n=>n.id)})
    else if(e.ctrlKey&&key==="v")pasteClipboard("folder_desktop")
    else if(e.ctrlKey&&e.shiftKey&&key==="n")makeDesktopItem(true)
    else if(key==="escape")setSelectedIds([])
    else if(key==="f5")refreshDesktop()
    else if(key==="enter"&&node){
      if(e.altKey)openApp("properties",{nodeId:node.id,nodeName:node.name})
      else openVfsNode(node)
    }else return
    e.preventDefault()
  }

  const handleDesktopPointerDown = (e: React.PointerEvent) => {
    const target = e.target as Element;
    if (
      target.closest('.win7-desktop-icon') ||
      target.closest('[id^=qq-],.window,.win7-aero-window,.fd-cover,.g-ball,.g-notice,.win7-tb-preview') ||
      target.closest('.win7-superbar') ||
      target.closest('.win7-gadget-wrap') ||
      target.closest('[role="menu"]')
    ) {
      return;
    }
    if (e.button !== 0) return;
    desktop.current?.focus({preventScroll:true});
    setSelectedIds([]);
    setRenamingId(null);
    closeContextMenu();
    setSelectionBox({ startX: e.clientX, startY: e.clientY, endX: e.clientX, endY: e.clientY });
  };

  const handleDesktopContextMenu = (e: React.MouseEvent) => {
    const target = e.target as Element;
    if (
      target.closest('.win7-desktop-icon') ||
      target.closest('[id^=qq-],.window,.win7-aero-window,.fd-cover,.g-ball,.g-notice,.win7-tb-preview') ||
      target.closest('.win7-superbar') ||
      target.closest('.win7-gadget-wrap')
    ) {
      return;
    }
    e.preventDefault();
    openContextMenu(e.clientX, e.clientY, [
      {
        label: '查看(V)',
        submenu: [
          { label: '大图标(R)', radio: settings.iconSize === 'large', onClick: () => updateSettings({ iconSize: 'large' }) },
          { label: '中等图标(M)', radio: settings.iconSize === 'medium', onClick: () => updateSettings({ iconSize: 'medium' }) },
          { label: '小图标(N)', radio: settings.iconSize === 'small', dividerAfter: true, onClick: () => updateSettings({ iconSize: 'small' }) },
          { label: '自动排列图标(A)', checked: settings.autoArrange, onClick: () => updateSettings({ autoArrange: !settings.autoArrange }) },
          { label: '将图标与网格对齐(I)', checked: settings.alignToGrid, dividerAfter: true, onClick: () => updateSettings({ alignToGrid: !settings.alignToGrid }) },
          { label: '显示桌面图标(D)', checked: settings.showDesktopIcons, onClick: () => updateSettings({ showDesktopIcons: !settings.showDesktopIcons }) },
          { label: '显示桌面小工具(G)', checked: settings.showGadgets, onClick: () => updateSettings({ showGadgets: !settings.showGadgets }) },
        ],
      },
      {
        label: '排序方式(O)',
        submenu: [
          { label: '名称', radio: sortKey === 'name', onClick: () => setSortKey('name') },
          { label: '大小', radio: sortKey === 'size', onClick: () => setSortKey('size') },
          { label: '项目类型', radio: sortKey === 'type', onClick: () => setSortKey('type') },
          { label: '修改日期', radio: sortKey === 'date', onClick: () => setSortKey('date') },
        ],
      },
      {label:'新窗口自动置顶',checked:!!settings.pinNewWindows,onClick:()=>updateSettings({pinNewWindows:!settings.pinNewWindows})},
      {label:'显示弹窗广告',checked:!settings.disableAds,onClick:()=>updateSettings({disableAds:!settings.disableAds})},
      { label: '刷新(E)', dividerAfter: true, onClick: refreshDesktop },
      { label: '粘贴(P)', disabled: !clipboard, onClick: () => pasteClipboard('folder_desktop') },
      { label: '粘贴快捷方式(S)', disabled: true, dividerAfter: true },
      {
        label: '新建(W)',
        dividerAfter: true,
        submenu: [
          { label: '文件夹(F)', icon: WIN7_ICONS.folder, onClick: () => makeDesktopItem(true) },
          { label: '文本文档(T)', icon: WIN7_ICONS.notepadDoc, onClick: () => makeDesktopItem(false) },
        ],
      },
      { label: '屏幕分辨率(C)', icon: WIN7_ICONS.display, onClick: () => openApp('display') },
      { label: '小工具(G)', icon: WIN7_ICONS.themes, onClick: () => openApp('gadgets') },
      { label: '个性化(R)', icon: WIN7_ICONS.personalize, onClick: () => openApp('personalize') },
    ]);
  };

  const handleIconContextMenu = (e: React.MouseEvent, node: VfsNode) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedIds([node.id]);

    const isRecycle = node.id === 'desk_recycle';
    const isComputer = node.id === 'desk_computer';
    const isNetwork = node.id === 'desk_network';
    const isPinned = node.targetApp ? pinnedApps.includes(node.targetApp) : false;

    const recycleCount = vfs.filter(n => n.parentId === 'root_recycle').length;

    openContextMenu(e.clientX, e.clientY, [
      { label: '打开(O)', bold: true, onClick: () => openVfsNode(node) },
      ...(isComputer ? [{label:'管理(G)',icon:WIN7_ICONS.securityUac,onClick:()=>openApp('compmgmt')}] : []),
      ...(node.type === 'image' ? [{ label: '编辑(E)', onClick: () => openApp('paint', { imageUrl: node.mediaUrl, fileName: node.name }) }] : []),
      ...(node.bytes || node.mediaUrl || node.type === 'text' ? [{ label: '另存到本机…', onClick: () => exportFile(node), dividerAfter: true }] : []),
      ...(isRecycle
        ? [
            {
              label: `清空回收站(B)`,
              disabled: recycleCount === 0,
              dividerAfter: true,
              onClick: emptyRecycleBin,
            },
          ]
        : []),
      ...(node.targetApp && !isRecycle && !isComputer && !isNetwork
        ? [
            {
              label: isPinned ? '从任务栏取消固定' : '锁定到任务栏',
              dividerAfter: true,
              onClick: () => togglePinApp(node.targetApp!),
            },
          ]
        : []),
      ...(!node.readonly
        ? [
            { label: '剪切(T)', onClick: () => setClipboard({ mode: 'cut', nodeIds: [node.id] }) },
            { label: '复制(C)', dividerAfter: true, onClick: () => setClipboard({ mode: 'copy', nodeIds: [node.id] }) },
            { label: '删除(D)', onClick: () => deleteNode(node.id) },
            {
              label: '重命名(M)',
              dividerAfter: true,
              onClick: () => {
                setRenamingId(node.id);
                setRenameText(node.name);
              },
            },
          ]
        : []),
      {
        label: '属性(R)',
        onClick: () => {
          if (isComputer) openApp('system');
          else if (isNetwork) openApp('networkcenter');
          else openApp('properties', { nodeId: node.id, nodeName: node.name });
        },
      },
    ]);
  };

  const wallpaperUrl = getWallpaperUrl(settings.wallpaperId);
  const bgStyle: React.CSSProperties = {
    backgroundColor: '#0c2340',
    backgroundImage: `url("${wallpaperUrl}")`,
    backgroundSize:
      settings.wallpaperFit === 'stretch'
        ? '100% 100%'
        : settings.wallpaperFit === 'tile'
        ? 'auto'
        : settings.wallpaperFit === 'center'
        ? 'auto'
        : settings.wallpaperFit,
    backgroundRepeat: settings.wallpaperFit === 'tile' ? 'repeat' : 'no-repeat',
    backgroundPosition: 'center',
  };

  return (
    <div
      className="win7-desktop fixed inset-0 select-none"
      ref={desktop} tabIndex={-1} onKeyDown={desktopKeys} style={{...bgStyle,outline:"none"}}
      onPointerDown={handleDesktopPointerDown}
      onContextMenu={handleDesktopContextMenu}
    >
      {/* Marquee Selection Box */}
      {selectionBox && (
        <div
          style={{
            position: 'fixed',
            border: '1px solid rgba(51, 153, 255, 0.9)',
            backgroundColor: 'rgba(51, 153, 255, 0.24)',
            left: Math.min(selectionBox.startX, selectionBox.endX),
            top: Math.min(selectionBox.startY, selectionBox.endY),
            width: Math.abs(selectionBox.endX - selectionBox.startX),
            height: Math.abs(selectionBox.endY - selectionBox.startY),
            pointerEvents: 'none',
            zIndex: 45,
          }}
        />
      )}

      {/* Desktop Icons Layer */}
      {settings.showDesktopIcons && (
        <div
          key={desktopRefreshTick}
          className={`win7-icon-plane fixed top-0 left-0 right-0 bottom-[40px] z-[10] ${desktopRefreshTick > 0 ? 'win7-refresh-flash' : ''}`}
        >
          {desktopNodes.map(node => {
            const pos = iconPositions[node.id] || { x: 10, y: 10 };
            const isSel = selectedIds.includes(node.id);
            const isRen = renamingId === node.id;
            return (
              <div
                key={node.id}
                className={`win7-desktop-icon ${isSel ? 'selected' : ''}`}
                style={{
                  left: pos.x,
                  top: pos.y,
                  width: cellDims.w,
                  opacity:clipboard?.mode==="cut"&&clipboard.nodeIds.includes(node.id) ? .55 : 1,
                  zIndex: draggingId === node.id ? 60 : 1,
                }}
                onPointerDown={e => {
                  if (e.button !== 0 || isRen) return;
                  e.stopPropagation();
                  desktop.current?.focus({preventScroll:true})
                  if(e.ctrlKey){setSelectedIds(prev=>prev.includes(node.id)?prev.filter(x=>x!==node.id):[...prev,node.id]);return}
                  setSelectedIds([node.id]);
                  setDraggingId(node.id);
                  setDragOffset({ x: e.clientX - pos.x, y: e.clientY - pos.y });
                }}
                onClick={e => {
                  e.stopPropagation();
                  closeContextMenu();
                }}
                onDoubleClick={e => {
                  e.stopPropagation();
                  openVfsNode(node);
                }}
                onContextMenu={e => handleIconContextMenu(e, node)}
              >
                <div
                  className="relative flex items-center justify-center pointer-events-none mb-0.5"
                  style={{ width: cellDims.box, height: cellDims.box }}
                >
                  <img
                    src={node.icon}
                    alt={node.name}
                    style={node.type === 'image'
                      ? { maxWidth: cellDims.img, maxHeight: cellDims.img, border:'2px solid white' }
                      : { width: cellDims.img, height: cellDims.img }}
                    className="object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]"
                    draggable={false}
                  />
                  {node.isShortcut && (
                    <img
                      src={WIN7_ICONS.shortcutArrow}
                      alt=""
                      className="absolute bottom-0 left-0 w-[16px] h-[16px]"
                      draggable={false}
                    />
                  )}
                </div>

                {isRen ? (
                  <input
                    type="text"
                    value={renameText}
                    autoFocus
                    onChange={e => setRenameText(e.target.value)}
                    onBlur={() => {
                      if (renameText.trim()) renameNode(node.id, renameText.trim());
                      setRenamingId(null);
                    }}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        if (renameText.trim()) renameNode(node.id, renameText.trim());
                        setRenamingId(null);
                      } else if (e.key === 'Escape') {
                        setRenamingId(null);
                      }
                    }}
                    className="w-full text-[11px] text-center !p-0.5 !bg-white !text-black"
                    onClick={e => e.stopPropagation()}
                  />
                ) : (
                  <span
                    className="win7-desktop-icon-label pointer-events-none"
                    style={{
                      display: '-webkit-box',
                      WebkitLineClamp: compact ? 1 : 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {node.name}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Windows 7 Desktop Sidebar Gadgets */}
      <Win7Gadgets />

      {/* Aero Snap Ghost Preview */}
      {snapPreview && (
        <div
          className="win7-aero-snap-preview"
          style={
            snapPreview.mode === 'max'
              ? { left: 6, top: 6, right: 6, bottom: 46 }
              : snapPreview.mode === 'left'
              ? { left: 6, top: 6, width: 'calc(50vw - 10px)', bottom: 46 }
              : { right: 6, top: 6, width: 'calc(50vw - 10px)', bottom: 46 }
          }
        />
      )}

      {/* All Managed Windows 7 Application Windows */}
      <Win7AppHost />

      {/* QQ 2016 Suite */}
      {!system.maintenance.removed.includes('qq')&&<QQ2016Controller
        onLoggedStateChange={loggedIn => setIsQQLoggedIn(loggedIn)}
        onChatStateChange={isOpen => setIsQQChatOpen(isOpen)}
      />}

      <AdPopup />
      {/* Windows 7 Tray Balloon Toast Notification */}
      {activeToast && (activeToast.icon==="/guard/guard.png" ?
        <div key={activeToast.id} role="status" className="g-notice">
          <header><img src="/guard/tray.png" alt=""/>360安全卫士<button aria-label="关闭提示" onClick={dismissToast}>×</button></header>
          <div><img src="/guard/guard.png" alt=""/><article><b>{activeToast.title.split(" · ").pop()}</b><p>{activeToast.message}</p></article></div>
          <footer><button onClick={()=>{dismissToast();openApp('guard')}}>打开安全卫士</button></footer>
        </div> :
        <div
          role="tooltip"
          className="desktop-notice is-top is-right fixed bottom-[54px] right-[18px] z-[9500] max-w-[300px] cursor-pointer shadow-lg"
          onClick={dismissToast}
        >
          <div className="flex items-start gap-2.5">
            {activeToast.icon && (
              <img src={activeToast.icon} alt="" className="w-5 h-5 object-contain flex-shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-[#003399] text-[12px]">{activeToast.title}</div>
              <div className="text-[11.5px] text-[#222] mt-0.5 leading-snug">{activeToast.message}</div>
            </div>
          </div>
        </div>
      )}

      {/* Windows 7 Superbar Taskbar + Start Menu + Tray Flyouts */}
      {!system.maintenance.removed.includes('sogou')&&<Sogou />}
      <Win7Superbar />

      {/* Global Windows 7 7.css Right-Click Context Menu Portal */}
      <Win7ContextMenu />

      {/* Alt+Tab Switcher */}
      <Win7AltTab />

      {/* Screen Brightness Overlay (controlled from Battery/Power Flyout) */}
      {settings.brightness < 100 && (
        <div
          className="fixed inset-0 bg-black pointer-events-none z-[40000]"
          style={{ opacity: Math.max(0, (100 - settings.brightness) / 145) }}
        />
      )}

      {/* Authentic Windows 7 LogonUI Lock/Restart/Shutdown/Sleep Screen */}
      {save.error&&<div role="alert" style={{position:'fixed',bottom:52,right:8,zIndex:49000,background:'#ffffdd',padding:8,border:'1px solid #777'}}>无法保存到此浏览器。请检查网站存储空间和权限。</div>}
      <Win7LogonScreen />
    </div>
  );
};

export default function App() {
  return (
    <OSProvider>
      <DesktopShell />
    </OSProvider>
  );
}