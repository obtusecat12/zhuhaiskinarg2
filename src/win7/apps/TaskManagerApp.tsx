import React, { useState, useEffect, useRef } from 'react';
import { useOS } from '../OSContext';
import { WinWindow } from '../types';

export const TaskManagerApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { windows, closeWindow, focusWindow, openApp, isQQLoggedIn } = useOS();
  const [tab, setTab] = useState<'apps' | 'procs' | 'perf' | 'users'>('apps');
  const [selectedWinId, setSelectedWinId] = useState<string | null>(null);
  const [cpuHist, setCpuHist] = useState<number[]>(() => Array.from({ length: 48 }, () => 12 + Math.random() * 14));
  const [memHist, setMemHist] = useState<number[]>(() => Array.from({ length: 48 }, () => 38 + Math.random() * 4));
  const cpuCanvas = useRef<HTMLCanvasElement>(null);
  const memCanvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const t = window.setInterval(() => {
      const nextCpu = Math.min(98, Math.max(4, Math.round(10 + windows.length * 5 + Math.random() * 14)));
      const nextMem = Math.min(92, Math.max(25, Math.round(35 + windows.length * 3.5 + Math.random() * 3)));
      setCpuHist(h => [...h.slice(1), nextCpu]);
      setMemHist(h => [...h.slice(1), nextMem]);
    }, 1000);
    return () => window.clearInterval(t);
  }, [windows.length]);

  useEffect(() => {
    const drawGraph = (canvas: HTMLCanvasElement | null, data: number[], stroke: string) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      // Authentic Windows 7 Task Manager dark-green grid
      ctx.strokeStyle = '#005522';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 14) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      data.forEach((v, i) => {
        const px = (i / (data.length - 1)) * w;
        const py = h - (v / 100) * (h - 6) - 3;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    };
    if (tab === 'perf') {
      drawGraph(cpuCanvas.current, cpuHist, '#00ff33');
      drawGraph(memCanvas.current, memHist, '#00d8ff');
    }
  }, [tab, cpuHist, memHist]);

  const curCpu = Math.round(cpuHist[cpuHist.length - 1]);
  const curMem = Math.round(memHist[memHist.length - 1]);

  const processes = [
    { name: 'explorer.exe', user: 'Administrator', cpu: '01', mem: '42,612 K', desc: 'Windows 资源管理器' },
    { name: 'dwm.exe', user: 'Administrator', cpu: '02', mem: '31,420 K', desc: '桌面窗口管理器 (Aero)' },
    { name: 'sidebar.exe', user: 'Administrator', cpu: '00', mem: '18,920 K', desc: 'Windows 桌面小工具' },
    ...(isQQLoggedIn ? [{ name: 'QQ.exe', user: 'Administrator', cpu: '03', mem: '98,320 K', desc: '腾讯 QQ 2016' }] : []),
    ...windows.map((w, idx) => ({
      name: `${w.appId}.exe`,
      user: 'Administrator',
      cpu: String(idx % 4).padStart(2, '0'),
      mem: `${24 + idx * 11},${(320 + idx * 147) % 999} K`,
      desc: w.title,
      winId: w.id,
    })),
  ];

  return (
    <div className="flex flex-col w-full h-full bg-[#f0f0f0] text-[12px] text-black select-none">
      <ul role="menubar" className="can-hover flex-shrink-0">
        <li role="menuitem" tabIndex={0} aria-haspopup="true">
          文件(F)
          <ul role="menu">
            <li role="menuitem">
              <button type="button" onClick={() => openApp('run')}>新建任务(运行...)</button>
            </li>
            <li role="menuitem">
              <button type="button" onClick={() => closeWindow(win.id)}>退出任务管理器(X)</button>
            </li>
          </ul>
        </li>
        <li role="menuitem" tabIndex={0}>选项(O)</li>
        <li role="menuitem" tabIndex={0}>查看(V)</li>
      </ul>

      <section className="tabs flex-1 flex flex-col p-2 min-h-0 overflow-hidden">
        <menu role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'apps'} onClick={() => setTab('apps')}>应用程序</button>
          <button type="button" role="tab" aria-selected={tab === 'procs'} onClick={() => setTab('procs')}>进程</button>
          <button type="button" role="tab" aria-selected={tab === 'perf'} onClick={() => setTab('perf')}>性能</button>
          <button type="button" role="tab" aria-selected={tab === 'users'} onClick={() => setTab('users')}>用户</button>
        </menu>

        <article role="tabpanel" className="flex-1 flex flex-col min-h-0 overflow-hidden !p-2.5">
          {tab === 'apps' && (
            <>
              <div className="flex-1 overflow-y-auto has-scrollbar bg-white border border-[#8e8f8f]">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="text-left">任务</th>
                      <th className="text-left" style={{ width: '90px' }}>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {windows.map(w => (
                      <tr
                        key={w.id}
                        className={selectedWinId === w.id ? 'highlighted' : ''}
                        onClick={() => setSelectedWinId(w.id)}
                      >
                        <td className="flex items-center gap-2">
                          <img src={w.icon} alt="" className="w-4 h-4 object-contain" />
                          <span className="truncate max-w-[290px]">{w.title}</span>
                        </td>
                        <td>正在运行</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end gap-2 mt-2.5">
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

          {tab === 'procs' && (
            <div className="flex-1 overflow-y-auto has-scrollbar bg-white border border-[#8e8f8f]">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="text-left">映像名称</th>
                    <th className="text-left">用户名</th>
                    <th className="text-right">CPU</th>
                    <th className="text-right">内存</th>
                    <th className="text-left">描述</th>
                  </tr>
                </thead>
                <tbody>
                  {processes.map((p, idx) => (
                    <tr key={`${p.name}-${idx}`}>
                      <td>{p.name}</td>
                      <td>{p.user}</td>
                      <td style={{ textAlign: 'right' }}>{p.cpu}</td>
                      <td style={{ textAlign: 'right' }}>{p.mem}</td>
                      <td className="truncate max-w-[140px]">{p.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'perf' && (
            <div className="flex flex-col gap-2.5 flex-1">
              <div className="flex gap-2.5">
                <fieldset className="w-[92px] flex flex-col items-center justify-between flex-shrink-0">
                  <legend>CPU 使用</legend>
                  <div className="w-[54px] h-[82px] bg-black border border-[#6e6e6e] p-[5px] flex flex-col justify-between items-center">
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
                <fieldset className="flex-1 min-w-0">
                  <legend>CPU 使用记录</legend>
                  <canvas ref={cpuCanvas} width={340} height={82} className="w-full h-[82px] block border border-[#6e6e6e]" />
                </fieldset>
              </div>

              <div className="flex gap-2.5">
                <fieldset className="w-[92px] flex flex-col items-center justify-between flex-shrink-0">
                  <legend>内存</legend>
                  <div className="w-[54px] h-[82px] bg-black border border-[#6e6e6e] p-[5px] flex flex-col justify-between items-center">
                    <div className="w-full flex-1 flex flex-col justify-end gap-[2px] px-[6px]">
                      {Array.from({ length: 14 }).map((_, i) => {
                        const threshold = ((14 - i) / 14) * 100;
                        const lit = curMem >= threshold - 4;
                        return (
                          <div key={i} className="w-full h-[2px] flex gap-[2px]">
                            <div className="flex-1 h-full" style={{ background: lit ? '#00ff33' : '#004214' }} />
                            <div className="flex-1 h-full" style={{ background: lit ? '#00ff33' : '#004214' }} />
                          </div>
                        );
                      })}
                    </div>
                    <div className="text-[10.5px] leading-none text-[#00ff33] font-mono pt-1 whitespace-nowrap">
                      {((curMem / 100) * 8).toFixed(2)}GB
                    </div>
                  </div>
                </fieldset>
                <fieldset className="flex-1 min-w-0">
                  <legend>物理内存使用历史记录</legend>
                  <canvas ref={memCanvas} width={340} height={82} className="w-full h-[82px] block border border-[#6e6e6e]" />
                </fieldset>
              </div>

              <fieldset>
                <legend>物理内存 (MB)</legend>
                <div className="grid grid-cols-2 gap-x-6 gap-y-0.5 text-[11.5px]">
                  <div className="flex justify-between pr-4"><span className="text-gray-700">总数</span><span>8192</span></div>
                  <div className="flex justify-between pr-4"><span className="text-gray-700">已缓存</span><span>2418</span></div>
                  <div className="flex justify-between pr-4"><span className="text-gray-700">可用</span><span>{Math.round(8192 * (1 - curMem / 100))}</span></div>
                  <div className="flex justify-between pr-4"><span className="text-gray-700">进程</span><span>{processes.length + 34}</span></div>
                </div>
              </fieldset>
            </div>
          )}

          {tab === 'users' && (
            <div className="flex-1 bg-white border border-[#8e8f8f]">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="text-left">用户</th>
                    <th className="text-left">ID</th>
                    <th className="text-left">状态</th>
                    <th className="text-left">会话</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="highlighted">
                    <td>Administrator</td>
                    <td>1</td>
                    <td>活动</td>
                    <td>Console</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </article>
      </section>

      <div className="status-bar">
        <p className="status-bar-field">进程数: {processes.length + 34}</p>
        <p className="status-bar-field">CPU 使用率: {curCpu}%</p>
        <p className="status-bar-field">物理内存: {curMem}%</p>
      </div>
    </div>
  );
};
