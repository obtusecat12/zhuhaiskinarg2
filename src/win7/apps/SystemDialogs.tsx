import {commands} from '../admin/model'
import { Disk } from '../cmd/files';
import React, { useState } from 'react';
import { useOS } from '../OSContext';
import { WIN7_ICONS, Win7SoundKey } from '../assets';
import { WinWindow } from '../types';
import { formatFileSize, getNodePathString, getNodeTypeLabel } from '../vfs';
import { win7Sound } from '../sounds';

export const RunDialogApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { openApp, closeWindow, notify, setPowerMode, vfs, openVfsNode } = useOS();
  const [cmd, setCmd] = useState('cmd');

  const execute = (e?: React.FormEvent) => {
    e?.preventDefault();
    const v = cmd.trim().toLowerCase().replace(/\.exe$/, "");
    const map: Record<string, () => void> = {
      cmd: () => openApp('cmd'),
      bsod: () => setPowerMode("bsod"),
      winrar: () => openApp("winrar"),
      wps: () => openApp("wps", { mode: 0 }),
      et: () => openApp("wps", { mode: 1 }),
      wpp: () => openApp("wps", { mode: 2 }),
      notepad: () => openApp('notepad'),
      calc: () => openApp('calc'),
      mspaint: () => openApp('paint'),
      paint: () => openApp('paint'),
      explorer: () => openApp('explorer', { folderId: 'root_computer', title: '计算机' }),
      control: () => openApp('controlpanel'),
      taskmgr: () => openApp('taskmgr'),
      winver: () => openApp('winver'),
      chrome: () => openApp('chrome'),
      iexplore: () => openApp('ie'),
      mail: () => openApp('mail'),
      wmplayer: () => openApp('wmp'),
      snippingtool: () => openApp('snipping'),
      winmine: () => openApp('minesweeper'),
      solitaire: () => openApp('solitaire'),
      sol: () => openApp('solitaire'),
      wordpad: () => openApp('wordpad'),
      write: () => openApp('wordpad'),
      soundrecorder: () => openApp('soundrecorder'),
      qq: () => (window as any).openQQApplet?.(),
    };
    if(Object.hasOwn(commands,v)){openApp(commands[v]);closeWindow(win.id);return}
    if (Object.hasOwn(map, v)) {
      map[v]();
      closeWindow(win.id);
    } else {
      try {
        const path = cmd.trim().replace(/^"(.*)"$/, '$1').replace(/^%userprofile%/i, '.');
        if (path) {
          openVfsNode(new Disk(vfs, 'user_home').path(path));
          closeWindow(win.id);
          return;
        }
      } catch { /* Fall through to the standard Run error. */ }
      win7Sound.play('error');
      notify('运行', `Windows 找不到文件「${cmd}」。请尝试: cmd, notepad, calc, mspaint, control, taskmgr, winver, chrome, mail, qq`, WIN7_ICONS.error);
    }
  };

  return (
    <form onSubmit={execute} className="flex flex-col w-full h-full bg-[#f0f0f0] p-4 text-[12px] text-black select-none">
      <div className="flex items-start gap-3 mb-4">
        <img src={WIN7_ICONS.runDialog} alt="" className="w-9 h-9 object-contain flex-shrink-0" />
        <p className="m-0 leading-relaxed">
          Windows 将根据你所输入的名称，为你打开相应的程序、文件夹、文档或 Internet 资源。
        </p>
      </div>
      <div className="flex items-center gap-2 mb-4">
        <label htmlFor="win7-run-input" className="w-[54px]">打开(O):</label>
        <input
          id="win7-run-input"
          type="text"
          value={cmd} data-no-ime
          onChange={e => setCmd(e.target.value)}
          autoFocus
          className="flex-1"
          placeholder="cmd / notepad / calc / winver / taskmgr..."
        />
      </div>
      <div className="mt-auto flex justify-end gap-2">
        <button type="submit" className="default">确定</button>
        <button type="button" onClick={() => closeWindow(win.id)}>取消</button>
      </div>
    </form>
  );
};

export const WinverApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { closeWindow } = useOS();
  return (
    <div className="flex flex-col w-full h-full bg-white text-[12px] text-black select-none">
      {/* Authentic Windows 7 Ultimate Banner */}
      <div
        className="h-[88px] px-6 flex items-center justify-center gap-3 border-b border-[#b9cde3]"
        style={{ background: 'linear-gradient(180deg, #eff6fd 0%, #d3e5f8 100%)' }}
      >
        <img src={WIN7_ICONS.win7Flag} alt="Windows 7" className="w-12 h-12 object-contain drop-shadow" />
        <div className="flex items-baseline gap-1.5">
          <span className="text-[28px] font-light text-[#153e70] tracking-tight">Windows 7</span>
          <span className="text-[14px] text-[#3265a3] font-medium">旗舰版</span>
        </div>
      </div>

      <div className="flex-1 p-5 leading-[1.6] text-[12px]">
        <div>Microsoft Windows</div>
        <div>版本 6.1 (内部版本 7601: Service Pack 1)</div>
        <div>版权所有 © 2009 Microsoft Corporation。保留所有权利。</div>
        <p className="mt-3 mb-3 text-gray-700">
          Windows 7 旗舰版操作系统及其用户界面受美国和其他国家/地区的商标法和其他待颁布或已颁布的知识产权法保护。
        </p>
        <div className="border-t border-gray-200 pt-2.5 text-gray-800">
          <div>根据 Microsoft 软件许可条款，此产品授权给:</div>
          <div className="pl-4 mt-1 font-semibold">Administrator</div>
          <div className="pl-4 text-gray-600">Windows 用户</div>
        </div>
      </div>

      <div className="px-5 py-3 bg-[#f0f0f0] border-t border-gray-300 flex justify-end">
        <button type="button" className="default" onClick={() => closeWindow(win.id)}>确定</button>
      </div>
    </div>
  );
};

export const SoundSettingsApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { settings, updateSettings, closeWindow } = useOS();
  const [selectedSound, setSelectedSound] = useState<Win7SoundKey>('logon');

  const soundEvents: { key: Win7SoundKey; label: string }[] = [
    { key: 'logon', label: 'Windows 登录' },
    { key: 'logoff', label: 'Windows 注销' },
    { key: 'startup', label: 'Windows 启动' },
    { key: 'ding', label: '默认响声 (Ding)' },
    { key: 'exclamation', label: '感叹号 (Exclamation)' },
    { key: 'error', label: '程序出错 (Error)' },
    { key: 'critical', label: '关键性停止 (Critical Stop)' },
    { key: 'notify', label: '系统通知 (Notify)' },
    { key: 'balloon', label: '气球提示 (Balloon)' },
    { key: 'recycle', label: '清空回收站 (Recycle)' },
    { key: 'uac', label: '用户账户控制 (UAC)' },
  ];

  return (
    <div className="flex flex-col w-full h-full bg-[#f0f0f0] p-3 text-[12px] text-black select-none">
      <section className="tabs flex-1 flex flex-col min-h-0">
        <menu role="tablist">
          <button type="button" role="tab" aria-selected="true">声音</button>
          <button type="button" role="tab" disabled>播放</button>
          <button type="button" role="tab" disabled>录制</button>
        </menu>
        <article role="tabpanel" className="flex-1 flex flex-col gap-3 min-h-0">
          <div>
            <input
              type="checkbox"
              id="snd-enable"
              checked={settings.soundEnabled}
              onChange={e => updateSettings({ soundEnabled: e.target.checked })}
            />
            <label htmlFor="snd-enable">启用 Windows 7 默认声音方案</label>
          </div>
          <div className="flex-1 flex flex-col min-h-0">
            <div className="mb-1 text-gray-700">程序事件(E): (真实原版 Windows 7 WAV 音效)</div>
            <ul role="listbox" className="has-hover flex-1 overflow-y-auto has-scrollbar">
              {soundEvents.map(ev => (
                <li
                  key={ev.key}
                  role="option"
                  aria-selected={selectedSound === ev.key}
                  onClick={() => setSelectedSound(ev.key)}
                  onDoubleClick={() => win7Sound.play(ev.key)}
                >
                  🔊 {ev.label}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-gray-600">主音量: {settings.muted ? '静音' : `${settings.volume}%`}</span>
            <button type="button" onClick={() => win7Sound.play(selectedSound)}>
              测试(T)
            </button>
          </div>
        </article>
      </section>
      <div className="flex justify-end gap-2 mt-3">
        <button type="button" className="default" onClick={() => closeWindow(win.id)}>确定</button>
        <button type="button" onClick={() => closeWindow(win.id)}>取消</button>
      </div>
    </div>
  );
};

export const DateTimeApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { closeWindow } = useOS();
  return (
    <div className="flex flex-col w-full h-full bg-[#f0f0f0] p-3 text-[12px] text-black select-none">
      <section className="tabs flex-1 flex flex-col">
        <menu role="tablist">
          <button type="button" role="tab" aria-selected="true">日期和时间</button>
          <button type="button" role="tab" disabled>附加时钟</button>
          <button type="button" role="tab" disabled>Internet 时间</button>
        </menu>
        <article role="tabpanel" className="flex-1 flex flex-col gap-3">
          <fieldset>
            <legend>日期和时间</legend>
            <div className="flex items-center gap-4 p-1">
              <img src={WIN7_ICONS.datetime} alt="" className="w-12 h-12 object-contain" />
              <div className="leading-relaxed">
                <div className="font-semibold text-[13px]">2016年12月13日</div>
                <div className="text-gray-600">系统模拟时间同步于 2016 年冬季</div>
              </div>
            </div>
          </fieldset>
          <fieldset>
            <legend>时区</legend>
            <div className="p-1">
              <div className="font-medium">(UTC+08:00) 北京，重庆，香港特别行政区，乌鲁木齐</div>
              <div className="text-[11px] text-gray-500 mt-1">已自动与 time.windows.com 同步</div>
            </div>
          </fieldset>
        </article>
      </section>
      <div className="flex justify-end gap-2 mt-3">
        <button type="button" className="default" onClick={() => closeWindow(win.id)}>确定</button>
        <button type="button" onClick={() => closeWindow(win.id)}>取消</button>
      </div>
    </div>
  );
};

export const GadgetsGalleryApp: React.FC = () => {
  const { settings, updateSettings } = useOS();
  const allGadgets = [
    { id: 'clock', name: '时钟', desc: '经典的 Windows 7 模拟表盘时钟，支持 3 种表盘样式。', icon: WIN7_ICONS.clockIcon },
    { id: 'weather', name: '天气', desc: '查看北京、上海、广州实时气温与 3 日预报。', icon: WIN7_ICONS.info },
    { id: 'calendar', name: '日历', desc: '经典橙色光泽顶部每日日历卡片。', icon: WIN7_ICONS.datetime },
    { id: 'cpu', name: 'CPU 仪表盘', desc: '双表盘金属风格实时 CPU 与内存占用监测。', icon: WIN7_ICONS.performance },
    { id: 'sticky', name: '便笺', desc: '桌面可编辑彩色便利贴，随时记录备忘。', icon: WIN7_ICONS.notepadDoc },
  ];

  const toggleGadget = (id: string) => {
    const active = settings.activeGadgets.includes(id);
    const next = active
      ? settings.activeGadgets.filter(g => g !== id)
      : [...settings.activeGadgets, id];
    updateSettings({ activeGadgets: next, showGadgets: true });
  };

  return (
    <div className="flex flex-col w-full h-full bg-white text-[12px] text-black select-none">
      <div className="win7-explorer-commandbar">
        <span className="font-medium">双击或单击小工具以添加到桌面右侧边栏</span>
        <div className="ml-auto flex items-center gap-1.5">
          <input
            type="checkbox"
            id="show-gadgets-chk"
            checked={settings.showGadgets}
            onChange={e => updateSettings({ showGadgets: e.target.checked })}
          />
          <label htmlFor="show-gadgets-chk">显示桌面小工具</label>
        </div>
      </div>

      <div className="flex-1 p-4 grid grid-cols-3 gap-3 overflow-y-auto has-scrollbar">
        {allGadgets.map(g => {
          const on = settings.activeGadgets.includes(g.id);
          return (
            <div
              key={g.id}
              onClick={() => toggleGadget(g.id)}
              className={`p-3 rounded-[4px] border cursor-pointer flex flex-col items-center text-center gap-1.5 transition-all ${
                on ? 'bg-[#dcebfc] border-[#3c7fb1]' : 'bg-[#fafcff] border-gray-200 hover:bg-[#eef6fe]'
              }`}
            >
              <img src={g.icon} alt="" className="w-11 h-11 object-contain" />
              <div className="font-semibold">{g.name}</div>
              <div className="text-[11px] text-gray-600 leading-snug">{g.desc}</div>
              <span className={`text-[10.5px] px-2 py-0.5 rounded mt-auto ${on ? 'bg-[#2a73c2] text-white' : 'bg-gray-200 text-gray-700'}`}>
                {on ? '✓ 已添加到桌面' : '+ 点击添加'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const TaskbarPropsApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { settings, updateSettings, closeWindow } = useOS();
  return (
    <div className="flex flex-col w-full h-full bg-[#f0f0f0] p-3 text-[12px] text-black select-none">
      <section className="tabs flex-1 flex flex-col">
        <menu role="tablist">
          <button type="button" role="tab" aria-selected="true">任务栏</button>
          <button type="button" role="tab" disabled>「开始」菜单</button>
          <button type="button" role="tab" disabled>工具栏</button>
        </menu>
        <article role="tabpanel" className="flex-1 flex flex-col gap-3">
          <fieldset>
            <legend>任务栏外观</legend>
            <div className="flex flex-col gap-2 p-1">
              <div>
                <input
                  type="checkbox"
                  id="tp-lock"
                  checked={settings.taskbarLocked}
                  onChange={e => updateSettings({ taskbarLocked: e.target.checked })}
                />
                <label htmlFor="tp-lock">锁定任务栏(L)</label>
              </div>
              <div>
                <input
                  type="checkbox"
                  id="tp-small"
                  checked={settings.taskbarSmallIcons}
                  onChange={e => updateSettings({ taskbarSmallIcons: e.target.checked })}
                />
                <label htmlFor="tp-small">使用小图标(I)</label>
              </div>
            </div>
          </fieldset>
          <fieldset>
            <legend>使用 Aero Peek 预览桌面</legend>
            <div className="p-1 text-gray-700 leading-relaxed">
              当您将鼠标指针移到任务栏最右端的「显示桌面」按钮上时，所有打开的窗口都将变为透明轮廓，方便您快速查看桌面和小工具。
            </div>
          </fieldset>
        </article>
      </section>
      <div className="flex justify-end gap-2 mt-3">
        <button type="button" className="default" onClick={() => closeWindow(win.id)}>确定</button>
        <button type="button" onClick={() => closeWindow(win.id)}>取消</button>
      </div>
    </div>
  );
};

export const FilePropertiesApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { vfs, closeWindow } = useOS();
  const node = vfs.find(n => n.id === win.payload?.nodeId);

  return (
    <div className="flex flex-col w-full h-full bg-[#f0f0f0] p-3 text-[12px] text-black select-none">
      <section className="tabs flex-1 flex flex-col">
        <menu role="tablist">
          <button type="button" role="tab" aria-selected="true">常规</button>
          <button type="button" role="tab" disabled>安全</button>
          <button type="button" role="tab" disabled>详细信息</button>
        </menu>
        <article role="tabpanel" className="flex-1 flex flex-col gap-3">
          <div className="flex items-center gap-3 pb-3 border-b border-gray-300">
            <img src={node?.icon || WIN7_ICONS.fileBlank} alt="" className="w-10 h-10 object-contain" />
            <input type="text" readOnly value={node?.name || win.payload?.nodeName || '项目'} className="flex-1" />
          </div>
          <div className="grid grid-cols-[80px_1fr] gap-y-2 text-[12px]">
            <span className="text-gray-600">类型:</span>
            <span>{node ? getNodeTypeLabel(node.type) : '系统对象'}</span>
            <span className="text-gray-600">位置:</span>
            <span className="break-all">{node ? getNodePathString(vfs, node.parentId || node.id) : 'C:\\Users\\Administrator'}</span>
            <span className="text-gray-600">大小:</span>
            <span>{node && node.sizeBytes > 0 ? `${formatFileSize(node.sizeBytes)} (${node.sizeBytes.toLocaleString()} 字节)` : '0 字节'}</span>
            <span className="text-gray-600">修改时间:</span>
            <span>{node?.modifiedAt || '2016/12/13 07:20'}</span>
          </div>
          <div className="border-t border-gray-300 pt-2.5 flex items-center gap-4">
            <span className="text-gray-600">属性:</span>
            <div>
              <input type="checkbox" id="prop-ro" checked={!!node?.readonly} readOnly />
              <label htmlFor="prop-ro">只读(R)</label>
            </div>
            <div>
              <input type="checkbox" id="prop-hid" readOnly />
              <label htmlFor="prop-hid">隐藏(H)</label>
            </div>
          </div>
        </article>
      </section>
      <div className="flex justify-end gap-2 mt-3">
        <button type="button" className="default" onClick={() => closeWindow(win.id)}>确定</button>
        <button type="button" onClick={() => closeWindow(win.id)}>取消</button>
      </div>
    </div>
  );
};

export const HelpApp: React.FC = () => {
  const { openApp } = useOS();
  return (
    <div className="flex flex-col w-full h-full bg-white text-[12px] text-black select-none">
      <div
        className="px-5 py-4 border-b border-[#b9cde3] flex items-center gap-3"
        style={{ background: 'linear-gradient(180deg, #eff6fd 0%, #d4e6f9 100%)' }}
      >
        <img src={WIN7_ICONS.help} alt="" className="w-10 h-10" />
        <div>
          <h2 className="m-0 text-[16px] font-semibold text-[#003399]">Windows 7 帮助和支持</h2>
          <div className="text-[11.5px] text-[#355478]">探索 Aero 桌面、快捷键与内置软件操作指南</div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto has-scrollbar p-5 space-y-4 leading-relaxed">
        <div>
          <div className="font-semibold text-[#003399] mb-1">1. Windows 7 Aero 窗口交互</div>
          <ul className="list-disc pl-5 m-0 space-y-1 text-gray-700">
            <li><strong>Aero Snap</strong>：拖动窗口到屏幕左/右边缘可半屏贴靠，拖到顶部边缘自动最大化。</li>
            <li><strong>Aero Peek</strong>：鼠标悬停任务栏最右下角的「显示桌面」透明条，所有窗口瞬时透明；悬停任务栏图标可预览实时缩略图。</li>
            <li><strong>右键菜单</strong>：桌面空白处、图标、文件夹、任务栏、窗口标题栏、边栏小工具均支持完整 Windows 7 右键菜单。</li>
            <li><strong>快捷键</strong>：<code>Alt+Tab</code> 切换窗口，<code>Alt+R</code> 打开运行对话框，<code>Ctrl+Shift+Esc</code> 启动任务管理器。</li>
          </ul>
        </div>
        <div>
          <div className="font-semibold text-[#003399] mb-1">2. 快速入口</div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => openApp('personalize')}>更换主题/壁纸/玻璃色</button>
            <button type="button" onClick={() => openApp('gadgets')}>管理边栏小工具</button>
            <button type="button" onClick={() => openApp('mail')}>打开 Windows 邮件</button>
            <button type="button" onClick={() => openApp('chrome')}>打开 Google Chrome</button>
          </div>
        </div>
      </div>
    </div>
  );
};
