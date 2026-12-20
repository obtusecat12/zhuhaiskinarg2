import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useOS } from '../OSContext';
import { WIN7_ICONS } from '../assets';
import { WinWindow } from '../types';

type TabId = 'apps' | 'procs' | 'services' | 'perf' | 'network' | 'users';
type SortKey = 'name' | 'user' | 'cpu' | 'mem';

const APP_EXE_MAP: Record<string, string> = {
  chrome: 'chrome.exe',
  ie: 'iexplore.exe',
  mail: 'wlmail.exe',
  explorer: 'explorer.exe',
  notepad: 'notepad.exe',
  cmd: 'cmd.exe',
  calc: 'calc.exe',
  paint: 'mspaint.exe',
  wmp: 'wmplayer.exe',
  photoviewer: 'dllhost.exe',
  snipping: 'SnippingTool.exe',
  minesweeper: 'MineSweeper.exe',
  solitaire: 'Solitaire.exe',
  wordpad: 'wordpad.exe',
  soundrecorder: 'SoundRecorder.exe',
  taskmgr: 'taskmgr.exe',
  controlpanel: 'control.exe',
};

const SYSTEM_PROCESSES = [
  { pid: 0, name: 'System Idle Process', user: 'SYSTEM', baseCpu: 82, memKb: 24, desc: '处理器空闲时间百分比', system: true },
  { pid: 4, name: 'System', user: 'SYSTEM', baseCpu: 0, memKb: 312, desc: 'NT Kernel & System', system: true },
  { pid: 296, name: 'smss.exe', user: 'SYSTEM', baseCpu: 0, memKb: 1084, desc: 'Windows 会话管理器', system: true },
  { pid: 412, name: 'csrss.exe', user: 'SYSTEM', baseCpu: 0, memKb: 4280, desc: '客户端服务器运行时进程', system: true },
  { pid: 488, name: 'wininit.exe', user: 'SYSTEM', baseCpu: 0, memKb: 4192, desc: 'Windows 启动应用程序', system: true },
  { pid: 524, name: 'winlogon.exe', user: 'SYSTEM', baseCpu: 0, memKb: 6416, desc: 'Windows 登录应用程序', system: true },
  { pid: 580, name: 'services.exe', user: 'SYSTEM', baseCpu: 0, memKb: 8940, desc: '服务和控制器应用', system: true },
  { pid: 596, name: 'lsass.exe', user: 'SYSTEM', baseCpu: 0, memKb: 11264, desc: '本地安全机构进程', system: true },
  { pid: 604, name: 'lsm.exe', user: 'SYSTEM', baseCpu: 0, memKb: 3684, desc: '本地会话管理器服务', system: true },
  { pid: 744, name: 'svchost.exe', user: 'SYSTEM', baseCpu: 0, memKb: 24860, desc: 'Windows 服务主进程 (DcomLaunch)', system: true },
  { pid: 832, name: 'svchost.exe', user: 'NETWORK SERVICE', baseCpu: 0, memKb: 16420, desc: 'Windows 服务主进程 (NetworkService)', system: true },
  { pid: 948, name: 'svchost.exe', user: 'LOCAL SERVICE', baseCpu: 1, memKb: 38912, desc: 'Windows 服务主进程 (AudioSrv/UxSms)', system: true },
  { pid: 1120, name: 'svchost.exe', user: 'SYSTEM', baseCpu: 0, memKb: 62140, desc: 'Windows 服务主进程 (netsvcs)', system: true },
  { pid: 1288, name: 'spoolsv.exe', user: 'SYSTEM', baseCpu: 0, memKb: 9812, desc: '后台处理程序子系统应用', system: true },
  { pid: 1412, name: 'audiodg.exe', user: 'LOCAL SERVICE', baseCpu: 0, memKb: 15248, desc: 'Windows 音频设备图形隔离', system: true },
  { pid: 1840, name: 'SearchIndexer.exe', user: 'SYSTEM', baseCpu: 0, memKb: 28640, desc: 'Microsoft Windows Search 索引器', system: true },
  { pid: 2104, name: 'dwm.exe', user: 'Administrator', baseCpu: 2, memKb: 36840, desc: '桌面窗口管理器', system: false },
  { pid: 2148, name: 'explorer.exe', user: 'Administrator', baseCpu: 1, memKb: 48216, desc: 'Windows 资源管理器', system: false },
  { pid: 2296, name: 'taskhost.exe', user: 'Administrator', baseCpu: 0, memKb: 7420, desc: 'Windows 任务的主机进程', system: false },
  { pid: 2412, name: 'sidebar.exe', user: 'Administrator', baseCpu: 0, memKb: 19684, desc: 'Windows 桌面小工具', system: false },
  { pid: 2680, name: 'taskmgr.exe', user: 'Administrator', baseCpu: 1, memKb: 9124, desc: 'Windows 任务管理器', system: false },
];

const WIN7_SERVICES = [
  { name: 'AudioSrv', pid: '948', desc: 'Windows Audio', status: '正在运行', group: 'LocalServiceNetworkRestricted' },
  { name: 'BFE', pid: '832', desc: 'Base Filtering Engine', status: '正在运行', group: 'LocalServiceNoNetwork' },
  { name: 'Dhcp', pid: '948', desc: 'DHCP Client', status: '正在运行', group: 'LocalServiceNetworkRestricted' },
  { name: 'Dnscache', pid: '832', desc: 'DNS Client', status: '正在运行', group: 'NetworkService' },
  { name: 'EventLog', pid: '948', desc: 'Windows Event Log', status: '正在运行', group: 'LocalServiceNetworkRestricted' },
  { name: 'LanmanServer', pid: '1120', desc: 'Server', status: '正在运行', group: 'netsvcs' },
  { name: 'MpsSvc', pid: '832', desc: 'Windows Firewall', status: '正在运行', group: 'LocalServiceNoNetwork' },
  { name: 'Spooler', pid: '1288', desc: 'Print Spooler', status: '正在运行', group: '' },
  { name: 'Themes', pid: '1120', desc: 'Themes (Aero 视觉样式)', status: '正在运行', group: 'netsvcs' },
  { name: 'UxSms', pid: '948', desc: 'Desktop Window Manager Session Manager', status: '正在运行', group: 'LocalSystemNetworkRestricted' },
  { name: 'WinDefend', pid: '', desc: 'Windows Defender', status: '已停止', group: 'secsvcs' },
  { name: 'WSearch', pid: '1840', desc: 'Windows Search', status: '正在运行', group: '' },
  { name: 'wuauserv', pid: '1120', desc: 'Windows Update', status: '正在运行', group: 'netsvcs' },
];

export const TaskManagerApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { windows, closeWindow, focusWindow, openApp, isQQLoggedIn, notify, openContextMenu } = useOS();
  const [tab, setTab] = useState<TabId>('perf');
  const [selectedWinId, setSelectedWinId] = useState<string | null>(null);
  const [selectedProcKey, setSelectedProcKey] = useState<string | null>(null);
  const [showAllUsers, setShowAllUsers] = useState(true);
  const [sortBy, setSortBy] = useState<SortKey>('mem');
  const [sortAsc, setSortAsc] = useState(false);
  const [updateMs, setUpdateMs] = useState<number>(1000);
  const [tick, setTick] = useState(0);
  const [uptimeSec, setUptimeSec] = useState(4926); // 0:01:22:06

  // 4-core CPU history + Memory + Network histories
  const [coreHist, setCoreHist] = useState<number[][]>(() =>
    Array.from({ length: 4 }, (_, c) =>
      Array.from({ length: 48 }, () => Math.max(2, Math.min(70, 10 + c * 3 + Math.random() * 14)))
    )
  );
  const [memHist, setMemHist] = useState<number[]>(() =>
    Array.from({ length: 48 }, () => 34 + Math.random() * 2.5)
  );
  const [netHist, setNetHist] = useState<number[]>(() =>
    Array.from({ length: 48 }, () => Math.random() * 6)
  );

  const coreRefs = [
    useRef<HTMLCanvasElement>(null),
    useRef<HTMLCanvasElement>(null),
    useRef<HTMLCanvasElement>(null),
    useRef<HTMLCanvasElement>(null),
  ];
  const memCanvas = useRef<HTMLCanvasElement>(null);
  const netCanvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (updateMs <= 0) return;
    const t = window.setInterval(() => {
      setTick(k => k + 1);
      setUptimeSec(s => s + Math.max(1, Math.round(updateMs / 1000)));
      const loadBase = 6 + windows.length * 3.2;
      setCoreHist(prev =>
        prev.map((arr, idx) => {
          const prevVal = arr[arr.length - 1];
          const target = loadBase + (idx === 0 ? 5 : 0) + (Math.random() - 0.45) * 16;
          const next = Math.min(96, Math.max(2, Math.round(prevVal * 0.45 + target * 0.55)));
          return [...arr.slice(1), next];
        })
      );
      setMemHist(prev => {
        const next = Math.min(88, Math.max(24, Number((32 + windows.length * 2.6 + (Math.random() - 0.5) * 1.4).toFixed(1))));
        return [...prev.slice(1), next];
      });
      setNetHist(prev => {
        const burst = Math.random() < 0.2 ? Math.random() * 18 : Math.random() * 3.5;
        return [...prev.slice(1), Number(burst.toFixed(2))];
      });
    }, updateMs);
    return () => window.clearInterval(t);
  }, [windows.length, updateMs]);

  // Draw scrolling dark-green Win7 Task Manager oscilloscope graphs
  useEffect(() => {
    const drawScope = (canvas: HTMLCanvasElement | null, data: number[], stroke: string, phase: number, maxVal = 100) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      // Scrolling vertical grid lines (authentic Win7 Task Manager look!)
      ctx.strokeStyle = '#006024';
      ctx.lineWidth = 1;
      const step = 12;
      const offset = (phase * 3) % step;
      for (let x = w - offset; x >= 0; x -= step) {
        ctx.beginPath();
        ctx.moveTo(Math.floor(x) + 0.5, 0);
        ctx.lineTo(Math.floor(x) + 0.5, h);
        ctx.stroke();
      }
      for (let y = step; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
        ctx.stroke();
      }

      // Data trace
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      data.forEach((v, i) => {
        const px = (i / (data.length - 1)) * w;
        const py = h - (Math.min(maxVal, v) / maxVal) * (h - 5) - 2.5;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    };

    if (tab === 'perf') {
      coreHist.forEach((hist, idx) => drawScope(coreRefs[idx].current, hist, '#00ff33', tick));
      drawScope(memCanvas.current, memHist, '#00ff33', tick);
    } else if (tab === 'network') {
      drawScope(netCanvas.current, netHist, '#ffff00', tick, 25);
    }
  }, [tab, coreHist, memHist, netHist, tick]);

  const curCpu = Math.round(
    coreHist.reduce((sum, h) => sum + h[h.length - 1], 0) / coreHist.length
  );
  const curMem = Math.round(memHist[memHist.length - 1]);
  const curNet = netHist[netHist.length - 1];

  const processes = useMemo(() => {
    const userProcs = windows
      .filter(w => w.appId !== 'taskmgr')
      .map((w, idx) => ({
        key: `win-${w.id}`,
        pid: 3120 + idx * 144,
        name: APP_EXE_MAP[w.appId] || `${w.appId}.exe`,
        user: 'Administrator',
        cpu: (idx + tick) % 5 === 0 ? 2 : (idx % 2),
        memKb: (w.appId === 'chrome' ? 142800 : w.appId === 'ie' ? 84200 : w.appId === 'mail' ? 68400 : 24600) + ((tick * 37 + idx * 131) % 640),
        desc: w.title,
        system: false,
        winId: w.id,
      }));

    if (isQQLoggedIn) {
      userProcs.push({
        key: 'qq-proc',
        pid: 2940,
        name: 'QQ.exe',
        user: 'Administrator',
        cpu: (tick % 3 === 0 ? 2 : 1),
        memKb: 104280 + ((tick * 19) % 420),
        desc: '腾讯 QQ 2016',
        system: false,
        winId: '',
      });
    }

    const baseList = SYSTEM_PROCESSES.filter(p => showAllUsers || !p.system).map(p => ({
      key: `sys-${p.pid}`,
      pid: p.pid,
      name: p.name,
      user: p.user,
      cpu: p.name === 'System Idle Process' ? Math.max(0, 100 - curCpu) : p.baseCpu,
      memKb: p.memKb + (p.pid > 100 ? (tick * 7 + p.pid) % 48 : 0),
      desc: p.desc,
      system: p.system,
      winId: '',
    }));

    const merged = [...baseList, ...userProcs];
    merged.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortBy === 'user') cmp = a.user.localeCompare(b.user);
      else if (sortBy === 'cpu') cmp = a.cpu - b.cpu;
      else cmp = a.memKb - b.memKb;
      return sortAsc ? cmp : -cmp;
    });
    return merged;
  }, [windows, isQQLoggedIn, showAllUsers, sortBy, sortAsc, tick, curCpu]);

  const selectedProc = processes.find(p => p.key === selectedProcKey) || null;

  const toggleSort = (k: SortKey) => {
    if (sortBy === k) setSortAsc(a => !a);
    else {
      setSortBy(k);
      setSortAsc(k === 'name');
    }
  };

  const fmtUptime = (sec: number) => {
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${d}:${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const usedMb = Math.round((curMem / 100) * 8192);
  const availMb = 8192 - usedMb;
  const cachedMb = Math.min(availMb - 420, 2418 + (tick % 14));

  return (
    <div className="flex flex-col w-full h-full bg-[#f0f0f0] text-[12px] text-black select-none">
      {/* Classic Windows 7 Task Manager Menu Bar */}
      <div className="win7 flex-shrink-0">
        <ul role="menubar">
          <li
            role="menuitem"
            tabIndex={0}
            onClick={e => {
              const r = e.currentTarget.getBoundingClientRect();
              openContextMenu(r.left, r.bottom + 1, [
                { label: '新建任务(运行...)', dividerAfter: true, onClick: () => openApp('run') },
                { label: '退出任务管理器(X)', onClick: () => closeWindow(win.id) },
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
                { label: '前端显示(A)', checked: false, onClick: () => {} },
                { label: '使用时最小化(M)', checked: false, onClick: () => {} },
                { label: '最小化时隐藏(H)', checked: false, onClick: () => {} },
              ]);
            }}
          >
            选项(O)
          </li>
          <li
            role="menuitem"
            tabIndex={0}
            onClick={e => {
              const r = e.currentTarget.getBoundingClientRect();
              openContextMenu(r.left, r.bottom + 1, [
                { label: '立即刷新(R)   F5', dividerAfter: true, onClick: () => setTick(k => k + 1) },
                { label: '更新速度：高 (0.5 秒)', checked: updateMs === 500, onClick: () => setUpdateMs(500) },
                { label: '更新速度：正常 (1 秒)', checked: updateMs === 1000, onClick: () => setUpdateMs(1000) },
                { label: '更新速度：低 (3 秒)', checked: updateMs === 3000, onClick: () => setUpdateMs(3000) },
                { label: '更新速度：已暂停', checked: updateMs === 0, onClick: () => setUpdateMs(0) },
              ]);
            }}
          >
            查看(V)
          </li>
          <li
            role="menuitem"
            tabIndex={0}
            onClick={e => {
              const r = e.currentTarget.getBoundingClientRect();
              openContextMenu(r.left, r.bottom + 1, [
                { label: '任务管理器帮助主题(H)', dividerAfter: true, onClick: () => openApp('help') },
                { label: '关于任务管理器(A)', onClick: () => openApp('winver') },
              ]);
            }}
          >
            帮助(H)
          </li>
        </ul>
      </div>

      {/* Authentic 6-Tab Windows 7 Task Manager Body */}
      <section className="tabs flex-1 flex flex-col p-2 min-h-0 overflow-hidden">
        <menu role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'apps'} onClick={() => setTab('apps')}>应用程序</button>
          <button type="button" role="tab" aria-selected={tab === 'procs'} onClick={() => setTab('procs')}>进程</button>
          <button type="button" role="tab" aria-selected={tab === 'services'} onClick={() => setTab('services')}>服务</button>
          <button type="button" role="tab" aria-selected={tab === 'perf'} onClick={() => setTab('perf')}>性能</button>
          <button type="button" role="tab" aria-selected={tab === 'network'} onClick={() => setTab('network')}>联网</button>
          <button type="button" role="tab" aria-selected={tab === 'users'} onClick={() => setTab('users')}>用户</button>
        </menu>

        <article role="tabpanel" className="flex-1 flex flex-col min-h-0 overflow-hidden !p-2">
          {/* TAB 1: Applications */}
          {tab === 'apps' && (
            <>
              <div className="flex-1 overflow-y-auto has-scrollbar bg-white border border-[#8e8f8f]">
                <table className="w-full text-[11.5px]">
                  <thead>
                    <tr>
                      <th className="text-left">任务</th>
                      <th className="text-left" style={{ width: '88px' }}>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {windows.map(w => (
                      <tr
                        key={w.id}
                        className={selectedWinId === w.id ? 'highlighted' : ''}
                        onClick={() => setSelectedWinId(w.id)}
                        onDoubleClick={() => focusWindow(w.id)}
                      >
                        <td className="flex items-center gap-2">
                          <img src={w.icon} alt="" className="w-4 h-4 object-contain flex-shrink-0" />
                          <span className="truncate max-w-[300px]">{w.title}</span>
                        </td>
                        <td>正在运行</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end gap-2 mt-2">
                <button
                  type="button"
                  disabled={!selectedWinId}
                  onClick={() => {
                    if (selectedWinId) {
                      closeWindow(selectedWinId);
                      setSelectedWinId(null);
                    }
                  }}
                >
                  结束任务(E)
                </button>
                <button
                  type="button"
                  disabled={!selectedWinId}
                  onClick={() => selectedWinId && focusWindow(selectedWinId)}
                >
                  切换至(S)
                </button>
                <button type="button" onClick={() => openApp('run')}>
                  新任务(N)...
                </button>
              </div>
            </>
          )}

          {/* TAB 2: Processes (Sortable, PID, UAC Show All Users, Working End Process) */}
          {tab === 'procs' && (
            <>
              <div className="flex-1 overflow-y-auto has-scrollbar bg-white border border-[#8e8f8f]">
                <table className="w-full text-[11px]">
                  <thead>
                    <tr>
                      <th className="text-left cursor-pointer" onClick={() => toggleSort('name')}>
                        映像名称 {sortBy === 'name' ? (sortAsc ? '▴' : '▾') : ''}
                      </th>
                      <th className="text-left cursor-pointer" onClick={() => toggleSort('user')}>
                        用户名 {sortBy === 'user' ? (sortAsc ? '▴' : '▾') : ''}
                      </th>
                      <th className="text-right cursor-pointer" style={{ width: '42px' }} onClick={() => toggleSort('cpu')}>
                        CPU {sortBy === 'cpu' ? (sortAsc ? '▴' : '▾') : ''}
                      </th>
                      <th className="text-right cursor-pointer" style={{ width: '84px' }} onClick={() => toggleSort('mem')}>
                        内存(专用) {sortBy === 'mem' ? (sortAsc ? '▴' : '▾') : ''}
                      </th>
                      <th className="text-left">描述</th>
                    </tr>
                  </thead>
                  <tbody>
                    {processes.map(p => (
                      <tr
                        key={p.key}
                        className={selectedProcKey === p.key ? 'highlighted' : ''}
                        onClick={() => setSelectedProcKey(p.key)}
                      >
                        <td className="font-normal">{p.name}</td>
                        <td className="text-[#444]">{p.user}</td>
                        <td className="text-right font-mono">{String(p.cpu).padStart(2, '0')}</td>
                        <td className="text-right font-mono">{p.memKb.toLocaleString()} K</td>
                        <td className="truncate max-w-[140px] text-[#333]">{p.desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between mt-2">
                <label className="flex items-center gap-1.5 cursor-pointer text-[11.5px]">
                  <input
                    type="checkbox"
                    checked={showAllUsers}
                    onChange={e => setShowAllUsers(e.target.checked)}
                    style={{ appearance: 'auto', opacity: 1, position: 'static', width: '13px', height: '13px' }}
                  />
                  <img src={WIN7_ICONS.securityUac} alt="" className="w-3.5 h-3.5 object-contain" />
                  <span>显示所有用户的进程(S)</span>
                </label>
                <button
                  type="button"
                  disabled={!selectedProc}
                  onClick={() => {
                    if (!selectedProc) return;
                    if (selectedProc.winId) {
                      closeWindow(selectedProc.winId);
                      setSelectedProcKey(null);
                    } else if (selectedProc.system) {
                      notify('Windows 任务管理器', `无法终止关键系统进程 ${selectedProc.name}：拒绝访问。`, WIN7_ICONS.error);
                    } else {
                      notify('Windows 任务管理器', `已向 ${selectedProc.name} (PID ${selectedProc.pid}) 发送终止信号。`, WIN7_ICONS.info);
                    }
                  }}
                >
                  结束进程(E)
                </button>
              </div>
            </>
          )}

          {/* TAB 3: Services */}
          {tab === 'services' && (
            <>
              <div className="flex-1 overflow-y-auto has-scrollbar bg-white border border-[#8e8f8f]">
                <table className="w-full text-[11px]">
                  <thead>
                    <tr>
                      <th className="text-left">名称</th>
                      <th className="text-right" style={{ width: '48px' }}>PID</th>
                      <th className="text-left">描述</th>
                      <th className="text-left" style={{ width: '64px' }}>状态</th>
                      <th className="text-left">组</th>
                    </tr>
                  </thead>
                  <tbody>
                    {WIN7_SERVICES.map(s => (
                      <tr key={s.name}>
                        <td>{s.name}</td>
                        <td className="text-right font-mono">{s.pid}</td>
                        <td className="truncate max-w-[155px]">{s.desc}</td>
                        <td>{s.status}</td>
                        <td className="truncate max-w-[95px] text-[#444]">{s.group}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end mt-2">
                <button type="button" onClick={() => openApp('controlpanel')}>服务(S)...</button>
              </div>
            </>
          )}

          {/* TAB 4: Performance (4-Core CPU Oscilloscope + Memory + Authentic 3-Box Telemetry) */}
          {tab === 'perf' && (
            <div className="flex flex-col gap-2 flex-1 min-h-0">
              {/* Row 1: CPU Meter + 4-Core History Graphs */}
              <div className="flex gap-2">
                <fieldset className="w-[84px] flex flex-col items-center justify-between flex-shrink-0 !p-1.5">
                  <legend>CPU 使用</legend>
                  <div className="w-[56px] h-[82px] bg-black border border-[#6e6e6e] p-[4px] flex flex-col justify-between items-center">
                    <div className="w-full flex-1 flex flex-col justify-end gap-[2px] px-[6px]">
                      {Array.from({ length: 14 }).map((_, i) => {
                        const threshold = ((14 - i) / 14) * 100;
                        const lit = curCpu >= threshold - 4;
                        return (
                          <div key={i} className="w-full h-[2px] flex gap-[2px]">
                            <div className="flex-1 h-full" style={{ background: lit ? '#00ff33' : '#004214' }} />
                            <div className="flex-1 h-full" style={{ background: lit ? '#00ff33' : '#004214' }} />
                          </div>
                        );
                      })}
                    </div>
                    <div className="text-[11px] leading-none text-[#00ff33] font-mono pt-1">{curCpu}%</div>
                  </div>
                </fieldset>
                <fieldset className="flex-1 min-w-0 !p-1.5">
                  <legend>CPU 使用记录</legend>
                  <div className="grid grid-cols-4 gap-[3px] h-[82px]">
                    {coreRefs.map((ref, idx) => (
                      <canvas
                        key={idx}
                        ref={ref}
                        width={92}
                        height={80}
                        className="w-full h-full block border border-[#6e6e6e]"
                      />
                    ))}
                  </div>
                </fieldset>
              </div>

              {/* Row 2: Memory Meter + Physical Memory History */}
              <div className="flex gap-2">
                <fieldset className="w-[84px] flex flex-col items-center justify-between flex-shrink-0 !p-1.5">
                  <legend>内存</legend>
                  <div className="w-[56px] h-[78px] bg-black border border-[#6e6e6e] p-[4px] flex flex-col justify-between items-center">
                    <div className="w-full flex-1 flex flex-col justify-end gap-[2px] px-[6px]">
                      {Array.from({ length: 13 }).map((_, i) => {
                        const threshold = ((13 - i) / 13) * 100;
                        const lit = curMem >= threshold - 4;
                        return (
                          <div key={i} className="w-full h-[2px] flex gap-[2px]">
                            <div className="flex-1 h-full" style={{ background: lit ? '#00ff33' : '#004214' }} />
                            <div className="flex-1 h-full" style={{ background: lit ? '#00ff33' : '#004214' }} />
                          </div>
                        );
                      })}
                    </div>
                    <div className="text-[10px] leading-none text-[#00ff33] font-mono pt-1 whitespace-nowrap">
                      {(usedMb / 1024).toFixed(2)} GB
                    </div>
                  </div>
                </fieldset>
                <fieldset className="flex-1 min-w-0 !p-1.5">
                  <legend>物理内存使用历史记录</legend>
                  <canvas ref={memCanvas} width={376} height={78} className="w-full h-[78px] block border border-[#6e6e6e]" />
                </fieldset>
              </div>

              {/* Row 3: Authentic 3-Box Win7 System & Kernel Telemetry */}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <fieldset className="!py-1 !px-2">
                  <legend>物理内存 (MB)</legend>
                  <div className="space-y-0.5">
                    <div className="flex justify-between"><span>总数</span><span className="font-mono">8192</span></div>
                    <div className="flex justify-between"><span>已缓存</span><span className="font-mono">{cachedMb}</span></div>
                    <div className="flex justify-between"><span>可用</span><span className="font-mono">{availMb}</span></div>
                    <div className="flex justify-between"><span>空闲</span><span className="font-mono">{Math.max(120, availMb - cachedMb)}</span></div>
                  </div>
                </fieldset>
                <fieldset className="!py-1 !px-2">
                  <legend>系统</legend>
                  <div className="space-y-0.5">
                    <div className="flex justify-between"><span>句柄数</span><span className="font-mono">{18420 + windows.length * 412 + (tick % 31)}</span></div>
                    <div className="flex justify-between"><span>线程数</span><span className="font-mono">{648 + windows.length * 18}</span></div>
                    <div className="flex justify-between"><span>进程数</span><span className="font-mono">{processes.length + 28}</span></div>
                    <div className="flex justify-between"><span>运行时间</span><span className="font-mono">{fmtUptime(uptimeSec)}</span></div>
                  </div>
                </fieldset>
              </div>
            </div>
          )}

          {/* TAB 5: Networking */}
          {tab === 'network' && (
            <div className="flex flex-col gap-2 flex-1 min-h-0">
              <fieldset className="flex-1 min-h-0 flex flex-col !p-1.5">
                <legend>本地连接</legend>
                <canvas ref={netCanvas} width={450} height={150} className="w-full flex-1 block border border-[#6e6e6e]" />
              </fieldset>
              <div className="h-[88px] bg-white border border-[#8e8f8f] overflow-auto">
                <table className="w-full text-[11px]">
                  <thead>
                    <tr>
                      <th className="text-left">适配器名称</th>
                      <th className="text-right">网络使用率</th>
                      <th className="text-right">链接速度</th>
                      <th className="text-left">状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="highlighted">
                      <td>本地连接 (Realtek PCIe GBE)</td>
                      <td className="text-right font-mono">{curNet.toFixed(2)}%</td>
                      <td className="text-right font-mono">100 Mbps</td>
                      <td>操作</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6: Users */}
          {tab === 'users' && (
            <div className="flex-1 bg-white border border-[#8e8f8f]">
              <table className="w-full text-[11.5px]">
                <thead>
                  <tr>
                    <th className="text-left">用户</th>
                    <th className="text-left">ID</th>
                    <th className="text-left">状态</th>
                    <th className="text-left">客户端名</th>
                    <th className="text-left">会话</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="highlighted">
                    <td>Administrator</td>
                    <td>1</td>
                    <td>活动</td>
                    <td>WIN7-PC</td>
                    <td>Console</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </article>
      </section>

      {/* Authentic 3-Cell Windows 7 Task Manager Status Bar */}
      <div className="status-bar flex-shrink-0">
        <p className="status-bar-field">进程数: {processes.length + 28}</p>
        <p className="status-bar-field">CPU 使用率: {curCpu}%</p>
        <p className="status-bar-field">物理内存: {curMem}%</p>
      </div>
    </div>
  );
};
