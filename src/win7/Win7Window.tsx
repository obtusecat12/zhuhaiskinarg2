import React, { useRef, useState } from 'react';
import { WinWindow } from './types';
import { useOS } from './OSContext';

interface Win7WindowProps {
  win: WinWindow;
  children: React.ReactNode;
  /** Optional custom title bar slot (used by Chrome Aero, IE11 single-row Aero, WLM QAT) */
  customTitleBarContent?: React.ReactNode;
  /** Optional extra CSS class on the title bar wrapper */
  titleBarClassName?: string;
  /** Optional DwmExtendFrameIntoClientArea glass header (used by Explorer, Control Panel) */
  glassHeader?: React.ReactNode;
  /** Whether the body should inherit .win7 standard dialog styling (default false so custom app buttons stay clean) */
  useWin7BodyControls?: boolean;
}

type ResizeDir = 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se';

export const Win7Window: React.FC<Win7WindowProps> = ({
  win,
  children,
  customTitleBarContent,
  titleBarClassName = '',
  glassHeader,
  useWin7BodyControls = false,
}) => {
  const {
    activeWindowId,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    updateWindowBounds,
    snapWindow,
    setSnapPreview,
    openContextMenu,
    settings,
  } = useOS();

  const isActive = activeWindowId === win.id;
  const [isInteracting, setIsInteracting] = useState(false);

  const dragState = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    wasMaximized: boolean;
    snapTarget: 'left' | 'right' | 'max' | null;
  } | null>(null);

  const resizeState = useRef<{
    dir: ResizeDir;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const handleTitlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('.title-bar-controls') || (e.target as HTMLElement).closest('.win7-no-drag')) {
      return;
    }
    focusWindow(win.id);
    setIsInteracting(true);
    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
      wasMaximized: win.isMaximized,
      snapTarget: null,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleTitlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragState.current;
    if (!st) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;

    let nextX = st.origX + dx;
    let nextY = st.origY + dy;
    if (st.wasMaximized && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      const restW = win.prevBounds?.width || 880;
      const restH = win.prevBounds?.height || 560;
      const ratio = e.clientX / window.innerWidth;
      nextX = Math.round(e.clientX - restW * ratio);
      nextY = Math.max(0, e.clientY - 14);
      st.wasMaximized = false;
      st.origX = nextX;
      st.origY = nextY;
      st.startX = e.clientX;
      st.startY = e.clientY;
      updateWindowBounds(win.id, { x: nextX, y: nextY, width: restW, height: restH });
    } else if (!st.wasMaximized) {
      nextY = Math.max(-4, Math.min(window.innerHeight - 72, nextY));
      updateWindowBounds(win.id, { x: nextX, y: nextY });
    }

    if (win.canMaximize) {
      if (e.clientY <= 6) {
        st.snapTarget = 'max';
        setSnapPreview({ mode: 'max' });
      } else if (e.clientX <= 10) {
        st.snapTarget = 'left';
        setSnapPreview({ mode: 'left' });
      } else if (e.clientX >= window.innerWidth - 10) {
        st.snapTarget = 'right';
        setSnapPreview({ mode: 'right' });
      } else {
        st.snapTarget = null;
        setSnapPreview(null);
      }
    }
  };

  const handleTitlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragState.current;
    if (!st) return;
    if (st.snapTarget) {
      snapWindow(win.id, st.snapTarget);
    }
    dragState.current = null;
    setSnapPreview(null);
    setIsInteracting(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleResizeDown = (dir: ResizeDir) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || win.isMaximized || !win.resizable) return;
    e.stopPropagation();
    focusWindow(win.id);
    setIsInteracting(true);
    resizeState.current = {
      dir,
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
      origW: win.width,
      origH: win.height,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleResizeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = resizeState.current;
    if (!st) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    const minW = win.minWidth || 300;
    const minH = win.minHeight || 200;

    let x = st.origX;
    let y = st.origY;
    let width = st.origW;
    let height = st.origH;

    if (st.dir.includes('e')) width = Math.max(minW, st.origW + dx);
    if (st.dir.includes('s')) height = Math.max(minH, st.origH + dy);
    if (st.dir.includes('w')) {
      const nw = Math.max(minW, st.origW - dx);
      x = st.origX + (st.origW - nw);
      width = nw;
    }
    if (st.dir.includes('n')) {
      const nh = Math.max(minH, st.origH - dy);
      y = Math.max(0, st.origY + (st.origH - nh));
      height = nh;
    }

    updateWindowBounds(win.id, { x, y, width, height });
  };

  const handleResizeUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeState.current) return;
    resizeState.current = null;
    setIsInteracting(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleTitleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openContextMenu(e.clientX, e.clientY, [
      {
        label: '还原(R)',
        disabled: !win.isMaximized,
        onClick: () => toggleMaximizeWindow(win.id),
      },
      {
        label: '最小化(N)',
        onClick: () => minimizeWindow(win.id),
      },
      {
        label: '最大化(X)',
        disabled: !win.canMaximize || win.isMaximized,
        dividerAfter: true,
        onClick: () => toggleMaximizeWindow(win.id),
      },
      {
        label: '关闭(C)',
        shortcut: 'Alt+F4',
        bold: true,
        onClick: () => closeWindow(win.id),
      },
    ]);
  };

  return (
    <div
      className={`win7-aero-window win7-managed-window ${isActive ? 'active' : ''} ${win.isMinimized ? 'win7-minimized' : ''} ${win.isMaximized ? 'win7-maximized' : ''} ${isInteracting ? 'win7-no-transition' : ''} ${!settings.glassTransparency ? 'win7-no-glass' : ''} ${win.customTitleBar ? 'win7-chrome-window' : ''}`}
      style={{
        left: win.isMaximized ? 0 : win.x,
        top: win.isMaximized ? 0 : win.y,
        width: win.isMaximized ? '100vw' : win.width,
        height: win.isMaximized ? 'calc(100vh - 40px)' : win.height,
        zIndex: win.zIndex,
      }}
      onPointerDown={() => {
        if (!isActive) focusWindow(win.id);
      }}
      onContextMenu={e => {
        e.stopPropagation();
      }}
    >
      {/* Title Bar — strictly scoped .win7 so 7.css caption buttons shine with zero pollution in body */}
      <div
        className={`win7-aero-titlebar ${customTitleBarContent ? 'has-custom' : ''} ${titleBarClassName}`}
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={handleTitlePointerUp}
        onDoubleClick={e => {
          if ((e.target as HTMLElement).closest('.win7-no-drag') || (e.target as HTMLElement).closest('.title-bar-controls')) return;
          if (win.canMaximize) toggleMaximizeWindow(win.id);
        }}
        onContextMenu={handleTitleContextMenu}
      >
        {customTitleBarContent ? (
          customTitleBarContent
        ) : (
          <div className="win7-aero-title-text">
            <img src={win.icon} alt="" className="w-4 h-4 object-contain flex-shrink-0" draggable={false} />
            <span className="truncate">{win.title}</span>
          </div>
        )}

        <div className={`win7 win7-caption-host ${isActive ? 'is-active' : ''}`}>
          <div className={`title-bar ${isActive ? 'active' : ''}`} style={{ background: 'none', padding: 0, boxShadow: 'none', border: 'none', minHeight: 0 }}>
            <div className="title-bar-controls">
              <button
                type="button"
                aria-label="Minimize"
                title="最小化"
                onClick={e => {
                  e.stopPropagation();
                  minimizeWindow(win.id);
                }}
              />
              {win.canMaximize && (
                <button
                  type="button"
                  aria-label={win.isMaximized ? 'Restore' : 'Maximize'}
                  title={win.isMaximized ? '向下还原' : '最大化'}
                  onClick={e => {
                    e.stopPropagation();
                    toggleMaximizeWindow(win.id);
                  }}
                />
              )}
              <button
                type="button"
                aria-label="Close"
                title="关闭"
                onClick={e => {
                  e.stopPropagation();
                  closeWindow(win.id);
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Optional Extended Aero Glass Header (DwmExtendFrameIntoClientArea for Explorer / Control Panel / IE11) */}
      {glassHeader && <div className="win7-aero-glass-header">{glassHeader}</div>}

      {/* Recessed Client Window Body */}
      <div className={`win7-aero-body ${useWin7BodyControls ? 'win7' : ''}`}>
        {children}
      </div>

      {/* 8-Direction Resize Handles */}
      {win.resizable && !win.isMaximized && (
        <>
          <div className="win7-resize-n cursor-ns-resize" onPointerDown={handleResizeDown('n')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} />
          <div className="win7-resize-s cursor-ns-resize" onPointerDown={handleResizeDown('s')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} />
          <div className="win7-resize-w cursor-ew-resize" onPointerDown={handleResizeDown('w')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} />
          <div className="win7-resize-e cursor-ew-resize" onPointerDown={handleResizeDown('e')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} />
          <div className="win7-resize-nw cursor-nwse-resize" onPointerDown={handleResizeDown('nw')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} />
          <div className="win7-resize-ne cursor-nesw-resize" onPointerDown={handleResizeDown('ne')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} />
          <div className="win7-resize-sw cursor-nesw-resize" onPointerDown={handleResizeDown('sw')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} />
          <div className="win7-resize-se cursor-nwse-resize" onPointerDown={handleResizeDown('se')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} />
        </>
      )}
    </div>
  );
};
