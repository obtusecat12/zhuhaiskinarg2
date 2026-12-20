import React, { useState, useEffect, useCallback } from 'react';
import { useOS } from '../OSContext';
import { WIN7_ICONS } from '../assets';
import { WinWindow } from '../types';

type CalcMode = 'standard' | 'scientific' | 'programmer';
type SidePane = 'none' | 'unit' | 'date';
type AngleUnit = 'deg' | 'rad' | 'grad';
type NumBase = 16 | 10 | 8 | 2;
type WordSize = 64 | 32 | 16 | 8;

const UNIT_CATEGORIES: Record<string, { label: string; units: { id: string; label: string; toBase: (v: number) => number; fromBase: (v: number) => number }[] }> = {
  length: {
    label: '长度',
    units: [
      { id: 'm', label: '米', toBase: v => v, fromBase: v => v },
      { id: 'km', label: '千米', toBase: v => v * 1000, fromBase: v => v / 1000 },
      { id: 'cm', label: '厘米', toBase: v => v / 100, fromBase: v => v * 100 },
      { id: 'mm', label: '毫米', toBase: v => v / 1000, fromBase: v => v * 1000 },
      { id: 'in', label: '英寸', toBase: v => v * 0.0254, fromBase: v => v / 0.0254 },
      { id: 'ft', label: '英尺', toBase: v => v * 0.3048, fromBase: v => v / 0.3048 },
    ],
  },
  mass: {
    label: '重量/质量',
    units: [
      { id: 'kg', label: '千克', toBase: v => v, fromBase: v => v },
      { id: 'g', label: '克', toBase: v => v / 1000, fromBase: v => v * 1000 },
      { id: 'lb', label: '磅', toBase: v => v * 0.45359237, fromBase: v => v / 0.45359237 },
      { id: 'oz', label: '盎司', toBase: v => v * 0.02834952, fromBase: v => v / 0.02834952 },
    ],
  },
  temp: {
    label: '温度',
    units: [
      { id: 'c', label: '摄氏度 (°C)', toBase: v => v, fromBase: v => v },
      { id: 'f', label: '华氏度 (°F)', toBase: v => ((v - 32) * 5) / 9, fromBase: v => (v * 9) / 5 + 32 },
      { id: 'k', label: '开尔文 (K)', toBase: v => v - 273.15, fromBase: v => v + 273.15 },
    ],
  },
};

function factorial(n: number): number {
  if (n < 0 || !Number.isFinite(n)) return NaN;
  const k = Math.floor(n);
  if (k > 170) return Infinity;
  let r = 1;
  for (let i = 2; i <= k; i++) r *= i;
  return r;
}

function formatNumber(raw: string, grouping: boolean, base: NumBase): string {
  if (raw === '除数不能为零' || raw === '无效输入' || raw === '溢出') return raw;
  if (base !== 10) return raw.toUpperCase();
  if (!grouping) return raw;
  const neg = raw.startsWith('-');
  const clean = neg ? raw.slice(1) : raw;
  const parts = clean.split('.');
  const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + (parts.length > 1 ? `${intPart}.${parts[1]}` : intPart);
}

export const CalculatorApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { updateWindowBounds, openContextMenu, openApp, notify } = useOS();

  const [mode, setMode] = useState<CalcMode>('standard');
  const [sidePane, setSidePane] = useState<SidePane>('none');
  const [digitGrouping, setDigitGrouping] = useState(true);
  const [aboutOpen, setAboutOpen] = useState(false);

  const [display, setDisplay] = useState('0');
  const [expr, setExpr] = useState('');
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [resetNext, setResetNext] = useState(false);
  const [memory, setMemory] = useState(0);

  // Scientific state
  const [angleUnit, setAngleUnit] = useState<AngleUnit>('deg');
  const [invMode, setInvMode] = useState(false);

  // Programmer state
  const [base, setBase] = useState<NumBase>(10);
  const [wordSize, setWordSize] = useState<WordSize>(64);

  // Unit conversion state
  const [unitCat, setUnitCat] = useState<string>('length');
  const [unitFrom, setUnitFrom] = useState<string>('m');
  const [unitTo, setUnitTo] = useState<string>('cm');
  const [unitVal, setUnitVal] = useState<string>('1');

  // Date calculation state
  const [dateFrom, setDateFrom] = useState('2016-12-01');
  const [dateTo, setDateTo] = useState('2016-12-13');

  // Resize window authentically whenever mode or sidePane changes
  useEffect(() => {
    const baseW = mode === 'standard' ? 259 : 466;
    const extraW = sidePane === 'none' ? 0 : 216;
    const h = mode === 'programmer' ? 392 : 362;
    updateWindowBounds(win.id, { width: baseW + extraW, height: h });
  }, [mode, sidePane, win.id, updateWindowBounds]);

  const parseCur = useCallback((): number => {
    if (mode === 'programmer') {
      const n = parseInt(display, base);
      return Number.isNaN(n) ? 0 : n;
    }
    const f = parseFloat(display);
    return Number.isNaN(f) ? 0 : f;
  }, [display, mode, base]);

  const setNumericResult = useCallback(
    (val: number) => {
      if (Number.isNaN(val)) {
        setDisplay('无效输入');
        setResetNext(true);
        return;
      }
      if (!Number.isFinite(val)) {
        setDisplay('除数不能为零');
        setResetNext(true);
        return;
      }
      if (mode === 'programmer') {
        const masked = Math.trunc(val);
        setDisplay(masked.toString(base).toUpperCase());
      } else {
        const rounded = Number(val.toPrecision(12));
        setDisplay(String(rounded));
      }
      setResetNext(true);
    },
    [mode, base]
  );

  const switchBase = (nextBase: NumBase) => {
    const curInt = Math.trunc(parseCur());
    setBase(nextBase);
    setDisplay((curInt >>> 0).toString(nextBase).toUpperCase());
    setResetNext(true);
  };

  const inputDigit = useCallback(
    (d: string) => {
      if (resetNext || display === '除数不能为零' || display === '无效输入') {
        setDisplay(d === '.' ? '0.' : d);
        setResetNext(false);
        return;
      }
      if (d === '.' && (display.includes('.') || mode === 'programmer')) return;
      if (display.length >= 18) return;
      setDisplay(display === '0' && d !== '.' ? d : display + d);
    },
    [resetNext, display, mode]
  );

  const evalBinary = (a: number, b: number, operator: string): number => {
    switch (operator) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': return b === 0 ? Infinity : a / b;
      case 'pow': return Math.pow(a, b);
      case 'yroot': return b === 0 ? NaN : Math.pow(a, 1 / b);
      case 'mod': return b === 0 ? NaN : a % b;
      case 'AND': return (a | 0) & (b | 0);
      case 'OR': return (a | 0) | (b | 0);
      case 'XOR': return (a | 0) ^ (b | 0);
      case 'Lsh': return (a | 0) << (b | 0);
      case 'Rsh': return (a | 0) >> (b | 0);
      default: return b;
    }
  };

  const pressOp = useCallback(
    (nextOp: string) => {
      const cur = parseCur();
      const opSym = nextOp === 'pow' ? '^' : nextOp === 'yroot' ? 'yroot' : nextOp;
      if (acc === null) {
        setAcc(cur);
        setExpr(`${display} ${opSym}`);
      } else if (op && !resetNext) {
        const res = evalBinary(acc, cur, op);
        setAcc(res);
        setNumericResult(res);
        setExpr(`${Number(res.toPrecision(10))} ${opSym}`);
      } else {
        setExpr(`${acc} ${opSym}`);
      }
      setOp(nextOp);
      setResetNext(true);
    },
    [acc, op, resetNext, parseCur, display, setNumericResult]
  );

  const pressEquals = useCallback(() => {
    if (acc === null || !op) return;
    const cur = parseCur();
    const res = evalBinary(acc, cur, op);
    setNumericResult(res);
    setExpr('');
    setAcc(null);
    setOp(null);
  }, [acc, op, parseCur, setNumericResult]);

  const clearAll = () => {
    setDisplay('0');
    setExpr('');
    setAcc(null);
    setOp(null);
    setResetNext(false);
  };

  const toRad = (v: number) =>
    angleUnit === 'deg' ? (v * Math.PI) / 180 : angleUnit === 'grad' ? (v * Math.PI) / 200 : v;
  const fromRad = (v: number) =>
    angleUnit === 'deg' ? (v * 180) / Math.PI : angleUnit === 'grad' ? (v * 200) / Math.PI : v;

  const applyUnary = (fn: string) => {
    const v = parseCur();
    switch (fn) {
      case 'neg':
        setDisplay(d => (d.startsWith('-') ? d.slice(1) : d === '0' ? '0' : `-${d}`));
        break;
      case 'sqrt':
        setExpr(`sqrt(${display})`);
        setNumericResult(v < 0 ? NaN : Math.sqrt(v));
        break;
      case 'inv':
        setExpr(`reciproc(${display})`);
        setNumericResult(v === 0 ? Infinity : 1 / v);
        break;
      case 'pct':
        setNumericResult(acc !== null ? (acc * v) / 100 : v / 100);
        break;
      case 'sq':
        setExpr(`sqr(${display})`);
        setNumericResult(v * v);
        break;
      case 'cube':
        setExpr(`cube(${display})`);
        setNumericResult(v * v * v);
        break;
      case 'cbrt':
        setExpr(`cuberoot(${display})`);
        setNumericResult(Math.cbrt(v));
        break;
      case 'fact':
        setExpr(`fact(${display})`);
        setNumericResult(factorial(v));
        break;
      case 'ln':
        setExpr(invMode ? `e^(${display})` : `ln(${display})`);
        setNumericResult(invMode ? Math.exp(v) : v <= 0 ? NaN : Math.log(v));
        break;
      case 'log':
        setExpr(invMode ? `10^(${display})` : `log(${display})`);
        setNumericResult(invMode ? Math.pow(10, v) : v <= 0 ? NaN : Math.log10(v));
        break;
      case '10x':
        setExpr(`10^(${display})`);
        setNumericResult(Math.pow(10, v));
        break;
      case 'sin':
        setExpr(`${invMode ? 'asin' : 'sin'}(${display})`);
        setNumericResult(invMode ? fromRad(Math.asin(v)) : Math.sin(toRad(v)));
        break;
      case 'cos':
        setExpr(`${invMode ? 'acos' : 'cos'}(${display})`);
        setNumericResult(invMode ? fromRad(Math.acos(v)) : Math.cos(toRad(v)));
        break;
      case 'tan':
        setExpr(`${invMode ? 'atan' : 'tan'}(${display})`);
        setNumericResult(invMode ? fromRad(Math.atan(v)) : Math.tan(toRad(v)));
        break;
      case 'pi':
        setNumericResult(Math.PI);
        break;
      case 'int':
        setNumericResult(Math.trunc(v));
        break;
      case 'NOT':
        setNumericResult(~(v | 0));
        break;
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (/^[0-9.]$/.test(e.key)) {
        if (mode === 'programmer' && parseInt(e.key, 10) >= base) return;
        inputDigit(e.key);
      } else if (mode === 'programmer' && base === 16 && /^[a-fA-F]$/.test(e.key)) {
        inputDigit(e.key.toUpperCase());
      } else if (['+', '-', '*', '/'].includes(e.key)) {
        pressOp(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        pressEquals();
      } else if (e.key === 'Backspace') {
        setDisplay(d => (d.length > 1 ? d.slice(0, -1) : '0'));
      } else if (e.key === 'Escape') {
        clearAll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inputDigit, pressOp, pressEquals, mode, base]);

  // Menu handlers
  const openViewMenu = (e: React.MouseEvent<HTMLLIElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 1, [
      { label: '标准型(T)   Alt+1', checked: mode === 'standard', onClick: () => { setMode('standard'); setBase(10); } },
      { label: '科学型(S)   Alt+2', checked: mode === 'scientific', onClick: () => { setMode('scientific'); setBase(10); } },
      { label: '程序员(P)   Alt+3', checked: mode === 'programmer', dividerAfter: true, onClick: () => { setMode('programmer'); setBase(10); setDisplay(String(Math.trunc(parseCur()))); } },
      { label: '数字分组(I)', checked: digitGrouping, dividerAfter: true, onClick: () => setDigitGrouping(g => !g) },
      { label: '基本(B)', checked: sidePane === 'none', onClick: () => setSidePane('none') },
      { label: '单位转换(U)', checked: sidePane === 'unit', onClick: () => setSidePane('unit') },
      { label: '日期计算(D)', checked: sidePane === 'date', onClick: () => setSidePane('date') },
    ]);
  };

  const openEditMenu = (e: React.MouseEvent<HTMLLIElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 1, [
      {
        label: '复制(C)   Ctrl+C',
        onClick: () => {
          navigator.clipboard?.writeText(display).catch(() => {});
          notify('计算器', `已复制数值 ${display}。`, WIN7_ICONS.calc);
        },
      },
      {
        label: '粘贴(P)   Ctrl+V',
        dividerAfter: true,
        onClick: () => notify('计算器', '可使用键盘直接输入数字与运算符。', WIN7_ICONS.calc),
      },
      { label: '清除历史记录', onClick: () => setExpr('') },
    ]);
  };

  const openHelpMenu = (e: React.MouseEvent<HTMLLIElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    openContextMenu(r.left, r.bottom + 1, [
      { label: '查看帮助(V)   F1', dividerAfter: true, onClick: () => openApp('help') },
      { label: '关于计算器(A)', onClick: () => setAboutOpen(true) },
    ]);
  };

  // Compute Unit Conversion output
  const curUnitCat = UNIT_CATEGORIES[unitCat] || UNIT_CATEGORIES.length;
  const fromDef = curUnitCat.units.find(u => u.id === unitFrom) || curUnitCat.units[0];
  const toDef = curUnitCat.units.find(u => u.id === unitTo) || curUnitCat.units[1] || curUnitCat.units[0];
  const convertedUnit = (() => {
    const v = parseFloat(unitVal);
    if (Number.isNaN(v)) return '0';
    return String(Number(toDef.fromBase(fromDef.toBase(v)).toPrecision(8)));
  })();

  // Compute Date Difference
  const dateDiffDays = (() => {
    const d1 = new Date(dateFrom);
    const d2 = new Date(dateTo);
    if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return 0;
    return Math.round(Math.abs(d2.getTime() - d1.getTime()) / (1000 * 3600 * 24));
  })();

  // Programmer 32-bit nibbles display
  const intVal = Math.trunc(parseCur()) >>> 0;
  const binStr = intVal.toString(2).padStart(32, '0');
  const nibblesTop = [binStr.slice(0, 4), binStr.slice(4, 8), binStr.slice(8, 12), binStr.slice(12, 16)];
  const nibblesBot = [binStr.slice(16, 20), binStr.slice(20, 24), binStr.slice(24, 28), binStr.slice(28, 32)];

  const formattedDisplay = formatNumber(display, digitGrouping, mode === 'programmer' ? base : 10);
  const digitDisabled = (d: number) => mode === 'programmer' && d >= base;

  return (
    <div
      className="flex flex-col w-full h-full select-none relative text-[#1e395b]"
      style={{ background: 'linear-gradient(180deg, #eef4fc 0%, #dce6f3 55%, #d6e2f0 100%)' }}
    >
      {/* Classic 20px Windows 7 Menu Bar */}
      <div className="win7 flex-shrink-0">
        <ul role="menubar">
          <li role="menuitem" tabIndex={0} onClick={openViewMenu}>查看(V)</li>
          <li role="menuitem" tabIndex={0} onClick={openEditMenu}>编辑(E)</li>
          <li role="menuitem" tabIndex={0} onClick={openHelpMenu}>帮助(H)</li>
        </ul>
      </div>

      {/* Main Content (Calculator + Optional Right Extension Pane) */}
      <div className="flex flex-1 min-h-0 p-[10px] gap-2.5">
        {/* Core Calculator Column */}
        <div className="flex flex-col flex-1 min-w-0 gap-[8px]">
          {/* Authentic Win7 LCD Screen */}
          <div className="win7-calc-lcd h-[54px] px-2.5 py-1 flex flex-col justify-between items-end overflow-hidden flex-shrink-0">
            <div className="w-full flex items-center justify-between text-[11px] text-[#4b627b] h-[15px]">
              <span className="font-bold text-[#1e395b]">{memory !== 0 ? 'M' : ''}</span>
              <span className="truncate font-mono">{expr}</span>
            </div>
            <div
              className="leading-none text-[#000000] tracking-tight truncate max-w-full"
              style={{
                fontFamily: 'Consolas, "Courier New", monospace',
                fontSize: formattedDisplay.length > 13 ? '16px' : '23px',
                fontWeight: 500,
              }}
            >
              {formattedDisplay}
            </div>
          </div>

          {/* Programmer Binary Bit Box */}
          {mode === 'programmer' && (
            <div className="bg-[#edf3fa] border border-[#9cb0c7] rounded-[2px] px-2 py-1 text-[10.5px] font-mono text-[#1e395b] leading-tight">
              <div className="grid grid-cols-4 gap-1 text-center">
                {nibblesTop.map((n, i) => (
                  <span key={`t${i}`} className="tracking-wider">{n}</span>
                ))}
              </div>
              <div className="flex justify-between text-[9px] text-[#607894] px-0.5 mb-0.5">
                <span>31</span>
                <span>16</span>
              </div>
              <div className="grid grid-cols-4 gap-1 text-center">
                {nibblesBot.map((n, i) => (
                  <span key={`b${i}`} className="tracking-wider">{n}</span>
                ))}
              </div>
              <div className="flex justify-between text-[9px] text-[#607894] px-0.5">
                <span>15</span>
                <span>0</span>
              </div>
            </div>
          )}

          {/* Mode Body: Keypad Grids */}
          <div className="flex flex-1 gap-[7px] min-h-0">
            {/* Scientific Left Panel */}
            {mode === 'scientific' && (
              <div className="w-[196px] flex flex-col gap-[6px] flex-shrink-0">
                <div className="h-[28px] px-1.5 rounded-[2px] border border-[#9eb0c4] bg-[#e6eef8] flex items-center justify-between text-[11px]">
                  {(
                    [
                      ['deg', '度'],
                      ['rad', '弧度'],
                      ['grad', '百分度'],
                    ] as const
                  ).map(([id, lbl]) => (
                    <label key={id} className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="radio"
                        name="calc-angle"
                        checked={angleUnit === id}
                        onChange={() => setAngleUnit(id)}
                      />
                      <span>{lbl}</span>
                    </label>
                  ))}
                </div>
                <div className="grid grid-cols-5 gap-[5px] flex-1">
                  <button type="button" className="win7-calc-btn is-op" disabled>Hyp</button>
                  <button
                    type="button"
                    className={`win7-calc-btn is-op ${invMode ? '!border-[#c28e2c] !bg-[#ffe8a3]' : ''}`}
                    onClick={() => setInvMode(v => !v)}
                  >
                    Inv
                  </button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('ln')}>
                    {invMode ? 'eˣ' : 'ln'}
                  </button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => inputDigit('(')}>(</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => inputDigit(')')}>)</button>

                  <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('int')}>Int</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('sin')}>
                    {invMode ? 'sin⁻¹' : 'sin'}
                  </button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('sq')}>x²</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('fact')}>n!</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => pressOp('mod')}>Mod</button>

                  <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('pi')}>π</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('cos')}>
                    {invMode ? 'cos⁻¹' : 'cos'}
                  </button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => pressOp('pow')}>xʸ</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => pressOp('yroot')}>ʸ√x</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('log')}>log</button>

                  <button type="button" className="win7-calc-btn is-op" onClick={() => setNumericResult(Math.E)}>e</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('tan')}>
                    {invMode ? 'tan⁻¹' : 'tan'}
                  </button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('cube')}>x³</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('cbrt')}>³√x</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('10x')}>10ˣ</button>
                </div>
              </div>
            )}

            {/* Programmer Left Panel */}
            {mode === 'programmer' && (
              <div className="w-[196px] flex gap-[6px] flex-shrink-0">
                <div className="w-[74px] flex flex-col gap-[6px]">
                  <div className="flex-1 p-1.5 rounded-[2px] border border-[#9eb0c4] bg-[#e6eef8] flex flex-col justify-between text-[11px]">
                    {(
                      [
                        [16, '十六进制'],
                        [10, '十进制'],
                        [8, '八进制'],
                        [2, '二进制'],
                      ] as const
                    ).map(([b, lbl]) => (
                      <label key={b} className="flex items-center gap-1 cursor-pointer">
                        <input type="radio" name="calc-base" checked={base === b} onChange={() => switchBase(b)} />
                        <span>{lbl}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex-1 p-1.5 rounded-[2px] border border-[#9eb0c4] bg-[#e6eef8] flex flex-col justify-between text-[11px]">
                    {(
                      [
                        [64, '四字'],
                        [32, '双字'],
                        [16, '字'],
                        [8, '字节'],
                      ] as const
                    ).map(([w, lbl]) => (
                      <label key={w} className="flex items-center gap-1 cursor-pointer">
                        <input type="radio" name="calc-word" checked={wordSize === w} onChange={() => setWordSize(w)} />
                        <span>{lbl}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="flex-1 grid grid-cols-2 gap-[5px]">
                  <button type="button" className="win7-calc-btn is-op" onClick={() => pressOp('mod')}>Mod</button>
                  <button type="button" className="win7-calc-btn is-num !text-[13px]" disabled={base !== 16} onClick={() => inputDigit('A')}>A</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => pressOp('AND')}>And</button>
                  <button type="button" className="win7-calc-btn is-num !text-[13px]" disabled={base !== 16} onClick={() => inputDigit('B')}>B</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => pressOp('OR')}>Or</button>
                  <button type="button" className="win7-calc-btn is-num !text-[13px]" disabled={base !== 16} onClick={() => inputDigit('C')}>C</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => pressOp('XOR')}>Xor</button>
                  <button type="button" className="win7-calc-btn is-num !text-[13px]" disabled={base !== 16} onClick={() => inputDigit('D')}>D</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => pressOp('Lsh')}>Lsh</button>
                  <button type="button" className="win7-calc-btn is-num !text-[13px]" disabled={base !== 16} onClick={() => inputDigit('E')}>E</button>
                  <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('NOT')}>Not</button>
                  <button type="button" className="win7-calc-btn is-num !text-[13px]" disabled={base !== 16} onClick={() => inputDigit('F')}>F</button>
                </div>
              </div>
            )}

            {/* Authentic Standard 5×6 Button Grid matching calc_win7.png pixel-for-pixel */}
            <div className="grid grid-cols-5 grid-rows-6 gap-[5px] flex-1">
              <button type="button" className="win7-calc-btn is-mem" onClick={() => setMemory(0)}>MC</button>
              <button type="button" className="win7-calc-btn is-mem" onClick={() => setNumericResult(memory)}>MR</button>
              <button type="button" className="win7-calc-btn is-mem" onClick={() => setMemory(parseCur())}>MS</button>
              <button type="button" className="win7-calc-btn is-mem" onClick={() => setMemory(m => m + parseCur())}>M+</button>
              <button type="button" className="win7-calc-btn is-mem" onClick={() => setMemory(m => m - parseCur())}>M-</button>

              <button type="button" className="win7-calc-btn is-op !text-[14px]" onClick={() => setDisplay(d => (d.length > 1 ? d.slice(0, -1) : '0'))}>←</button>
              <button type="button" className="win7-calc-btn is-op" onClick={() => setDisplay('0')}>CE</button>
              <button type="button" className="win7-calc-btn is-op" onClick={clearAll}>C</button>
              <button type="button" className="win7-calc-btn is-op" onClick={() => applyUnary('neg')}>±</button>
              <button type="button" className="win7-calc-btn is-op" disabled={mode === 'programmer'} onClick={() => applyUnary('sqrt')}>√</button>

              <button type="button" className="win7-calc-btn is-num" disabled={digitDisabled(7)} onClick={() => inputDigit('7')}>7</button>
              <button type="button" className="win7-calc-btn is-num" disabled={digitDisabled(8)} onClick={() => inputDigit('8')}>8</button>
              <button type="button" className="win7-calc-btn is-num" disabled={digitDisabled(9)} onClick={() => inputDigit('9')}>9</button>
              <button type="button" className="win7-calc-btn is-op" onClick={() => pressOp('/')}>/</button>
              <button type="button" className="win7-calc-btn is-op" disabled={mode === 'programmer'} onClick={() => applyUnary('pct')}>%</button>

              <button type="button" className="win7-calc-btn is-num" disabled={digitDisabled(4)} onClick={() => inputDigit('4')}>4</button>
              <button type="button" className="win7-calc-btn is-num" disabled={digitDisabled(5)} onClick={() => inputDigit('5')}>5</button>
              <button type="button" className="win7-calc-btn is-num" disabled={digitDisabled(6)} onClick={() => inputDigit('6')}>6</button>
              <button type="button" className="win7-calc-btn is-op" onClick={() => pressOp('*')}>*</button>
              <button type="button" className="win7-calc-btn is-op !text-[11px]" disabled={mode === 'programmer'} onClick={() => applyUnary('inv')}>1/x</button>

              <button type="button" className="win7-calc-btn is-num" disabled={digitDisabled(1)} onClick={() => inputDigit('1')}>1</button>
              <button type="button" className="win7-calc-btn is-num" disabled={digitDisabled(2)} onClick={() => inputDigit('2')}>2</button>
              <button type="button" className="win7-calc-btn is-num" disabled={digitDisabled(3)} onClick={() => inputDigit('3')}>3</button>
              <button type="button" className="win7-calc-btn is-op" onClick={() => pressOp('-')}>-</button>
              <button
                type="button"
                className="win7-calc-btn is-op row-span-2 !text-[18px] !font-semibold"
                onClick={pressEquals}
              >
                =
              </button>

              <button type="button" className="win7-calc-btn is-num col-span-2" onClick={() => inputDigit('0')}>0</button>
              <button type="button" className="win7-calc-btn is-num" disabled={mode === 'programmer'} onClick={() => inputDigit('.')}>.</button>
              <button type="button" className="win7-calc-btn is-op" onClick={() => pressOp('+')}>+</button>
            </div>
          </div>
        </div>

        {/* Authentic Windows 7 Right-Hand Extension Panel (Unit Conversion / Date Calculation) */}
        {sidePane !== 'none' && (
          <div className="w-[202px] flex-shrink-0 border-l border-[#aec0d4] pl-2.5 flex flex-col gap-2 text-[12px]">
            {sidePane === 'unit' ? (
              <>
                <div className="font-semibold text-[#1e395b]">选择要转换的单位类型</div>
                <select
                  className="bg-white border border-[#8e9eb2] px-1.5 py-1 text-[12px]"
                  value={unitCat}
                  onChange={e => {
                    const next = e.target.value;
                    setUnitCat(next);
                    const units = UNIT_CATEGORIES[next].units;
                    setUnitFrom(units[0].id);
                    setUnitTo(units[1]?.id || units[0].id);
                  }}
                >
                  {Object.entries(UNIT_CATEGORIES).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>

                <label className="text-[11px] text-[#4a627d] mt-1">从</label>
                <input
                  type="number"
                  className="bg-white border border-[#8e9eb2] px-2 py-1 text-[12px]"
                  value={unitVal}
                  onChange={e => setUnitVal(e.target.value)}
                />
                <select
                  className="bg-white border border-[#8e9eb2] px-1.5 py-1 text-[12px]"
                  value={unitFrom}
                  onChange={e => setUnitFrom(e.target.value)}
                >
                  {curUnitCat.units.map(u => (
                    <option key={u.id} value={u.id}>{u.label}</option>
                  ))}
                </select>

                <label className="text-[11px] text-[#4a627d] mt-1">到</label>
                <input
                  type="text"
                  readOnly
                  className="bg-[#f4f8fd] border border-[#8e9eb2] px-2 py-1 text-[12px] font-semibold text-[#111]"
                  value={convertedUnit}
                />
                <select
                  className="bg-white border border-[#8e9eb2] px-1.5 py-1 text-[12px]"
                  value={unitTo}
                  onChange={e => setUnitTo(e.target.value)}
                >
                  {curUnitCat.units.map(u => (
                    <option key={u.id} value={u.id}>{u.label}</option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <div className="font-semibold text-[#1e395b]">计算两个日期之间的差</div>
                <label className="text-[11px] text-[#4a627d] mt-1">从</label>
                <input
                  type="date"
                  className="bg-white border border-[#8e9eb2] px-1.5 py-1 text-[12px]"
                  value={dateFrom}
                  onChange={e => setDateFrom(e.target.value)}
                />
                <label className="text-[11px] text-[#4a627d] mt-1">到</label>
                <input
                  type="date"
                  className="bg-white border border-[#8e9eb2] px-1.5 py-1 text-[12px]"
                  value={dateTo}
                  onChange={e => setDateTo(e.target.value)}
                />
                <label className="text-[11px] text-[#4a627d] mt-1">差</label>
                <div className="bg-white border border-[#8e9eb2] p-2 rounded-[2px] text-[#111] font-semibold">
                  {dateDiffDays} 天
                  {dateDiffDays >= 7 && (
                    <div className="text-[11px] font-normal text-[#556b84] mt-0.5">
                      {Math.floor(dateDiffDays / 7)} 周 {dateDiffDays % 7} 天
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* About Calculator Dialog */}
      {aboutOpen && (
        <div className="absolute inset-0 bg-black/25 flex items-center justify-center z-40" onClick={() => setAboutOpen(false)}>
          <div className="w-[238px] bg-white border border-[#5a7ea4] shadow-xl rounded-[3px] overflow-hidden text-[11.5px]" onClick={e => e.stopPropagation()}>
            <div className="px-2.5 py-1 bg-gradient-to-b from-[#edf4fc] to-[#d6e4f5] border-b border-[#b0c4db] font-semibold text-[#1e395b]">
              关于“计算器”
            </div>
            <div className="p-3 flex items-start gap-2.5">
              <img src={WIN7_ICONS.calc} alt="" className="w-10 h-10 object-contain flex-shrink-0" />
              <div className="text-[#222] leading-snug">
                <div className="font-semibold text-[#003399]">Windows 7 计算器</div>
                <div>版本 6.1 (内部版本 7601: SP1)</div>
                <div className="text-[#666] mt-1 text-[10.5px]">© 2009 Microsoft Corporation</div>
              </div>
            </div>
            <div className="px-2.5 py-1.5 bg-[#f0f0f0] border-t border-[#dfdfdf] flex justify-end win7">
              <button type="button" className="default" onClick={() => setAboutOpen(false)}>确定</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
