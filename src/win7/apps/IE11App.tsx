import React, { useState, useRef, useEffect } from 'react';
import { WIN7_ICONS } from '../assets';
import { WinWindow } from '../types';
import { Win7Window } from '../Win7Window';
import { useOS } from '../OSContext';

interface IETab {
  id: string;
  history: string[];
  histIdx: number;
  title: string;
}

const getTabTitle = (url: string): string => {
  if (url === 'about:tabs') return '新选项卡';
  if (url.includes('msn.com')) return 'MSN 中文网 - 资讯、娱乐、汽车、时尚';
  if (url.includes('purpleisland.com')) return '紫岛揭示板';
  if (url.includes('timeachieve.org')) return '时光档案馆';
  if (url.includes('bing.com')) return '必应搜索 - Bing';
  return url;
};

const splitUrlParts = (raw: string): { scheme: string; host: string; rest: string } => {
  const m = raw.match(/^(https?:\/\/)([^/]+)(.*)$/i);
  if (!m) return { scheme: '', host: raw, rest: '' };
  return { scheme: m[1], host: m[2], rest: m[3] };
};

export const IE11App: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { closeWindow, notify, setWindowTitle } = useOS();
  const [tabs, setTabs] = useState<IETab[]>([
    {
      id: 't1',
      history: ['http://cn.msn.com/'],
      histIdx: 0,
      title: 'MSN 中文网 - 资讯、娱乐、汽车、时尚',
    },
  ]);
  const [activeTabId, setActiveTabId] = useState('t1');
  const [inputUrl, setInputUrl] = useState('http://cn.msn.com/');
  const [addrFocused, setAddrFocused] = useState(false);
  const [compatMode, setCompatMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [showFavorites, setShowFavorites] = useState(false);
  const [favTab, setFavTab] = useState<'favorites' | 'feeds' | 'history'>('favorites');
  const [showTools, setShowTools] = useState(false);
  const [hoveredCloseId, setHoveredCloseId] = useState<string | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const favRef = useRef<HTMLDivElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);

  const activeTab = tabs.find(t => t.id === activeTabId) || tabs[0];
  const currentUrl = activeTab.history[activeTab.histIdx];

  useEffect(() => {
    setWindowTitle(win.id, `${activeTab.title} - Internet Explorer`, WIN7_ICONS.ie);
  }, [activeTab.title, win.id, setWindowTitle]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setShowDropdown(false);
      if (favRef.current && !favRef.current.contains(e.target as Node)) setShowFavorites(false);
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) setShowTools(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const triggerBriefLoad = () => {
    setLoading(true);
    window.setTimeout(() => setLoading(false), 380);
  };

  const navigate = (target: string) => {
    let finalUrl = target.trim();
    if (!finalUrl) return;
    if (finalUrl === 'purpleisland.com' || finalUrl === 'www.purpleisland.com') {
      finalUrl = 'https://www.purpleisland.com/Forum';
    } else if (finalUrl === 'timeachieve.org' || finalUrl === 'www.timeachieve.org') {
      finalUrl = 'https://timeachieve.org';
    } else if (finalUrl === 'cn.msn.com' || finalUrl === 'msn.com') {
      finalUrl = 'http://cn.msn.com/';
    } else if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://') && !finalUrl.startsWith('about:')) {
      finalUrl = `http://${finalUrl}`;
    }

    setTabs(prev =>
      prev.map(t => {
        if (t.id !== activeTab.id) return t;
        const nextHist = t.history.slice(0, t.histIdx + 1);
        nextHist.push(finalUrl);
        return {
          ...t,
          history: nextHist,
          histIdx: nextHist.length - 1,
          title: getTabTitle(finalUrl),
        };
      })
    );
    setInputUrl(finalUrl);
    setAddrFocused(false);
    setShowDropdown(false);
    setShowFavorites(false);
    triggerBriefLoad();
  };

  const goBack = () => {
    if (activeTab.histIdx <= 0) return;
    const nextIdx = activeTab.histIdx - 1;
    const nextUrl = activeTab.history[nextIdx];
    setTabs(prev =>
      prev.map(t => (t.id === activeTab.id ? { ...t, histIdx: nextIdx, title: getTabTitle(nextUrl) } : t))
    );
    setInputUrl(nextUrl);
  };

  const goForward = () => {
    if (activeTab.histIdx >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.histIdx + 1;
    const nextUrl = activeTab.history[nextIdx];
    setTabs(prev =>
      prev.map(t => (t.id === activeTab.id ? { ...t, histIdx: nextIdx, title: getTabTitle(nextUrl) } : t))
    );
    setInputUrl(nextUrl);
  };

  const openNewTab = (initial = 'about:tabs') => {
    const id = `t_${Date.now()}`;
    const newTab: IETab = {
      id,
      history: [initial],
      histIdx: 0,
      title: getTabTitle(initial),
    };
    setTabs(prev => [...prev, newTab]);
    setActiveTabId(id);
    setInputUrl(initial === 'about:tabs' ? '' : initial);
  };

  const closeTab = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (tabs.length <= 1) {
      closeWindow(win.id);
      return;
    }
    const nextTabs = tabs.filter(t => t.id !== id);
    setTabs(nextTabs);
    if (activeTabId === id) {
      const fallback = nextTabs[nextTabs.length - 1];
      setActiveTabId(fallback.id);
      const u = fallback.history[fallback.histIdx];
      setInputUrl(u === 'about:tabs' ? '' : u);
    }
  };

  const selectTab = (t: IETab) => {
    setActiveTabId(t.id);
    const u = t.history[t.histIdx];
    setInputUrl(u === 'about:tabs' ? '' : u);
  };

  const isHttps = currentUrl.startsWith('https://');
  const urlParts = splitUrlParts(currentUrl);

  // Authentic Windows 7 Internet Explorer 11 Single-Row DWM Aero Glass Top Bar
  // (No separate titlebar; Home / Favorites / Tools sit directly beneath Min / Max / Close!)
  const ieSingleRowAeroChrome = (
    <div className="flex items-center flex-1 min-w-0 gap-1.5 w-full pt-[18px]">
      {/* Back (30px) + Forward (24px) Glossy Aero Orbs */}
      <div className="flex items-center win7-no-drag flex-shrink-0">
        <button
          type="button"
          className="win7-ie-nav-back"
          disabled={activeTab.histIdx === 0}
          onClick={goBack}
          title="后退 (Alt+向右键)"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path
              d="M9.5 3.2L4.2 8L9.5 12.8M4.8 8H12.5"
              stroke={activeTab.histIdx === 0 ? '#5c6e80' : '#ffffff'}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          className="win7-ie-nav-fwd"
          disabled={activeTab.histIdx >= activeTab.history.length - 1}
          onClick={goForward}
          title="前进"
        >
          <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
            <path
              d="M6.5 3.4L11.6 8L6.5 12.6M11 8H3.8"
              stroke={activeTab.histIdx >= activeTab.history.length - 1 ? '#5c6e80' : '#ffffff'}
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      {/* Glossy IE11 Address Bar with Domain Highlighting & Real ieframe Icons */}
      <div className="relative w-[365px] flex-shrink-0 win7-no-drag" ref={dropdownRef}>
        <form
          onSubmit={e => {
            e.preventDefault();
            navigate(inputUrl);
          }}
          className="win7-ie-address-bar"
        >
          <img
            src={isHttps ? '/win7/ie/lock_16.png' : WIN7_ICONS.ie}
            alt=""
            className="w-4 h-4 object-contain ml-1.5 mr-1 flex-shrink-0"
            draggable={false}
          />
          <div
            className="relative flex-1 min-w-0 h-full flex items-center"
            onClick={() => setAddrFocused(true)}
          >
            {addrFocused ? (
              <input
                type="text"
                autoFocus
                value={inputUrl}
                onChange={e => setInputUrl(e.target.value)}
                onBlur={() => setAddrFocused(false)}
                placeholder="键入网址或搜索内容"
                className="w-full h-full border-none outline-none bg-transparent text-[12px] text-[#000] px-0.5"
                style={{ boxShadow: 'none' }}
              />
            ) : (
              <div className="w-full truncate text-[12px] px-0.5 cursor-text">
                {currentUrl === 'about:tabs' ? (
                  <span className="text-[#6d7a89] italic">键入网址或搜索内容</span>
                ) : (
                  <>
                    <span className="text-[#777]">{urlParts.scheme}</span>
                    <span className="text-[#000] font-normal">{urlParts.host}</span>
                    <span className="text-[#777]">{urlParts.rest}</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Inside Address Bar Right Controls: Search / Dropdown / Compat View / Refresh / Stop */}
          <button
            type="button"
            className="w-[18px] h-[22px] inline-flex items-center justify-center border-none bg-transparent hover:bg-[#e5f3ff]"
            title="使用必应搜索"
            onClick={() => navigate(inputUrl)}
          >
            <img src="/win7/ie/search.png" alt="" className="w-3.5 h-3.5 object-contain" draggable={false} />
          </button>
          <button
            type="button"
            className="w-[14px] h-[22px] inline-flex items-center justify-center border-none bg-transparent hover:bg-[#e5f3ff] text-[9px] text-[#44586e]"
            title="显示历史记录地址"
            onClick={() => setShowDropdown(v => !v)}
          >
            ▾
          </button>
          <button
            type="button"
            className={`win7-ie-addr-btn ${compatMode ? 'bg-[#d4ebff]' : ''}`}
            title={compatMode ? '已启用兼容性视图' : '兼容性视图'}
            onClick={() => {
              setCompatMode(v => !v);
              notify('Internet Explorer', compatMode ? '已关闭兼容性视图。' : '已为当前站点启用兼容性视图。', WIN7_ICONS.ie);
            }}
          >
            <img src="/win7/ie/compat_16.png" alt="" className="w-3.5 h-3.5 object-contain" draggable={false} />
          </button>
          <button
            type="button"
            className="win7-ie-addr-btn"
            title="刷新 (F5)"
            onClick={triggerBriefLoad}
          >
            <img
              src="/win7/icons/refresh.png"
              alt=""
              className={`w-3.5 h-3.5 object-contain ${loading ? 'animate-spin' : ''}`}
              draggable={false}
            />
          </button>
          <button
            type="button"
            className="win7-ie-addr-btn"
            title="停止 (Esc)"
            onClick={() => setLoading(false)}
          >
            <img src="/win7/ie/stop_addr.png" alt="" className="w-3.5 h-3.5 object-contain" draggable={false} />
          </button>
        </form>

        {/* Address Bar History Dropdown */}
        {showDropdown && (
          <div className="absolute left-0 top-[25px] w-full bg-white border border-[#7c9bb8] shadow-lg z-50 py-1 text-[12px]">
            <div className="px-2.5 py-0.5 text-[11px] text-[#0055aa] bg-[#f4f8fc] border-b border-[#e5edf5]">历史记录</div>
            {[
              { title: 'MSN 中文网 - 首页', url: 'http://cn.msn.com/' },
              { title: '时光档案馆', url: 'https://timeachieve.org' },
              { title: '紫岛揭示板', url: 'https://www.purpleisland.com/Forum' },
            ].map(item => (
              <div
                key={item.url}
                onClick={() => navigate(item.url)}
                className="flex items-center gap-2 px-2.5 py-1.5 hover:bg-[#dcebfc] cursor-pointer"
              >
                <img src={WIN7_ICONS.ie} alt="" className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="font-medium text-[#111] truncate">{item.url}</span>
                <span className="text-[#66788d] text-[11px] truncate ml-auto">{item.title}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Inline Aero Glass Tabs + Square New Tab Button */}
      <div className="flex items-center flex-1 min-w-0 gap-[2px] win7-no-drag">
        {tabs.map(t => {
          const isAct = t.id === activeTab.id;
          return (
            <div
              key={t.id}
              onClick={() => selectTab(t)}
              className={`win7-ie-tab ${isAct ? 'active' : ''}`}
              title={t.title}
            >
              <img src={WIN7_ICONS.ie} alt="" className="w-3.5 h-3.5 object-contain flex-shrink-0" draggable={false} />
              <span className="flex-1 truncate">{t.title}</span>
              <button
                type="button"
                onClick={e => closeTab(e, t.id)}
                onMouseEnter={() => setHoveredCloseId(t.id)}
                onMouseLeave={() => setHoveredCloseId(null)}
                className="w-4 h-4 inline-flex items-center justify-center border-none bg-transparent p-0 flex-shrink-0"
                title="关闭选项卡 (Ctrl+W)"
              >
                <img
                  src={hoveredCloseId === t.id ? '/win7/ie/tab_close_hover.png' : '/win7/ie/tab_close.png'}
                  alt="关闭"
                  className="w-3.5 h-3.5 object-contain"
                  draggable={false}
                />
              </button>
            </div>
          );
        })}

        <button
          type="button"
          className="win7-ie-newtab"
          onClick={() => openNewTab('about:tabs')}
          title="新建选项卡 (Ctrl+T)"
        >
          <span className="w-2.5 h-2.5 opacity-0">+</span>
        </button>
      </div>

      {/* Right Aero Glass Toolbar Icons: Home / Favorites / Tools (positioned directly beneath Min/Max/Close!) */}
      <div className="flex items-center gap-1 flex-shrink-0 win7-no-drag relative pr-0.5">
        <button
          type="button"
          className="win7-ie-glass-tool"
          title="主页 (Alt+Home)"
          onClick={() => navigate('http://cn.msn.com/')}
        >
          <img src="/win7/ie/home_24.png" alt="主页" className="w-[18px] h-[18px] object-contain" draggable={false} />
        </button>

        <div className="relative" ref={favRef}>
          <button
            type="button"
            className={`win7-ie-glass-tool ${showFavorites ? 'active' : ''}`}
            title="查看收藏夹、源和历史记录 (Alt+C)"
            onClick={() => {
              setShowFavorites(v => !v);
              setShowTools(false);
            }}
          >
            <img src="/win7/ie/favorites_24.png" alt="收藏夹" className="w-[18px] h-[18px] object-contain" draggable={false} />
          </button>
          {showFavorites && (
            <div className="absolute right-0 top-[25px] w-[268px] bg-[#f8fbff] border border-[#7c9bb8] shadow-[0_8px_22px_rgba(0,0,0,0.3)] z-50 text-[12px]">
              <div className="flex border-b border-[#c5d5e6] bg-[#eef4fb] pt-1 px-1 gap-0.5">
                {(
                  [
                    { id: 'favorites', label: '收藏夹' },
                    { id: 'feeds', label: '源' },
                    { id: 'history', label: '历史记录' },
                  ] as const
                ).map(ft => (
                  <button
                    key={ft.id}
                    type="button"
                    onClick={() => setFavTab(ft.id)}
                    className={`flex-1 py-1 text-[11.5px] rounded-t-[2px] border border-b-0 ${
                      favTab === ft.id
                        ? 'bg-white border-[#b5c7dc] text-[#003399] font-semibold -mb-[1px]'
                        : 'bg-transparent border-transparent text-[#333] hover:bg-white/60'
                    }`}
                  >
                    {ft.label}
                  </button>
                ))}
              </div>
              <div className="p-2 bg-white min-h-[160px] space-y-0.5">
                {favTab === 'favorites' && (
                  <>
                    <div
                      className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[#dcebfc] cursor-pointer"
                      onClick={() => navigate('http://cn.msn.com/')}
                    >
                      <img src="/win7/ie/home_16.png" alt="" className="w-4 h-4" />
                      <span>MSN 中文网</span>
                    </div>
                    <div
                      className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[#dcebfc] cursor-pointer"
                      onClick={() => navigate('https://timeachieve.org')}
                    >
                      <img src="/win7/ie/favorites_16.png" alt="" className="w-4 h-4" />
                      <span>时光档案馆 (timeachieve.org)</span>
                    </div>
                    <div
                      className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[#dcebfc] cursor-pointer"
                      onClick={() => navigate('https://www.purpleisland.com/Forum')}
                    >
                      <img src="/win7/ie/favorites_16.png" alt="" className="w-4 h-4" />
                      <span>紫岛揭示板 (purpleisland.com)</span>
                    </div>
                  </>
                )}
                {favTab === 'feeds' && (
                  <div className="p-3 text-gray-500 text-[11.5px] flex items-center gap-2">
                    <img src="/win7/ie/feeds_16.png" alt="" className="w-4 h-4" />
                    <span>尚未订阅任何 RSS 源。</span>
                  </div>
                )}
                {favTab === 'history' && (
                  <div className="space-y-0.5">
                    {activeTab.history.map((u, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[#dcebfc] cursor-pointer truncate"
                        onClick={() => navigate(u)}
                      >
                        <img src={WIN7_ICONS.ie} alt="" className="w-3.5 h-3.5" />
                        <span className="truncate">{getTabTitle(u)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative" ref={toolsRef}>
          <button
            type="button"
            className={`win7-ie-glass-tool ${showTools ? 'active' : ''}`}
            title="工具 (Alt+X)"
            onClick={() => {
              setShowTools(v => !v);
              setShowFavorites(false);
            }}
          >
            <img src="/win7/ie/tools_24.png" alt="工具" className="w-[18px] h-[18px] object-contain" draggable={false} />
          </button>
          {showTools && (
            <div className="absolute right-0 top-[25px] w-[205px] bg-[#f8fbff] border border-[#7c9bb8] shadow-[0_8px_22px_rgba(0,0,0,0.3)] z-50 py-1 text-[12px]">
              {[
                { icon: '/win7/ie/print_16.png', label: '打印(P)...', onClick: () => notify('打印', '未检测到已连接的默认打印机。') },
                { icon: '/win7/ie/compat_16.png', label: '兼容性视图设置(B)', onClick: () => setCompatMode(v => !v) },
                { icon: '/win7/ie/shield_16.png', label: '安全(S) — InPrivate 浏览', onClick: () => openNewTab('about:tabs') },
                { icon: '/win7/ie/tools_16.png', label: 'Internet 选项(O)', onClick: () => notify('Internet 选项', '主页：http://cn.msn.com/\n区域安全级别：中-高', WIN7_ICONS.ie) },
                { icon: '/win7/ie/help_16.png', label: '关于 Internet Explorer(A)', onClick: () => setAboutOpen(true) },
              ].map(item => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setShowTools(false);
                    item.onClick();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[#dcebfc] text-left text-[#111]"
                >
                  <img src={item.icon} alt="" className="w-4 h-4 object-contain" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <Win7Window win={win} customTitleBarContent={ieSingleRowAeroChrome} titleBarClassName="win7-ie-titlebar">
      <div className="flex flex-col w-full h-full bg-white text-[12px] text-black select-none relative">
        {/* Content View */}
        <div className="flex-1 bg-white overflow-y-auto has-scrollbar">
          {currentUrl.includes('purpleisland.com') ? (
            <iframe src="/island/index.html" className="w-full h-full border-none" title="紫岛揭示板" />
          ) : currentUrl.includes('timeachieve.org') ? (
            <iframe src="/webachieve/index.html" className="w-full h-full border-none" title="时光档案馆" />
          ) : currentUrl === 'about:tabs' ? (
            <div className="max-w-[780px] mx-auto px-8 py-10">
              <h2 className="text-[20px] font-light text-[#1e395b] mb-6">最常访问的网站</h2>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { title: 'MSN 中文网', url: 'http://cn.msn.com/', color: '#0078d7', badge: 'MSN' },
                  { title: '时光档案馆', url: 'https://timeachieve.org', color: '#2b579a', badge: 'TA' },
                  { title: '紫岛揭示板', url: 'https://www.purpleisland.com/Forum', color: '#5c2d91', badge: 'PI' },
                ].map(tile => (
                  <div
                    key={tile.url}
                    onClick={() => navigate(tile.url)}
                    className="border border-[#d5dde6] rounded-[2px] p-3 hover:border-[#0078d7] hover:bg-[#f5faff] cursor-pointer transition-colors"
                  >
                    <div
                      className="h-[76px] mb-2 rounded-[2px] flex items-center justify-center text-white text-[22px] font-light tracking-wider"
                      style={{ background: tile.color }}
                    >
                      {tile.badge}
                    </div>
                    <div className="font-semibold text-[12.5px] text-[#111] truncate">{tile.title}</div>
                    <div className="text-[11px] text-[#666] truncate">{tile.url}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Authentic 2016 MSN China Portal (cn.msn.com) */
            <div className="min-h-full bg-[#f4f5f7]">
              {/* Top Utility Bar */}
              <div className="bg-white border-b border-[#e3e6ea] px-6 py-2 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-grid grid-cols-2 gap-[2px] w-4 h-4">
                      <span className="bg-[#f25022]" />
                      <span className="bg-[#7fba00]" />
                      <span className="bg-[#00a4ef]" />
                      <span className="bg-[#ffb900]" />
                    </span>
                    <span className="text-[20px] font-semibold tracking-tight text-[#222]">msn</span>
                    <span className="text-[12px] text-[#666] border-l border-[#d5d8dc] pl-2">中文网</span>
                  </div>
                  <form
                    onSubmit={e => {
                      e.preventDefault();
                      if (searchText.trim()) navigate(`http://cn.bing.com/search?q=${encodeURIComponent(searchText)}`);
                    }}
                    className="flex items-center ml-4"
                  >
                    <input
                      type="text"
                      value={searchText}
                      onChange={e => setSearchText(e.target.value)}
                      placeholder="必应网页搜索"
                      className="w-[310px] h-[30px] px-2.5 border border-[#b7c0ca] border-r-0 text-[12.5px] outline-none focus:border-[#0078d7]"
                    />
                    <button
                      type="submit"
                      className="h-[30px] px-4 bg-[#0078d7] hover:bg-[#0063b1] text-white text-[12.5px] border border-[#0078d7]"
                    >
                      必应搜索
                    </button>
                  </form>
                </div>
                <div className="flex items-center gap-4 text-[11.5px] text-[#555]">
                  <span>北京 · 晴 3°C / -4°C</span>
                  <span className="text-[#0078d7] cursor-pointer hover:underline" onClick={() => notify('MSN', '已使用 Windows Live 帐户登录。', WIN7_ICONS.ie)}>
                    Outlook.com
                  </span>
                </div>
              </div>

              {/* MSN 2016 Channel Bar */}
              <div className="bg-white border-b border-[#dcdfe4] px-6 h-[34px] flex items-center gap-5 text-[12.5px] font-medium text-[#333]">
                {['首页', '资讯', '娱乐', '体育', '汽车', '理财', '科技', '时尚', '旅游', '健康'].map((ch, idx) => (
                  <span
                    key={ch}
                    className={`h-full flex items-center cursor-pointer border-b-2 ${
                      idx === 0 ? 'border-[#0078d7] text-[#0078d7]' : 'border-transparent hover:text-[#0078d7]'
                    }`}
                  >
                    {ch}
                  </span>
                ))}
                <span className="ml-auto text-[11px] text-[#777]">2016年12月13日 星期二</span>
              </div>

              {/* MSN Portal Grid */}
              <div className="max-w-[920px] mx-auto px-5 py-4 grid grid-cols-12 gap-4">
                {/* Main Headlines */}
                <div className="col-span-8 space-y-4">
                  <div className="bg-white border border-[#e0e4e9] p-4">
                    <div className="text-[11px] font-semibold text-[#0078d7] uppercase tracking-wide mb-1">今日焦点</div>
                    <h2 className="text-[18px] font-semibold text-[#111] mb-2 leading-snug">
                      2016 年度中国互联网消费趋势报告发布：移动支付与桌面办公双线并行
                    </h2>
                    <p className="text-[12.5px] text-[#555] leading-relaxed mb-3">
                      截至 2016 年底，Windows 7 依然占据中国大陆个人电脑操作系统最大份额。浏览器兼容性、云端同步与轻量级本地客户端成为 2016 年高校与企业办公环境的主流配置。
                    </p>
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#eef0f3] text-[12px]">
                      <div className="space-y-1.5">
                        <div className="text-[#111] hover:text-[#0078d7] cursor-pointer">• 2017 年春运首日火车票即将开售，12306 提前优化验证码</div>
                        <div className="text-[#111] hover:text-[#0078d7] cursor-pointer">• 华北多地迎来晴冷天气，早晚温差较大注意添衣保暖</div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="text-[#111] hover:text-[#0078d7] cursor-pointer">• 全球 PC 硬件盘点：GTX 10 系列显卡领跑年末装机市场</div>
                        <div className="text-[#111] hover:text-[#0078d7] cursor-pointer">• 高校期末复习季临近，图书馆自习座位预约系统全面启用</div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Local Bookmarks Section */}
                  <div className="bg-white border border-[#e0e4e9] p-3.5">
                    <div className="text-[12.5px] font-semibold text-[#222] mb-2.5 flex items-center gap-1.5">
                      <img src="/win7/ie/favorites_16.png" alt="" className="w-4 h-4" />
                      <span>快捷网址导航</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div
                        onClick={() => navigate('https://timeachieve.org')}
                        className="flex items-center gap-2.5 p-2.5 rounded-[2px] border border-[#dce4ed] bg-[#f8fbff] hover:border-[#0078d7] cursor-pointer"
                      >
                        <img src={WIN7_ICONS.ie} alt="" className="w-5 h-5" />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#0055aa] text-[12.5px]">时光档案馆</div>
                          <div className="text-[11px] text-[#666] truncate">https://timeachieve.org</div>
                        </div>
                      </div>
                      <div
                        onClick={() => navigate('https://www.purpleisland.com/Forum')}
                        className="flex items-center gap-2.5 p-2.5 rounded-[2px] border border-[#dce4ed] bg-[#f8fbff] hover:border-[#0078d7] cursor-pointer"
                      >
                        <img src={WIN7_ICONS.ie} alt="" className="w-5 h-5" />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#0055aa] text-[12.5px]">紫岛揭示板</div>
                          <div className="text-[11px] text-[#666] truncate">https://www.purpleisland.com/Forum</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Sidebar Cards */}
                <div className="col-span-4 space-y-3">
                  <div className="bg-white border border-[#e0e4e9] p-3.5">
                    <div className="text-[12px] font-semibold text-[#0078d7] mb-1.5">财经行情</div>
                    <div className="space-y-1.5 text-[11.5px]">
                      <div className="flex justify-between">
                        <span className="text-[#333]">上证指数</span>
                        <span className="text-[#c92a2a] font-mono">3,155.04 +0.07%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#333]">深证成指</span>
                        <span className="text-[#c92a2a] font-mono">10,332.28 +0.29%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#333]">恒生指数</span>
                        <span className="text-[#2b8a3e] font-mono">22,446.70 +0.06%</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-[#e0e4e9] p-3.5">
                    <div className="text-[12px] font-semibold text-[#107c10] mb-1.5">科技动态</div>
                    <div className="space-y-1.5 text-[11.5px] text-[#444]">
                      <div>• Internet Explorer 11 持续提供 Windows 7 安全更新支持</div>
                      <div>• Microsoft Windows Essentials 2012 套件桌面应用指南</div>
                      <div>• HTML5 标准全面普及，浏览器硬件加速提升网页渲染性能</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* About Internet Explorer 11 Modal */}
        {aboutOpen && (
          <div className="win7 absolute inset-0 bg-black/25 z-50 flex items-center justify-center">
            <div className="window glass active w-[390px]" style={{ margin: 0 }}>
              <div className="title-bar">
                <div className="title-bar-text">关于 Internet Explorer</div>
                <div className="title-bar-controls">
                  <button type="button" aria-label="Close" onClick={() => setAboutOpen(false)} />
                </div>
              </div>
              <div className="window-body p-4 bg-white space-y-3 text-[12px]">
                <div className="flex items-center gap-3 pb-2 border-b border-[#e5e5e5]">
                  <img src={WIN7_ICONS.ie} alt="" className="w-11 h-11 object-contain" />
                  <div>
                    <div className="text-[17px] font-light text-[#0066cc]">Internet Explorer 11</div>
                    <div className="text-[11px] text-[#555]">版本：11.0.9600.18537</div>
                  </div>
                </div>
                <div className="text-[#333] leading-relaxed">
                  更新版本：11.0.38 (KB3203621)
                  <br />
                  产品 ID：00150-20000-00003-AA459
                  <br />
                  © 2016 Microsoft Corporation。保留所有权利。
                </div>
                <div className="flex justify-end pt-1">
                  <button type="button" className="default" onClick={() => setAboutOpen(false)}>
                    关闭
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Win7Window>
  );
};
