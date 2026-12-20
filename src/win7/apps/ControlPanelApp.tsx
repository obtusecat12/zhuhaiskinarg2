import {utilities} from "../maintenance"
import {Dialog} from '../admin/ui'
import {adminApps} from '../admin/model'
import React, { useState } from 'react';
import { useOS } from '../OSContext';
import { WIN7_AERO_COLORS, WIN7_ICONS, WIN7_THEMES, WIN7_WALLPAPERS } from '../assets';
import { WinWindow } from '../types';
import { win7Sound } from '../sounds';

export const ControlPanelApp: React.FC<{ win: WinWindow }> = ({ win: _win }) => {
  const { openApp,save,vfs,system } = useOS();
  const [profile, showProfile] = useState(false);
  const [view, setView] = useState<'category' | 'icons'>('category');
  const search = '';

  const categories = [
    {
      title: '系统和安全',
      icon: WIN7_ICONS.securityOk,
      action: () => openApp('system'),
      links: [
        {label:"Windows Update",action:()=>openApp("update")},
        {label:"Windows 防火墙",action:()=>openApp("firewall")},
        { label:'管理工具',action:()=>openApp('compmgmt') },
        { label:'本机存档',action:()=>showProfile(true) },
        { label: '查看计算机的基本信息', action: () => openApp('system') },
        { label: '启动 Windows 任务管理器', action: () => openApp('taskmgr') },
        { label: '查看关于 Windows 版本', action: () => openApp('winver') },
      ],
    },
    {
      title: '网络和 Internet',
      icon: WIN7_ICONS.networkCenter,
      action: () => openApp('networkcenter'),
      links: [
        { label: '查看网络状态和任务', action: () => openApp('networkcenter') },
        { label: '查看局域网计算机', action: () => openApp('explorer', { folderId: 'root_network', title: '网络' }) },
      ],
    },
    {
      title: '硬件和声音',
      icon: WIN7_ICONS.sound,
      action: () => openApp('soundsettings'),
      links: [
        { label: '调整系统音量与提示音', action: () => openApp('soundsettings') },
        { label: '设备管理器', action: () => openApp('devmgmt') },
      ],
    },
    {
      title: '程序',
      icon: WIN7_ICONS.programs,
      action: () => openApp('programs'),
      links: [
        {label:"卸载程序",action:()=>openApp("programs")},
        {label:"屏幕键盘",action:()=>openApp("osk")},
        { label: '管理桌面小工具', action: () => openApp('gadgets') },
        { label: '打开命令提示符', action: () => openApp('cmd') },
      ],
    },
    {
      title: '外观和个性化',
      icon: WIN7_ICONS.personalize,
      action: () => openApp('personalize'),
      links: [
        { label: '更改主题与桌面背景', action: () => openApp('personalize') },
        { label: '调整屏幕分辨率', action: () => openApp('display') },
        { label: '自定义任务栏和「开始」菜单', action: () => openApp('taskbarprops') },
      ],
    },
    {
      title: '时钟、语言和区域',
      icon: WIN7_ICONS.datetime,
      action: () => openApp('datetime'),
      links: [
        { label: '设置时间和日期', action: () => openApp('datetime') },
        { label: '更改键盘或输入法 (CH/EN)', action: () => openApp('datetime') },
      ],
    },
    {
      title: '用户账户和家庭安全',
      icon: WIN7_ICONS.users,
      action: () => openApp('system'),
      links: [{ label: '当前账户：Administrator (管理员)', action: () => openApp('system') }],
    },
    {
      title: '轻松访问',
      icon: WIN7_ICONS.help,
      action: () => openApp('help'),
      links: [{ label: 'Windows 帮助和支持', action: () => openApp('help') }],
    },
  ];

  const allItems = [
    ...utilities.map(a=>({...a,action:()=>openApp(a.id)})),
    { name: '个性化', icon: WIN7_ICONS.personalize, action: () => openApp('personalize') },
    { name: '屏幕分辨率', icon: WIN7_ICONS.display, action: () => openApp('display') },
    { name: '系统', icon: WIN7_ICONS.systemProps, action: () => openApp('system') },
    { name: '网络和共享中心', icon: WIN7_ICONS.networkCenter, action: () => openApp('networkcenter') },
    { name: '声音', icon: WIN7_ICONS.sound, action: () => openApp('soundsettings') },
    { name: '日期和时间', icon: WIN7_ICONS.datetime, action: () => openApp('datetime') },
    { name: '桌面小工具', icon: WIN7_ICONS.themes, action: () => openApp('gadgets') },
    { name: '任务栏和开始菜单', icon: WIN7_ICONS.controlPanel, action: () => openApp('taskbarprops') },
    ...adminApps.map(a=>({...a,action:()=>openApp(a.id)})),
    { name: '任务管理器', icon: WIN7_ICONS.performance, action: () => openApp('taskmgr') },
    { name: 'Windows 帮助', icon: WIN7_ICONS.help, action: () => openApp('help') },
  ];

  const q = search.trim().toLowerCase();

  return (
    <div className="flex flex-col w-full h-full bg-white text-[12px] text-black select-none">
      {profile && <div className="mc" style={{position:'absolute',inset:0,zIndex:5,background:'transparent'}}>
        <Dialog title="本机存档" icon="drive" close={()=>showProfile(false)}
          extra={<button type="button" onClick={save.reset}>重置存档(R)...</button>}>
          <p>{save.error?'无法自动保存，请检查浏览器存储权限和剩余空间。':'自动保存已开启。上次写入时间　'+save.stamp}</p>
          <p>文件系统项目　{vfs.length}　　事件　{system.events.length}</p>
          <p>已保存的文件、回收站、桌面设置和管理工具的改动会保存在此浏览器。清除站点数据会删除存档。</p>
          <p>刷新会关闭窗口。请先保存正在编辑的文件。</p>
        </Dialog>
      </div>}
      <div className="flex-1 overflow-y-auto has-scrollbar px-7 py-5">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-[16px] font-normal text-[#003399] m-0">调整计算机的设置</h2>
          <div className="flex items-center gap-2 text-[12px]">
            <span className="text-gray-600">查看方式:</span>
            <select
              value={view}
              onChange={e => setView(e.target.value as 'category' | 'icons')}
              className="!h-[22px] !py-0"
            >
              <option value="category">类别</option>
              <option value="icons">大图标</option>
            </select>
          </div>
        </div>

        {view === 'category' && !q ? (
          <div className="grid grid-cols-2 gap-x-8 gap-y-5">
            {categories.map(cat => (
              <div key={cat.title} className="flex items-start gap-3">
                <img
                  src={cat.icon}
                  alt=""
                  className="w-12 h-12 object-contain flex-shrink-0 cursor-pointer"
                  onClick={cat.action}
                />
                <div className="flex flex-col">
                  <div
                    className="text-[14px] font-normal text-[#006e12] hover:underline cursor-pointer mb-0.5"
                    onClick={cat.action}
                  >
                    {cat.title}
                  </div>
                  {cat.links.map(l => (
                    <div
                      key={l.label}
                      className="text-[12px] text-[#0066cc] hover:underline cursor-pointer leading-[1.55]"
                      onClick={l.action}
                    >
                      {l.label}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4">
            {allItems
              .filter(it => !q || it.name.toLowerCase().includes(q))
              .map(it => (
                <div
                  key={it.name}
                  onClick={it.action}
                  className="win7-file-item p-2.5 flex items-center gap-3 cursor-pointer"
                >
                  <img src={it.icon} alt="" className="w-9 h-9 object-contain" />
                  <span className="text-[#0066cc] hover:underline font-medium">{it.name}</span>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const PersonalizeApp: React.FC = () => {
  const { settings, updateSettings, applyTheme, openApp } = useOS();
  const [subPage, setSubPage] = useState<'themes' | 'wallpaper' | 'color'>('themes');

  return (
    <div className="flex w-full h-full bg-white text-[12px] text-black select-none">
      {/* Authentic Windows 7 Left Control Panel Sidebar */}
      <div
        className="w-[186px] flex-shrink-0 p-4 border-r border-[#d5e1f0] flex flex-col gap-2"
        style={{ background: 'linear-gradient(180deg, #f3f7fc 0%, #e4edf8 100%)' }}
      >
        <div
          className="text-[#0066cc] hover:underline cursor-pointer font-medium"
          onClick={() => openApp('controlpanel')}
        >
          控制面板主页
        </div>
        <div className="my-1 border-t border-[#ccd8e8]" />
        <div
          className={`cursor-pointer hover:underline ${subPage === 'themes' ? 'font-bold text-[#003399]' : 'text-[#0066cc]'}`}
          onClick={() => setSubPage('themes')}
        >
          Aero 主题库
        </div>
        <div
          className={`cursor-pointer hover:underline ${subPage === 'wallpaper' ? 'font-bold text-[#003399]' : 'text-[#0066cc]'}`}
          onClick={() => setSubPage('wallpaper')}
        >
          更改桌面背景
        </div>
        <div
          className={`cursor-pointer hover:underline ${subPage === 'color' ? 'font-bold text-[#003399]' : 'text-[#0066cc]'}`}
          onClick={() => setSubPage('color')}
        >
          窗口颜色和外观
        </div>
        <div className="text-[#0066cc] hover:underline cursor-pointer" onClick={() => openApp('soundsettings')}>
          更改声音效果
        </div>
        <div className="mt-auto pt-3 border-t border-[#ccd8e8] flex flex-col gap-1.5">
          <div className="text-gray-600 text-[11px]">另请参阅</div>
          <div className="text-[#0066cc] hover:underline cursor-pointer" onClick={() => openApp('display')}>
            显示 / 屏幕分辨率
          </div>
          <div className="text-[#0066cc] hover:underline cursor-pointer" onClick={() => openApp('taskbarprops')}>
            任务栏和「开始」菜单
          </div>
          <div className="text-[#0066cc] hover:underline cursor-pointer" onClick={() => openApp('gadgets')}>
            桌面小工具
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto has-scrollbar p-5">
          {subPage === 'themes' && (
            <>
              <h2 className="text-[17px] font-normal text-[#003399] mt-0 mb-1">
                更改计算机上的视觉效果和声音
              </h2>
              <p className="text-gray-600 mt-0 mb-4">
                单击某个主题可立即更改桌面背景、Aero 窗口玻璃颜色和系统声音方案。
              </p>

              <div className="text-[12px] font-semibold text-[#1e395b] border-b border-[#d5e0ec] pb-1 mb-3">
                Aero 主题 ({WIN7_THEMES.length})
              </div>

              <div className="grid grid-cols-3 gap-3.5">
                {WIN7_THEMES.map(theme => {
                  const wp = WIN7_WALLPAPERS.find(w => w.id === theme.wallpaperId) || WIN7_WALLPAPERS[0];
                  const col = WIN7_AERO_COLORS.find(c => c.id === theme.colorId) || WIN7_AERO_COLORS[0];
                  const isCur =
                    settings.wallpaperId === theme.wallpaperId &&
                    settings.aeroColorId === theme.colorId &&
                    settings.glassTransparency === theme.glassTransparency;
                  return (
                    <div
                      key={theme.id}
                      onClick={() => applyTheme(theme.id)}
                      className={`p-2 rounded-[4px] border cursor-pointer flex flex-col items-center transition-all ${
                        isCur
                          ? 'bg-[#dcebfc] border-[#3c7fb1] shadow-sm'
                          : 'bg-white border-transparent hover:bg-[#eef6fe] hover:border-[#b5d4f5]'
                      }`}
                    >
                      <div className="relative w-full h-[84px] rounded-[3px] overflow-hidden border border-gray-400 shadow-sm mb-1.5">
                        <img src={wp.url} alt={theme.name} className="w-full h-full object-cover" />
                        <div
                          className="absolute bottom-0 left-0 right-0 h-[14px] border-t border-white/60"
                          style={{ backgroundColor: col.hex, opacity: theme.glassTransparency ? 0.8 : 1 }}
                        />
                      </div>
                      <span className="text-[12px] font-medium text-gray-800">{theme.name}</span>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {subPage === 'wallpaper' && (
            <>
              <h2 className="text-[17px] font-normal text-[#003399] mt-0 mb-1">选择桌面背景</h2>
              <p className="text-gray-600 mt-0 mb-3">
                以下均为 Microsoft Windows 7 官方原版高清壁纸，单击即可实时切换：
              </p>

              <div className="grid grid-cols-3 gap-3 mb-4">
                {WIN7_WALLPAPERS.map(wp => (
                  <div
                    key={wp.id}
                    onClick={() => {
                      updateSettings({ wallpaperId: wp.id });
                      win7Sound.play('navStart');
                    }}
                    className={`p-1.5 rounded-[3px] border cursor-pointer ${
                      settings.wallpaperId === wp.id
                        ? 'bg-[#dcebfc] border-[#3c7fb1]'
                        : 'border-gray-200 hover:bg-[#eef6fe]'
                    }`}
                  >
                    <img src={wp.url} alt={wp.name} className="w-full h-[82px] object-cover rounded-[2px] mb-1" />
                    <div className="text-[11px] truncate text-center">{wp.name}</div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-gray-200">
                <span>图片位置(P):</span>
                <select
                  value={settings.wallpaperFit}
                  onChange={e => updateSettings({ wallpaperFit: e.target.value as any })}
                >
                  <option value="cover">填充</option>
                  <option value="contain">适应</option>
                  <option value="stretch">拉伸</option>
                  <option value="tile">平铺</option>
                  <option value="center">居中</option>
                </select>
              </div>
            </>
          )}

          {subPage === 'color' && (
            <>
              <h2 className="text-[17px] font-normal text-[#003399] mt-0 mb-1">更改窗口边框、「开始」菜单和任务栏的颜色</h2>
              <p className="text-gray-600 mt-0 mb-4">
                选择您喜欢的 Windows Aero 玻璃色调，实时作用于全局窗口与任务栏：
              </p>

              <div className="grid grid-cols-8 gap-2.5 mb-5">
                {WIN7_AERO_COLORS.map(c => (
                  <div
                    key={c.id}
                    title={c.name}
                    onClick={() => {
                      updateSettings({ aeroColorId: c.id });
                      win7Sound.play('ding');
                    }}
                    className="h-[40px] rounded-[4px] cursor-pointer relative overflow-hidden transition-transform hover:scale-105"
                    style={{
                      background: `linear-gradient(135deg, rgba(255,255,255,0.45) 0%, transparent 45%), ${c.hex}`,
                      border: settings.aeroColorId === c.id ? '2px solid #000' : '1px solid rgba(0,0,0,0.42)',
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.65)',
                    }}
                  />
                ))}
              </div>

              <div className="mb-4">
                <input
                  type="checkbox"
                  id="aero-trans-chk"
                  checked={settings.glassTransparency}
                  onChange={e => updateSettings({ glassTransparency: e.target.checked })}
                />
                <label htmlFor="aero-trans-chk">启用透明效果 (Aero Glass)</label>
              </div>

              <div className="max-w-[360px]">
                <div className="flex justify-between mb-1">
                  <span>颜色浓度(I):</span>
                  <span>{settings.colorIntensity}%</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={100}
                  value={settings.colorIntensity}
                  onChange={e => updateSettings({ colorIntensity: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
            </>
          )}
        </div>

        {/* Bottom Quick Switcher Bar like real Win7 Personalization */}
        <div className="h-[68px] border-t border-[#d0dce8] bg-[#f5f8fc] px-5 flex items-center justify-around flex-shrink-0">
          <div
            className="flex flex-col items-center cursor-pointer hover:underline"
            onClick={() => setSubPage('wallpaper')}
          >
            <img src={WIN7_ICONS.photoViewer} alt="" className="w-7 h-7 object-contain mb-0.5" />
            <span className="text-[11px] text-[#003399]">桌面背景</span>
          </div>
          <div
            className="flex flex-col items-center cursor-pointer hover:underline"
            onClick={() => setSubPage('color')}
          >
            <img src={WIN7_ICONS.personalize} alt="" className="w-7 h-7 object-contain mb-0.5" />
            <span className="text-[11px] text-[#003399]">窗口颜色</span>
          </div>
          <div
            className="flex flex-col items-center cursor-pointer hover:underline"
            onClick={() => openApp('soundsettings')}
          >
            <img src={WIN7_ICONS.sound} alt="" className="w-7 h-7 object-contain mb-0.5" />
            <span className="text-[11px] text-[#003399]">声音</span>
          </div>
          <div
            className="flex flex-col items-center cursor-pointer hover:underline"
            onClick={() => openApp('display')}
          >
            <img src={WIN7_ICONS.display} alt="" className="w-7 h-7 object-contain mb-0.5" />
            <span className="text-[11px] text-[#003399]">屏幕保护 / 分辨率</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const DisplayApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { settings, updateSettings, closeWindow, notify } = useOS();
  const [res, setRes] = useState(settings.resolution);
  const [orient, setOrient] = useState('横向');

  return (
    <div className="flex flex-col w-full h-full bg-white text-[12px] text-black p-5 select-none">
      <h2 className="text-[17px] font-normal text-[#003399] mt-0 mb-3">更改显示器的外观</h2>
      <div className="flex flex-col items-center justify-center bg-[#f1f5fb] border border-[#ccd9ea] rounded p-5 mb-4">
        <div
          className="w-[152px] h-[98px] rounded-[4px] border-[3px] border-[#365a86] flex items-center justify-center text-white text-[36px] font-light shadow-md"
          style={{ background: 'linear-gradient(135deg, #4b95e2 0%, #1c5ba6 100%)' }}
        >
          1
        </div>
        <div className="w-[46px] h-[8px] bg-[#647890] rounded-b mt-0.5" />
        <div className="text-[11px] text-gray-600 mt-2">1. 通用即插即用监视器 (ThinkPad LCD)</div>
      </div>

      <div className="flex flex-col gap-3 max-w-[420px]">
        <div className="flex items-center">
          <span className="w-[90px] text-right pr-3">显示器(D):</span>
          <select className="flex-1">
            <option>1. 移动 PC 显示器 (Intel HD Graphics 4600)</option>
          </select>
        </div>
        <div className="flex items-center">
          <span className="w-[90px] text-right pr-3">分辨率(R):</span>
          <select className="flex-1" value={res} onChange={e => setRes(e.target.value)}>
            <option>1920 × 1080</option>
            <option>1366 × 768 (推荐)</option>
            <option>1280 × 720</option>
            <option>1024 × 768</option>
          </select>
        </div>
        <div className="flex items-center">
          <span className="w-[90px] text-right pr-3">方向(O):</span>
          <select className="flex-1" value={orient} onChange={e => setOrient(e.target.value)}>
            <option>横向</option>
            <option>纵向</option>
          </select>
        </div>
      </div>

      <div className="mt-auto pt-3 border-t border-gray-200 flex justify-end gap-2">
        <button
          type="button"
          className="default"
          onClick={() => {
            updateSettings({ resolution: res });
            notify('屏幕分辨率', `已保留显示设置 (${res}, ${orient})。`);
            closeWindow(win.id);
          }}
        >
          确定
        </button>
        <button type="button" onClick={() => closeWindow(win.id)}>
          取消
        </button>
        <button
          type="button"
          onClick={() => {
            updateSettings({ resolution: res });
            notify('屏幕分辨率', `已应用分辨率 ${res}。`);
          }}
        >
          应用(A)
        </button>
      </div>
    </div>
  );
};

export const SystemPropsApp: React.FC = () => {
  const { openApp } = useOS();
  return (
    <div className="flex w-full h-full bg-white text-[12px] text-black select-none">
      <div
        className="w-[176px] flex-shrink-0 p-4 border-r border-[#d5e1f0] flex flex-col gap-2"
        style={{ background: 'linear-gradient(180deg, #f3f7fc 0%, #e4edf8 100%)' }}
      >
        <div className="text-[#0066cc] hover:underline cursor-pointer" onClick={() => openApp('controlpanel')}>
          控制面板主页
        </div>
        <div className="my-1 border-t border-[#ccd8e8]" />
        <div className="text-[#0066cc] hover:underline cursor-pointer" onClick={() => openApp('devmgmt')}>
          设备管理器
        </div>
        <div className="text-[#0066cc] hover:underline cursor-pointer" onClick={() => openApp('winver')}>
          关于 Windows
        </div>
        <div className="text-[#0066cc] hover:underline cursor-pointer" onClick={() => openApp('personalize')}>
          个性化外观设置
        </div>
      </div>

      <div className="flex-1 overflow-y-auto has-scrollbar p-6">
        <div className="flex items-start justify-between border-b border-[#d5e0ec] pb-4 mb-4">
          <div>
            <h2 className="text-[17px] font-normal text-[#003399] mt-0 mb-2">查看有关计算机的基本信息</h2>
            <div className="text-[13px] font-semibold text-[#1e395b] mb-1">Windows 版本</div>
            <div>Windows 7 旗舰版</div>
            <div>Copyright © 2009 Microsoft Corporation。保留所有权利。</div>
            <div>Service Pack 1</div>
          </div>
          <img src={WIN7_ICONS.win7Flag} alt="Windows 7" className="w-16 h-16 object-contain" />
        </div>

        <div className="mb-4">
          <div className="text-[13px] font-semibold text-[#1e395b] border-b border-[#e4ecf5] pb-1 mb-2">系统</div>
          <div className="grid grid-cols-[120px_1fr] gap-y-1.5">
            <span className="text-gray-600">分级:</span>
            <span className="flex items-center gap-2">
              <span className="px-1.5 py-0.5 bg-[#4a80c4] text-white font-bold rounded-[2px] text-[11px]">5.9</span>
              <span className="text-[#0066cc]">Windows 体验指数</span>
            </span>
            <span className="text-gray-600">处理器:</span>
            <span>Intel(R) Core(TM) i5-4210M CPU @ 2.60GHz 2.60 GHz</span>
            <span className="text-gray-600">安装内存(RAM):</span>
            <span>8.00 GB (7.88 GB 可用)</span>
            <span className="text-gray-600">系统类型:</span>
            <span>64 位操作系统</span>
          </div>
        </div>

        <div className="mb-4">
          <div className="text-[13px] font-semibold text-[#1e395b] border-b border-[#e4ecf5] pb-1 mb-2">
            计算机名称、域和工作组设置
          </div>
          <div className="grid grid-cols-[120px_1fr] gap-y-1.5">
            <span className="text-gray-600">计算机名:</span>
            <span>WIN7-PC</span>
            <span className="text-gray-600">工作组:</span>
            <span>WORKGROUP</span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[#d5e0ec]">
          <div>
            <div className="font-semibold text-[#1e395b]">Windows 激活</div>
            <div className="text-gray-600">Windows 已激活 · 产品 ID: 00426-OEM-8992662-00497</div>
          </div>
          <div className="px-3 py-1 rounded border border-[#72a9df] bg-gradient-to-b from-[#eaf4ff] to-[#cde4fb] text-[#114275] font-semibold text-[11px]">
            ✓ 正版 Microsoft 软件
          </div>
        </div>
      </div>
    </div>
  );
};

export const NetworkCenterApp: React.FC = () => {
  const { settings, updateSettings } = useOS();
  return (
    <div className="flex w-full h-full bg-white text-[12px] text-black select-none">
      <div
        className="w-[176px] flex-shrink-0 p-4 border-r border-[#d5e1f0] flex flex-col gap-2"
        style={{ background: 'linear-gradient(180deg, #f3f7fc 0%, #e4edf8 100%)' }}
      >
        <div className="font-semibold text-[#1e395b]">管理无线网络</div>
        <div className="text-[#0066cc] hover:underline cursor-pointer" onClick={() => updateSettings({ wifiConnected: true })}>
          重新连接无线网络
        </div>
        <div className="text-[#0066cc] hover:underline cursor-pointer" onClick={() => updateSettings({ wifiConnected: false })}>
          断开当前网络连接
        </div>
      </div>
      <div className="flex-1 p-6 overflow-y-auto has-scrollbar">
        <h2 className="text-[17px] font-normal text-[#003399] mt-0 mb-4">查看基本网络信息并设置连接</h2>

        {/* Authentic Win7 Network Topology Map */}
        <div className="bg-[#f5f9fe] border border-[#cfddeb] rounded p-5 flex items-center justify-around mb-5">
          <div className="flex flex-col items-center gap-1">
            <img src={WIN7_ICONS.computer} alt="" className="w-11 h-11" />
            <span className="font-semibold">WIN7-PC</span>
            <span className="text-[11px] text-gray-500">(此计算机)</span>
          </div>
          <div className={`h-[3px] flex-1 mx-3 ${settings.wifiConnected ? 'bg-[#3da04d]' : 'bg-gray-300'}`} />
          <div className="flex flex-col items-center gap-1">
            <img src={WIN7_ICONS.netHouse} alt="" className="w-11 h-11" />
            <span className="font-semibold">{settings.wifiConnected ? settings.activeWifi : '未连接'}</span>
            <span className="text-[11px] text-gray-500">家庭网络</span>
          </div>
          <div className={`h-[3px] flex-1 mx-3 ${settings.wifiConnected ? 'bg-[#3da04d]' : 'bg-red-400'}`} />
          <div className="flex flex-col items-center gap-1">
            <img src={WIN7_ICONS.network} alt="" className="w-11 h-11" />
            <span className="font-semibold">Internet</span>
            <span className="text-[11px] text-gray-500">{settings.wifiConnected ? '已连接' : '断开'}</span>
          </div>
        </div>

        <div className="text-[13px] font-semibold text-[#1e395b] border-b border-[#dde6f0] pb-1 mb-3">
          查看活动网络
        </div>
        <div className="flex items-center justify-between bg-[#fafcff] border border-[#dde6f0] rounded p-3">
          <div className="flex items-center gap-3">
            <img src={WIN7_ICONS.netHouse} alt="" className="w-9 h-9" />
            <div>
              <div className="font-semibold">{settings.wifiConnected ? settings.activeWifi : '无活动网络'}</div>
              <div className="text-[11px] text-gray-500">家庭网络 · IPv4: 192.168.0.108</div>
            </div>
          </div>
          <div className="text-right text-[11.5px]">
            <div>访问类型: <span className="font-semibold">{settings.wifiConnected ? 'Internet' : '无网络访问'}</span></div>
            <div>连接: <span className="text-[#0066cc]">无线网络连接 ({settings.activeWifi})</span></div>
          </div>
        </div>
      </div>
    </div>
  );
};
