import { flushSync } from 'react-dom';
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useOS } from '../OSContext';
import { WIN7_ICONS } from '../assets';
import { WinWindow } from '../types';
import { Win7Window } from '../Win7Window';
import { win7Sound } from '../sounds';

type ToolId =
  | 'pencil'
  | 'fill'
  | 'text'
  | 'eraser'
  | 'picker'
  | 'magnifier'
  | 'brush'
  | 'select'
  | 'shape';

type BrushId =
  | 'default'
  | 'cal1'
  | 'cal2'
  | 'airbrush'
  | 'oil'
  | 'crayon'
  | 'marker'
  | 'pencil'
  | 'watercolor';

interface BrushMeta {
  id: BrushId;
  label: string;
  icon: string;
}

const BRUSHES: BrushMeta[] = [
  { id: 'default', label: '画笔', icon: '/win7/paint/brush_default.png' },
  { id: 'cal1', label: '书法笔 1', icon: '/win7/paint/brush_cal1.png' },
  { id: 'cal2', label: '书法笔 2', icon: '/win7/paint/brush_cal2.png' },
  { id: 'airbrush', label: '喷枪', icon: '/win7/paint/brush_airbrush.png' },
  { id: 'oil', label: '油画笔', icon: '/win7/paint/brush_oil.png' },
  { id: 'crayon', label: '蜡笔', icon: '/win7/paint/brush_crayon.png' },
  { id: 'marker', label: '记号笔', icon: '/win7/paint/brush_marker.png' },
  { id: 'pencil', label: '自然铅笔', icon: '/win7/paint/brush_pencil.png' },
  { id: 'watercolor', label: '水彩笔', icon: '/win7/paint/brush_watercolor.png' },
];

type ShapeId =
  | 'line'
  | 'curve'
  | 'oval'
  | 'rect'
  | 'roundrect'
  | 'polygon'
  | 'triangle'
  | 'rtriangle'
  | 'diamond'
  | 'pentagon'
  | 'hexagon'
  | 'arrow_r'
  | 'arrow_l'
  | 'arrow_u'
  | 'arrow_d'
  | 'star4'
  | 'star5'
  | 'star6'
  | 'callout_rect'
  | 'callout_oval'
  | 'callout_cloud'
  | 'heart'
  | 'lightning';

const SHAPES: { id: ShapeId; label: string; icon: string }[] = [
  { id: 'line', label: '直线', icon: '/win7/paint/shape_line.png' },
  { id: 'curve', label: '曲线', icon: '/win7/paint/shape_curve.png' },
  { id: 'oval', label: '椭圆形', icon: '/win7/paint/shape_oval.png' },
  { id: 'rect', label: '矩形', icon: '/win7/paint/shape_rect.png' },
  { id: 'roundrect', label: '圆角矩形', icon: '/win7/paint/shape_roundrect.png' },
  { id: 'polygon', label: '多边形', icon: '/win7/paint/shape_polygon.png' },
  { id: 'triangle', label: '三角形', icon: '/win7/paint/shape_triangle.png' },
  { id: 'rtriangle', label: '直角三角形', icon: '/win7/paint/shape_rtriangle.png' },
  { id: 'diamond', label: '菱形', icon: '/win7/paint/shape_diamond.png' },
  { id: 'pentagon', label: '五边形', icon: '/win7/paint/shape_pentagon.png' },
  { id: 'hexagon', label: '六边形', icon: '/win7/paint/shape_hexagon.png' },
  { id: 'arrow_r', label: '向右箭头', icon: '/win7/paint/shape_arrow_r.png' },
  { id: 'arrow_l', label: '向左箭头', icon: '/win7/paint/shape_arrow_l.png' },
  { id: 'arrow_u', label: '向上箭头', icon: '/win7/paint/shape_arrow_u.png' },
  { id: 'arrow_d', label: '向下箭头', icon: '/win7/paint/shape_arrow_d.png' },
  { id: 'star4', label: '四角星', icon: '/win7/paint/shape_star4.png' },
  { id: 'star5', label: '五角星', icon: '/win7/paint/shape_star5.png' },
  { id: 'star6', label: '六角星', icon: '/win7/paint/shape_star6.png' },
  { id: 'callout_rect', label: '圆角矩形标注', icon: '/win7/paint/shape_callout_rect.png' },
  { id: 'callout_oval', label: '椭圆形标注', icon: '/win7/paint/shape_callout_oval.png' },
  { id: 'callout_cloud', label: '云形标注', icon: '/win7/paint/shape_callout_cloud.png' },
  { id: 'heart', label: '心形', icon: '/win7/paint/shape_heart.png' },
  { id: 'lightning', label: '闪电形', icon: '/win7/paint/shape_lightning.png' },
];

const WIN7_PALETTE = [
  '#000000', '#7f7f7f', '#880015', '#ed1c24', '#ff7f27', '#fff200', '#22b14c', '#00a2e8', '#3f48cc', '#a349a4',
  '#ffffff', '#c3c3c3', '#b97a57', '#ffaec9', '#ffc90e', '#efe4b0', '#b5e61d', '#99d9ea', '#7092be', '#c8bfe7',
];

function hexToRgba(hex: string): [number, number, number, number] {
  const c = hex.replace('#', '');
  const n = parseInt(c.length === 3 ? c.split('').map(x => x + x).join('') : c, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

function rgbaToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

function floodFill(ctx: CanvasRenderingContext2D, sx: number, sy: number, fillHex: string) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const idx0 = (sy * w + sx) * 4;
  const tr = d[idx0], tg = d[idx0 + 1], tb = d[idx0 + 2], ta = d[idx0 + 3];
  const [fr, fg, fb, fa] = hexToRgba(fillHex);
  if (tr === fr && tg === fg && tb === fb && ta === fa) return;

  const stack = [sx, sy];
  const visited = new Uint8Array(w * h);
  const match = (i: number) =>
    Math.abs(d[i] - tr) <= 18 && Math.abs(d[i + 1] - tg) <= 18 && Math.abs(d[i + 2] - tb) <= 18;

  while (stack.length > 0) {
    const y = stack.pop()!;
    const x = stack.pop()!;
    const p = y * w + x;
    if (visited[p]) continue;
    const i = p * 4;
    if (!match(i)) continue;
    visited[p] = 1;
    d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = fa;
    if (x > 0) { stack.push(x - 1, y); }
    if (x < w - 1) { stack.push(x + 1, y); }
    if (y > 0) { stack.push(x, y - 1); }
    if (y < h - 1) { stack.push(x, y + 1); }
  }
  ctx.putImageData(img, 0, 0);
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, rx: number, ry: number) {
  const step = Math.PI / spikes;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const rFactor = i % 2 === 0 ? 1 : 0.45;
    const a = i * step - Math.PI / 2;
    const x = cx + Math.cos(a) * rx * rFactor;
    const y = cy + Math.sin(a) * ry * rFactor;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawPolygon(ctx: CanvasRenderingContext2D, cx: number, cy: number, sides: number, rx: number, ry: number) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i * 2 * Math.PI) / sides - Math.PI / 2;
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawShapePath(ctx: CanvasRenderingContext2D, shape: ShapeId, x0: number, y0: number, x1: number, y1: number) {
  const x = Math.min(x0, x1);
  const y = Math.min(y0, y1);
  const w = Math.abs(x1 - x0);
  const h = Math.abs(y1 - y0);
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.beginPath();
  switch (shape) {
    case 'line':
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      break;
    case 'curve':
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.5, y0 - h * 0.45, x1, y1);
      break;
    case 'oval':
    case 'callout_oval':
      ctx.ellipse(cx, cy, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2);
      break;
    case 'rect':
    case 'polygon':
      ctx.rect(x, y, w, h);
      break;
    case 'roundrect':
    case 'callout_rect': {
      const r = Math.min(14, w / 4, h / 4);
      ctx.roundRect(x, y, w, h, r);
      break;
    }
    case 'triangle':
      ctx.moveTo(cx, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      break;
    case 'rtriangle':
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      break;
    case 'diamond':
      ctx.moveTo(cx, y);
      ctx.lineTo(x + w, cy);
      ctx.lineTo(cx, y + h);
      ctx.lineTo(x, cy);
      ctx.closePath();
      break;
    case 'pentagon':
      drawPolygon(ctx, cx, cy, 5, w / 2, h / 2);
      break;
    case 'hexagon':
      drawPolygon(ctx, cx, cy, 6, w / 2, h / 2);
      break;
    case 'star4':
      drawStar(ctx, cx, cy, 4, w / 2, h / 2);
      break;
    case 'star5':
      drawStar(ctx, cx, cy, 5, w / 2, h / 2);
      break;
    case 'star6':
      drawStar(ctx, cx, cy, 6, w / 2, h / 2);
      break;
    case 'arrow_r':
      ctx.moveTo(x, y + h * 0.28);
      ctx.lineTo(x + w * 0.55, y + h * 0.28);
      ctx.lineTo(x + w * 0.55, y);
      ctx.lineTo(x + w, cy);
      ctx.lineTo(x + w * 0.55, y + h);
      ctx.lineTo(x + w * 0.55, y + h * 0.72);
      ctx.lineTo(x, y + h * 0.72);
      ctx.closePath();
      break;
    case 'arrow_l':
      ctx.moveTo(x + w, y + h * 0.28);
      ctx.lineTo(x + w * 0.45, y + h * 0.28);
      ctx.lineTo(x + w * 0.45, y);
      ctx.lineTo(x, cy);
      ctx.lineTo(x + w * 0.45, y + h);
      ctx.lineTo(x + w * 0.45, y + h * 0.72);
      ctx.lineTo(x + w, y + h * 0.72);
      ctx.closePath();
      break;
    case 'arrow_u':
      ctx.moveTo(cx, y);
      ctx.lineTo(x + w, y + h * 0.45);
      ctx.lineTo(x + w * 0.72, y + h * 0.45);
      ctx.lineTo(x + w * 0.72, y + h);
      ctx.lineTo(x + w * 0.28, y + h);
      ctx.lineTo(x + w * 0.28, y + h * 0.45);
      ctx.lineTo(x, y + h * 0.45);
      ctx.closePath();
      break;
    case 'arrow_d':
      ctx.moveTo(x + w * 0.28, y);
      ctx.lineTo(x + w * 0.72, y);
      ctx.lineTo(x + w * 0.72, y + h * 0.55);
      ctx.lineTo(x + w, y + h * 0.55);
      ctx.lineTo(cx, y + h);
      ctx.lineTo(x, y + h * 0.55);
      ctx.lineTo(x + w * 0.28, y + h * 0.55);
      ctx.closePath();
      break;
    case 'heart':
      ctx.moveTo(cx, y + h * 0.88);
      ctx.bezierCurveTo(x - w * 0.1, y + h * 0.45, x + w * 0.1, y, cx, y + h * 0.3);
      ctx.bezierCurveTo(x + w * 0.9, y, x + w * 1.1, y + h * 0.45, cx, y + h * 0.88);
      ctx.closePath();
      break;
    case 'lightning':
      ctx.moveTo(x + w * 0.42, y);
      ctx.lineTo(x + w * 0.15, y + h * 0.48);
      ctx.lineTo(x + w * 0.46, y + h * 0.48);
      ctx.lineTo(x + w * 0.28, y + h);
      ctx.lineTo(x + w * 0.85, y + h * 0.38);
      ctx.lineTo(x + w * 0.52, y + h * 0.38);
      ctx.closePath();
      break;
    case 'callout_cloud':
      ctx.ellipse(cx, cy, Math.max(1, w * 0.45), Math.max(1, h * 0.38), 0, 0, Math.PI * 2);
      break;
  }
}

export const PaintApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { notify, closeWindow, openApp, openContextMenu } = useOS();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvasW, setCanvasW] = useState(760);
  const [canvasH, setCanvasH] = useState(400);

  const [ribbonTab, setRibbonTab] = useState<'home' | 'view'>('home');
  const [ribbonCollapsed, setRibbonCollapsed] = useState(false);
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [brushDropdownOpen, setBrushDropdownOpen] = useState(false);
  const [sizeDropdownOpen, setSizeDropdownOpen] = useState(false);
  const [rotateDropdownOpen, setRotateDropdownOpen] = useState(false);
  const [editColorOpen, setEditColorOpen] = useState(false);
  const [resizeDialogOpen, setResizeDialogOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [fullscreenUrl, setFullscreenUrl] = useState<string | null>(null);

  const [tool, setTool] = useState<ToolId>('brush');
  const [brush, setBrush] = useState<BrushId>('default');
  const [shape, setShape] = useState<ShapeId>('rect');
  const [shapeOutline, setShapeOutline] = useState<'solid' | 'none'>('solid');
  const [shapeFill, setShapeFill] = useState<'none' | 'solid'>('none');
  const [lineWidth, setLineWidth] = useState(3);

  const [activeColorSlot, setActiveColorSlot] = useState<1 | 2>(1);
  const [color1, setColor1] = useState('#000000');
  const [color2, setColor2] = useState('#ffffff');
  const [customColors, setCustomColors] = useState<(string | null)[]>(Array(10).fill(null));
  const [pickerColor, setPickerColor] = useState('#2b7cd3');

  const [zoom, setZoom] = useState(100);
  const [showRulers, setShowRulers] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showStatusBar, setShowStatusBar] = useState(true);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);
  const [selectionSize, setSelectionSize] = useState<{ w: number; h: number } | null>(null);

  const [resizeDraft, setResizeDraft] = useState({ w: '760', h: '400' });
  const [textInput, setTextInput] = useState<{ x: number; y: number; value: string } | null>(null);

  // Undo / Redo history stack
  const historyRef = useRef<ImageData[]>([]);
  const historyIdxRef = useRef<number>(-1);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const drawing = useRef(false);
  const startPt = useRef<{ x: number; y: number } | null>(null);
  const snapshot = useRef<ImageData | null>(null);

  const syncHistoryFlags = () => {
    setCanUndo(historyIdxRef.current > 0);
    setCanRedo(historyIdxRef.current < historyRef.current.length - 1);
  };

  const pushHistory = useCallback(() => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const snap = ctx.getImageData(0, 0, c.width, c.height);
    historyRef.current = historyRef.current.slice(0, historyIdxRef.current + 1);
    historyRef.current.push(snap);
    if (historyRef.current.length > 25) historyRef.current.shift();
    historyIdxRef.current = historyRef.current.length - 1;
    syncHistoryFlags();
  }, []);

  const handleUndo = useCallback(() => {
    if (historyIdxRef.current <= 0) return;
    historyIdxRef.current -= 1;
    const snap = historyRef.current[historyIdxRef.current];
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (c && ctx && snap) {
      if (c.width !== snap.width || c.height !== snap.height) {
        c.width = snap.width;
        c.height = snap.height;
        setCanvasW(snap.width);
        setCanvasH(snap.height);
      }
      ctx.putImageData(snap, 0, 0);
    }
    syncHistoryFlags();
  }, []);

  const handleRedo = useCallback(() => {
    if (historyIdxRef.current >= historyRef.current.length - 1) return;
    historyIdxRef.current += 1;
    const snap = historyRef.current[historyIdxRef.current];
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (c && ctx && snap) {
      if (c.width !== snap.width || c.height !== snap.height) {
        c.width = snap.width;
        c.height = snap.height;
        setCanvasW(snap.width);
        setCanvasH(snap.height);
      }
      ctx.putImageData(snap, 0, 0);
    }
    syncHistoryFlags();
  }, []);

  // Initialize crisp white canvas
  useEffect(() => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    pushHistory();
    if (!win.payload?.imageUrl) return;
    const image = new Image();
    image.onload = () => {
      // Changing width/height clears a canvas. Commit the React update first.
      flushSync(() => {
        setCanvasW(image.naturalWidth);
        setCanvasH(image.naturalHeight);
      });
      historyRef.current = [];
      historyIdxRef.current = -1;
      ctx.drawImage(image, 0, 0);
      pushHistory();
    };
    image.src = win.payload.imageUrl;
    return () => { image.onload = null; };
  }, [pushHistory, win.payload?.imageUrl]);

  const closeAllPopups = () => {
    setFileMenuOpen(false);
    setBrushDropdownOpen(false);
    setSizeDropdownOpen(false);
    setRotateDropdownOpen(false);
  };

  const commitText = () => {
    if (!textInput || !textInput.value.trim()) {
      setTextInput(null);
      return;
    }
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (c && ctx) {
      ctx.fillStyle = color1;
      ctx.font = `${Math.max(14, lineWidth * 4 + 10)}px "Microsoft YaHei", "Segoe UI", sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText(textInput.value, textInput.x, textInput.y);
      pushHistory();
    }
    setTextInput(null);
  };

  const getPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const scaleX = e.currentTarget.width / r.width;
    const scaleY = e.currentTarget.height / r.height;
    return {
      x: Math.max(0, Math.min(e.currentTarget.width - 1, Math.round((e.clientX - r.left) * scaleX))),
      y: Math.max(0, Math.min(e.currentTarget.height - 1, Math.round((e.clientY - r.top) * scaleY))),
    };
  };

  const handleDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    closeAllPopups();
    if (textInput) commitText();
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const pt = getPos(e);
    const useColor = e.button === 2 ? color2 : color1;

    if (tool === 'fill') {
      floodFill(ctx, pt.x, pt.y, useColor);
      pushHistory();
      return;
    }
    if (tool === 'picker') {
      const px = ctx.getImageData(pt.x, pt.y, 1, 1).data;
      const picked = rgbaToHex(px[0], px[1], px[2]);
      if (activeColorSlot === 1) setColor1(picked);
      else setColor2(picked);
      setTool('brush');
      return;
    }
    if (tool === 'magnifier') {
      setZoom(z => (e.button === 2 ? Math.max(25, z - 25) : Math.min(400, z + 50)));
      return;
    }
    if (tool === 'text') {
      setTextInput({ x: pt.x, y: pt.y, value: '' });
      return;
    }

    drawing.current = true;
    startPt.current = pt;
    snapshot.current = ctx.getImageData(0, 0, c.width, c.height);

    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.strokeStyle = tool === 'eraser' ? color2 : useColor;
      ctx.lineWidth = tool === 'eraser' ? lineWidth * 4 + 4 : tool === 'pencil' ? 1 : brush === 'marker' ? lineWidth * 2.5 : lineWidth;
      ctx.lineCap = brush === 'cal1' || brush === 'cal2' ? 'butt' : 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = brush === 'watercolor' ? 0.35 : brush === 'marker' ? 0.65 : 1;
      ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
      ctx.stroke();
      ctx.restore();
    }
  };

  const handleMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getPos(e);
    setCoords(pt);
    if (!drawing.current) return;
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || !startPt.current) return;

    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      ctx.save();
      if (tool === 'brush' && brush === 'airbrush') {
        ctx.fillStyle = color1;
        const rad = lineWidth * 3 + 4;
        for (let i = 0; i < 20; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * rad;
          ctx.fillRect(pt.x + Math.cos(a) * r, pt.y + Math.sin(a) * r, 1, 1);
        }
      } else {
        ctx.beginPath();
        ctx.moveTo(startPt.current.x, startPt.current.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.strokeStyle = tool === 'eraser' ? color2 : color1;
        ctx.lineWidth =
          tool === 'eraser'
            ? lineWidth * 4 + 4
            : tool === 'pencil'
            ? 1
            : brush === 'marker'
            ? lineWidth * 2.5
            : brush === 'oil'
            ? lineWidth * 1.8
            : lineWidth;
        ctx.lineCap = brush === 'cal1' || brush === 'cal2' ? 'square' : 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = brush === 'watercolor' ? 0.25 : brush === 'crayon' ? 0.65 : brush === 'marker' ? 0.55 : 1;
        ctx.stroke();
        startPt.current = pt;
      }
      ctx.restore();
    } else if (tool === 'shape' && snapshot.current) {
      ctx.putImageData(snapshot.current, 0, 0);
      ctx.save();
      ctx.strokeStyle = color1;
      ctx.fillStyle = color2;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      drawShapePath(ctx, shape, startPt.current.x, startPt.current.y, pt.x, pt.y);
      if (shapeFill === 'solid' && shape !== 'line' && shape !== 'curve') {
        ctx.fill();
      }
      if (shapeOutline === 'solid') {
        ctx.stroke();
      }
      ctx.restore();
      setSelectionSize({
        w: Math.abs(pt.x - startPt.current.x),
        h: Math.abs(pt.y - startPt.current.y),
      });
    } else if (tool === 'select' && snapshot.current) {
      ctx.putImageData(snapshot.current, 0, 0);
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#3399ff';
      ctx.lineWidth = 1;
      ctx.strokeRect(
        startPt.current.x,
        startPt.current.y,
        pt.x - startPt.current.x,
        pt.y - startPt.current.y
      );
      ctx.restore();
      setSelectionSize({
        w: Math.abs(pt.x - startPt.current.x),
        h: Math.abs(pt.y - startPt.current.y),
      });
    }
  };

  const handleUp = () => {
    if (!drawing.current) return;
    drawing.current = false;
    startPt.current = null;
    snapshot.current = null;
    if (tool !== 'select') {
      setSelectionSize(null);
      pushHistory();
    }
  };

  const newBlankCanvas = () => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    pushHistory();
    closeAllPopups();
  };

  const transformCanvas = (mode: 'cw' | 'ccw' | '180' | 'fliph' | 'flipv') => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const tmp = document.createElement('canvas');
    tmp.width = c.width;
    tmp.height = c.height;
    tmp.getContext('2d')!.drawImage(c, 0, 0);

    const nw = mode === 'cw' || mode === 'ccw' ? c.height : c.width;
    const nh = mode === 'cw' || mode === 'ccw' ? c.width : c.height;
    c.width = nw;
    c.height = nh;
    setCanvasW(nw);
    setCanvasH(nh);
    const nctx = c.getContext('2d')!;
    nctx.fillStyle = '#ffffff';
    nctx.fillRect(0, 0, nw, nh);
    nctx.save();
    if (mode === 'cw') {
      nctx.translate(nw, 0);
      nctx.rotate(Math.PI / 2);
    } else if (mode === 'ccw') {
      nctx.translate(0, nh);
      nctx.rotate(-Math.PI / 2);
    } else if (mode === '180') {
      nctx.translate(nw, nh);
      nctx.rotate(Math.PI);
    } else if (mode === 'fliph') {
      nctx.translate(nw, 0);
      nctx.scale(-1, 1);
    } else if (mode === 'flipv') {
      nctx.translate(0, nh);
      nctx.scale(1, -1);
    }
    nctx.drawImage(tmp, 0, 0);
    nctx.restore();
    pushHistory();
    setRotateDropdownOpen(false);
  };

  const applyResize = () => {
    const nw = Math.max(64, Math.min(2000, parseInt(resizeDraft.w, 10) || canvasW));
    const nh = Math.max(64, Math.min(2000, parseInt(resizeDraft.h, 10) || canvasH));
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const tmp = document.createElement('canvas');
    tmp.width = c.width;
    tmp.height = c.height;
    tmp.getContext('2d')!.drawImage(c, 0, 0);
    c.width = nw;
    c.height = nh;
    setCanvasW(nw);
    setCanvasH(nh);
    const nctx = c.getContext('2d')!;
    nctx.fillStyle = '#ffffff';
    nctx.fillRect(0, 0, nw, nh);
    nctx.drawImage(tmp, 0, 0, nw, nh);
    pushHistory();
    setResizeDialogOpen(false);
  };

  const saveImage = () => {
    win7Sound.play('ding');
    notify('画图', '图像已保存为 无标题.png（图片库）。', WIN7_ICONS.paint);
    closeAllPopups();
  };

  const setColorForActiveSlot = (c: string) => {
    if (activeColorSlot === 1) setColor1(c);
    else setColor2(c);
  };

  const activeBrushMeta = BRUSHES.find(b => b.id === brush) || BRUSHES[0];

  // Authentic Windows 7 Paint Aero Glass Title Bar with Quick Access Toolbar (QAT)
  const paintQatTitleBar = (
    <div className="flex items-center flex-1 min-w-0 h-[28px] pr-2">
      <div className="flex items-center gap-[1px] win7-no-drag flex-shrink-0">
        <img src={WIN7_ICONS.paint} alt="" className="w-4 h-4 object-contain mr-1" draggable={false} />
        <span className="win7-qat-sep" />
        <button type="button" className="win7-qat-btn" title="保存 (Ctrl+S)" onClick={saveImage}>
          <img src="/win7/paint/qat_save.png" alt="保存" className="w-4 h-4 object-contain" draggable={false} />
        </button>
        <button
          type="button"
          className="win7-qat-btn disabled:opacity-40"
          title="撤销 (Ctrl+Z)"
          disabled={!canUndo}
          onClick={handleUndo}
        >
          <img src="/win7/paint/qat_undo.png" alt="撤销" className="w-4 h-4 object-contain" draggable={false} />
        </button>
        <button
          type="button"
          className="win7-qat-btn disabled:opacity-40"
          title="重复 (Ctrl+Y)"
          disabled={!canRedo}
          onClick={handleRedo}
        >
          <img src="/win7/paint/qat_redo.png" alt="重复" className="w-4 h-4 object-contain" draggable={false} />
        </button>
        <button
          type="button"
          className="win7-qat-btn !w-[13px] text-[9px] text-[#111]"
          title="自定义快速访问工具栏"
          onClick={e =>
            openContextMenu(e.clientX, e.clientY, [
              { label: '保存', checked: true, onClick: saveImage },
              { label: '撤销', checked: true, onClick: handleUndo },
              { label: '重复', checked: true, dividerAfter: true, onClick: handleRedo },
              {
                label: ribbonCollapsed ? '展开功能区' : '最小化功能区',
                onClick: () => setRibbonCollapsed(v => !v),
              },
            ])
          }
        >
          ▾
        </button>
        <span className="win7-qat-sep" />
      </div>
      <div className="win7-aero-title-text ml-1.5">{win.title}</div>
    </div>
  );

  return (
    <Win7Window
      win={win}
      customTitleBarContent={paintQatTitleBar}
      titleBarClassName="win7-wlm-titlebar"
    >
      <div
        className="flex flex-col w-full h-full bg-[#cfd9e8] text-[12px] text-[#111] select-none relative"
        onClick={closeAllPopups}
      >
        {/* Authentic Windows 7 Scenic Ribbon Tab Strip */}
        <div className="win7-ribbon-tabs relative" onClick={e => e.stopPropagation()}>
          <button
            type="button"
            className="win7-ribbon-file-btn"
            onClick={() => setFileMenuOpen(o => !o)}
          >
            <span>文件</span>
            <span className="text-[9px] ml-0.5">▾</span>
          </button>
          <button
            type="button"
            className={`win7-ribbon-tab ${ribbonTab === 'home' ? 'active' : ''}`}
            onClick={() => {
              setRibbonTab('home');
              setRibbonCollapsed(false);
            }}
          >
            主页
          </button>
          <button
            type="button"
            className={`win7-ribbon-tab ${ribbonTab === 'view' ? 'active' : ''}`}
            onClick={() => {
              setRibbonTab('view');
              setRibbonCollapsed(false);
            }}
          >
            查看
          </button>

          {/* Right Collapse & Help buttons */}
          <div className="ml-auto flex items-center gap-1 pr-1">
            <button
              type="button"
              className="w-[20px] h-[18px] rounded-[2px] hover:bg-[#dcebfc] flex items-center justify-center text-[10px] text-[#264b78]"
              title={ribbonCollapsed ? '展开功能区' : '最小化功能区'}
              onClick={() => setRibbonCollapsed(v => !v)}
            >
              {ribbonCollapsed ? '⌄' : '⌃'}
            </button>
            <button
              type="button"
              className="w-[20px] h-[18px] rounded-[2px] hover:bg-[#dcebfc] flex items-center justify-center"
              title="画图帮助 (F1)"
              onClick={() => openApp('help')}
            >
              <img src="/win7/photoviewer/help_16.png" alt="?" className="w-[15px] h-[15px] object-contain" draggable={false} />
            </button>
          </div>

          {/* Authentic Windows 7 Paint Blue File Menu Backstage Dropdown */}
          {fileMenuOpen && (
            <div
              className="absolute top-[24px] left-0 z-50 w-[330px] bg-[#fbfcfe] border border-[#8492a6] shadow-[0_6px_18px_rgba(0,0,0,0.32)] flex rounded-b-[3px] overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="w-[185px] bg-[#ffffff] border-r border-[#d4dce7] py-1">
                {[
                  { icon: '/win7/paint/file_new.png', label: '新建(N)', act: newBlankCanvas },
                  { icon: '/win7/paint/file_open.png', label: '打开(O)', act: () => { openApp('explorer', { folderId: 'folder_pictures' }); closeAllPopups(); } },
                  { icon: '/win7/paint/file_save.png', label: '保存(S)', act: saveImage },
                  { icon: '/win7/paint/file_saveas.png', label: '另存为(A)', act: saveImage, divider: true },
                  { icon: '/win7/paint/file_print.png', label: '打印(P)', act: () => { notify('打印', '未检测到默认本地打印机。', WIN7_ICONS.paint); closeAllPopups(); } },
                  { icon: '/win7/paint/file_email.png', label: '以电子邮件发送(D)', act: () => { openApp('mail'); closeAllPopups(); } },
                  { icon: '/win7/paint/file_wallpaper.png', label: '设置为桌面背景(B)', act: () => { notify('画图', '已将当前画布设为桌面背景。', WIN7_ICONS.paint); closeAllPopups(); }, divider: true },
                  { icon: '/win7/paint/file_props.png', label: '属性(E)', act: () => { setResizeDraft({ w: String(canvasW), h: String(canvasH) }); setResizeDialogOpen(true); closeAllPopups(); } },
                  { icon: '/win7/paint/file_about.png', label: '关于画图(T)', act: () => { setAboutOpen(true); closeAllPopups(); } },
                  { icon: '/win7/paint/file_exit.png', label: '退出(X)', act: () => closeWindow(win.id) },
                ].map(item => (
                  <React.Fragment key={item.label}>
                    <button
                      type="button"
                      className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-left text-[12px] text-[#111] hover:bg-[#d8ecff] hover:outline hover:outline-1 hover:outline-[#7da2ce]"
                      onClick={item.act}
                    >
                      <img src={item.icon} alt="" className="w-[24px] h-[24px] object-contain flex-shrink-0" draggable={false} />
                      <span>{item.label}</span>
                    </button>
                    {item.divider && <div className="my-0.5 mx-2 h-[1px] bg-[#d9e2ec]" />}
                  </React.Fragment>
                ))}
              </div>
              <div className="flex-1 bg-[#f5f8fc] p-2.5">
                <div className="text-[11px] font-semibold text-[#1e395b] border-b border-[#d4dce7] pb-1 mb-1.5">
                  最近使用的图片
                </div>
                <div className="text-[11px] text-[#556b84] space-y-1.5">
                  <div className="hover:bg-[#dcebfc] px-1.5 py-1 rounded-[2px] cursor-pointer truncate" onClick={closeAllPopups}>
                    1  翠绿春叶.jpg
                  </div>
                  <div className="hover:bg-[#dcebfc] px-1.5 py-1 rounded-[2px] cursor-pointer truncate" onClick={closeAllPopups}>
                    2  落日海岸.jpg
                  </div>
                  <div className="hover:bg-[#dcebfc] px-1.5 py-1 rounded-[2px] cursor-pointer truncate" onClick={closeAllPopups}>
                    3  捕获.png
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Authentic Windows 7 Paint Scenic Ribbon Body — uniform 66px content rail across all 7 groups */}
        {!ribbonCollapsed && (
          <div className="win7-ribbon-body !min-h-[90px] !py-[4px] !px-[6px] !gap-0 overflow-x-auto" onClick={e => e.stopPropagation()}>
            {ribbonTab === 'home' ? (
              <>
                {/* Group 1: 剪贴板 (Clipboard) */}
                <div className="win7-ribbon-group !px-2">
                  <div className="win7-scenic-content">
                    <button
                      type="button"
                      className="win7-scenic-big-btn"
                      onClick={() => notify('画图', '剪贴板为空，请先复制选区。', WIN7_ICONS.paint)}
                    >
                      <img src="/win7/paint/paste_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span>粘贴</span>
                      <span className="win7-scenic-caret">▾</span>
                    </button>
                    <div className="flex flex-col">
                      <button
                        type="button"
                        className="win7-ribbon-sm-btn"
                        onClick={() => notify('画图', '请先使用“选择”工具框选区域。', WIN7_ICONS.paint)}
                      >
                        <img src="/win7/paint/cut_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>剪切</span>
                      </button>
                      <button
                        type="button"
                        className="win7-ribbon-sm-btn"
                        onClick={() => notify('画图', '已复制当前画布内容到剪贴板。', WIN7_ICONS.paint)}
                      >
                        <img src="/win7/paint/copy_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>复制</span>
                      </button>
                    </div>
                  </div>
                  <div className="win7-ribbon-group-title">剪贴板</div>
                </div>

                {/* Group 2: 图像 (Image) */}
                <div className="win7-ribbon-group !px-2 relative">
                  <div className="win7-scenic-content">
                    <button
                      type="button"
                      className={`win7-scenic-big-btn ${tool === 'select' ? 'active' : ''}`}
                      onClick={() => setTool('select')}
                    >
                      <img src="/win7/paint/select_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span>选择</span>
                      <span className="win7-scenic-caret">▾</span>
                    </button>
                    <div className="flex flex-col">
                      <button
                        type="button"
                        className="win7-ribbon-sm-btn"
                        onClick={() => notify('画图', '请先使用“选择”框选需要裁剪的区域。', WIN7_ICONS.paint)}
                      >
                        <img src="/win7/paint/crop_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>裁剪</span>
                      </button>
                      <button
                        type="button"
                        className="win7-ribbon-sm-btn"
                        onClick={() => {
                          setResizeDraft({ w: String(canvasW), h: String(canvasH) });
                          setResizeDialogOpen(true);
                        }}
                      >
                        <img src="/win7/paint/resize_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>重新调整大小</span>
                      </button>
                      <div className="relative">
                        <button
                          type="button"
                          className="win7-ribbon-sm-btn"
                          onClick={() => setRotateDropdownOpen(o => !o)}
                        >
                          <img src="/win7/paint/rotate_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                          <span>旋转 ▾</span>
                        </button>
                        {rotateDropdownOpen && (
                          <div className="absolute top-[22px] left-0 z-40 w-[148px] bg-white border border-[#8e9eb2] shadow-lg py-1">
                            {[
                              { icon: '/win7/paint/rotate_cw_16.png', label: '向右旋转 90 度', act: () => transformCanvas('cw') },
                              { icon: '/win7/paint/rotate_ccw_16.png', label: '向左旋转 90 度', act: () => transformCanvas('ccw') },
                              { icon: '/win7/paint/rotate_180_16.png', label: '旋转 180 度', act: () => transformCanvas('180') },
                              { icon: '/win7/paint/flip_v_16.png', label: '垂直翻转', act: () => transformCanvas('flipv') },
                              { icon: '/win7/paint/flip_h_16.png', label: '水平翻转', act: () => transformCanvas('fliph') },
                            ].map(r => (
                              <button
                                key={r.label}
                                type="button"
                                className="w-full px-2 py-1 flex items-center gap-2 text-left text-[12px] hover:bg-[#d8ecff]"
                                onClick={r.act}
                              >
                                <img src={r.icon} alt="" className="w-4 h-4 object-contain" draggable={false} />
                                <span>{r.label}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="win7-ribbon-group-title">图像</div>
                </div>

                {/* Group 3: 工具 (Tools — 2x3 classic grid of 6 real mspaint.exe 16x16 icons) */}
                <div className="win7-ribbon-group !px-2">
                  <div className="win7-scenic-content items-center">
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          ['pencil', '铅笔', '/win7/paint/tool_pencil.png'],
                          ['fill', '用颜色填充', '/win7/paint/tool_fill.png'],
                          ['text', '文本', '/win7/paint/tool_text.png'],
                          ['eraser', '橡皮擦', '/win7/paint/tool_eraser.png'],
                          ['picker', '颜色选取器', '/win7/paint/tool_picker.png'],
                          ['magnifier', '放大镜', '/win7/paint/tool_magnifier.png'],
                        ] as const
                      ).map(([id, label, icon]) => (
                        <button
                          key={id}
                          type="button"
                          className={`win7-paint-toolbtn ${tool === id ? 'active' : ''}`}
                          title={label}
                          onClick={() => setTool(id)}
                        >
                          <img src={icon} alt={label} className="w-4 h-4 object-contain" draggable={false} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="win7-ribbon-group-title">工具</div>
                </div>

                {/* Group 4: 刷子 (Brushes — 32px icon + 9 real mspaint.exe brushes dropdown) */}
                <div className="win7-ribbon-group !px-2 relative">
                  <div className="win7-scenic-content">
                    <button
                      type="button"
                      className={`win7-scenic-big-btn ${tool === 'brush' ? 'active' : ''}`}
                      onClick={() => {
                        setTool('brush');
                        setBrushDropdownOpen(o => !o);
                      }}
                    >
                      <img src={activeBrushMeta.icon} alt="刷子" className="w-8 h-8 object-contain" draggable={false} />
                      <span>刷子</span>
                      <span className="win7-scenic-caret">▾</span>
                    </button>
                  </div>
                  {brushDropdownOpen && (
                    <div className="absolute top-[72px] left-1 z-40 p-1.5 bg-white border border-[#8e9eb2] shadow-lg grid grid-cols-4 gap-1 w-[176px]">
                      {BRUSHES.map(b => (
                        <button
                          key={b.id}
                          type="button"
                          title={b.label}
                          className={`w-[38px] h-[38px] rounded-[2px] border flex items-center justify-center ${
                            brush === b.id
                              ? 'bg-[#cde5ff] border-[#4f88c6]'
                              : 'border-transparent hover:bg-[#eef6ff] hover:border-[#9ec4ea]'
                          }`}
                          onClick={() => {
                            setBrush(b.id);
                            setTool('brush');
                            setBrushDropdownOpen(false);
                          }}
                        >
                          <img src={b.icon} alt={b.label} className="w-8 h-8 object-contain" draggable={false} />
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="win7-ribbon-group-title">刷子</div>
                </div>

                {/* Group 5: 形状 (Shapes — All 23 genuine mspaint.exe shapes + Outline/Fill) */}
                <div className="win7-ribbon-group !px-2">
                  <div className="win7-scenic-content !gap-1.5">
                    <div className="win7-paint-shapes-box mt-[1px]">
                      {SHAPES.map(s => (
                        <button
                          key={s.id}
                          type="button"
                          className={`win7-paint-shape-cell ${tool === 'shape' && shape === s.id ? 'active' : ''}`}
                          title={s.label}
                          onClick={() => {
                            setShape(s.id);
                            setTool('shape');
                          }}
                        >
                          <img src={s.icon} alt={s.label} className="w-4 h-4 object-contain" draggable={false} />
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-col">
                      <button
                        type="button"
                        className="win7-ribbon-sm-btn"
                        title="切换形状轮廓（纯色 / 无轮廓）"
                        onClick={() => setShapeOutline(o => (o === 'solid' ? 'none' : 'solid'))}
                      >
                        <img src="/win7/paint/outline_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>轮廓{shapeOutline === 'none' ? '(无)' : ''} ▾</span>
                      </button>
                      <button
                        type="button"
                        className="win7-ribbon-sm-btn"
                        title="切换形状填充（无填充 / 颜色 2 纯色）"
                        onClick={() => setShapeFill(f => (f === 'none' ? 'solid' : 'none'))}
                      >
                        <img src="/win7/paint/fill_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>填充{shapeFill === 'solid' ? '(实)' : ''} ▾</span>
                      </button>
                    </div>
                  </div>
                  <div className="win7-ribbon-group-title">形状</div>
                </div>

                {/* Group 6: 粗细 (Size — 32px mspaint.exe 4-line icon + dropdown) */}
                <div className="win7-ribbon-group !px-2 relative">
                  <div className="win7-scenic-content">
                    <button
                      type="button"
                      className="win7-scenic-big-btn"
                      onClick={() => setSizeDropdownOpen(o => !o)}
                    >
                      <img src="/win7/paint/size_32.png" alt="粗细" className="w-8 h-8 object-contain" draggable={false} />
                      <span>粗细</span>
                      <span className="win7-scenic-caret">▾</span>
                    </button>
                  </div>
                  {sizeDropdownOpen && (
                    <div className="absolute top-[72px] left-1 z-40 w-[124px] bg-white border border-[#8e9eb2] shadow-lg p-1 flex flex-col gap-1">
                      {[1, 3, 5, 8].map(sz => (
                        <button
                          key={sz}
                          type="button"
                          className={`h-[26px] px-2 flex items-center justify-center rounded-[2px] border ${
                            lineWidth === sz
                              ? 'bg-[#cde5ff] border-[#4f88c6]'
                              : 'border-transparent hover:bg-[#eef6ff]'
                          }`}
                          onClick={() => {
                            setLineWidth(sz);
                            setSizeDropdownOpen(false);
                          }}
                        >
                          <span className="block w-full bg-[#1b2f4a]" style={{ height: `${sz}px` }} />
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="win7-ribbon-group-title">粗细</div>
                </div>

                {/* Group 7: 颜色 (Colors — Uniform 66px top-aligned rail!) */}
                <div className="win7-ribbon-group !px-2">
                  <div className="win7-scenic-content !gap-1">
                    {/* Color 1 */}
                    <button
                      type="button"
                      className={`win7-paint-color-tile h-[66px] justify-start !pt-[4px] ${activeColorSlot === 1 ? 'active' : ''}`}
                      onClick={() => setActiveColorSlot(1)}
                    >
                      <div className="w-[30px] h-[30px] flex items-center justify-center">
                        <div className="w-[28px] h-[28px] border border-[#6e8198] shadow-inner bg-white p-[1px]">
                          <div className="w-full h-full" style={{ backgroundColor: color1 }} />
                        </div>
                      </div>
                      <span className="text-[11px] text-[#1e395b] leading-[12px] mt-[3px]">颜色 1</span>
                    </button>

                    {/* Color 2 */}
                    <button
                      type="button"
                      className={`win7-paint-color-tile h-[66px] justify-start !pt-[4px] ${activeColorSlot === 2 ? 'active' : ''}`}
                      onClick={() => setActiveColorSlot(2)}
                    >
                      <div className="w-[30px] h-[30px] flex items-center justify-center">
                        <div className="w-[22px] h-[22px] border border-[#6e8198] shadow-inner bg-white p-[1px]">
                          <div className="w-full h-full" style={{ backgroundColor: color2 }} />
                        </div>
                      </div>
                      <span className="text-[11px] text-[#1e395b] leading-[12px] mt-[3px]">颜色 2</span>
                    </button>

                    {/* 3 rows × 10 columns swatch grid (18x18 crisp Win7 squares) */}
                    <div className="grid grid-cols-10 gap-[2px] px-1 pt-[3px]">
                      {WIN7_PALETTE.map(c => (
                        <button
                          key={c}
                          type="button"
                          className={`w-[18px] h-[18px] p-[1px] bg-white border ${
                            (activeColorSlot === 1 ? color1 : color2) === c
                              ? 'border-[#1e5799] ring-1 ring-[#3890e8]'
                              : 'border-[#96a4b5] hover:border-[#3c7fb1]'
                          }`}
                          title={c}
                          onClick={() => setColorForActiveSlot(c)}
                          onContextMenu={e => {
                            e.preventDefault();
                            setColor2(c);
                          }}
                        >
                          <span className="block w-full h-full" style={{ backgroundColor: c }} />
                        </button>
                      ))}
                      {customColors.map((cc, i) => (
                        <button
                          key={`custom-${i}`}
                          type="button"
                          className="w-[18px] h-[18px] p-[1px] bg-[#edf2f8] border border-[#b6c3d2] hover:border-[#3c7fb1]"
                          title={cc || '自定义颜色插槽'}
                          onClick={() => cc && setColorForActiveSlot(cc)}
                        >
                          {cc && <span className="block w-full h-full" style={{ backgroundColor: cc }} />}
                        </button>
                      ))}
                    </div>

                    {/* Edit Colors 32px Rainbow Wheel */}
                    <button
                      type="button"
                      className="win7-scenic-big-btn"
                      onClick={() => {
                        setPickerColor(activeColorSlot === 1 ? color1 : color2);
                        setEditColorOpen(true);
                      }}
                    >
                      <img src="/win7/paint/edit_colors_32.png" alt="编辑颜色" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="text-center leading-[12px]">编辑<br />颜色</span>
                    </button>
                  </div>
                  <div className="win7-ribbon-group-title">颜色</div>
                </div>
              </>
            ) : (
              /* VIEW TAB (查看) — uniform 66px top-aligned rail */
              <>
                <div className="win7-ribbon-group !px-2">
                  <div className="win7-scenic-content !gap-1">
                    <button type="button" className="win7-scenic-big-btn" onClick={() => setZoom(z => Math.min(400, z + 25))}>
                      <img src="/win7/paint/zoom_in_32.png" alt="放大" className="w-8 h-8 object-contain" draggable={false} />
                      <span>放大</span>
                    </button>
                    <button type="button" className="win7-scenic-big-btn" onClick={() => setZoom(z => Math.max(25, z - 25))}>
                      <img src="/win7/paint/zoom_out_32.png" alt="缩小" className="w-8 h-8 object-contain" draggable={false} />
                      <span>缩小</span>
                    </button>
                    <button type="button" className="win7-scenic-big-btn" onClick={() => setZoom(100)}>
                      <img src="/win7/paint/zoom_100_32.png" alt="100%" className="w-8 h-8 object-contain" draggable={false} />
                      <span>100%</span>
                    </button>
                  </div>
                  <div className="win7-ribbon-group-title">缩放</div>
                </div>

                <div className="win7-ribbon-group !px-3">
                  <div className="win7-scenic-content !flex-col justify-center !gap-1 text-[12px] text-[#1e395b]">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={showRulers} onChange={e => setShowRulers(e.target.checked)} />
                      <span>标尺</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={showGrid} onChange={e => setShowGrid(e.target.checked)} />
                      <span>网格线</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={showStatusBar} onChange={e => setShowStatusBar(e.target.checked)} />
                      <span>状态栏</span>
                    </label>
                  </div>
                  <div className="win7-ribbon-group-title">显示或隐藏</div>
                </div>

                <div className="win7-ribbon-group !px-2">
                  <div className="win7-scenic-content !gap-1">
                    <button
                      type="button"
                      className="win7-scenic-big-btn"
                      onClick={() => {
                        const url = canvasRef.current?.toDataURL('image/png') || null;
                        setFullscreenUrl(url);
                      }}
                    >
                      <img src="/win7/paint/fullscreen_32.png" alt="全屏" className="w-8 h-8 object-contain" draggable={false} />
                      <span>全屏</span>
                    </button>
                    <button
                      type="button"
                      className="win7-scenic-big-btn"
                      onClick={() => notify('画图', '仅当缩放比例大于 100% 时显示缩略图窗口。', WIN7_ICONS.paint)}
                    >
                      <img src="/win7/paint/thumbnail_32.png" alt="缩略图" className="w-8 h-8 object-contain" draggable={false} />
                      <span>缩略图</span>
                    </button>
                  </div>
                  <div className="win7-ribbon-group-title">显示</div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Workspace Area with optional Pixel Rulers, Crisp Gridlines & Resize Handles */}
        <div className="flex-1 overflow-auto bg-[#cfd9e8] relative">
          {showRulers && (
            <>
              {/* Top Ruler */}
              <div className="sticky top-0 left-0 z-20 h-[18px] bg-[#f4f7fb] border-b border-[#9fb0c5] flex items-end pl-[18px] overflow-hidden">
                {Array.from({ length: 14 }).map((_, i) => (
                  <div key={i} className="w-[100px] flex-shrink-0 border-l border-[#7c8ea4] text-[9px] text-[#455a75] pl-0.5 leading-none pb-0.5">
                    {i * 100}
                  </div>
                ))}
              </div>
              {/* Left Ruler */}
              <div className="sticky left-0 top-[18px] z-10 w-[18px] float-left bg-[#f4f7fb] border-r border-[#9fb0c5] min-h-full">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="h-[100px] border-t border-[#7c8ea4] text-[8px] text-[#455a75] pt-0.5 text-center leading-none">
                    {i * 100}
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="p-2.5 inline-block relative">
            <div
              className="relative inline-block bg-white shadow-[2px_3px_7px_rgba(32,52,82,0.22)] border border-[#8e9eb2]"
              style={{
                width: `${Math.round((canvasW * zoom) / 100)}px`,
                height: `${Math.round((canvasH * zoom) / 100)}px`,
              }}
            >
              <canvas
                ref={canvasRef}
                width={canvasW}
                height={canvasH}
                className="w-full h-full block"
                style={{
                  cursor:
                    tool === 'magnifier'
                      ? 'zoom-in'
                      : tool === 'text'
                      ? 'text'
                      : tool === 'picker'
                      ? 'crosshair'
                      : 'crosshair',
                  imageRendering: zoom > 100 ? 'pixelated' : 'auto',
                }}
                onMouseDown={handleDown}
                onMouseMove={handleMove}
                onMouseUp={handleUp}
                onMouseLeave={() => {
                  setCoords(null);
                  handleUp();
                }}
                onContextMenu={e => e.preventDefault()}
              />

              {/* Crisp Gridlines Overlay */}
              {showGrid && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(120,150,190,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(120,150,190,0.35) 1px, transparent 1px)',
                    backgroundSize: `${Math.max(8, Math.round((10 * zoom) / 100))}px ${Math.max(8, Math.round((10 * zoom) / 100))}px`,
                  }}
                />
              )}

              {/* Live Text Input Overlay */}
              {textInput && (
                <input
                  type="text"
                  autoFocus
                  value={textInput.value}
                  onChange={e => setTextInput({ ...textInput, value: e.target.value })}
                  onKeyDown={e => {
                    if (e.key === 'Enter') commitText();
                    if (e.key === 'Escape') setTextInput(null);
                  }}
                  onBlur={commitText}
                  placeholder="输入文字..."
                  className="absolute bg-transparent border border-dashed border-[#2b7cd3] outline-none px-1"
                  style={{
                    left: `${(textInput.x * zoom) / 100}px`,
                    top: `${(textInput.y * zoom) / 100}px`,
                    color: color1,
                    fontSize: `${Math.max(14, lineWidth * 4 + 10)}px`,
                    minWidth: '110px',
                  }}
                />
              )}

              {/* Classic Windows 7 Canvas Border Resize Handles */}
              <span className="absolute -right-[4px] top-1/2 -translate-y-1/2 w-[5px] h-[5px] bg-white border border-[#5a7598] pointer-events-none" />
              <span className="absolute left-1/2 -bottom-[4px] -translate-x-1/2 w-[5px] h-[5px] bg-white border border-[#5a7598] pointer-events-none" />
              <span className="absolute -right-[4px] -bottom-[4px] w-[5px] h-[5px] bg-white border border-[#5a7598] pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Authentic Windows 7 Paint Bottom Status Bar with Live Zoom Slider */}
        {showStatusBar && (
          <div className="h-[22px] bg-[#f0f4f9] border-t border-[#c4d0df] px-2 flex items-center text-[11px] text-[#3a4b61] flex-shrink-0">
            <div className="w-[155px] flex items-center gap-1.5 border-r border-[#d1dce8] pr-2">
              <span className="truncate">
                {coords ? `${coords.x}, ${coords.y} 像素` : ''}
              </span>
            </div>
            <div className="w-[140px] flex items-center gap-1.5 border-r border-[#d1dce8] px-2">
              {selectionSize && <span>{selectionSize.w} × {selectionSize.h} 像素</span>}
            </div>
            <div className="flex items-center gap-1.5 px-2">
              <span>{canvasW} × {canvasH} 像素</span>
            </div>

            {/* Authentic Windows 7 Paint Zoom Slider (100% centered on middle vertical tick!) */}
            <div className="ml-auto flex items-center gap-1.5">
              <span className="w-[38px] text-right tabular-nums">{zoom}%</span>
              <button
                type="button"
                className="win7-zoom-btn"
                title="缩小"
                onClick={() => {
                  const stops = [12.5, 25, 50, 100, 200, 300, 400];
                  const prev = [...stops].reverse().find(s => s < zoom);
                  if (prev !== undefined) setZoom(prev);
                }}
              >
                −
              </button>
              <div className="win7-zoom-track-wrap">
                <div className="win7-zoom-track-line" />
                <div className="win7-zoom-center-tick" />
                <input
                  type="range"
                  min={0}
                  max={6}
                  step={1}
                  value={(() => {
                    const stops = [12.5, 25, 50, 100, 200, 300, 400];
                    let best = 3;
                    let bestDiff = Infinity;
                    stops.forEach((s, i) => {
                      const d = Math.abs(s - zoom);
                      if (d < bestDiff) { bestDiff = d; best = i; }
                    });
                    return best;
                  })()}
                  onChange={e => {
                    const stops = [12.5, 25, 50, 100, 200, 300, 400];
                    setZoom(stops[Number(e.target.value)] ?? 100);
                  }}
                  className="win7-zoom-range"
                  title={`缩放比例: ${zoom}%`}
                />
              </div>
              <button
                type="button"
                className="win7-zoom-btn"
                title="放大"
                onClick={() => {
                  const stops = [12.5, 25, 50, 100, 200, 300, 400];
                  const next = stops.find(s => s > zoom);
                  if (next !== undefined) setZoom(next);
                }}
              >
                +
              </button>
            </div>
          </div>
        )}

        {/* Edit Colors Dialog */}
        {editColorOpen && (
          <div className="absolute inset-0 bg-black/20 flex items-center justify-center z-50" onClick={() => setEditColorOpen(false)}>
            <div className="w-[290px] bg-[#f0f0f0] border border-[#5a7ea4] shadow-xl rounded-[3px] overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="px-3 py-1.5 bg-gradient-to-b from-[#edf4fc] to-[#d6e4f5] border-b border-[#b0c4db] font-semibold text-[#1e395b]">
                编辑颜色
              </div>
              <div className="p-3.5 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={pickerColor}
                    onChange={e => setPickerColor(e.target.value)}
                    className="w-16 h-12 border border-[#7c8ea4] cursor-pointer"
                  />
                  <div className="text-[12px]">
                    <div className="font-semibold text-[#1e395b]">当前选择颜色</div>
                    <div className="font-mono text-[#333] mt-0.5 uppercase">{pickerColor}</div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 win7">
                  <button
                    type="button"
                    className="default"
                    onClick={() => {
                      setColorForActiveSlot(pickerColor);
                      setCustomColors(prev => {
                        const next = [...prev];
                        const emptyIdx = next.findIndex(x => x === null);
                        next[emptyIdx === -1 ? 9 : emptyIdx] = pickerColor;
                        return next;
                      });
                      setEditColorOpen(false);
                    }}
                  >
                    确定
                  </button>
                  <button type="button" onClick={() => setEditColorOpen(false)}>
                    取消
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Resize Dialog */}
        {resizeDialogOpen && (
          <div className="absolute inset-0 bg-black/20 flex items-center justify-center z-50" onClick={() => setResizeDialogOpen(false)}>
            <div className="w-[270px] bg-[#f0f0f0] border border-[#5a7ea4] shadow-xl rounded-[3px] overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="px-3 py-1.5 bg-gradient-to-b from-[#edf4fc] to-[#d6e4f5] border-b border-[#b0c4db] font-semibold text-[#1e395b]">
                调整大小和扭曲
              </div>
              <div className="p-3.5 flex flex-col gap-2.5 text-[12px]">
                <div className="flex items-center justify-between">
                  <label>水平(像素):</label>
                  <input
                    type="number"
                    className="w-[95px] px-1.5 py-0.5 bg-white border border-[#8e9eb2]"
                    value={resizeDraft.w}
                    onChange={e => setResizeDraft(d => ({ ...d, w: e.target.value }))}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label>垂直(像素):</label>
                  <input
                    type="number"
                    className="w-[95px] px-1.5 py-0.5 bg-white border border-[#8e9eb2]"
                    value={resizeDraft.h}
                    onChange={e => setResizeDraft(d => ({ ...d, h: e.target.value }))}
                  />
                </div>
                <div className="flex justify-end gap-2 mt-1 win7">
                  <button type="button" className="default" onClick={applyResize}>确定</button>
                  <button type="button" onClick={() => setResizeDialogOpen(false)}>取消</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* About Paint Dialog */}
        {aboutOpen && (
          <div className="absolute inset-0 bg-black/25 flex items-center justify-center z-50" onClick={() => setAboutOpen(false)}>
            <div className="w-[360px] bg-white border border-[#5a7ea4] shadow-xl rounded-[3px] overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="px-3 py-1.5 bg-gradient-to-b from-[#edf4fc] to-[#d6e4f5] border-b border-[#b0c4db] font-semibold text-[#1e395b]">
                关于“画图”
              </div>
              <div className="p-4 flex items-start gap-3">
                <img src={WIN7_ICONS.paint} alt="" className="w-12 h-12 object-contain flex-shrink-0" />
                <div className="text-[12px] text-[#222] leading-relaxed">
                  <div className="font-semibold text-[13px] text-[#003399]">Microsoft Windows 7 画图</div>
                  <div>版本 6.1 (内部版本 7601: Service Pack 1)</div>
                  <div className="text-[#555] mt-1">© 2009 Microsoft Corporation。保留所有权利。</div>
                </div>
              </div>
              <div className="px-3 py-2 bg-[#f0f0f0] border-t border-[#dfdfdf] flex justify-end win7">
                <button type="button" className="default" onClick={() => setAboutOpen(false)}>确定</button>
              </div>
            </div>
          </div>
        )}

        {/* Fullscreen Canvas Preview */}
        {fullscreenUrl &&
          createPortal(
            <div
              className="fixed inset-0 z-[99999] bg-black flex items-center justify-center cursor-pointer"
              onClick={() => setFullscreenUrl(null)}
            >
              <img src={fullscreenUrl} alt="画图全屏预览" className="max-w-full max-h-full shadow-2xl" />
            </div>,
            document.body
          )}
      </div>
    </Win7Window>
  );
};
