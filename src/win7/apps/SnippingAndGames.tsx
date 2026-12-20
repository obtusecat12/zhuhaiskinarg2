import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useOS } from '../OSContext';
import { WIN7_ICONS, WIN7_WALLPAPERS } from '../assets';
import { WinWindow } from '../types';
import { win7Sound } from '../sounds';

type SnipMode = 'freeform' | 'rect' | 'window' | 'fullscreen';
type InkTool = 'pen' | 'highlighter' | 'eraser';

interface Stroke {
  tool: 'pen' | 'highlighter';
  color: string;
  width: number;
  points: { x: number; y: number }[];
}

const SNIP_MODE_LABELS: Record<SnipMode, string> = {
  freeform: '任意格式截图',
  rect: '矩形截图',
  window: '窗口截图',
  fullscreen: '全屏幕截图',
};

export const SnippingToolApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const {
    notify,
    openApp,
    closeWindow,
    updateWindowBounds,
    openContextMenu,
    settings,
  } = useOS();

  const [snipMode, setSnipMode] = useState<SnipMode>('rect');
  const [capturing, setCapturing] = useState(false);
  const [capturedImg, setCapturedImg] = useState<{ url: string; w: number; h: number } | null>(null);
  const [inkTool, setInkTool] = useState<InkTool>('pen');
  const [penColor, setPenColor] = useState<'#d92027' | '#1565c0' | '#111111'>('#d92027');
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [hideInstruction, setHideInstruction] = useState(false);
  const [alwaysCopy, setAlwaysCopy] = useState(true);
  const [showInkBorder, setShowInkBorder] = useState(true);
  const [borderInkColor, setBorderInkColor] = useState('#d92027');

  // Drag state for full-desktop capture overlay
  const [dragRect, setDragRect] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  // Annotation canvas refs
  const inkCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const activeStrokeRef = useRef<Stroke | null>(null);

  const curWallpaper = WIN7_WALLPAPERS.find(w => w.id === settings.wallpaperId) || WIN7_WALLPAPERS[0];

  // Resize window authentically between compact Win7 launcher & full Win7 editor
  useEffect(() => {
    if (capturedImg) {
      updateWindowBounds(win.id, { width: 620, height: 455 });
    } else {
      updateWindowBounds(win.id, { width: 356, height: hideInstruction ? 92 : 138 });
    }
  }, [capturedImg, hideInstruction, win.id, updateWindowBounds]);

  // Redraw ink strokes onto annotation layer
  useEffect(() => {
    const c = inkCanvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    for (const s of strokes) {
      if (s.points.length < 2) continue;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x, s.points[i].y);
      }
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.lineCap = s.tool === 'highlighter' ? 'butt' : 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = s.tool === 'highlighter' ? 0.42 : 1;
      ctx.stroke();
      ctx.restore();
    }
  }, [strokes, capturedImg]);

  // Render an authentic cropped desktop snapshot onto an offscreen canvas
  const finalizeCapture = (rx: number, ry: number, rw: number, rh: number) => {
    const outW = Math.max(240, Math.min(560, Math.round(rw)));
    const outH = Math.max(150, Math.min(320, Math.round(rh)));
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d')!;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    const drawDone = (bgImg?: HTMLImageElement) => {
      if (bgImg) {
        const vw = window.innerWidth || 1366;
        const vh = window.innerHeight || 768;
        const sx = Math.max(0, (rx / vw) * bgImg.naturalWidth);
        const sy = Math.max(0, (ry / vh) * bgImg.naturalHeight);
        const sw = Math.max(60, Math.min(bgImg.naturalWidth - sx, (rw / vw) * bgImg.naturalWidth));
        const sh = Math.max(40, Math.min(bgImg.naturalHeight - sy, (rh / vh) * bgImg.naturalHeight));
        ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, outW, outH);
      } else {
        const g = ctx.createLinearGradient(0, 0, outW, outH);
        g.addColorStop(0, '#1e69b8');
        g.addColorStop(1, '#58b4e6');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, outW, outH);
      }

      // If capture reaches near bottom of screen, render authentic subtle Win7 taskbar strip
      if (ry + rh >= (window.innerHeight || 768) - 48) {
        const tbH = Math.min(36, Math.round(outH * 0.14));
        const tbG = ctx.createLinearGradient(0, outH - tbH, 0, outH);
        tbG.addColorStop(0, 'rgba(30, 88, 138, 0.78)');
        tbG.addColorStop(1, 'rgba(12, 42, 74, 0.88)');
        ctx.fillStyle = tbG;
        ctx.fillRect(0, outH - tbH, outW, tbH);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(0, outH - tbH, outW, 1);
      }

      win7Sound.play('ding');
      setCapturing(false);
      setDragRect(null);
      setStrokes([]);
      setCapturedImg({ url: canvas.toDataURL('image/png'), w: outW, h: outH });
      if (alwaysCopy) {
        notify('截图工具', `已捕获 ${outW} × ${outH} 区域并复制到剪贴板。`, WIN7_ICONS.snipping);
      }
    };

    img.onload = () => drawDone(img);
    img.onerror = () => drawDone();
    img.src = curWallpaper.url;
  };

  const startCapture = (modeOverride?: SnipMode) => {
    const m = modeOverride || snipMode;
    setSnipMode(m);
    if (m === 'fullscreen') {
      finalizeCapture(0, 0, window.innerWidth || 1366, window.innerHeight || 768);
      return;
    }
    setCapturing(true);
    setDragRect(null);
  };

  useEffect(() => {
    if (!capturing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCapturing(false);
        setDragRect(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [capturing]);

  const openModeDropdown = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 1, [
      { label: '任意格式截图', checked: snipMode === 'freeform', onClick: () => startCapture('freeform') },
      { label: '矩形截图', checked: snipMode === 'rect', onClick: () => startCapture('rect') },
      { label: '窗口截图', checked: snipMode === 'window', onClick: () => startCapture('window') },
      { label: '全屏幕截图', checked: snipMode === 'fullscreen', onClick: () => startCapture('fullscreen') },
    ]);
  };

  const openPenDropdown = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 1, [
      { label: '红色笔', checked: inkTool === 'pen' && penColor === '#d92027', onClick: () => { setInkTool('pen'); setPenColor('#d92027'); } },
      { label: '蓝色笔', checked: inkTool === 'pen' && penColor === '#1565c0', onClick: () => { setInkTool('pen'); setPenColor('#1565c0'); } },
      { label: '黑色笔', checked: inkTool === 'pen' && penColor === '#111111', onClick: () => { setInkTool('pen'); setPenColor('#111111'); } },
    ]);
  };

  const getInkPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * e.currentTarget.width) / r.width,
      y: ((e.clientY - r.top) * e.currentTarget.height) / r.height,
    };
  };

  const handleInkDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getInkPos(e);
    if (inkTool === 'eraser') {
      // Erase any stroke passing near cursor
      setStrokes(prev =>
        prev.filter(s => !s.points.some(p => Math.hypot(p.x - pt.x, p.y - pt.y) < 14))
      );
      return;
    }
    drawingRef.current = true;
    const stroke: Stroke = {
      tool: inkTool,
      color: inkTool === 'highlighter' ? '#fff200' : penColor,
      width: inkTool === 'highlighter' ? 14 : 2.5,
      points: [pt, { x: pt.x + 0.5, y: pt.y + 0.5 }],
    };
    activeStrokeRef.current = stroke;
    setStrokes(prev => [...prev, stroke]);
  };

  const handleInkMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getInkPos(e);
    if (inkTool === 'eraser' && e.buttons === 1) {
      setStrokes(prev =>
        prev.filter(s => !s.points.some(p => Math.hypot(p.x - pt.x, p.y - pt.y) < 14))
      );
      return;
    }
    if (!drawingRef.current || !activeStrokeRef.current) return;
    activeStrokeRef.current.points.push(pt);
    setStrokes(prev => [...prev.slice(0, -1), { ...activeStrokeRef.current! }]);
  };

  const handleInkUp = () => {
    drawingRef.current = false;
    activeStrokeRef.current = null;
  };

  const saveSnip = () => {
    win7Sound.play('ding');
    notify('截图工具', '已将截图保存为 捕获.PNG（图片库）。', WIN7_ICONS.snipping);
  };

  const copySnip = () => {
    notify('截图工具', '截图及墨迹注释已复制到剪贴板。', WIN7_ICONS.snipping);
  };

  const sendSnipMail = () => {
    openApp('mail');
    notify('截图工具', '已将当前截图附加到 Windows Live Mail 新邮件中。', WIN7_ICONS.mail);
  };

  return (
    <div className="flex flex-col w-full h-full bg-[#f0f4f9] text-[12px] text-[#111] select-none relative">
      {!capturedImg ? (
        /* STAGE 1: Authentic Windows 7 Compact Snipping Tool Launcher */
        <>
          <div
            className="flex items-center gap-1 px-2 py-1.5 border-b border-[#b9c8dc] flex-shrink-0"
            style={{ background: 'linear-gradient(180deg, #fafdff 0%, #e7f0fa 50%, #dce7f5 100%)' }}
          >
            {/* Split New Button */}
            <div className="inline-flex items-center">
              <button type="button" className="win7-snip-btn !pr-1.5" onClick={() => startCapture()}>
                <img src="/win7/snipping/new_snip.png" alt="" className="w-[18px] h-[18px] object-contain" draggable={false} />
                <span>新建(N)</span>
              </button>
              <button
                type="button"
                className="win7-snip-btn !px-1 text-[9px] text-[#333]"
                title="选择截图类型"
                onClick={openModeDropdown}
              >
                ▾
              </button>
            </div>

            <button
              type="button"
              className="win7-snip-btn"
              disabled={!capturing}
              onClick={() => {
                setCapturing(false);
                setDragRect(null);
              }}
            >
              <img src="/win7/snipping/cancel.png" alt="" className="w-[16px] h-[16px] object-contain" draggable={false} />
              <span>取消(C)</span>
            </button>

            <button type="button" className="win7-snip-btn" onClick={() => setOptionsOpen(true)}>
              <img src="/win7/snipping/options.png" alt="" className="w-[16px] h-[16px] object-contain" draggable={false} />
              <span>选项(O)</span>
            </button>
          </div>

          {!hideInstruction && (
            <div className="flex-1 bg-white px-3.5 py-2.5 flex items-center gap-3">
              <img src="/win7/snipping/new_snip.png" alt="" className="w-7 h-7 object-contain flex-shrink-0 opacity-90" draggable={false} />
              <div className="leading-snug text-[#222]">
                <div>单击“新建”或按箭头选择截图模式，然后拖动光标围绕要捕获的区域。</div>
                <div className="text-[11px] text-[#566b84] mt-0.5">当前模式：{SNIP_MODE_LABELS[snipMode]}</div>
              </div>
            </div>
          )}
        </>
      ) : (
        /* STAGE 2: Authentic Windows 7 Snipping Tool Editor */
        <>
          {/* Authentic 20px Win7 Menu Bar */}
          <div className="win7 flex-shrink-0">
            <ul role="menubar">
              <li
                role="menuitem"
                tabIndex={0}
                onClick={e => {
                  const r = e.currentTarget.getBoundingClientRect();
                  openContextMenu(r.left, r.bottom + 1, [
                    { label: '新建截图(N)   Ctrl+N', onClick: () => startCapture() },
                    { label: '另存为(A)...   Ctrl+S', dividerAfter: true, onClick: saveSnip },
                    { label: '发送到电子邮件收件人(M)', dividerAfter: true, onClick: sendSnipMail },
                    { label: '退出(X)', onClick: () => closeWindow(win.id) },
                  ]);
                }}
              >
                文件(F)
              </li>
              <li
                role="menuitem"
                tabIndex={0}
                onClick={e => {
                  const r = e.currentTarget.getBoundingClientRect();
                  openContextMenu(r.left, r.bottom + 1, [
                    { label: '复制(C)   Ctrl+C', onClick: copySnip },
                  ]);
                }}
              >
                编辑(E)
              </li>
              <li
                role="menuitem"
                tabIndex={0}
                onClick={e => {
                  const r = e.currentTarget.getBoundingClientRect();
                  openContextMenu(r.left, r.bottom + 1, [
                    { label: '笔(P)', checked: inkTool === 'pen', onClick: () => setInkTool('pen') },
                    { label: '荧光笔(H)', checked: inkTool === 'highlighter', onClick: () => setInkTool('highlighter') },
                    { label: '橡皮擦(E)', checked: inkTool === 'eraser', dividerAfter: true, onClick: () => setInkTool('eraser') },
                    { label: '选项(O)...', onClick: () => setOptionsOpen(true) },
                  ]);
                }}
              >
                工具(T)
              </li>
              <li
                role="menuitem"
                tabIndex={0}
                onClick={e => {
                  const r = e.currentTarget.getBoundingClientRect();
                  openContextMenu(r.left, r.bottom + 1, [
                    { label: '帮助主题(H)', onClick: () => openApp('help') },
                    { label: '关于截图工具(A)', onClick: () => notify('关于截图工具', 'Windows 7 截图工具 版本 6.1 (内部版本 7601: SP1)', WIN7_ICONS.snipping) },
                  ]);
                }}
              >
                帮助(H)
              </li>
            </ul>
          </div>

          {/* Authentic Windows 7 Snipping Tool Editor Icon Toolbar */}
          <div
            className="flex items-center gap-0.5 px-2 py-1 border-b border-[#b9c8dc] flex-shrink-0"
            style={{ background: 'linear-gradient(180deg, #fafdff 0%, #e7f0fa 50%, #dce7f5 100%)' }}
          >
            <div className="inline-flex items-center">
              <button type="button" className="win7-snip-btn !pr-1" onClick={() => startCapture()}>
                <img src="/win7/snipping/new_snip.png" alt="" className="w-[18px] h-[18px] object-contain" draggable={false} />
                <span>新建(N)</span>
              </button>
              <button type="button" className="win7-snip-btn !px-1 text-[9px]" onClick={openModeDropdown}>▾</button>
            </div>

            <span className="w-[1px] h-[18px] bg-[#b6c5d8] mx-1" />

            <button type="button" className="win7-snip-btn !px-1.5" title="保存截图 (Ctrl+S)" onClick={saveSnip}>
              <img src="/win7/snipping/save.png" alt="保存截图" className="w-[18px] h-[18px] object-contain" draggable={false} />
            </button>
            <button type="button" className="win7-snip-btn !px-1.5" title="复制 (Ctrl+C)" onClick={copySnip}>
              <img src="/win7/snipping/copy.png" alt="复制" className="w-[16px] h-[16px] object-contain" draggable={false} />
            </button>
            <button type="button" className="win7-snip-btn !px-1.5" title="发送截图" onClick={sendSnipMail}>
              <img src="/win7/snipping/send_mail.png" alt="发送截图" className="w-[18px] h-[18px] object-contain" draggable={false} />
              <span className="text-[9px]">▾</span>
            </button>

            <span className="w-[1px] h-[18px] bg-[#b6c5d8] mx-1" />

            {/* Pen + Color Dropdown */}
            <div className="inline-flex items-center">
              <button
                type="button"
                className={`win7-snip-btn !px-1.5 ${inkTool === 'pen' ? 'active' : ''}`}
                title="笔"
                onClick={() => setInkTool('pen')}
              >
                <img src="/win7/snipping/pen.png" alt="笔" className="w-[18px] h-[18px] object-contain" draggable={false} />
                <span className="w-[7px] h-[7px] rounded-full border border-black/30" style={{ backgroundColor: penColor }} />
              </button>
              <button type="button" className="win7-snip-btn !px-1 text-[9px]" onClick={openPenDropdown}>▾</button>
            </div>

            {/* Highlighter */}
            <button
              type="button"
              className={`win7-snip-btn !px-1.5 ${inkTool === 'highlighter' ? 'active' : ''}`}
              title="荧光笔"
              onClick={() => setInkTool('highlighter')}
            >
              <img src="/win7/snipping/highlighter.png" alt="荧光笔" className="w-[18px] h-[18px] object-contain" draggable={false} />
            </button>

            {/* Eraser */}
            <button
              type="button"
              className={`win7-snip-btn !px-1.5 ${inkTool === 'eraser' ? 'active' : ''}`}
              title="橡皮擦"
              onClick={() => setInkTool('eraser')}
            >
              <img src="/win7/snipping/eraser.png" alt="橡皮擦" className="w-[16px] h-[16px] object-contain" draggable={false} />
            </button>

            <span className="ml-auto text-[11px] text-[#4b627c] pr-1">
              {capturedImg.w} × {capturedImg.h}
            </span>
          </div>

          {/* Captured Image + Live Ink Annotation Canvas */}
          <div className="flex-1 overflow-auto bg-[#e5ebf3] p-4 flex items-center justify-center">
            <div
              className="relative inline-block bg-white shadow-[0_2px_8px_rgba(0,0,0,0.22)]"
              style={{
                border: showInkBorder ? `2px solid ${borderInkColor}` : '1px solid #96a6ba',
              }}
            >
              <img
                src={capturedImg.url}
                alt="捕获的屏幕截图"
                width={capturedImg.w}
                height={capturedImg.h}
                className="block select-none pointer-events-none"
                draggable={false}
              />
              <canvas
                ref={inkCanvasRef}
                width={capturedImg.w}
                height={capturedImg.h}
                className="absolute inset-0 w-full h-full"
                style={{ cursor: inkTool === 'eraser' ? 'cell' : 'crosshair' }}
                onMouseDown={handleInkDown}
                onMouseMove={handleInkMove}
                onMouseUp={handleInkUp}
                onMouseLeave={handleInkUp}
              />
            </div>
          </div>
        </>
      )}

      {/* Authentic Windows 7 Snipping Tool Options Dialog */}
      {optionsOpen && (
        <div className="fixed inset-0 z-[99990] bg-black/20 flex items-center justify-center" onClick={() => setOptionsOpen(false)}>
          <div
            className="w-[340px] bg-[#f0f0f0] border border-[#5a7ea4] shadow-2xl rounded-[3px] overflow-hidden text-[12px] text-[#111]"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-3 py-1.5 bg-gradient-to-b from-[#edf4fc] to-[#d6e4f5] border-b border-[#b0c4db] font-semibold text-[#1e395b]">
              截图工具选项
            </div>
            <div className="p-3.5 space-y-2.5">
              <fieldset className="border border-[#c8d2df] rounded-[2px] p-2.5 space-y-1.5">
                <legend className="px-1 text-[#003399]">应用程序</legend>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={hideInstruction} onChange={e => setHideInstruction(e.target.checked)} />
                  <span>隐藏说明文本(H)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={alwaysCopy} onChange={e => setAlwaysCopy(e.target.checked)} />
                  <span>总是将截图复制到剪贴板(A)</span>
                </label>
              </fieldset>

              <fieldset className="border border-[#c8d2df] rounded-[2px] p-2.5 space-y-2">
                <legend className="px-1 text-[#003399]">选择</legend>
                <div className="flex items-center justify-between">
                  <span>墨迹颜色(I):</span>
                  <select
                    className="bg-white border border-[#8e9eb2] px-1.5 py-0.5 text-[12px]"
                    value={borderInkColor}
                    onChange={e => setBorderInkColor(e.target.value)}
                  >
                    <option value="#d92027">红色</option>
                    <option value="#1565c0">蓝色</option>
                    <option value="#111111">黑色</option>
                    <option value="#22b14c">绿色</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={showInkBorder} onChange={e => setShowInkBorder(e.target.checked)} />
                  <span>捕获截图后显示选择墨迹(S)</span>
                </label>
              </fieldset>
            </div>
            <div className="px-3 py-2 bg-[#e8e8e8] border-t border-[#d0d0d0] flex justify-end gap-2 win7">
              <button type="button" className="default" onClick={() => setOptionsOpen(false)}>确定</button>
              <button type="button" onClick={() => setOptionsOpen(false)}>取消</button>
            </div>
          </div>
        </div>
      )}

      {/* Live Full-Desktop Windows 7 Milky Veil Snip Overlay */}
      {capturing &&
        createPortal(
          <div
            className="fixed inset-0 z-[99998] select-none"
            style={{
              background: dragRect ? 'transparent' : 'rgba(255, 255, 255, 0.44)',
              cursor: 'crosshair',
            }}
            onMouseDown={e => {
              if (e.button !== 0) return;
              if (snipMode === 'window') {
                finalizeCapture(
                  Math.max(40, e.clientX - 240),
                  Math.max(40, e.clientY - 150),
                  480,
                  300
                );
                return;
              }
              setDragRect({ x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY });
            }}
            onMouseMove={e => {
              if (!dragRect) return;
              setDragRect(r => (r ? { ...r, x1: e.clientX, y1: e.clientY } : null));
            }}
            onMouseUp={() => {
              if (!dragRect) return;
              const x = Math.min(dragRect.x0, dragRect.x1);
              const y = Math.min(dragRect.y0, dragRect.y1);
              const w = Math.abs(dragRect.x1 - dragRect.x0);
              const h = Math.abs(dragRect.y1 - dragRect.y0);
              if (w < 16 || h < 16) {
                finalizeCapture(Math.max(0, x - 200), Math.max(0, y - 130), 420, 260);
              } else {
                finalizeCapture(x, y, w, h);
              }
            }}
          >
            {/* Top-center floating hint */}
            <div className="fixed top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#f5f8fc] border border-[#7c94b0] shadow-md rounded-[2px] text-[12px] text-[#1e395b] pointer-events-none">
              正在进行{SNIP_MODE_LABELS[snipMode]} — 拖动选择区域，按 Esc 取消
            </div>

            {dragRect && (
              <div
                className="fixed pointer-events-none"
                style={{
                  left: Math.min(dragRect.x0, dragRect.x1),
                  top: Math.min(dragRect.y0, dragRect.y1),
                  width: Math.abs(dragRect.x1 - dragRect.x0),
                  height: Math.abs(dragRect.y1 - dragRect.y0),
                  border: `2px solid ${borderInkColor}`,
                  boxShadow: '0 0 0 9999px rgba(255, 255, 255, 0.44)',
                }}
              />
            )}
          </div>,
          document.body
        )}
    </div>
  );
};


// --- Authentic Windows 7 Minesweeper using real exported Minesweeper.exe assets ---
interface Cell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

const ROWS = 9;
const COLS = 9;
const MINES = 10;

function createBoard(safeR?: number, safeC?: number): Cell[][] {
  const b: Cell[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => ({ mine: false, revealed: false, flagged: false, adjacent: 0 }))
  );
  let placed = 0;
  while (placed < MINES) {
    const r = Math.floor(Math.random() * ROWS);
    const c = Math.floor(Math.random() * COLS);
    if (b[r][c].mine || (r === safeR && c === safeC)) continue;
    b[r][c].mine = true;
    placed++;
  }
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (b[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && b[nr][nc].mine) count++;
        }
      }
      b[r][c].adjacent = count;
    }
  }
  return b;
}

const NUM_COLORS: Record<number, string> = {
  1: '#1c44b8',
  2: '#1b6e26',
  3: '#b91c1c',
  4: '#1e1b6e',
  5: '#7f1d1d',
  6: '#0f766e',
  7: '#111827',
  8: '#4b5563',
};

export const MinesweeperApp: React.FC = () => {
  const [board, setBoard] = useState<Cell[][]>(() => createBoard());
  const [status, setStatus] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready');
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (status !== 'playing') return;
    const t = window.setInterval(() => setElapsed(s => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [status]);

  const reset = () => {
    setBoard(createBoard());
    setStatus('ready');
    setElapsed(0);
  };

  const reveal = (r: number, c: number) => {
    if (status === 'won' || status === 'lost') return;
    let curBoard = board.map(row => row.map(cell => ({ ...cell })));
    if (status === 'ready') {
      if (curBoard[r][c].mine) {
        curBoard = createBoard(r, c);
      }
      setStatus('playing');
    }
    const cell = curBoard[r][c];
    if (cell.revealed || cell.flagged) return;

    if (cell.mine) {
      curBoard.forEach(row => row.forEach(x => { if (x.mine) x.revealed = true; }));
      setBoard(curBoard);
      setStatus('lost');
      win7Sound.play('error');
      return;
    }

    const flood = (sr: number, sc: number) => {
      const q: [number, number][] = [[sr, sc]];
      while (q.length) {
        const [cr, cc] = q.shift()!;
        const x = curBoard[cr][cc];
        if (x.revealed || x.flagged) continue;
        x.revealed = true;
        if (x.adjacent === 0) {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = cr + dr;
              const nc = cc + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !curBoard[nr][nc].revealed) {
                q.push([nr, nc]);
              }
            }
          }
        }
      }
    };
    flood(r, c);

    const unrevealedSafe = curBoard.flat().filter(x => !x.mine && !x.revealed).length;
    if (unrevealedSafe === 0) {
      setStatus('won');
      win7Sound.play('notify');
    }
    setBoard(curBoard);
  };

  const toggleFlag = (e: React.MouseEvent, r: number, c: number) => {
    e.preventDefault();
    if (status === 'won' || status === 'lost') return;
    const next = board.map(row => row.map(cell => ({ ...cell })));
    if (next[r][c].revealed) return;
    next[r][c].flagged = !next[r][c].flagged;
    setBoard(next);
  };

  const flagsLeft = MINES - board.flat().filter(c => c.flagged).length;

  return (
    <div
      className="flex flex-col w-full h-full select-none text-[12px]"
      style={{
        background: 'radial-gradient(ellipse at 25% 18%, #e9f1fb 0%, #c8d6e8 48%, #9fb3cc 100%)',
      }}
    >
      {/* Clean 20px Win7 Menu Bar */}
      <div className="h-[20px] bg-gradient-to-b from-[#ffffff] via-[#f1f4fa] to-[#dfe5f2] border-b border-[#b6c0d0] px-1 flex items-center gap-0.5 text-[12px] text-[#111]">
        <span className="hover:bg-[#d5e7fa] px-2 h-[18px] flex items-center rounded-[2px] cursor-pointer" onClick={reset}>
          游戏(G)
        </span>
        <span className="hover:bg-[#d5e7fa] px-2 h-[18px] flex items-center rounded-[2px] cursor-pointer" onClick={reset}>
          重新开始
        </span>
      </div>

      {/* Real Windows 7 Blue Tile Board */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-2.5">
        <div
          className="grid gap-0 border-2 border-[#1e2d42] shadow-[0_2px_8px_rgba(0,0,0,0.28)] bg-[#cbd8ea]"
          style={{ gridTemplateColumns: `repeat(${COLS}, 24px)` }}
        >
          {board.map((row, r) =>
            row.map((cell, c) => {
              // Authentic Windows 7 gradient blue tile shade across the board (matching blue.png)
              const t = (r + c) / (ROWS + COLS - 2);
              const topCol = `rgb(${Math.round(135 - t * 38)}, ${Math.round(182 - t * 44)}, ${Math.round(238 - t * 26)})`;
              const botCol = `rgb(${Math.round(78 - t * 30)}, ${Math.round(126 - t * 38)}, ${Math.round(206 - t * 28)})`;
              return (
                <div
                  key={`${r}-${c}`}
                  onClick={() => reveal(r, c)}
                  onContextMenu={e => toggleFlag(e, r, c)}
                  className="w-[24px] h-[24px] flex items-center justify-center cursor-pointer relative"
                  style={
                    cell.revealed
                      ? {
                          background: cell.mine
                            ? 'radial-gradient(circle, #f87171, #dc2626)'
                            : 'linear-gradient(135deg, #e7eef8, #d7e2f2)',
                          borderRight: '1px solid #a2b5ce',
                          borderBottom: '1px solid #a2b5ce',
                        }
                      : {
                          background: `linear-gradient(145deg, ${topCol}, ${botCol})`,
                          border: '1px solid #254a8a',
                          boxShadow: 'inset 1px 1px 0 rgba(255,255,255,0.68), inset -1px -1px 1px rgba(10,32,76,0.45)',
                        }
                  }
                >
                  {cell.revealed ? (
                    cell.mine ? (
                      <img src="/win7/minesweeper/mine.png" alt="*" className="w-[18px] h-[18px] object-contain" draggable={false} />
                    ) : cell.adjacent > 0 ? (
                      <span
                        className="font-bold text-[14px] leading-none"
                        style={{ color: NUM_COLORS[cell.adjacent], fontFamily: 'Segoe UI, Arial, sans-serif' }}
                      >
                        {cell.adjacent}
                      </span>
                    ) : null
                  ) : cell.flagged ? (
                    <img src="/win7/minesweeper/flag.png" alt="F" className="w-[18px] h-[18px] object-contain" draggable={false} />
                  ) : null}
                </div>
              );
            })
          )}
        </div>

        {/* Authentic Windows 7 Minesweeper Bottom Counter Strip (matches blue.png!) */}
        <div className="w-[224px] flex items-center justify-between mt-3">
          <div className="flex items-center gap-1.5">
            <img src="/win7/minesweeper/panel_clock.png" alt="时间" className="w-[25px] h-[25px] object-contain drop-shadow-xs" draggable={false} />
            <div
              className="w-[50px] h-[23px] rounded-[3px] flex items-center justify-center text-white font-bold text-[13px]"
              style={{
                background: 'linear-gradient(to bottom, #3b69b5 0%, #244a8e 50%, #1d3c78 100%)',
                border: '1px solid #162e5c',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), 0 1px 0 rgba(255,255,255,0.65)',
              }}
            >
              {elapsed}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div
              className="w-[50px] h-[23px] rounded-[3px] flex items-center justify-center text-white font-bold text-[13px]"
              style={{
                background: 'linear-gradient(to bottom, #3b69b5 0%, #244a8e 50%, #1d3c78 100%)',
                border: '1px solid #162e5c',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), 0 1px 0 rgba(255,255,255,0.65)',
              }}
            >
              {flagsLeft}
            </div>
            <img
              src="/win7/minesweeper/panel_mine.png"
              alt="地雷"
              title="点击重新开始"
              onClick={reset}
              className="w-[25px] h-[25px] object-contain cursor-pointer hover:brightness-110 drop-shadow-xs"
              draggable={false}
            />
          </div>
        </div>

        {status === 'won' && <div className="mt-1.5 text-[11.5px] font-semibold text-[#1b6e26]">恭喜获胜！点击地雷图标再来一局</div>}
        {status === 'lost' && <div className="mt-1.5 text-[11.5px] font-semibold text-[#b91c1c]">踩到地雷了！点击地雷图标重新开始</div>}
      </div>
    </div>
  );
};
