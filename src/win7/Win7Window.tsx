import {fitWindow, windowLayer} from "./workArea";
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
    focusWindow, windows, toggleAlwaysOnTop,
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
  const windowRef = useRef<HTMLDivElement>(null);
  const resizeRafRef = useRef<number | null>(null);

  const lastBox=useRef<{max:boolean;min:boolean;box:DOMRect}>()
  React.useLayoutEffect(()=>{
    const el=windowRef.current
    if(!el)return
    // Layout coordinates exclude the current opening / restore transform.
    const box=new DOMRect(el.offsetLeft,el.offsetTop,el.offsetWidth,el.offsetHeight),last=lastBox.current
    const max=win.isMaximized,min=win.isMinimized
    if(!min)lastBox.current={box,max,min}
    else if(last)lastBox.current={...last,min}
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const target=document.querySelector<HTMLElement>('[data-slot="'+win.appId+'"]')?.getBoundingClientRect()
    if(min&&target&&last){
      el.style.setProperty('--dock-x',target.x+target.width/2-last.box.x-last.box.width/2+'px')
      el.style.setProperty('--dock-y',target.y+target.height/2-last.box.y-last.box.height/2+'px')
    }
    if(!last&&!min)el.animate([{opacity:.25,transform:'scale(.92) translateY(9px)'},{opacity:1,transform:'none'}],{duration:160,easing:'ease-out'})
    else if(!min&&last&&!last.min&&max!==last.max&&!isInteracting){
      const start=last.box
      el.animate([{transformOrigin:'0 0',transform:'translate('+(start.x-box.x)+'px,'+(start.y-box.y)+'px) scale('+start.width/box.width+','+start.height/box.height+')'},{transformOrigin:'0 0',transform:'none'}],{duration:185,easing:'cubic-bezier(.17,.7,.25,1)'})
    }
  },[win.x,win.y,win.width,win.height,win.isMinimized,win.isMaximized])
  const dragState = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    curDx: number;
    curDy: number;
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

  React.useEffect(() => {
    const cancel = () => {
      if (dragState.current || resizeState.current) {
        if (windowRef.current) windowRef.current.style.transform = '';
        dragState.current = null;
        resizeState.current = null;
        setIsInteracting(false);
        setSnapPreview(null);
      }
      if (resizeRafRef.current !== null) cancelAnimationFrame(resizeRafRef.current);
      resizeRafRef.current = null;
    };
    window.addEventListener('resize', cancel);
    return () => {
      window.removeEventListener('resize', cancel);
      if (resizeRafRef.current !== null) cancelAnimationFrame(resizeRafRef.current);
    };
  }, [setSnapPreview]);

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
      curDx: 0,
      curDy: 0,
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

    if (st.wasMaximized && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      const restW = win.prevBounds?.width || 880;
      const restH = win.prevBounds?.height || 560;
      const ratio = e.clientX / window.innerWidth;
      const {x: nextX,y: nextY}=fitWindow({x: Math.round(e.clientX - restW * ratio), y:e.clientY - 14, width:restW,height:restH});
      st.wasMaximized = false;
      st.origX = nextX;
      st.origY = nextY;
      st.startX = e.clientX;
      st.startY = e.clientY;
      st.curDx = 0;
      st.curDy = 0;
      updateWindowBounds(win.id, { x: nextX, y: nextY, width: restW, height: restH });
    } else if (!st.wasMaximized) {
      const pos=fitWindow({...win,x:st.origX+dx,y:st.origY+dy});
      st.curDx = pos.x - st.origX;
      st.curDy = pos.y - st.origY;
      // Direct GPU transform — zero React context re-renders during drag!
      if (windowRef.current) {
        windowRef.current.style.transform = `translate3d(${st.curDx}px, ${st.curDy}px, 0)`;
      }
    }

    if (win.canMaximize) {
      let nextSnap: 'left' | 'right' | 'max' | null = null;
      if (e.clientY <= 6) nextSnap = 'max';
      else if (e.clientX <= 10) nextSnap = 'left';
      else if (e.clientX >= window.innerWidth - 10) nextSnap = 'right';
      if (nextSnap !== st.snapTarget) {
        st.snapTarget = nextSnap;
        setSnapPreview(nextSnap ? { mode: nextSnap } : null);
      }
    }
  };

  const handleTitlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragState.current;
    if (!st) return;
    if (windowRef.current) {
      windowRef.current.style.transform = '';
    }
    if (st.snapTarget && e.type !== "pointercancel") {
      snapWindow(win.id, st.snapTarget);
    } else if (!st.wasMaximized && (st.curDx !== 0 || st.curDy !== 0)) {
      updateWindowBounds(win.id, {
        x: Math.round(st.origX + st.curDx),
        y: Math.round(st.origY + st.curDy),
      });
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

    if (st.dir.includes('e')) width = Math.min(innerWidth-x,Math.max(minW, st.origW + dx));
    if (st.dir.includes('s')) height = Math.min(innerHeight-40-y,Math.max(minH, st.origH + dy));
    if (st.dir.includes('w')) {
      const nw = Math.min(st.origX+st.origW, Math.max(minW, st.origW - dx));
      x = st.origX + (st.origW - nw);
      width = nw;
    }
    if (st.dir.includes('n')) {
      const nh = Math.min(st.origY+st.origH, Math.max(minH, st.origH - dy));
      y = Math.max(0, st.origY + (st.origH - nh));
      height = nh;
    }

    if (resizeRafRef.current !== null) cancelAnimationFrame(resizeRafRef.current);
    resizeRafRef.current = requestAnimationFrame(() => {
      updateWindowBounds(win.id, { x, y, width, height });
      resizeRafRef.current = null;
    });
  };

  const handleResizeUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeState.current) return;
    if (resizeRafRef.current !== null) {
      cancelAnimationFrame(resizeRafRef.current);
      resizeRafRef.current = null;
      if(e.type !== 'pointercancel') handleResizeMove(e);
    }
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
        label: '总在最前(A)', checked: !!win.alwaysOnTop, shortcut: 'Ctrl+Alt+T',
        disabled:win.appId === "osk", dividerAfter:true, onClick: () => toggleAlwaysOnTop(win.id),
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
      ref={windowRef} id={win.id} data-topmost={!!win.alwaysOnTop}
      data-program={win.appId} className={`win7-aero-window win7-managed-window ${isActive ? 'active' : ''} ${win.isMinimized ? 'win7-minimized' : ''} ${win.isMaximized ? 'win7-maximized' : ''} ${isInteracting ? 'win7-no-transition' : ''} ${!settings.glassTransparency ? 'win7-no-glass' : ''} ${win.customTitleBar ? 'win7-chrome-window' : ''}`}
      style={{
        left: win.isMaximized ? 0 : win.x,
        top: win.isMaximized ? 0 : win.y,
        width: win.isMaximized ? '100vw' : win.width,
        height: win.isMaximized ? 'calc(100vh - 40px)' : win.height,
        zIndex: windowLayer(win,windows),
        willChange: isInteracting ? 'transform' : 'auto',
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
        onPointerUp={handleTitlePointerUp} onPointerCancel={handleTitlePointerUp}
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
              {win.appId === "osk" && !win.canMaximize && <button aria-label="Maximize" disabled />}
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
          <div className="win7-resize-n cursor-ns-resize" onPointerDown={handleResizeDown('n')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} onPointerCancel={handleResizeUp} />
          <div className="win7-resize-s cursor-ns-resize" onPointerDown={handleResizeDown('s')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} onPointerCancel={handleResizeUp} />
          <div className="win7-resize-w cursor-ew-resize" onPointerDown={handleResizeDown('w')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} onPointerCancel={handleResizeUp} />
          <div className="win7-resize-e cursor-ew-resize" onPointerDown={handleResizeDown('e')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} onPointerCancel={handleResizeUp} />
          <div className="win7-resize-nw cursor-nwse-resize" onPointerDown={handleResizeDown('nw')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} onPointerCancel={handleResizeUp} />
          <div className="win7-resize-ne cursor-nesw-resize" onPointerDown={handleResizeDown('ne')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} onPointerCancel={handleResizeUp} />
          <div className="win7-resize-sw cursor-nesw-resize" onPointerDown={handleResizeDown('sw')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} onPointerCancel={handleResizeUp} />
          <div className="win7-resize-se cursor-nwse-resize" onPointerDown={handleResizeDown('se')} onPointerMove={handleResizeMove} onPointerUp={handleResizeUp} onPointerCancel={handleResizeUp} />
        </>
      )}
    </div>
  );
};
