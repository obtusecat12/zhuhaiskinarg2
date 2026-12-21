import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useOS } from '../OSContext';
import { WIN7_ICONS } from '../assets';
import { WinWindow } from '../types';
import { win7Sound } from '../sounds';

export const PhotoViewerApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const {
    vfs,activeWindowId,
    updateSettings,
    notify,
    openApp,
    deleteNode,
    closeWindow,
    setWindowTitle,
    openContextMenu,
  } = useOS();

  const images = vfs.filter(n => n.type === 'image' && n.mediaUrl && n.parentId !== 'root_recycle' && (!win.payload?.folderId || n.parentId === win.payload.folderId));
  const startIdx = Math.max(
    0,
    images.findIndex(i => i.id === win.payload?.fileId)
  );

  const [idx, setIdx] = useState(startIdx);
  const [zoom, setZoom] = useState(100);
  const [actualSize, setActualSize] = useState(false);
  const [rotate, setRotate] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoomOpen, setZoomOpen] = useState(false);
  const [slideshow, setSlideshow] = useState(false);
  const [slideshowPaused, setSlideshowPaused] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setIdx(startIdx);
    setZoom(100);
    setRotate(0);
    setPan({x:0,y:0});
    setActualSize(false);
    setSlideshow(false);
  }, [win.payload?.fileId]);

  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);
  const safeIdx = images.length > 0 ? Math.min(idx, images.length - 1) : 0;
  const cur = images[safeIdx];

  useEffect(() => {
    if (cur) {
      setWindowTitle(win.id, `${cur.name} - Windows 照片查看器`);
    } else {
      setWindowTitle(win.id, 'Windows 照片查看器');
    }
  }, [cur?.name, win.id, setWindowTitle]);

  const goPrev = () => {
    if (images.length === 0) return;
    setIdx(i => (i - 1 + images.length) % images.length);
    setRotate(0);
    setZoom(100);
    setActualSize(false);
    setPan({ x: 0, y: 0 });
  };

  const goNext = () => {
    if (images.length === 0) return;
    setIdx(i => (i + 1) % images.length);
    setRotate(0);
    setZoom(100);
    setActualSize(false);
    setPan({ x: 0, y: 0 });
  };

  const toggleFitActual = () => {
    if (actualSize || zoom !== 100) {
      setActualSize(false);
      setZoom(100);
      setPan({ x: 0, y: 0 });
    } else {
      setActualSize(true);
      setZoom(145);
      setPan({ x: 0, y: 0 });
    }
  };

  const applyWallpaper = () => {
    if (!cur?.mediaUrl) return;
    updateSettings({ wallpaperId: cur.mediaUrl });
    notify('Windows 照片查看器', `已将“${cur.name}”设置为桌面背景。`, WIN7_ICONS.photoViewer);
  };

  // Fullscreen slideshow timer & keyboard navigation
  useEffect(() => {
    if (!slideshow || slideshowPaused || images.length <= 1) return;
    const t = window.setInterval(() => {
      setIdx(i => (i + 1) % images.length);
    }, 4000);
    return () => window.clearInterval(t);
  }, [slideshow, slideshowPaused, images.length]);

  useEffect(() => {
    if ((!slideshow&&activeWindowId!==win.id)||win.isMinimized) return;
    const onKey = (e: KeyboardEvent) => {
      if(e.defaultPrevented||(e.target as HTMLElement).closest('input,textarea,[contenteditable=true]')||document.querySelector('.fd-cover'))return
      if(e.key==='Escape'){setConfirmDelete(false);setSlideshow(false);setZoomOpen(false)}
      else if(confirmDelete)return
      else if(e.key==='ArrowRight'||e.key==='PageDown')goNext()
      else if(e.key==='ArrowLeft'||e.key==='PageUp')goPrev()
      else if(e.key===' '){if(slideshow)setSlideshowPaused(v=>!v);else goNext()}
      else if(e.key==='F11'){setSlideshow(true);setSlideshowPaused(false)}
      else if(e.key==='Delete'&&!slideshow&&cur)setConfirmDelete(true)
      else if(e.key==='Home')setIdx(0)
      else if(e.key==='End')setIdx(Math.max(0,images.length-1))
      else if(e.key==='0'||e.key==='*'){setZoom(100);setPan({x:0,y:0});setActualSize(false)}
      else if(['+','=','-'].includes(e.key)){setZoom(z=>Math.min(400,Math.max(25,z+(e.key==='-'?-15:15))));setActualSize(true)}
      else if(e.ctrlKey&&e.key==='.')setRotate(r=>r+90)
      else if(e.ctrlKey&&e.key===',')setRotate(r=>r-90)
      else return
      e.preventDefault()
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 15 : -15;
    setZoom(z => {
      const next = Math.max(25, Math.min(400, z + delta));
      if (next <= 100) setPan({ x: 0, y: 0 });
      setActualSize(next > 100);
      return next;
    });
  };

  const handleStageDown = (e: React.MouseEvent) => {
    setZoomOpen(false);
    if (zoom <= 100 || e.button !== 0) return;
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y };
  };

  const handleStageMove = (e: React.MouseEvent) => {
    if (!dragRef.current) return;
    setPan({
      x: dragRef.current.ox + (e.clientX - dragRef.current.sx),
      y: dragRef.current.oy + (e.clientY - dragRef.current.sy),
    });
  };

  const handleStageUp = () => {
    dragRef.current = null;
  };

  const openFileMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 1, [
      {
        label: '删除(D)',
        disabled: !cur,
        onClick: () => setConfirmDelete(true),
      },
      {
        label: '属性(R)',
        disabled: !cur,
        onClick: () => cur && openApp('properties', { nodeId: cur.id }),
      },
      {
        label: '设为桌面背景(B)',
        disabled: !cur,
        dividerAfter: true,
        onClick: applyWallpaper,
      },
      {
        label: '退出(X)',
        onClick: () => closeWindow(win.id),
      },
    ]);
  };

  const openPrintMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 1, [
      {
        label: '打印(P)...',
        icon: '/win7/photoviewer/print_16.png',
        onClick: () => notify('打印图片', '未找到已连接的本地打印机，请先在“设备和打印机”中添加。', WIN7_ICONS.photoViewer),
      },
      {
        label: '联机订购照片冲印(O)...',
        onClick: () => notify('Windows 照片查看器', '正在联系联机照片冲印服务... 当前未配置冲印服务提供商。', WIN7_ICONS.photoViewer),
      },
    ]);
  };

  const openBurnMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 1, [
      {
        label: '数据光盘(D)',
        icon: '/win7/photoviewer/burn_16.png',
        onClick: () => notify('刻录光盘', '请将空白可写 CD/DVD 光盘插入 DVD RW 驱动器 (E:)。', WIN7_ICONS.driveDvd),
      },
      {
        label: '视频 DVD(V)',
        onClick: () => notify('Windows DVD Maker', '请先插入空白 DVD-R/DVD+R 光盘。', WIN7_ICONS.driveDvd),
      },
    ]);
  };

  const openWithMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 1, [
      {
        label: '画图',
        icon: WIN7_ICONS.paint,
        onClick: () => openApp('paint', { imageUrl: cur?.mediaUrl, fileName: cur?.name }),
      },
      {
        label: 'Windows 资源管理器（打开图片位置）',
        icon: WIN7_ICONS.folderPictures,
        onClick: () => openApp('explorer', { folderId: cur?.parentId || 'folder_pictures' }),
      },
      {
        label: 'Internet Explorer',
        icon: WIN7_ICONS.ie,
        dividerAfter: true,
        onClick: () => openApp('ie'),
      },
      {
        label: '选择默认程序(C)...',
        onClick: () => openApp('controlpanel'),
      },
    ]);
  };

  return (
    <div
      className="flex flex-col w-full h-full bg-[#eef3fa] select-none relative"
      onClick={() => zoomOpen && setZoomOpen(false)}
    >
      {/* Authentic Windows 7 Photo Viewer Top Command Bar */}
      <div className="win7-pv-cmdbar">
        <button type="button" className="win7-pv-cmdbtn" onClick={openFileMenu}>
          <span>文件</span>
          <span className="text-[8px] opacity-75">▾</span>
        </button>
        <button type="button" className="win7-pv-cmdbtn" onClick={openPrintMenu}>
          <span>打印</span>
          <span className="text-[8px] opacity-75">▾</span>
        </button>
        <button
          type="button"
          className="win7-pv-cmdbtn"
          onClick={() => {
            openApp('mail');
            notify('Windows 照片查看器', `已将“${cur?.name || '图片'}”附加到 Windows Live Mail 新邮件。`, WIN7_ICONS.mail);
          }}
        >
          <span>电子邮件</span>
        </button>
        <button type="button" className="win7-pv-cmdbtn" onClick={openBurnMenu}>
          <span>刻录</span>
          <span className="text-[8px] opacity-75">▾</span>
        </button>
        <button type="button" className="win7-pv-cmdbtn" onClick={openWithMenu}>
          <span>打开</span>
          <span className="text-[8px] opacity-75">▾</span>
        </button>

        <div className="ml-auto flex items-center gap-1.5">
          {cur && (
            <span className="text-[11px] text-[#4e6785] hidden sm:inline">
              {safeIdx + 1} / {images.length} ({zoom}%)
            </span>
          )}
          <button
            type="button"
            className="win7-pv-cmdbtn !px-1"
            title="获取帮助 (F1)"
            onClick={() => openApp('help')}
          >
            <img src="/win7/photoviewer/help_16.png" alt="?" className="w-4 h-4 object-contain" draggable={false} />
          </button>
        </div>
      </div>

      {/* Main Photo Viewport (#eef3fa authentic Win7 slate-blue canvas) */}
      <div
        className="flex-1 overflow-hidden flex items-center justify-center p-3 bg-[#eef3fa] relative"
        style={{ cursor: zoom > 100 ? 'grab' : 'default' }}
        onWheel={handleWheel}
        onMouseDown={handleStageDown}
        onMouseMove={handleStageMove}
        onMouseUp={handleStageUp}
        onMouseLeave={handleStageUp}
        onDoubleClick={toggleFitActual}
        onContextMenu={e => {
          e.preventDefault();
          openContextMenu(e.clientX, e.clientY, [
            { label: '下一张(N)', onClick: goNext },
            { label: '上一张(P)', dividerAfter: true, onClick: goPrev },
            { label: '放大(I)', onClick: () => setZoom(z => Math.min(400, z + 25)) },
            { label: '缩小(O)', onClick: () => setZoom(z => Math.max(25, z - 25)) },
            { label: '顺时针旋转(C)', onClick: () => setRotate(r => (r + 90) % 360) },
            { label: '逆时针旋转(T)', dividerAfter: true, onClick: () => setRotate(r => (r + 270) % 360) },
            { label: '设为桌面背景(B)', onClick: applyWallpaper },
            { label: '在“画图”中打开', onClick: () => openApp('paint', { imageUrl: cur?.mediaUrl, fileName: cur?.name }) },
            { label: '属性(R)', onClick: () => cur && openApp('properties', { nodeId: cur.id }) },
          ]);
        }}
      >
        {cur ? (
          <img
            key={cur.id} data-photo-frame="" src={cur.mediaUrl}
            alt={cur.name}
            className="max-w-full max-h-full object-contain border border-white shadow-[0_2px_10px_rgba(24,42,68,0.22)] transition-transform duration-150"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom / 100}) rotate(${rotate}deg)`,
            }}
            draggable={false}
          />
        ) : (
          <div className="text-[#4a627d] text-[12px]">此文件夹中没有图片或视频。</div>
        )}
      </div>

      {/* Authentic Windows 7 Translucent Aero Glass Bottom Bar & Centered Pill */}
      <div className="win7-pv-bottom" onClick={e => e.stopPropagation()}>
        <div className="win7-pv-pill">
          {/* 1. Zoom Magnifier + Dropdown Slider */}
          <div className="relative">
            <button
              type="button"
              className="win7-pv-iconbtn !px-1.5"
              title={`缩放 (${zoom}%)`}
              onClick={() => setZoomOpen(o => !o)}
            >
              <img src="/win7/photoviewer/zoom_16.png" alt="缩放" className="w-4 h-4 object-contain" draggable={false} />
              <span className="text-[9px] text-[#1c56a0] leading-none">▾</span>
            </button>

            {zoomOpen && (
              <div
                className="absolute bottom-[36px] left-1/2 -translate-x-1/2 w-[38px] py-2.5 px-1.5 rounded-[3px] flex flex-col items-center gap-1.5 z-30"
                style={{
                  background: 'linear-gradient(180deg, #fafdff 0%, #e4eef9 100%)',
                  border: '1px solid #7f9db9',
                  boxShadow: '0 3px 10px rgba(0,0,0,0.28)',
                }}
              >
                <span className="text-[10px] text-[#1e395b] font-semibold leading-none">{zoom}%</span>
                <div className="h-[110px] flex items-center justify-center">
                  <input
                    type="range"
                    min={25}
                    max={400}
                    step={5}
                    value={zoom}
                    onChange={e => {
                      const v = Number(e.target.value);
                      setZoom(v);
                      setActualSize(v > 100);
                      if (v <= 100) setPan({ x: 0, y: 0 });
                    }}
                    className="w-[100px] accent-[#1e6ec7] cursor-pointer"
                    style={{ transform: 'rotate(-90deg)' }}
                  />
                </div>
                <button
                  type="button"
                  className="text-[10px] text-[#1e5799] hover:underline"
                  onClick={() => {
                    setZoom(100);
                    setActualSize(false);
                    setPan({ x: 0, y: 0 });
                  }}
                >
                  重置
                </button>
              </div>
            )}
          </div>

          {/* 2. Actual Size / Fit to Window 4-way expand button */}
          <button
            type="button"
            className="win7-pv-iconbtn"
            title={actualSize ? '适合窗口大小 (Ctrl+0)' : '实际大小 (Ctrl+Alt+0)'}
            onClick={toggleFitActual}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <rect x="5" y="5" width="6" height="6" fill="#d9ebff" stroke="#245ea6" strokeWidth="1" />
              <path d="M8 1L10 3.5H6L8 1ZM8 15L6 12.5H10L8 15ZM1 8L3.5 6V10L1 8ZM15 8L12.5 10V6L15 8Z" fill="#1b5cb8" />
            </svg>
          </button>

          {/* 3. Center Raised Transport Group: Prev Wing + Large Glowing Blue Slideshow Orb + Next Wing */}
          <div className="flex items-center mx-1">
            <button
              type="button"
              className="win7-pv-wing is-prev"
              title="上一张 (向左键)"
              disabled={images.length <= 1}
              onClick={goPrev}
            >
              <img src="/win7/photoviewer/prev_glyph.png" alt="上一张" className="w-[14px] h-[14px] object-contain" draggable={false} />
            </button>

            <button
              type="button"
              className="win7-pv-orb"
              title="播放幻灯片 (F11)"
              disabled={!cur}
              onClick={() => {
                win7Sound.play('navStart');
                setSlideshow(true);
                setSlideshowPaused(false);
              }}
            >
              <div className="w-[20px] h-[16px] bg-white p-[1.5px] rounded-[1px] shadow-[0_1px_3px_rgba(0,18,52,0.6)] flex items-center justify-center">
                <img
                  src="/win7/photoviewer/photo_thumb.png"
                  alt="幻灯片"
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              </div>
            </button>

            <button
              type="button"
              className="win7-pv-wing is-next"
              title="下一张 (向右键)"
              disabled={images.length <= 1}
              onClick={goNext}
            >
              <img src="/win7/photoviewer/next_glyph.png" alt="下一张" className="w-[14px] h-[14px] object-contain" draggable={false} />
            </button>
          </div>

          {/* 4. Rotate Counter-Clockwise */}
          <button
            type="button"
            className="win7-pv-iconbtn"
            title="逆时针旋转 (Ctrl+,)"
            disabled={!cur}
            onClick={() => setRotate(r => (r + 270) % 360)}
          >
            <img src="/win7/paint/qat_undo.png" alt="逆时针旋转" className="w-[15px] h-[15px] object-contain" draggable={false} />
          </button>

          {/* 5. Rotate Clockwise */}
          <button
            type="button"
            className="win7-pv-iconbtn"
            title="顺时针旋转 (Ctrl+.)"
            disabled={!cur}
            onClick={() => setRotate(r => (r + 90) % 360)}
          >
            <img src="/win7/paint/qat_redo.png" alt="顺时针旋转" className="w-[15px] h-[15px] object-contain" draggable={false} />
          </button>

          {/* Etched Vertical Divider */}
          <span className="w-[1px] h-[18px] bg-[#8ba1b9] shadow-[1px_0_0_rgba(255,255,255,0.65)] mx-0.5" />

          {/* 6. Authentic Red Delete X (from Microsoft mspaint.exe) */}
          <button
            type="button"
            className="win7-pv-iconbtn"
            title="删除 (Del)"
            disabled={!cur}
            onClick={() => setConfirmDelete(true)}
          >
            <img src="/win7/photoviewer/delete_16.png" alt="删除" className="w-[15px] h-[15px] object-contain" draggable={false} />
          </button>
        </div>
      </div>

      {/* Confirm Delete Modal */}
      {confirmDelete && cur && (
        <div className="absolute inset-0 bg-black/25 flex items-center justify-center z-40">
          <div className="w-[340px] bg-white border border-[#5a7ea4] shadow-[0_8px_24px_rgba(0,0,0,0.35)] rounded-[3px] overflow-hidden text-[12px]">
            <div className="px-3 py-1.5 bg-gradient-to-b from-[#edf4fc] to-[#d6e4f5] border-b border-[#b0c4db] font-semibold text-[#1e395b]">
              删除文件
            </div>
            <div className="p-4 flex items-start gap-3">
              <img src={WIN7_ICONS.recycleFull} alt="" className="w-8 h-8 object-contain flex-shrink-0" />
              <div>
                <div className="text-[#003399] font-semibold mb-1">确实要将此文件放入回收站吗?</div>
                <div className="text-[#333]">{cur.name}</div>
              </div>
            </div>
            <div className="px-3 py-2 bg-[#f0f0f0] border-t border-[#dfdfdf] flex justify-end gap-2 win7">
              <button
                type="button"
                className="default"
                onClick={() => {
                  deleteNode(cur.id);
                  win7Sound.play('recycle');
                  setConfirmDelete(false);
                }}
              >
                是(Y)
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)}>
                否(N)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Windows 7 Slideshow Mode */}
      {slideshow &&
        cur &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] bg-black flex items-center justify-center select-none"
            onClick={() => setSlideshow(false)}
          >
            <img
              key={cur.id} data-photo-frame="" src={cur.mediaUrl}
              alt={cur.name}
              className="max-w-full max-h-full object-contain"
              draggable={false}
            />
            <div
              className="fixed bottom-6 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-black/65 border border-white/25 text-white text-[12px] flex items-center gap-3"
              onClick={e => e.stopPropagation()}
            >
              <button type="button" className="hover:text-[#7cc4ff]" onClick={goPrev}>
                ◀ 上一张
              </button>
              <button
                type="button"
                className="hover:text-[#7cc4ff]"
                onClick={() => setSlideshowPaused(p => !p)}
              >
                {slideshowPaused ? '▶ 继续' : '⏸ 暂停'}
              </button>
              <button type="button" className="hover:text-[#7cc4ff]" onClick={goNext}>
                下一张 ▶
              </button>
              <span className="text-white/60 text-[11px]">
                {cur.name} ({safeIdx + 1}/{images.length}) · 按 Esc 退出
              </span>
              <button type="button" className="text-red-300 hover:text-red-200" onClick={() => setSlideshow(false)}>
                退出
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
