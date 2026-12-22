import React, { useEffect, useState } from 'react';
import { useOS } from './OSContext';

const CLOCK_FACES = [
  { id: 'trad', name: '经典传统' },
  { id: 'modern', name: '现代银色' },
  { id: 'system', name: 'Windows 系统' },
  { id: 'cronometer', name: '精密计时' },
  { id: 'square', name: '方格雅致' },
  { id: 'flower', name: '花卉装饰' },
] as const;

const CITIES = [
  { name: '北京', temp: 3, desc: '晴间多云', bg: '/win7/gadgets/weather/docked_blue_partly-cloudy.png' },
  { name: '上海', temp: 9, desc: '晴朗', bg: '/win7/gadgets/weather/docked_blue_sun.png' },
  { name: '广州', temp: 18, desc: '多云', bg: '/win7/gadgets/weather/docked_gray_cloudy.png' },
];

const STICKY_MAP: Record<'yellow' | 'blue' | 'pink' | 'green', string> = {
  yellow: '/win7/gadgets/notes/sticky_yellow_docked.png',
  blue: '/win7/gadgets/notes/sticky_blue_docked.png',
  green: '/win7/gadgets/notes/sticky_green_docked.png',
  pink: '/win7/gadgets/notes/sticky_pink_docked.png',
};

const STICKY_ORDER: ('yellow' | 'blue' | 'green' | 'pink')[] = ['yellow', 'blue', 'green', 'pink'];

export const Win7Gadgets: React.FC = () => {
  const { settings, updateSettings, openApp, openContextMenu } = useOS();
  const [now, setNow] = useState(() => {
    const d = new Date();
    d.setFullYear(2016);
    return d;
  });
  const [clockIdx, setClockIdx] = useState(0);
  const [cityIdx, setCityIdx] = useState(0);
  const [cpu, setCpu] = useState(14);
  const [ram, setRam] = useState(38);

  useEffect(() => {
    const t = window.setInterval(() => {
      const d = new Date();
      d.setFullYear(2016);
      setNow(d);
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => {
      setCpu(prev => Math.max(4, Math.min(82, prev + Math.round((Math.random() - 0.48) * 14))));
      setRam(prev => Math.max(28, Math.min(68, prev + Math.round((Math.random() - 0.5) * 4))));
    }, 2200);
    return () => window.clearInterval(t);
  }, []);

  if (!settings.showGadgets) return null;

  const active = settings.activeGadgets || [];
  const hasGadget = (id: string) => active.includes(id);

  const hideGadget = (id: string) => {
    updateSettings({
      activeGadgets: active.filter(g => g !== id),
    });
  };

  const handleGadgetCtx = (e: React.MouseEvent, id: string, label: string) => {
    e.preventDefault();
    e.stopPropagation();
    openContextMenu(e.clientX, e.clientY, [
      { label: '添加小工具(A)...', onClick: () => openApp('gadgets') },
      { label: `关闭 ${label}`, dividerAfter: true, onClick: () => hideGadget(id) },
      { label: '隐藏所有桌面小工具', onClick: () => updateSettings({ showGadgets: false }) },
    ]);
  };

  const sec = now.getSeconds();
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;

  const face = CLOCK_FACES[clockIdx];
  const city = CITIES[cityIdx];
  const stickyImg = STICKY_MAP[settings.stickyNoteColor] || STICKY_MAP.yellow;

  const cycleStickyColor = () => {
    const cur = STICKY_ORDER.indexOf(settings.stickyNoteColor);
    const next = STICKY_ORDER[(cur + 1) % STICKY_ORDER.length];
    updateSettings({ stickyNoteColor: next });
  };

  // Official Microsoft CPU.gadget cpu.js rotation formula: (percent * 2.5) - 125
  const cpuAngle = cpu * 2.5 - 125;
  const ramAngle = ram * 2.5 - 125;

  return (
    <div
      className="win7-gadget-strip fixed top-[14px] right-[26px] z-[60] flex flex-col items-center gap-[12px] pointer-events-none"
      style={{ fontFamily: 'var(--w7-font-zh)' }}
    >
      {/* 1. REAL Microsoft Windows 7 Clock.gadget (130x130 official PNG layers) */}
      {hasGadget('clock') && (
        <div
          className="win7-gadget-host pointer-events-auto relative w-[130px] h-[130px]"
          onContextMenu={e => handleGadgetCtx(e, 'clock', '时钟')}
          title={`时钟 (${face.name}) · 点击切换表盘`}
        >
          <div className="win7-gadget-controls">
            <button type="button" className="win7-gadget-ctrl-btn" title="关闭" onClick={() => hideGadget('clock')}>×</button>
            <button type="button" className="win7-gadget-ctrl-btn" title="切换表盘" onClick={() => setClockIdx(i => (i + 1) % CLOCK_FACES.length)}>⚙</button>
          </div>
          <div
            className="relative w-[130px] h-[130px] cursor-pointer"
            onClick={() => setClockIdx(i => (i + 1) % CLOCK_FACES.length)}
          >
            <img
              src={`/win7/gadgets/clock/${face.id}.png`}
              alt="Clock"
              className="absolute inset-0 w-[130px] h-[130px] pointer-events-none"
              draggable={false}
            />
            <img
              src={`/win7/gadgets/clock/${face.id}_h.png`}
              alt=""
              className="absolute pointer-events-none"
              style={{
                left: '58.5px',
                top: '0.5px',
                width: '13px',
                height: '129px',
                transformOrigin: '50% 50%',
                transform: `rotate(${hr * 30}deg)`,
              }}
              draggable={false}
            />
            <img
              src={`/win7/gadgets/clock/${face.id}_m.png`}
              alt=""
              className="absolute pointer-events-none"
              style={{
                left: '58.5px',
                top: '0.5px',
                width: '13px',
                height: '129px',
                transformOrigin: '50% 50%',
                transform: `rotate(${min * 6}deg)`,
              }}
              draggable={false}
            />
            <img
              src={`/win7/gadgets/clock/${face.id}_s.png`}
              alt=""
              className="absolute pointer-events-none"
              style={{
                left: '58.5px',
                top: '0.5px',
                width: '13px',
                height: '129px',
                transformOrigin: '50% 50%',
                transform: `rotate(${sec * 6}deg)`,
              }}
              draggable={false}
            />
            <img
              src={`/win7/gadgets/clock/${face.id}_dot.png`}
              alt=""
              className="absolute pointer-events-none"
              style={{ left: '58.5px', top: '0.5px', width: '13px', height: '129px' }}
              draggable={false}
            />
          </div>
        </div>
      )}

      {/* 2. REAL Microsoft Windows 7 Weather.gadget (130x67 official glossy sky PNG) */}
      {hasGadget('weather') && (
        <div
          className="win7-gadget-host pointer-events-auto relative w-[130px] h-[67px]"
          onContextMenu={e => handleGadgetCtx(e, 'weather', '天气')}
        >
          <div className="win7-gadget-controls">
            <button type="button" className="win7-gadget-ctrl-btn" title="关闭" onClick={() => hideGadget('weather')}>×</button>
            <button type="button" className="win7-gadget-ctrl-btn" title="切换城市" onClick={() => setCityIdx(i => (i + 1) % CITIES.length)}>⚙</button>
          </div>
          <div
            className="relative w-[130px] h-[67px] cursor-pointer"
            onClick={() => setCityIdx(i => (i + 1) % CITIES.length)}
            title="点击切换城市"
          >
            <img
              src={city.bg}
              alt={city.desc}
              className="absolute inset-0 w-[130px] h-[67px] pointer-events-none"
              draggable={false}
            />
            <div
              className="absolute left-[10px] top-[6px] text-[24px] font-light leading-none tracking-tight"
              style={{
                color: '#ffffff',
                textShadow: '0 1px 3px rgba(0,0,0,0.65)',
              }}
            >
              {city.temp}°
            </div>
            <div
              className="absolute right-[10px] top-[34px] text-[12px] font-medium text-right"
              style={{
                color: '#ffffff',
                textShadow: '0 1px 2px rgba(0,0,0,0.8)',
              }}
            >
              {city.name}
            </div>
            <div
              className="absolute right-[10px] top-[49px] text-[10px] text-right"
              style={{
                color: 'rgba(255,255,255,0.92)',
                textShadow: '0 1px 2px rgba(0,0,0,0.85)',
              }}
            >
              {city.desc}
            </div>
          </div>
        </div>
      )}

      {/* 3. REAL Microsoft Windows 7 Calendar.gadget (130x141 orange spiral page PNG) */}
      {hasGadget('calendar') && (
        <div
          className="win7-gadget-host pointer-events-auto relative w-[130px] h-[141px]"
          onContextMenu={e => handleGadgetCtx(e, 'calendar', '日历')}
          onDoubleClick={() => openApp('datetime')}
        >
          <div className="win7-gadget-controls">
            <button type="button" className="win7-gadget-ctrl-btn" title="关闭" onClick={() => hideGadget('calendar')}>×</button>
          </div>
          <div className="relative w-[130px] h-[141px]">
            <img
              src="/win7/gadgets/calendar/calendar_single_orange.png"
              alt="Calendar"
              className="absolute inset-0 w-[130px] h-[141px] pointer-events-none"
              draggable={false}
            />
            <div className="absolute inset-x-0 top-[24px] text-center text-white text-[12px] font-medium drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]">
              {now.getFullYear()}年{now.getMonth() + 1}月
            </div>
            <div className="absolute inset-x-0 top-[46px] text-center text-white text-[50px] font-light leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]">
              {now.getDate()}
            </div>
            <div className="absolute inset-x-0 bottom-[16px] text-center text-white/95 text-[12px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]">
              星期{['日', '一', '二', '三', '四', '五', '六'][now.getDay()]}
            </div>
          </div>
        </div>
      )}

      {/* 4. REAL Microsoft Windows 7 CPU.gadget (130x103 official chrome gauges + needles + glass) */}
      {hasGadget('cpu') && (
        <div
          className="win7-gadget-host pointer-events-auto relative w-[130px] h-[103px]"
          onContextMenu={e => handleGadgetCtx(e, 'cpu', 'CPU 仪表盘')}
          onDoubleClick={() => openApp('taskmgr')}
          title="双击打开任务管理器"
        >
          <div className="win7-gadget-controls">
            <button type="button" className="win7-gadget-ctrl-btn" title="关闭" onClick={() => hideGadget('cpu')}>×</button>
          </div>
          <div className="relative w-[130px] h-[103px] cursor-pointer">
            <img
              src="/win7/gadgets/cpu/back.png"
              alt="CPU Meter"
              className="absolute left-0 top-0 w-[130px] h-[101px] pointer-events-none"
              draggable={false}
            />
            <img
              src="/win7/gadgets/cpu/dial.png"
              alt=""
              className="absolute pointer-events-none transition-transform duration-700 ease-out"
              style={{
                left: '38px',
                top: '22px',
                width: '8px',
                height: '72px',
                transformOrigin: '50% 50%',
                transform: `rotate(${cpuAngle}deg)`,
              }}
              draggable={false}
            />
            <img
              src="/win7/gadgets/cpu/dial_sml.png"
              alt=""
              className="absolute pointer-events-none transition-transform duration-700 ease-out"
              style={{
                left: '92px',
                top: '8px',
                width: '8px',
                height: '50px',
                transformOrigin: '50% 50%',
                transform: `rotate(${ramAngle}deg)`,
              }}
              draggable={false}
            />
            <img
              src="/win7/gadgets/cpu/dialdot.png"
              alt=""
              className="absolute left-0 top-0 w-[130px] h-[101px] pointer-events-none"
              draggable={false}
            />
            <span
              className="absolute text-white font-semibold pointer-events-none"
              style={{ left: '31px', top: '76px', fontSize: '10px', width: '24px', textAlign: 'center', fontFamily: 'Calibri, "Segoe UI", sans-serif' }}
            >
              {String(cpu).padStart(2, '0')}%
            </span>
            <span
              className="absolute text-white font-semibold pointer-events-none"
              style={{ left: '85px', top: '43px', fontSize: '10px', width: '24px', textAlign: 'center', fontFamily: 'Calibri, "Segoe UI", sans-serif' }}
            >
              {String(ram).padStart(2, '0')}%
            </span>
            <img
              src="/win7/gadgets/cpu/glass.png"
              alt=""
              className="absolute left-0 top-0 w-[130px] h-[103px] pointer-events-none"
              draggable={false}
            />
          </div>
        </div>
      )}

      {/* 5. REAL Microsoft Notes.gadget (130x121 official layered paper sticky note PNG) */}
      {hasGadget('sticky') && (
        <div
          className="win7-gadget-host pointer-events-auto relative w-[130px] h-[121px]"
          onContextMenu={e => handleGadgetCtx(e, 'sticky', '便笺')}
        >
          <div className="win7-gadget-controls">
            <button type="button" className="win7-gadget-ctrl-btn" title="关闭" onClick={() => hideGadget('sticky')}>×</button>
            <button type="button" className="win7-gadget-ctrl-btn" title="更换便笺颜色" onClick={cycleStickyColor}>🎨</button>
          </div>
          <div className="relative w-[130px] h-[121px]">
            <img
              src={stickyImg}
              alt="Sticky Note"
              className="absolute inset-0 w-[130px] h-[121px] pointer-events-none"
              draggable={false}
            />
            <textarea
              value={settings.stickyNoteText}
              onChange={e => updateSettings({ stickyNoteText: e.target.value })}
              spellCheck={false}
              className="absolute resize-none outline-none text-[#2b2615] text-[11px] leading-[1.45]"
              style={{
                left: '10px',
                top: '14px',
                width: '108px',
                height: '94px',
                background: 'transparent',
                border: 'none',
                boxShadow: 'none',
                fontFamily: 'var(--w7-font-zh)',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
