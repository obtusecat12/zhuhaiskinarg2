import React, { useState, useRef, useEffect } from 'react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import FakeChromeBrowser from './components/FakeChromeBrowser';
import ShadowWrapper from './components/ShadowWrapper';
import Win7Taskbar from './components/Win7Taskbar';
import QQ2016Controller from './components/QQ2016';

const DesktopIcon: React.FC<{ icon: string, name: string, onDoubleClick?: () => void, selected: boolean, onClick: (e: React.MouseEvent) => void, onContextMenu?: (e: React.MouseEvent) => void, onPointerDown?: (e: React.PointerEvent) => void, isShortcut?: boolean, style?: React.CSSProperties }> = ({ icon, name, onDoubleClick, selected, onClick, onContextMenu, onPointerDown, isShortcut, style }) => {
  return (
    <div 
      className="desktop-icon absolute flex flex-col items-center justify-start w-[76px] p-1 cursor-default transition-colors"
      style={{
        border: selected ? '1px solid rgba(102, 167, 232, 0.8)' : '1px solid transparent',
        backgroundColor: selected ? 'rgba(175, 215, 246, 0.5)' : 'transparent',
        borderRadius: '3px',
        ...style
      }}
      onMouseEnter={(e) => {
        if (!selected) {
          e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.4)';
        }
      }}
      onMouseLeave={(e) => {
        if (!selected) {
          e.currentTarget.style.backgroundColor = 'transparent';
          e.currentTarget.style.borderColor = 'transparent';
        }
      }}
      onClick={(e) => { e.stopPropagation(); onClick(e); }}
      onDoubleClick={(e) => { e.stopPropagation(); onDoubleClick?.(); }}
      onContextMenu={(e) => {
        if (onContextMenu) {
          e.stopPropagation();
          onContextMenu(e);
        }
      }}
      onPointerDown={(e) => onPointerDown?.(e)}
    >
      <div className="relative mb-0.5 pointer-events-none flex items-center justify-center w-[46px] h-[46px]">
        <img 
          src={icon} 
          alt={name} 
          className="w-[44px] h-[44px] object-contain drop-shadow-md" 
          draggable={false} 
        />
        {isShortcut && (
          <img src="https://i.imgur.com/ka8krU8.png" className="absolute bottom-[-3px] left-[-3px] w-[26px] h-[26px]" alt="shortcut" style={{ filter: 'drop-shadow(0px 1px 1px rgba(0,0,0,0.3))' }} draggable={false} />
        )}
      </div>
      <span className="text-white text-[12px] leading-[1.2] text-center max-w-full break-words px-1 rounded-[2px] pt-[2px] pb-[1px] pointer-events-none" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.8), 0 0 4px rgba(0,0,0,0.6)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {name}
      </span>
    </div>
  );
}

export default function App() {
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isClosed, setIsClosed] = useState(true);
  const [selectedIcons, setSelectedIcons] = useState<string[]>([]);
  const [desktopContextMenu, setDesktopContextMenu] = useState<{ x: number, y: number, type: 'desktop' | 'icon' | 'taskbar' | null }>({ x: 0, y: 0, type: null });
  const [isQQLoggedIn, setIsQQLoggedIn] = useState(false);
  const [isQQChatOpen, setIsQQChatOpen] = useState(false);

  // Icon definitions
  const INITIAL_ICONS = [
    { id: 'computer', name: '计算机', icon: 'https://i.imgur.com/fuVF6sB.png', isShortcut: false },
    { id: 'network', name: '网络', icon: 'https://i.imgur.com/49DPIQY.png', isShortcut: false },
    { id: 'recycle', name: '回收站', icon: 'https://i.imgur.com/jMvgVcg.png', isShortcut: false },
    { id: 'school', name: '学业', icon: 'https://i.imgur.com/6RKnWhl.png', isShortcut: false },
    { id: 'video', name: '阜阳回忆2014.MP4', icon: 'https://i.imgur.com/WRz3CzF.png', isShortcut: false },
    { id: 'chrome', name: '谷歌浏览器', icon: 'https://i.imgur.com/5Bx46kH.png', isShortcut: true },
    { id: 'ie', name: 'Internet Explorer', icon: 'https://i.imgur.com/A1PUH2m.png', isShortcut: true },
    { id: 'qq', name: '腾讯QQ', icon: 'https://i.imgur.com/TuuRp9z.png', isShortcut: true },
  ];

  const GRID_W = 76;
  const GRID_H = 86;

  // Icon positions
  const [iconPositions, setIconPositions] = useState<Record<string, {x: number, y: number}>>(() => {
    const pos: Record<string, {x:number, y:number}> = {};
    INITIAL_ICONS.forEach((item, index) => {
      pos[item.id] = { x: 10, y: 10 + index * GRID_H };
    });
    return pos;
  });

  // Icon dragging state
  const [draggingIcon, setDraggingIcon] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // Selection box state
  const [selectionBox, setSelectionBox] = useState<{ startX: number, startY: number, endX: number, endY: number } | null>(null);

  // Global event listeners for context menu
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if ((e.target as Element).closest('[role="menu"]')) return;
      setDesktopContextMenu({ x: 0, y: 0, type: null });
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Global pointer move/up for desktop icon dragging and marquee selection
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (draggingIcon) {
        let newX = e.clientX - dragOffset.x;
        let newY = e.clientY - dragOffset.y;
        
        // Prevent strictly offscreen
        newX = Math.max(0, Math.min(newX, window.innerWidth - GRID_W));
        newY = Math.max(0, Math.min(newY, window.innerHeight - GRID_H - 40)); // 40 is taskbar

        setIconPositions(prev => ({
          ...prev,
          [draggingIcon]: { x: newX, y: newY }
        }));
      } else if (selectionBox) {
        setSelectionBox(prev => prev ? { ...prev, endX: e.clientX, endY: e.clientY } : null);
        
        // Calculate intersection right away
        const left = Math.min(selectionBox.startX, e.clientX);
        const right = Math.max(selectionBox.startX, e.clientX);
        const top = Math.min(selectionBox.startY, e.clientY);
        const bottom = Math.max(selectionBox.startY, e.clientY);
        
        const newSelected: string[] = [];
        Object.entries(iconPositions).forEach(([id, posObj]) => {
          const pos = posObj as { x: number; y: number };
          const cx = pos.x + GRID_W / 2;
          const cy = pos.y + GRID_H / 2;
          if (cx >= left && cx <= right && cy >= top && cy <= bottom) {
            newSelected.push(id);
          }
        });
        setSelectedIcons(newSelected);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (draggingIcon) {
        // Snap to grid and avoid overlap
        setIconPositions(prev => {
          const pos = prev[draggingIcon];
          // Determine grid cell
          let targetCol = Math.floor(pos.x / GRID_W);
          let targetRow = Math.floor(pos.y / GRID_H);
          
          targetCol = Math.max(0, targetCol);
          targetRow = Math.max(0, targetRow);
          
          let snappedX = 10 + targetCol * GRID_W;
          let snappedY = 10 + targetRow * GRID_H;

          // Check if occupied by another icon
          let occupied = true;
          while (occupied) {
            const collisionId = Object.keys(prev).find(id => id !== draggingIcon && Math.abs(prev[id].x - snappedX) < GRID_W/2 && Math.abs(prev[id].y - snappedY) < GRID_H/2);
            if (collisionId) {
              // Try next row
              targetRow++;
              if (10 + targetRow * GRID_H > window.innerHeight - 86) {
                targetRow = 0;
                targetCol++;
              }
              snappedX = 10 + targetCol * GRID_W;
              snappedY = 10 + targetRow * GRID_H;
            } else {
              occupied = false;
            }
          }

          return { ...prev, [draggingIcon]: { x: snappedX, y: snappedY } };
        });
        setDraggingIcon(null);
      }
      if (selectionBox) {
        setSelectionBox(null);
      }
    };

    if (draggingIcon || selectionBox) {
      document.addEventListener('pointermove', handlePointerMove);
      document.addEventListener('pointerup', handlePointerUp);
    }
    return () => {
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerup', handlePointerUp);
    };
  }, [draggingIcon, dragOffset, selectionBox, iconPositions]);

  // Handle Desktop background pointer down for marquee selection
  const handleDesktopPointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('.desktop-icon') || (e.target as Element).closest('.window') || (e.target as Element).closest('.win7-taskbar-btn')) return;
    if (e.button !== 0) return; // only left click
    
    setSelectedIcons([]);
    setDesktopContextMenu({ x: 0, y: 0, type: null });
    
    // Convert to target independent pointer capture
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    
    setSelectionBox({
      startX: e.clientX,
      startY: e.clientY,
      endX: e.clientX,
      endY: e.clientY
    });
  };

  // Window drag
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDraggingState, setIsDraggingState] = useState(false);
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const posStart = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMaximized) return;
    if ((e.target as HTMLElement).closest('.title-bar-controls')) return;
    isDragging.current = true;
    setIsDraggingState(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    posStart.current = { ...position };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setPosition({ x: posStart.current.x + dx, y: posStart.current.y + dy });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    setIsDraggingState(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return (
    // 外层背景
    <div 
      className={`min-h-screen flex items-center justify-center p-0 overflow-hidden relative ${isDraggingState ? 'is-dragging' : ''}`}
      style={{
        backgroundColor: '#000',
        backgroundImage: 'url("https://i.imgur.com/rb2khE6.jpg")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
      onPointerDown={handleDesktopPointerDown}
      onContextMenu={(e) => {
        if ((e.target as Element).closest('.desktop-icon') || (e.target as Element).closest('.window') || (e.target as Element).closest('.win7-taskbar-btn')) return;
        e.preventDefault();
        const menuWidth = 192;
        const menuHeight = 250;
        const x = Math.min(e.clientX, window.innerWidth - menuWidth);
        const y = Math.min(e.clientY, window.innerHeight - menuHeight);
        setDesktopContextMenu({ x, y, type: 'desktop' });
      }}
    >
      
      {/* Marquee Selection Element */}
      {selectionBox && (
        <div 
          style={{
            position: 'absolute',
            border: '1px solid rgba(51, 153, 255, 0.8)',
            backgroundColor: 'rgba(51, 153, 255, 0.2)',
            left: Math.min(selectionBox.startX, selectionBox.endX),
            top: Math.min(selectionBox.startY, selectionBox.endY),
            width: Math.abs(selectionBox.endX - selectionBox.startX),
            height: Math.abs(selectionBox.endY - selectionBox.startY),
            pointerEvents: 'none',
            zIndex: 50
          }}
        />
      )}

      {/* 桌面图标 */}
      <div className="absolute top-0 left-0 w-full h-[calc(100vh-40px)] p-0 m-0" style={{ zIndex: 10 }}>
        {INITIAL_ICONS.map(item => (
          <DesktopIcon
            key={item.id}
            icon={item.icon}
            name={item.name}
            isShortcut={item.isShortcut}
            selected={selectedIcons.includes(item.id)}
            style={{ 
              left: iconPositions[item.id]?.x || 0, 
              top: iconPositions[item.id]?.y || 0,
              zIndex: draggingIcon === item.id ? 1000 : 1
            }}
            onPointerDown={(e) => {
              if (e.button !== 0) return; // Left click only for dragging
              e.stopPropagation();
              setSelectedIcons([item.id]);
              setDraggingIcon(item.id);
              setDragOffset({
                x: e.clientX - (iconPositions[item.id]?.x || 0),
                y: e.clientY - (iconPositions[item.id]?.y || 0)
              });
            }}
            onClick={(e) => {
              setSelectedIcons([item.id]);
              setDesktopContextMenu({ x: 0, y: 0, type: null });
            }}
            onDoubleClick={() => {
              if (item.id === 'chrome' || item.id === 'ie') setIsClosed(false);
              if (item.id === 'qq') {
                if ((window as any).openQQApplet) {
                  (window as any).openQQApplet();
                }
              }
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              setSelectedIcons([item.id]);
              const menuWidth = 192;
              const menuHeight = 250;
              const x = Math.min(e.clientX, window.innerWidth - menuWidth);
              const y = Math.min(e.clientY, window.innerHeight - menuHeight);
              setDesktopContextMenu({ x, y, type: 'icon' });
            }}
          />
        ))}
      </div>

      {/* Windows 7 Aero 窗口主体 */}
      {!isClosed && (
        <div 
          className={`window glass active ${isDraggingState ? '' : 'transition-all duration-200'}`}
          onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}
          onPointerDown={() => setDesktopContextMenu({ x: 0, y: 0, type: null })}
          style={{ 
            width: isMaximized ? '100vw' : '1280px', 
            height: isMaximized ? '100vh' : '720px',
            position: isMaximized ? 'fixed' : 'absolute',
            top: isMaximized ? 0 : 'auto',
            left: isMaximized ? 0 : 'auto',
            transform: !isMaximized ? `translate(${position.x}px, ${position.y}px)` : 'none',
            display: isMinimized ? 'none' : 'flex',
            flexDirection: 'column',
            zIndex: 100,
            borderRadius: isMaximized ? '0' : '8px'
          }}
        >
          {/* Win7 标题栏 */}
          <div 
            className="title-bar" 
            style={{ backgroundAttachment: 'local', cursor: isMaximized ? 'default' : 'move' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            <div className="title-bar-text flex items-center gap-2">
              <img src="https://i.postimg.cc/3yb7Ws9M/Google-Chrome-icon-(September-2014)-svg.png" alt="谷歌浏览器" className="w-4 h-4" />
              谷歌浏览器
            </div>
            
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => setIsMinimized(true)}></button>
              <button 
                aria-label={isMaximized ? "Restore" : "Maximize"} 
                onClick={() => setIsMaximized(!isMaximized)}
              ></button>
              <button aria-label="Close" onClick={() => setIsClosed(true)}></button>
            </div>
          </div>

          <div className="window-body" style={{ margin: 0, padding: 0, flexGrow: 1, display: 'flex', overflow: 'hidden' }}>
            <ShadowWrapper>
              <FakeChromeBrowser 
                onMinimize={() => setIsMinimized(true)}
                onMaximize={() => setIsMaximized(!isMaximized)}
                onClose={() => setIsClosed(true)}
              />
            </ShadowWrapper>
          </div>
        </div>
      )}

      {/* Desktop Context Menu */}
      {desktopContextMenu.type === 'desktop' && (
        <ul 
          role="menu"
          className="can-hover"
          style={{ position: 'absolute', top: desktopContextMenu.y, left: desktopContextMenu.x, zIndex: 10000, margin: 0 }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <li role="menuitem" tabIndex={0} aria-haspopup="true">查看</li>
          <li role="menuitem" tabIndex={0} aria-haspopup="true">
            排序方式
            <ul role="menu" style={{ width: '120px' }}>
              <li role="menuitem"><a href="#menu" onClick={(e) => e.preventDefault()}>名称</a></li>
              <li role="menuitem"><a href="#menu" onClick={(e) => e.preventDefault()}>大小</a></li>
              <li role="menuitem"><a href="#menu" onClick={(e) => e.preventDefault()}>项目类型</a></li>
              <li role="menuitem"><a href="#menu" onClick={(e) => e.preventDefault()}>修改日期</a></li>
            </ul>
          </li>
          <li role="menuitem"><a href="#menu" onClick={(e) => { e.preventDefault(); setDesktopContextMenu({x:0, y:0, type:null}); }}>刷新</a></li>
          
          <li role="menuitem" className="has-divider"><a href="#menu" onClick={(e) => e.preventDefault()}>粘贴</a></li>
          <li role="menuitem" aria-disabled="true"><a href="#menu" onClick={(e) => e.preventDefault()}>粘贴快捷方式</a></li>
          
          <li role="menuitem" className="has-divider">
            <img src="https://img.icons8.com/color/18/000000/monitor--v1.png" alt="" />
            <a href="#menu" onClick={(e) => e.preventDefault()}>屏幕分辨率</a>
          </li>
          <li role="menuitem">
            <img src="https://img.icons8.com/color/18/000000/virtual-machine2.png" alt="" />
            <a href="#menu" onClick={(e) => e.preventDefault()}>小工具</a>
          </li>
          <li role="menuitem">
            <img src="https://img.icons8.com/color/18/000000/remote-desktop.png" alt="" />
            <a href="#menu" onClick={(e) => e.preventDefault()}>个性化</a>
          </li>
        </ul>
      )}

      {/* Icon Context Menu */}
      {desktopContextMenu.type === 'icon' && (
        <ul 
          role="menu"
          className="can-hover"
          style={{ position: 'absolute', width: '200px', top: desktopContextMenu.y, left: desktopContextMenu.x, zIndex: 10000, margin: 0 }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <li role="menuitem">
            <a href="#menu" onClick={(e) => { 
                e.preventDefault(); 
                if (selectedIcons.includes('chrome') || selectedIcons.includes('ie')) setIsClosed(false); 
                if (selectedIcons.includes('qq')) {
                  if ((window as any).openQQApplet) (window as any).openQQApplet();
                }
                setDesktopContextMenu({x:0,y:0,type:null}); 
              }} 
              style={{ fontWeight: 'bold' }}
            >
              打开
            </a>
          </li>
          <li role="menuitem">
            <a href="#menu" onClick={(e) => e.preventDefault()}>打开文件所在的位置</a>
          </li>
          
          <li role="menuitem" aria-disabled="true" className="has-divider">
            <a href="#menu" onClick={(e) => e.preventDefault()}>从任务栏取消固定</a>
          </li>
          
          <li role="menuitem" className="has-divider"><a href="#menu" onClick={(e) => e.preventDefault()}>剪切</a></li>
          <li role="menuitem"><a href="#menu" onClick={(e) => e.preventDefault()}>复制</a></li>
          
          <li role="menuitem" className="has-divider"><a href="#menu" onClick={(e) => e.preventDefault()}>创建快捷方式</a></li>
          <li role="menuitem"><a href="#menu" onClick={(e) => e.preventDefault()}>删除</a></li>
          <li role="menuitem"><a href="#menu" onClick={(e) => e.preventDefault()}>重命名</a></li>
          
          <li role="menuitem" aria-disabled="true" className="has-divider"><a href="#menu" onClick={(e) => e.preventDefault()}>属性</a></li>
        </ul>
      )}

      {/* Taskbar Context Menu */}
      {desktopContextMenu.type === 'taskbar' && (
        <ul 
          role="menu"
          className="can-hover"
          style={{ position: 'absolute', width: '220px', top: desktopContextMenu.y, left: desktopContextMenu.x, zIndex: 10000, margin: 0 }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <li role="menuitem"><a href="#menu" onClick={(e) => e.preventDefault()}>工具栏</a></li>
          <li role="menuitem" className="has-divider"><a href="#menu" onClick={(e) => e.preventDefault()}>层叠窗口</a></li>
          <li role="menuitem"><a href="#menu" onClick={(e) => e.preventDefault()}>堆叠显示窗口</a></li>
          <li role="menuitem"><a href="#menu" onClick={(e) => e.preventDefault()}>并排显示窗口</a></li>
          <li role="menuitem" className="has-divider">
            <a href="#menu" onClick={(e) => { e.preventDefault(); if (!isClosed) setIsMinimized(true); setDesktopContextMenu({x:0,y:0,type:null}); }}>显示桌面</a>
          </li>
          <li role="menuitem" className="has-divider"><a href="#menu" onClick={(e) => e.preventDefault()}>启动任务管理器</a></li>
          <li role="menuitem"><a href="#menu" onClick={(e) => e.preventDefault()}>属性</a></li>
        </ul>
      )}

      {/* 底部任务栏模拟 */}
      <Win7Taskbar 
        isWindowOpen={!isClosed} 
        isMinimized={isMinimized} 
        isQQLoggedIn={isQQLoggedIn}
        isQQChatOpen={isQQChatOpen}
        onWindowToggle={() => {
          if (isMinimized) {
            setIsMinimized(false);
          } else {
            setIsMinimized(true);
          }
        }} 
        onShowDesktop={() => setIsMinimized(true)}
        onContextMenu={(e) => {
          e.preventDefault();
          const menuWidth = 220;
          const menuHeight = 180;
          const x = Math.min(e.clientX, window.innerWidth - menuWidth);
          // Always pop up above the taskbar if possible
          const y = e.clientY - menuHeight < 0 ? e.clientY : e.clientY - menuHeight;
          setDesktopContextMenu({ x, y, type: 'taskbar' });
        }}
      />

      {/* QQ 2016 Retro 复刻解谜应用总控制中心 */}
      <QQ2016Controller 
        onLoggedStateChange={(loggedIn) => setIsQQLoggedIn(loggedIn)}
        onChatStateChange={(isOpen) => setIsQQChatOpen(isOpen)}
      />
      <SpeedInsights />
    </div>
  );
}