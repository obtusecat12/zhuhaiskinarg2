import {AeroPreview} from "./AeroPreview";
import React, { useState, useEffect, useRef } from 'react';
import { APP_CONFIGS, useOS } from './OSContext';
import { WIN7_ICONS } from './assets';
import { AppId, WinWindow } from './types';
import { Win7StartMenu } from './Win7StartMenu';
import { win7Sound } from './sounds';

const WIFI_LIST = [
  { id: 'dlink', name: 'dlink', signalIcon: WIN7_ICONS.wifi5, secured: true },
  { id: 'TP-LINK_5F41', name: 'TP-LINK_5F41', signalIcon: WIN7_ICONS.wifi5, secured: true },
  { id: 'dlink_WPA', name: 'dlink_WPA', signalIcon: WIN7_ICONS.wifi3, secured: true },
  { id: 'ChinaNet-8A2C', name: 'ChinaNet-8A2C', signalIcon: WIN7_ICONS.wifi2, secured: true },
  { id: 'FAST_539A', name: 'FAST_539A', signalIcon: WIN7_ICONS.wifi2, secured: true },
];

type PopupType = null | 'start' | 'hidden' | 'action' | 'ime' | 'network' | 'battery' | 'volume' | 'clock';

/** Authentic Windows 7 Clock Flyout analog clock using real extracted clock_flyout_face.png */
const Win7FlyoutClock: React.FC<{ date: Date }> = ({ date }) => {
  const sec = date.getSeconds();
  const min = date.getMinutes() + sec / 60;
  const hr = (date.getHours() % 12) + min / 60;

  return (
    <div className="relative w-[129px] h-[129px] select-none flex-shrink-0">
      <img
        src={WIN7_ICONS.clockFlyoutFace}
        alt=""
        className="w-full h-full object-contain pointer-events-none"
        draggable={false}
      />
      <svg
        width="129"
        height="129"
        viewBox="0 0 129 129"
        className="absolute inset-0 pointer-events-none"
      >
        {/* Hour hand */}
        <line
          x1="64.5"
          y1="64.5"
          x2={64.5 + 31 * Math.sin((hr * 30 * Math.PI) / 180)}
          y2={64.5 - 31 * Math.cos((hr * 30 * Math.PI) / 180)}
          stroke="#2d3f4f"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Minute hand */}
        <line
          x1="64.5"
          y1="64.5"
          x2={64.5 + 44 * Math.sin((min * 6 * Math.PI) / 180)}
          y2={64.5 - 44 * Math.cos((min * 6 * Math.PI) / 180)}
          stroke="#425566"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Second hand */}
        <line
          x1={64.5 - 11 * Math.sin((sec * 6 * Math.PI) / 180)}
          y1={64.5 + 11 * Math.cos((sec * 6 * Math.PI) / 180)}
          x2={64.5 + 48 * Math.sin((sec * 6 * Math.PI) / 180)}
          y2={64.5 - 48 * Math.cos((sec * 6 * Math.PI) / 180)}
          stroke="#5c7184"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <circle cx="64.5" cy="64.5" r="3" fill="#253b4a" />
      </svg>
    </div>
  );
};

/** Crisp monochrome Windows 7 Aero Action Center Flag (16x16 white flag with dark hairline) */
const ActionCenterTrayIcon: React.FC<{ hasAlert: boolean }> = ({ hasAlert }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.75)]">
    <path
      d="M3 2v12h1.2V9.3c1.6-.6 3.1.5 4.8.5 1.3 0 2.5-.4 3.5-1V3.2c-1 .6-2.2 1-3.5 1-1.7 0-3.2-1.1-4.8-.5V2H3z"
      fill="#ffffff"
      stroke="#142334"
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
    {hasAlert && (
      <g>
        <path d="M11.5 7.5L15 14H8l3.5-6.5z" fill="#f7c82d" stroke="#5a3e00" strokeWidth="0.8" />
        <rect x="11.1" y="9.6" width="0.9" height="2.3" fill="#2b1e00" />
        <rect x="11.1" y="12.4" width="0.9" height="0.9" fill="#2b1e00" />
      </g>
    )}
  </svg>
);

export const Win7Superbar: React.FC = () => {
  const {
    windows,
    activeWindowId,
    openApp,
    focusWindow, toggleAlwaysOnTop,
    minimizeWindow,
    closeWindow,
    toggleShowDesktop,
    cascadeWindows,
    stackWindows,
    sideBySideWindows,
    system,
    pinnedApps,
    togglePinApp,
    settings,
    updateSettings,
    openContextMenu,
    notifications,
    clearNotifications,
    isQQLoggedIn,
    isQQChatOpen,
    unreadMailCount,
    setAeroPeek,
    notify,
  } = useOS();

  const [time, setTime] = useState(() => {
    const d = new Date();
    d.setFullYear(2016);
    return d;
  });
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return { year: 2016, month: d.getMonth() };
  });
  const [popup, setPopup] = useState<PopupType>(null);
  const [hoverPreview, setHoverPreview] = useState<{ appKey: string; left: number; wins: WinWindow[] } | null>(null);
  const previewCloseTimer = useRef<number | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      now.setFullYear(2016);
      setTime(now);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (barRef.current && barRef.current.contains(e.target as Node)) return;
      setPopup(null);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const togglePopup = (next: PopupType) => {
    setHoverPreview(null);
    setPopup(cur => (cur === next ? null : next));
  };

  const openAppIds = Array.from(new Set(windows.map(w => w.appId)));
  const taskbarSlots: (AppId | 'qq')[] = [
    ...pinnedApps.filter(id=>!system.maintenance.removed.includes(id)),
    ...openAppIds.filter(id => !pinnedApps.includes(id)),
  ];

  const handleSlotClick = (slot: AppId | 'qq') => {
    setPopup(null);
    if (slot === 'qq') {
      if (isQQLoggedIn && (window as any).toggleQQMainPanel) {
        window.dispatchEvent(new Event("qq:task"));
      } else if ((window as any).openQQApplet) {
        (window as any).openQQApplet();
      }
      return;
    }
    const matching = windows.filter(w => w.appId === slot);
    if (matching.length === 0) {
      if (slot === 'explorer') {
        openApp('explorer', { folderId: 'root_computer', title: '计算机' });
      } else {
        openApp(slot);
      }
      return;
    }
    const topWin = matching.reduce((a,b)=>a.zIndex>b.zIndex?a:b);
    if (activeWindowId === topWin.id && !topWin.isMinimized) {
      minimizeWindow(topWin.id);
    } else {
      focusWindow(topWin.id);
    }
  };

  const handleSlotContextMenu = (e: React.MouseEvent, slot: AppId | 'qq') => {
    e.preventDefault();
    e.stopPropagation();
    const isPinned = pinnedApps.includes(slot);
    if (slot === 'qq') {
      openContextMenu(e.clientX, e.clientY, [
        {
          label: '腾讯 QQ 2016',
          icon: WIN7_ICONS.qq,
          bold: true,
          onClick: () => {
            if ((window as any).openQQApplet) (window as any).openQQApplet();
          },
        },
        {
          label: isPinned ? '将此程序从任务栏解锁' : '将此程序锁定到任务栏',
          onClick: () => togglePinApp('qq'),
        },
      ]);
      return;
    }
    const matching = windows.filter(w => w.appId === slot);
    const recent = matching.sort((a,b)=>b.zIndex-a.zIndex)[0];
    const cfg = APP_CONFIGS[slot];
    openContextMenu(e.clientX, e.clientY, [
      {
        label: cfg.title,
        icon: cfg.icon,
        bold: true,
        onClick: () => openApp(slot),
      },
      {
        label: isPinned ? '将此程序从任务栏解锁' : '将此程序锁定到任务栏',
        dividerAfter: matching.length > 0,
        onClick: () => togglePinApp(slot),
      },
      ...(matching.length > 0
        ? [
            {
              label: "总在最前(A)", checked: !!recent.alwaysOnTop, disabled: recent.appId === "osk",
              onClick: () => toggleAlwaysOnTop(recent.id),
            },
            {
              label: matching.length > 1 ? `关闭所有窗口 (${matching.length})` : '关闭窗口',
              onClick: () => matching.forEach(w => closeWindow(w.id)),
            },
          ]
        : []),
    ]);
  };

  const handleTaskbarContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openContextMenu(e.clientX, e.clientY, [
      {
        label: '工具栏(T)',
        dividerAfter: true,
        submenu: [
          { label: '地址(A)', onClick: () => notify('任务栏', '已切换地址工具栏显示状态。') },
          { label: '链接(L)', onClick: () => notify('任务栏', '已切换链接工具栏显示状态。') },
          { label: '桌面(D)', checked: true, onClick: () => {} },
        ],
      },
      { label: '层叠窗口(D)', onClick: cascadeWindows },
      { label: '堆叠显示窗口(E)', onClick: stackWindows },
      { label: '并排显示窗口(I)', onClick: sideBySideWindows },
      { label: '显示桌面(S)', dividerAfter: true, onClick: toggleShowDesktop },
      {
        label: '启动任务管理器(K)',
        dividerAfter: true,
        onClick: () => openApp('taskmgr'),
      },
      {
        label: '锁定任务栏(L)',
        checked: settings.taskbarLocked,
        onClick: () => updateSettings({ taskbarLocked: !settings.taskbarLocked }),
      },
      {
        label: '属性(R)',
        onClick: () => openApp('taskbarprops'),
      },
    ]);
  };

  const getVolIcon = () => {
    if (settings.muted || settings.volume === 0) return WIN7_ICONS.trayVol0;
    if (settings.volume < 30) return WIN7_ICONS.trayVol1;
    if (settings.volume < 60) return WIN7_ICONS.trayVol2;
    if (settings.volume < 88) return WIN7_ICONS.trayVol3;
    return WIN7_ICONS.trayVol4;
  };

  const formatTime24 = (d: Date) =>
    `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const formatDateZh = (d: Date) =>
    `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;

  // Build calendar grid
  const firstDay = new Date(calMonth.year, calMonth.month, 1).getDay();
  const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
  const prevMonthDays = new Date(calMonth.year, calMonth.month, 0).getDate();
  const calCells: { day: number; inMonth: boolean; isToday: boolean }[] = [];
  for (let i = firstDay - 1; i >= 0; i--) {
    calCells.push({ day: prevMonthDays - i, inMonth: false, isToday: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calCells.push({
      day: d,
      inMonth: true,
      isToday: calMonth.year === time.getFullYear() && calMonth.month === time.getMonth() && d === time.getDate(),
    });
  }
  while (calCells.length < 42) {
    calCells.push({ day: calCells.length - firstDay - daysInMonth + 1, inMonth: false, isToday: false });
  }

  return (
    <div ref={barRef}>
      <div className="win7-superbar" onContextMenu={handleTaskbarContextMenu}>
        {/* Real Windows 7 Start Orb */}
        <div
          className="win7-start-orb-slot cursor-pointer"
          title="开始"
          onClick={() => togglePopup('start')}
        >
          <div className={`start-btn-orb ${popup === 'start' ? 'active' : ''}`} />
        </div>

        {/* Superbar Pinned + Running App Icons */}
        <div className="flex-1 flex items-center h-full gap-[2px] overflow-hidden pr-2">
          {taskbarSlots.map(slot => {
            const isQQ = slot === 'qq';
            const matching = isQQ ? [] : windows.filter(w => w.appId === slot);
            const isOpen = isQQ ? isQQLoggedIn || isQQChatOpen : matching.length > 0;
            const isActive = isQQ
              ? isQQChatOpen
              : matching.some(w => w.id === activeWindowId && !w.isMinimized);
            const icon = isQQ ? WIN7_ICONS.qq : APP_CONFIGS[slot].icon;
            const label = isQQ ? '腾讯 QQ 2016' : APP_CONFIGS[slot].title;

            return (
              <div
                key={slot} data-slot={slot}
                onMouseMove={e=>e.currentTarget.style.setProperty('--glow-x',e.clientX-e.currentTarget.getBoundingClientRect().left+'px')}
                onAuxClick={e=>{if(e.button===1&&!isQQ)openApp(slot)}}
                onClick={e=>{if(e.shiftKey&&!isQQ)openApp(slot);else handleSlotClick(slot);setHoverPreview(null)}}
                onContextMenu={e => handleSlotContextMenu(e, slot)}
                onMouseEnter={e => {
                  if (previewCloseTimer.current) window.clearTimeout(previewCloseTimer.current);
                  if (!isQQ && matching.length > 0) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setHoverPreview({
                      appKey: slot,
                      left: Math.max(8, Math.min(window.innerWidth - 220 * matching.length, rect.left - 40)),
                      wins: matching,
                    });
                  }
                }}
                onMouseLeave={() => {
                  previewCloseTimer.current = window.setTimeout(() => setHoverPreview(null), 220);
                }}
                title={label}
                className={`win7-tb-item cursor-pointer ${isOpen ? 'is-open' : ''} ${isActive ? 'is-active' : ''}`}
              >
                <img
                  src={icon}
                  alt={label}
                  className={
                    settings.taskbarSmallIcons
                      ? 'w-[20px] h-[20px] object-contain'
                      : 'w-[32px] h-[32px] object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
                  }
                  draggable={false}
                />
                {slot === 'mail' && unreadMailCount > 0 && (
                  <span className="absolute bottom-[3px] right-[11px] bg-[#1c64c4] text-white text-[9px] font-bold rounded-[2px] min-w-[13px] h-[13px] px-0.5 flex items-center justify-center shadow border border-white/80 leading-none">
                    {unreadMailCount}
                  </span>
                )}
                {matching.length > 1 && (
                  <span className="absolute right-[2px] top-[3px] bottom-[3px] w-[3px] rounded-r bg-white/50 border-l border-black/30" />
                )}
              </div>
            );
          })}
        </div>

        {/* System Tray / Notification Area (all icons strictly uniform 16x16 in 22px slots like real Win7) */}
        <div className="flex items-center h-full pl-2 pr-0 gap-[1px] flex-shrink-0">
          {/* Hidden Icons Chevron */}
          <div
            className={`win7-tray-btn w-[20px] cursor-pointer ${popup === 'hidden' ? 'active' : ''}`}
            title="显示隐藏的图标"
            onClick={() => togglePopup('hidden')}
          >
            <svg width="9" height="9" viewBox="0 0 16 16">
              <path d="M8 4L2 11h12z" fill="#ffffff" stroke="#18334f" strokeWidth="1" />
            </svg>
          </div>

          {!system.maintenance.removed.includes("guard")&&<button className="win7-tray-btn w-[22px]" title="360安全卫士" onClick={() => openApp('guard')}
            onContextMenu={e => {
              e.preventDefault();
              e.stopPropagation();
              openContextMenu(e.clientX, e.clientY, [
                { label: '打开360安全卫士', bold: true, onClick: () => openApp('guard') },
                { label: '显示/隐藏加速球', onClick: () => window.dispatchEvent(new Event('guard:toggle')) },
                { label: '一键加速', onClick: () => window.dispatchEvent(new Event('guard:boost')) },
              ]);
            }}>
            <img src="/guard/tray.png" width="16" height="16" alt="" />
          </button>}

          {/* QQ Tray Icon when logged in */}
          {!system.maintenance.removed.includes("qq")&&isQQLoggedIn && (
            <div
              className="win7-tray-btn w-[22px] cursor-pointer"
              title="腾讯QQ 2016 - 在线 (10****36)"
              onClick={() => {
                if ((window as any).toggleQQMainPanel) (window as any).toggleQQMainPanel();
              }}
              onContextMenu={e => {
                e.preventDefault();
                e.stopPropagation();
                openContextMenu(e.clientX, e.clientY, [
                  {
                    label: '打开主面板',
                    bold: true,
                    icon: WIN7_ICONS.qq,
                    onClick: () => (window as any).toggleQQMainPanel?.(),
                  },
                  { label: '我在线上', checked: true, onClick: () => {} },
                  { label: '离开', onClick: () => notify('腾讯 QQ', '状态已切换为：离开') },
                  { label: '忙碌', onClick: () => notify('腾讯 QQ', '状态已切换为：忙碌') },
                  { label: '隐身', dividerAfter: true, onClick: () => notify('腾讯 QQ', '状态已切换为：隐身') },
                  { label: '打开 Windows Live Mail', icon: WIN7_ICONS.mail, onClick: () => openApp('mail') },
                ]);
              }}
            >
              <img src={WIN7_ICONS.qq} alt="QQ" className="w-[16px] h-[16px] object-contain" draggable={false} />
            </div>
          )}

          {/* IME Language Indicator (CH / EN) */}
          <div
            className={`win7-tray-btn px-[6px] cursor-pointer text-white text-[12px] font-normal ${popup === 'ime' ? 'active' : ''}`}
            style={{ textShadow: '0 1px 2px rgba(0,0,0,0.85)' }}
            title="输入法指示器 (中文/英文)"
            onClick={() => togglePopup('ime')}
          >
            {settings.imeMode}
          </div>

          {/* Crisp Windows 7 Action Center Flag */}
          <div
            className={`win7-tray-btn w-[22px] cursor-pointer ${popup === 'action' ? 'active' : ''}`}
            title={`操作中心：${notifications.length} 条消息`}
            onClick={() => togglePopup('action')}
          >
            <ActionCenterTrayIcon hasAlert={notifications.length > 0} />
          </div>

          {/* Real AeroThemePlasma Wi-Fi Signal Bars */}
          <div
            className={`win7-tray-btn w-[22px] cursor-pointer ${popup === 'network' ? 'active' : ''}`}
            title={settings.wifiConnected ? `${settings.activeWifi} - Internet 访问` : '未连接'}
            onClick={() => togglePopup('network')}
          >
            <img
              src={WIN7_ICONS.trayNet}
              alt="网络"
              className={`w-[16px] h-[16px] object-contain ${settings.wifiConnected ? '' : 'opacity-45 grayscale'}`}
              draggable={false}
            />
          </div>

          {/* Real AeroThemePlasma Battery + AC Plug */}
          <div
            className={`win7-tray-btn w-[22px] cursor-pointer ${popup === 'battery' ? 'active' : ''}`}
            title="电源：已接通电源，完全充电 (100%)"
            onClick={() => togglePopup('battery')}
          >
            <img src={WIN7_ICONS.trayBat} alt="电源" className="w-[16px] h-[16px] object-contain" draggable={false} />
          </div>

          {/* Real Crisp White Speaker Volume */}
          <div
            className={`win7-tray-btn w-[22px] cursor-pointer ${popup === 'volume' ? 'active' : ''}`}
            title={`扬声器：${settings.muted ? '已静音' : `${settings.volume}%`}`}
            onClick={() => togglePopup('volume')}
          >
            <img src={getVolIcon()} alt="音量" className="w-[16px] h-[16px] object-contain" draggable={false} />
          </div>

          {/* Date & Time */}
          <div
            className={`win7-tray-btn flex-col min-w-[72px] px-[7px] ml-[2px] mr-[2px] cursor-pointer text-white ${popup === 'clock' ? 'active' : ''}`}
            style={{
              textShadow: '0 1px 2px rgba(0,0,0,0.88)',
              lineHeight: '14px',
            }}
            title={`${time.getFullYear()}年${time.getMonth() + 1}月${time.getDate()}日`}
            onClick={() => togglePopup('clock')}
          >
            <span className="text-[11.5px]">{formatTime24(time)}</span>
            <span className="text-[11px]">{formatDateZh(time)}</span>
          </div>

          {/* Real Windows 7 15x40 Show Desktop Aero Peek Glass Sliver */}
          <div
            className="win7-show-desktop-btn cursor-pointer"
            title="显示桌面 (悬停 Aero Peek)"
            onMouseEnter={() => setAeroPeek(true)}
            onMouseLeave={() => setAeroPeek(false)}
            onClick={() => {
              setAeroPeek(false);
              toggleShowDesktop();
            }}
          />
        </div>
      </div>

      {/* Aero Peek Taskbar Hover Thumbnail Preview */}
      {hoverPreview && !popup && windows.some(w=>w.appId===hoverPreview.appKey) && (
        <div
          className="win7-tb-preview"
          style={{ left: hoverPreview.left }}
          onMouseEnter={() => {
            if (previewCloseTimer.current) window.clearTimeout(previewCloseTimer.current);
          }}
          onMouseLeave={() => setHoverPreview(null)}
        >
          {windows.filter(w=>w.appId===hoverPreview.appKey).map(w => (
            <div
              key={w.id}
              className="win7-tb-preview-card cursor-pointer"
              onClick={() => {
                focusWindow(w.id);
                setHoverPreview(null);
              }}
            >
              <div className="flex items-center justify-between gap-1.5 mb-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <img src={w.icon} alt="" className="w-4 h-4 object-contain flex-shrink-0" />
                  <span className="text-[11.5px] text-white truncate" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.85)' }}>
                    {w.title}
                  </span>
                </div>
                <button
                  type="button"
                  title="关闭"
                  className="w-4 h-4 flex items-center justify-center rounded text-[11px] text-white bg-[#d54f36] border border-[#8b2615] hover:bg-[#f05030]"
                  onClick={e => {
                    e.stopPropagation();
                    closeWindow(w.id);
                    setHoverPreview(null);
                  }}
                >
                  ×
                </button>
              </div>
              <AeroPreview win={w}/>
            </div>
          ))}
        </div>
      )}

      {/* --- START MENU --- */}
      {popup === 'start' && <Win7StartMenu onClose={() => setPopup(null)} />}

      {/* --- HIDDEN ICONS OVERFLOW FLYOUT (matches system_tray.png) --- */}
      {popup === 'hidden' && (
        <div className="win7-tray-flyout right-[185px] w-[162px]">
          <div className="win7-tray-flyout-inner">
            <div className="grid grid-cols-3 gap-1.5 p-2.5">
              {!system.maintenance.removed.includes("qq")&&<div
                className="flex flex-col items-center p-1.5 rounded hover:bg-[#e1f0fc] border border-transparent hover:border-[#b5d4f1] cursor-pointer"
                title="打开腾讯QQ"
                onClick={() => {
                  (window as any).openQQApplet?.();
                  setPopup(null);
                }}
              >
                <img src={WIN7_ICONS.qq} alt="QQ" className="w-5 h-5 object-contain" />
              </div>}
              <div
                className="flex flex-col items-center p-1.5 rounded hover:bg-[#e1f0fc] border border-transparent hover:border-[#b5d4f1] cursor-pointer"
                title="Windows 安全中心"
                onClick={() => {
                  openApp('controlpanel');
                  setPopup(null);
                }}
              >
                <img src={WIN7_ICONS.securityOk} alt="安全" className="w-5 h-5 object-contain" />
              </div>
              <div
                className="flex flex-col items-center p-1.5 rounded hover:bg-[#e1f0fc] border border-transparent hover:border-[#b5d4f1] cursor-pointer"
                title="任务管理器"
                onClick={() => {
                  openApp('taskmgr');
                  setPopup(null);
                }}
              >
                <img src={WIN7_ICONS.performance} alt="性能" className="w-5 h-5 object-contain" />
              </div>
            </div>
            <div className="border-t border-[#d8e4f0] bg-[#f1f5fb] py-2 text-center">
              <span
                className="text-[#0066cc] hover:underline cursor-pointer text-[12px]"
                onClick={() => {
                  openApp('taskbarprops');
                  setPopup(null);
                }}
              >
                自定义...
              </span>
            </div>
          </div>
        </div>
      )}

      {/* --- IME FLYOUT --- */}
      {popup === 'ime' && (
        <div className="win7-tray-flyout right-[158px] w-[198px]">
          <div className="win7-tray-flyout-inner p-1.5 flex flex-col gap-0.5">
            {!system.maintenance.removed.includes('sogou')&&<div
              className={`px-2.5 py-1.5 rounded cursor-pointer flex items-center gap-2 ${
                settings.imeMode === 'CH' ? 'bg-[#dcebfc] border border-[#7da2ce]' : 'hover:bg-[#eef6fe] border border-transparent'
              }`}
              onClick={() => {
                updateSettings({ imeMode: 'CH' });
                window.dispatchEvent(new Event('sogou:show'));
                setPopup(null);
              }}
            >
              <span className="font-bold text-[#1c5998] w-5">CH</span>
              <span>中文(简体) - 搜狗拼音</span>
            </div>}
            <div
              className={`px-2.5 py-1.5 rounded cursor-pointer flex items-center gap-2 ${
                settings.imeMode === 'EN' ? 'bg-[#dcebfc] border border-[#7da2ce]' : 'hover:bg-[#eef6fe] border border-transparent'
              }`}
              onClick={() => {
                updateSettings({ imeMode: 'EN' });
                setPopup(null);
              }}
            >
              <span className="font-bold text-[#1c5998] w-5">EN</span>
              <span>英语(美国) - 美式键盘</span>
            </div>
          </div>
        </div>
      )}

      {/* --- ACTION CENTER FLYOUT --- */}
      {popup === 'action' && (
        <div className="win7-tray-flyout right-[130px] w-[306px]">
          <div className="win7-tray-flyout-inner flex flex-col">
            <div className="px-3 py-2 bg-[#f1f5fb] border-b border-[#d2deec] flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-[#1e395b]">
                <img src={WIN7_ICONS.actionFlag} alt="" className="w-4 h-4" />
                <span>操作中心</span>
              </div>
              {notifications.length > 0 && (
                <span
                  className="text-[11px] text-[#0066cc] hover:underline cursor-pointer"
                  onClick={clearNotifications}
                >
                  全部清除
                </span>
              )}
            </div>
            <div className="max-h-[220px] overflow-y-auto has-scrollbar divide-y divide-gray-100">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-gray-500">没有检测到新的系统问题。</div>
              ) : (
                notifications.map(n => (
                  <div key={n.id} className="p-2.5 hover:bg-[#f2f8ff] flex items-start gap-2.5">
                    <img src={n.icon || WIN7_ICONS.info} alt="" className="w-5 h-5 object-contain mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[11.5px]">{n.title}</span>
                        <span className="text-[10px] text-gray-400">{n.time}</span>
                      </div>
                      <div className="text-[11px] text-gray-600 mt-0.5 leading-snug">{n.message}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-[#d8e4f0] bg-[#f1f5fb] py-2 text-center">
              <span
                className="text-[#0066cc] hover:underline cursor-pointer text-[12px]"
                onClick={() => {
                  openApp('controlpanel');
                  setPopup(null);
                }}
              >
                打开操作中心
              </span>
            </div>
          </div>
        </div>
      )}

      {/* --- NETWORK FLYOUT --- */}
      {popup === 'network' && (
        <div className="win7-tray-flyout right-[105px] w-[294px]">
          <div className="win7-tray-flyout-inner flex flex-col">
            <div className="p-3 bg-white border-b border-gray-200">
              <div className="flex items-center justify-between text-gray-500 text-[11px] mb-1">
                <span>当前连接到:</span>
                <img src={WIN7_ICONS.netConn} alt="" className="w-4 h-4 object-contain" />
              </div>
              <div className="flex items-center justify-between mt-1">
                <div className="flex items-center gap-2.5">
                  <img src={WIN7_ICONS.netHouse} alt="" className="w-8 h-8 object-contain" />
                  <div className="flex flex-col">
                    <span className="font-semibold text-[12.5px]">
                      {settings.wifiConnected ? settings.activeWifi : '未连接'}
                    </span>
                    <span className="text-gray-500 text-[11px]">
                      {settings.wifiConnected ? 'Internet 访问' : '无网络连接'}
                    </span>
                  </div>
                </div>
                {settings.wifiConnected && (
                  <div className="win7">
                    <button
                      type="button"
                      className="!min-w-0 !px-2.5"
                      onClick={() => updateSettings({ wifiConnected: false })}
                    >
                      断开
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="px-3 py-1 bg-[#f0f4f9] border-b border-gray-200 text-[11px] font-semibold text-[#1e395b]">
              无线网络连接
            </div>

            <div className="max-h-[210px] overflow-y-auto has-scrollbar">
              {WIFI_LIST.map(wifi => {
                const isConn = settings.wifiConnected && settings.activeWifi === wifi.id;
                return (
                  <div
                    key={wifi.id}
                    className="px-3 py-2 border-b border-gray-100 hover:bg-[#e5f3ff] flex items-center justify-between cursor-pointer"
                    onClick={() => {
                      updateSettings({ activeWifi: wifi.id, wifiConnected: true });
                      win7Sound.play('ding');
                    }}
                  >
                    <span className={`truncate pr-2 ${isConn ? 'text-[#0066cc] font-semibold' : 'text-[#111]'}`}>
                      {wifi.name}
                    </span>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {isConn && <span className="text-[11px] text-gray-700 font-semibold">已连接</span>}
                      <img src={wifi.signalIcon} alt="" className="w-[18px] h-4 object-contain" />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-[#d8e4f0] bg-[#f1f5fb] py-2.5 text-center">
              <span
                className="text-[#0066cc] hover:underline cursor-pointer"
                onClick={() => {
                  openApp('networkcenter');
                  setPopup(null);
                }}
              >
                打开网络和共享中心
              </span>
            </div>
          </div>
        </div>
      )}

      {/* --- BATTERY / POWER FLYOUT (matches battery.png) --- */}
      {popup === 'battery' && (
        <div className="win7-tray-flyout right-[80px] w-[286px]">
          <div className="win7-tray-flyout-inner">
            <div className="p-3.5">
              <div className="flex items-center gap-3 border-b border-gray-200 pb-3 mb-3">
                <img src={WIN7_ICONS.batPopup} alt="" className="w-9 h-9 object-contain" />
                <div>
                  <div className="font-semibold text-[12.5px]">完全充电 (100%)</div>
                  <div className="text-[11.5px] text-gray-600">已接通电源，未充电</div>
                </div>
              </div>

              <div className="win7 mb-3">
                <div className="mb-2 text-gray-700">选择电源计划:</div>
                <div className="flex flex-col gap-1.5">
                  {[
                    { id: 'balanced', label: '平衡 (推荐)' },
                    { id: 'powersaver', label: '节能' },
                    { id: 'highperf', label: '高性能' },
                  ].map(p => (
                    <div key={p.id}>
                      <input
                        type="radio"
                        id={`tb-plan-${p.id}`}
                        name="tb-power-plan"
                        checked={settings.powerPlan === p.id}
                        onChange={() => updateSettings({ powerPlan: p.id as any })}
                      />
                      <label htmlFor={`tb-plan-${p.id}`}>{p.label}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="win7 pt-2 border-t border-gray-100">
                <div className="flex items-center justify-between mb-1">
                  <span>调整屏幕亮度</span>
                  <span className="text-[11px] text-gray-600">{settings.brightness}%</span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={100}
                  value={settings.brightness}
                  onChange={e => updateSettings({ brightness: Number(e.target.value) })}
                  className="w-full has-box-indicator"
                />
              </div>
            </div>
            <div className="border-t border-[#d8e4f0] bg-[#f1f5fb] py-2.5 text-center">
              <span
                className="text-[#0066cc] hover:underline cursor-pointer"
                onClick={() => {
                  openApp('controlpanel');
                  setPopup(null);
                }}
              >
                更多电源选项
              </span>
            </div>
          </div>
        </div>
      )}

      {/* --- VOLUME FLYOUT (matches mixer.png) --- */}
      {popup === 'volume' && (
        <div className="win7-tray-flyout right-[52px] w-[108px]">
          <div className="win7-tray-flyout-inner flex flex-col items-center">
            <div className="p-2.5 flex flex-col items-center w-full">
              <img src={WIN7_ICONS.sound} alt="" className="w-8 h-8 object-contain mb-1.5" />
              <div className="win7 h-[170px] flex items-center justify-center">
                <div className="is-vertical" style={{ height: '160px' }}>
                  <input
                    className="has-box-indicator"
                    type="range"
                    min={0}
                    max={100}
                    value={settings.muted ? 0 : settings.volume}
                    onChange={e => {
                      const v = Number(e.target.value);
                      updateSettings({ volume: v, muted: v === 0 });
                    }}
                    onMouseUp={() => win7Sound.play('ding')}
                    style={{ width: '150px' }}
                  />
                </div>
              </div>
              <div className="text-[11px] font-semibold text-gray-700 mb-1.5">
                {settings.muted ? '静音' : `${settings.volume}%`}
              </div>
              <img
                src={settings.muted || settings.volume === 0 ? WIN7_ICONS.volMute : WIN7_ICONS.volOn}
                alt="静音切换"
                title="点击静音/取消静音"
                className="w-7 h-7 object-contain cursor-pointer hover:brightness-105"
                onClick={() => updateSettings({ muted: !settings.muted })}
              />
            </div>
            <div className="w-full border-t border-[#d8e4f0] bg-[#f1f5fb] py-2 text-center">
              <span
                className="text-[#0066cc] hover:underline cursor-pointer text-[11.5px]"
                onClick={() => {
                  openApp('soundsettings');
                  setPopup(null);
                }}
              >
                合成器
              </span>
            </div>
          </div>
        </div>
      )}

      {/* --- CLOCK & CALENDAR FLYOUT (calibrated 1:1 to clock.png!) --- */}
      {popup === 'clock' && (
        <div className="win7-tray-flyout right-[10px] w-[354px]">
          <div className="win7-tray-flyout-inner flex flex-col">
            <div className="px-4 pt-3.5 pb-3">
              <div className="text-[#0066cc] text-[13px] text-center mb-3">
                {time.getFullYear()}年{time.getMonth() + 1}月{time.getDate()}日 星期
                {['日', '一', '二', '三', '四', '五', '六'][time.getDay()]}
              </div>
              <div className="flex items-start gap-4">
                {/* Calendar with clean borderless Windows 7 month arrows */}
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2 px-1">
                    <button
                      type="button"
                      className="w-5 h-5 flex items-center justify-center text-[10px] text-[#333] hover:text-[#0066cc] bg-transparent border-none"
                      onClick={() =>
                        setCalMonth(m =>
                          m.month === 0 ? { year: m.year - 1, month: 11 } : { year: m.year, month: m.month - 1 }
                        )
                      }
                    >
                      ◀
                    </button>
                    <span className="text-[12px] text-[#111]">
                      {calMonth.year}年{calMonth.month + 1}月
                    </span>
                    <button
                      type="button"
                      className="w-5 h-5 flex items-center justify-center text-[10px] text-[#333] hover:text-[#0066cc] bg-transparent border-none"
                      onClick={() =>
                        setCalMonth(m =>
                          m.month === 11 ? { year: m.year + 1, month: 0 } : { year: m.year, month: m.month + 1 }
                        )
                      }
                    >
                      ▶
                    </button>
                  </div>
                  <div className="grid grid-cols-7 text-center text-[11px] text-[#333] border-b border-gray-200 pb-1 mb-1">
                    {['日', '一', '二', '三', '四', '五', '六'].map(d => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 text-center text-[11.5px] gap-y-[1px]">
                    {calCells.map((c, idx) => (
                      <div
                        key={idx}
                        className={`py-[1px] rounded-[2px] ${
                          c.isToday
                            ? 'bg-[#e1effd] border border-[#2672ec] font-medium text-[#003366]'
                            : c.inMonth
                            ? 'text-[#111] hover:bg-[#edf5fd]'
                            : 'text-gray-400'
                        }`}
                      >
                        {c.day}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Real Extracted Windows 7 Clock Face */}
                <div className="flex flex-col items-center w-[132px]">
                  <Win7FlyoutClock date={time} />
                  <div className="mt-2 text-[13px] text-[#111]">
                    {String(time.getHours()).padStart(2, '0')}:
                    {String(time.getMinutes()).padStart(2, '0')}:
                    {String(time.getSeconds()).padStart(2, '0')}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-[#d8e4f0] bg-[#f1f5fb] py-2.5 text-center">
              <span
                className="text-[#0066cc] hover:underline cursor-pointer text-[12px]"
                onClick={() => {
                  openApp('datetime');
                  setPopup(null);
                }}
              >
                更改日期和时间设置...
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
