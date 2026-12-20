import {SearchPage, route, pageTitle} from './SearchPage';
import React, { useState, FormEvent, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Home,
  Star,
  X,
  FileText,
  Menu,
} from 'lucide-react';
import { WinWindow } from '../types';
import { useOS } from '../OSContext';
import { Win7Window } from '../Win7Window';
import { WIN7_ICONS } from '../assets';

interface Tab {
  id: string;
  history: string[];
  currentIndex: number;
  title: string;
  isLoading: boolean;
}

export const ChromeWindowApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { vfs,openVfsNode,closeWindow, openContextMenu, notify, setWindowTitle } = useOS();

  const initialUrl = (win.payload?.initialUrl as string) || 'chrome://newtab';
  const [tabs, setTabs] = useState<Tab[]>([
    {
      id: '1',
      history: [initialUrl],
      currentIndex: 0,
      title: pageTitle(initialUrl),
      isLoading: false,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState('1');
  const [inputUrl, setInputUrl] = useState(initialUrl === 'chrome://newtab' ? '' : initialUrl);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isBookmarkOpen, setIsBookmarkOpen] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [visitHistory, setVisitHistory] = useState<{ title: string; url: string; time: string }[]>([
    { title: 'Google', url: 'https://www.google.com/', time: '07:12' },
    { title: '百度', url: 'https://www.baidu.com/', time: '07:05' },
  ]);

  const menuRef = useRef<HTMLDivElement>(null);
  const bookmarkRef = useRef<HTMLDivElement>(null);

  const activeTab = tabs.find(t => t.id === activeTabId) || tabs[0];
  const currentUrl = activeTab.history[activeTab.currentIndex];

  useEffect(() => {
    setWindowTitle(win.id, `${activeTab.title} - Google Chrome`, WIN7_ICONS.chrome);
  }, [activeTab.title, win.id, setWindowTitle]);

  useEffect(() => {
    if (win.payload?.initialUrl && win.payload.initialUrl !== currentUrl) {
      handleNavigate(win.payload.initialUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.payload?.initialUrl]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setIsMenuOpen(false);
      if (bookmarkRef.current && !bookmarkRef.current.contains(e.target as Node)) setIsBookmarkOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const getTitleForUrl = (url: string) => {

    if (url === 'chrome://newtab') return '新标签页';
    if (url === 'chrome://history') return '历史记录';
    if (url === 'chrome://downloads') return '下载内容';
    return pageTitle(url);
  };

  const handleNewTab = (url = 'chrome://newtab') => {
    const newId = String(Date.now());
    setTabs(prev => [
      ...prev,
      { id: newId, history: [url], currentIndex: 0, title: getTitleForUrl(url), isLoading: false },
    ]);
    setActiveTabId(newId);
    setInputUrl(url === 'chrome://newtab' ? '' : url);
  };

  const handleCloseTab = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (tabs.length === 1) {
      closeWindow(win.id);
      return;
    }
    const nextTabs = tabs.filter(t => t.id !== id);
    setTabs(nextTabs);
    if (activeTabId === id) {
      const next = nextTabs[nextTabs.length - 1];
      setActiveTabId(next.id);
      const u = next.history[next.currentIndex];
      setInputUrl(u === 'chrome://newtab' ? '' : u);
    }
  };

  const handleTabClick = (id: string) => {
    setActiveTabId(id);
    const t = tabs.find(x => x.id === id);
    if (t) {
      const u = t.history[t.currentIndex];
      setInputUrl(u === 'chrome://newtab' ? '' : u);
    }
  };

  const handleNavigate = (e: FormEvent | string) => {
    if (typeof e !== 'string') e.preventDefault();
    let finalUrl = typeof e === 'string' ? e : inputUrl.trim();
    if (!finalUrl) finalUrl = 'chrome://newtab';

    finalUrl = route(finalUrl,'google');
    setInputUrl(finalUrl === 'chrome://newtab' ? '' : finalUrl);

    const targetTabId = activeTabId;
    setTabs(prev =>
      prev.map(t => {
        if (t.id === targetTabId) {
          const nextHist = t.history.slice(0, t.currentIndex + 1);
          nextHist.push(finalUrl);
          return { ...t, history: nextHist, currentIndex: nextHist.length - 1, isLoading: true, title: '正在加载...' };
        }
        return t;
      })
    );

    const now = new Date();
    const tStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (!finalUrl.startsWith('chrome://')) {
      setVisitHistory(prev => [{ title: getTitleForUrl(finalUrl), url: finalUrl, time: tStr }, ...prev].slice(0, 30));
    }

    window.setTimeout(() => {
      setTabs(prev =>
        prev.map(t => (t.id === targetTabId ? { ...t, isLoading: false, title: getTitleForUrl(finalUrl) } : t))
      );
    }, 320);
  };

  const handleBack = () => {
    if (activeTab.currentIndex <= 0) return;
    const ni = activeTab.currentIndex - 1;
    const u = activeTab.history[ni];
    setInputUrl(u === 'chrome://newtab' ? '' : u);
    setTabs(prev =>
      prev.map(t => (t.id === activeTabId ? { ...t, currentIndex: ni, title: getTitleForUrl(u) } : t))
    );
  };

  const handleForward = () => {
    if (activeTab.currentIndex >= activeTab.history.length - 1) return;
    const ni = activeTab.currentIndex + 1;
    const u = activeTab.history[ni];
    setInputUrl(u === 'chrome://newtab' ? '' : u);
    setTabs(prev =>
      prev.map(t => (t.id === activeTabId ? { ...t, currentIndex: ni, title: getTitleForUrl(u) } : t))
    );
  };

  const handleRefresh = () => {
    const tid = activeTabId;
    setTabs(prev => prev.map(t => (t.id === tid ? { ...t, isLoading: true, title: '正在加载...' } : t)));
    window.setTimeout(() => {
      setTabs(prev =>
        prev.map(t =>
          t.id === tid ? { ...t, isLoading: false, title: getTitleForUrl(t.history[t.currentIndex]) } : t
        )
      );
    }, 320);
  };

  const handlePageContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openContextMenu(e.clientX, e.clientY, [
      { label: '返回(B)', shortcut: 'Alt+←', disabled: activeTab.currentIndex === 0, onClick: handleBack },
      { label: '前进(F)', shortcut: 'Alt+→', disabled: activeTab.currentIndex >= activeTab.history.length - 1, onClick: handleForward },
      { label: '重新加载(R)', shortcut: 'Ctrl+R', dividerAfter: true, onClick: handleRefresh },
      { label: '另存为(A)...', shortcut: 'Ctrl+S', onClick: () => notify('Google Chrome', '网页已保存。', WIN7_ICONS.chrome) },
      { label: '打印(P)...', shortcut: 'Ctrl+P', dividerAfter: true, onClick: () => notify('打印', '未检测到默认打印机。') },
      { label: '查找...', shortcut: 'Ctrl+F', onClick: () => setFindOpen(true) },
      { label: '查看网页源代码(V)', shortcut: 'Ctrl+U', onClick: () => notify('查看源代码', `当前页面：${currentUrl}`) },
    ]);
  };

  const handleTabContextMenu = (e: React.MouseEvent, tab: Tab) => {
    e.preventDefault();
    e.stopPropagation();
    openContextMenu(e.clientX, e.clientY, [
      { label: '打开新的标签页', onClick: () => handleNewTab() },
      { label: '重新加载', onClick: handleRefresh },
      {
        label: '复制标签页',
        dividerAfter: true,
        onClick: () => handleNewTab(tab.history[tab.currentIndex]),
      },
      {
        label: '关闭标签页',
        onClick: () => handleCloseTab(e, tab.id),
      },
      {
        label: '关闭其他标签页',
        disabled: tabs.length <= 1,
        onClick: () => {
          setTabs([tab]);
          setActiveTabId(tab.id);
        },
      },
    ]);
  };

  // Authentic Chrome-on-Win7 Aero Glass Tabs integrated right into Title Bar!
  const chromeTitleBar = (
    <div className="win7-chrome-tabstrip">
      {tabs.map(tab => {
        const isAct = tab.id === activeTabId;
        const tUrl = tab.history[tab.currentIndex];
        return (
          <div
            key={tab.id}
            className={`win7-chrome-tab win7-no-drag cursor-pointer ${isAct ? 'active' : ''}`}
            onClick={() => handleTabClick(tab.id)}
            onContextMenu={e => handleTabContextMenu(e, tab)}
          >
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              {tab.isLoading ? (
                <div className="w-3.5 h-3.5 border-2 border-[#3b82f6] border-t-transparent rounded-full animate-spin flex-shrink-0" />

              ) : (
                <img src={WIN7_ICONS.chrome} alt="" className="w-3.5 h-3.5 object-contain flex-shrink-0" />
              )}
              <span className="truncate text-[11.5px] font-normal text-[#111]">{tab.title}</span>
            </div>
            <button
              type="button"
              onClick={e => handleCloseTab(e, tab.id)}
              title="关闭标签页"
              className="!min-w-0 !p-0 !border-none !bg-transparent !shadow-none w-4 h-4 rounded-full hover:!bg-[#d9534f] hover:text-white flex items-center justify-center ml-1 text-gray-600 flex-shrink-0"
            >
              <X size={11} />
            </button>
          </div>
        );
      })}

      {/* Authentic Skewed Chrome New Tab Button */}
      <div
        className="win7-chrome-newtab win7-no-drag cursor-pointer"
        title="打开新的标签页 (Ctrl+T)"
        onClick={() => handleNewTab()}
      >
        <span style={{ transform: 'skewX(-20deg)', fontSize: '12px', fontWeight: 700, color: '#334', lineHeight: 1 }}>
          +
        </span>
      </div>
    </div>
  );

  const renderContent = () => {
    if (activeTab.isLoading) {
      return (
        <div className="flex-1 bg-white flex items-center justify-center" onContextMenu={handlePageContextMenu}>
          <div className="w-7 h-7 border-[3px] border-[#4285f4] border-t-transparent rounded-full animate-spin" />
        </div>
      );
    }

    if (currentUrl === 'chrome://history') {
      return (
        <div className="flex-1 bg-[#f5f5f5] p-6 overflow-y-auto has-scrollbar text-[13px]" onContextMenu={handlePageContextMenu}>
          <div className="max-w-[760px] mx-auto bg-white border border-gray-300 rounded shadow-xs p-5">
            <h2 className="text-[18px] font-normal text-gray-800 border-b border-gray-200 pb-2 mb-3">历史记录</h2>
            <div className="divide-y divide-gray-100">
              {visitHistory.map((h, i) => (
                <div
                  key={i}
                  onClick={() => handleNavigate(h.url)}
                  className="py-2 flex items-center gap-4 hover:bg-blue-50 px-2 rounded cursor-pointer"
                >
                  <span className="text-gray-400 text-[12px] w-12">{h.time}</span>
                  <span className="text-[#1a0dab] hover:underline font-medium">{h.title}</span>
                  <span className="text-gray-400 text-[12px] truncate">{h.url}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (currentUrl === 'chrome://downloads') {
      return (
        <div className="flex-1 bg-[#f5f5f5] p-6 overflow-y-auto has-scrollbar text-[13px]" onContextMenu={handlePageContextMenu}>
          <div className="max-w-[760px] mx-auto bg-white border border-gray-300 rounded shadow-xs p-5">
            <h2 className="text-[18px] font-normal text-gray-800 border-b border-gray-200 pb-2 mb-3">下载内容</h2>
            <div className="space-y-3">
              {vfs.filter(n=>n.parentId==='folder_downloads').reverse().map(d => (
                <div key={d.id} onClick={()=>openVfsNode(d)} className="cursor-pointer flex items-center gap-3 p-3 border border-gray-200 rounded bg-[#fafafa]">
                  <img src={d.icon} alt="" className="w-8 h-8 object-contain" />
                  <div className="flex-1">
                    <div className="font-semibold text-[#1a0dab]">{d.name}</div>
                    <div className="text-[11.5px] text-gray-500">{Math.ceil(d.sizeBytes/1024)} KB · {d.modifiedAt}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    return <SearchPage key={currentUrl} url={currentUrl} go={handleNavigate} browser="chrome"/>;
  };

  return (
    <Win7Window win={win} customTitleBarContent={chromeTitleBar}>
      <div className="flex flex-col w-full h-full overflow-hidden bg-white relative text-[12px]">
        {/* Authentic 2016 Chrome Toolbar */}
        <div className="chrome-toolbar">
          <div className="flex items-center space-x-1">
            <button
              type="button"
              className="chrome-back-btn !min-w-0 !p-0"
              disabled={activeTab.currentIndex === 0}
              onClick={handleBack}
              title="点击返回"
            >
              <ArrowLeft size={15} />
            </button>
            <button
              type="button"
              className="chrome-forward-btn !min-w-0 !p-0"
              disabled={activeTab.currentIndex >= activeTab.history.length - 1}
              onClick={handleForward}
              title="点击前进"
            >
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              className="chrome-nav-btn !min-w-0 !p-0"
              onClick={handleRefresh}
              title="重新加载此页"
            >
              <RotateCw size={14} className={activeTab.isLoading ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              className="chrome-nav-btn !min-w-0 !p-0"
              onClick={() => handleNavigate('chrome://newtab')}
              title="打开主页"
            >
              <Home size={14} />
            </button>
          </div>

          <form onSubmit={handleNavigate} className="chrome-address-bar relative">
            {
              currentUrl !== 'chrome://newtab' && <FileText size={13} className="text-gray-400 mr-1.5" />}
            <input
              type="text"
              value={inputUrl}
              onChange={e => setInputUrl(e.target.value)}
              placeholder="在 Google 上搜索，或者输入一个网址"
              className="flex-1 !bg-transparent !border-none !outline-none text-[13px] text-gray-800 !p-0"
              style={{ boxShadow: 'none' }}
              spellCheck={false}
            />

            <div className="relative" ref={bookmarkRef}>
              <button
                type="button"
                onClick={() => setIsBookmarkOpen(!isBookmarkOpen)}
                className="!min-w-0 !p-1 !bg-transparent !border-none !shadow-none text-gray-500 hover:text-amber-500"
                title="为此页添加书签"
              >
                <Star size={15} />
              </button>

              {isBookmarkOpen && (
                <div className="absolute right-0 top-full mt-2 w-72 bg-white border border-gray-300 shadow-xl rounded p-4 z-50 text-black">
                  <h3 className="text-[14px] font-semibold mb-3 mt-0">已添加书签</h3>
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <label className="w-12 text-[12px] text-gray-600">名称</label>
                      <input type="text" className="flex-1" defaultValue={activeTab.title} />
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="w-12 text-[12px] text-gray-600">文件夹</label>
                      <select className="flex-1">
                        <option>书签栏</option>
                        <option>其他书签</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 mt-4">
                    <button type="button" onClick={() => setIsBookmarkOpen(false)}>移除</button>
                    <button type="button" className="default" onClick={() => setIsBookmarkOpen(false)}>完成</button>
                  </div>
                </div>
              )}
            </div>
          </form>

          {/* Authentic 2016 Chrome Hamburger Menu */}
          <div className="flex items-center ml-1 relative" ref={menuRef}>
            <button
              type="button"
              className={`chrome-nav-btn !min-w-0 !p-0 ${isMenuOpen ? '!bg-black/10' : ''}`}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              title="自定义及控制 Google Chrome"
            >
              <Menu size={16} />
            </button>

            {isMenuOpen && (
              <div className="chrome-menu text-[12px]">
                <div className="chrome-menu-item cursor-pointer" onClick={() => { handleNewTab(); setIsMenuOpen(false); }}>
                  <span>打开新的标签页</span>
                  <span className="text-gray-400 text-[11px]">Ctrl+T</span>
                </div>
                <div className="chrome-menu-divider" />
                <div className="chrome-menu-item cursor-pointer" onClick={() => { handleNavigate('chrome://history'); setIsMenuOpen(false); }}>
                  <span>历史记录</span>
                  <span className="text-gray-400 text-[11px]">Ctrl+H</span>
                </div>
                <div className="chrome-menu-item cursor-pointer" onClick={() => { handleNavigate('chrome://downloads'); setIsMenuOpen(false); }}>
                  <span>下载内容</span>
                  <span className="text-gray-400 text-[11px]">Ctrl+J</span>
                </div>
                <div className="chrome-menu-divider" />
                <div className="chrome-menu-item">
                  <span>缩放</span>
                  <div className="flex items-center gap-2">
                    <button type="button" className="!min-w-0 !px-2 !h-5" onClick={() => setZoom(z => Math.max(70, z - 10))}>-</button>
                    <span>{zoom}%</span>
                    <button type="button" className="!min-w-0 !px-2 !h-5" onClick={() => setZoom(z => Math.min(150, z + 10))}>+</button>
                  </div>
                </div>
                <div className="chrome-menu-item cursor-pointer" onClick={() => { setFindOpen(true); setIsMenuOpen(false); }}>
                  <span>查找...</span>
                  <span className="text-gray-400 text-[11px]">Ctrl+F</span>
                </div>
                <div className="chrome-menu-item cursor-pointer" onClick={() => { notify('打印', '未检测到默认打印机。'); setIsMenuOpen(false); }}>
                  <span>打印...</span>
                  <span className="text-gray-400 text-[11px]">Ctrl+P</span>
                </div>
                <div className="chrome-menu-divider" />
                <div
                  className="chrome-menu-item cursor-pointer"
                  onClick={() => {
                    notify('关于 Google Chrome', '版本 54.0.2840.99 m (2016)', WIN7_ICONS.chrome);
                    setIsMenuOpen(false);
                  }}
                >
                  <span>关于 Google Chrome</span>
                </div>
                <div className="chrome-menu-item cursor-pointer" onClick={() => closeWindow(win.id)}>
                  <span>退出</span>
                  <span className="text-gray-400 text-[11px]">Ctrl+Shift+Q</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bookmarks Bar */}
        <div className="chrome-bookmarks-bar">
          <button
            type="button"
            onClick={() => handleNavigate('https://www.google.com/')}
            className="chrome-bookmark-item !min-w-0 !bg-transparent !shadow-none !border-transparent"
          >
            <div className="w-3 h-3 bg-yellow-500 rounded-[2px] shadow-xs border border-yellow-600/30" />
            <span>Google</span>
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('https://www.baidu.com/')}
            className="chrome-bookmark-item !min-w-0 !bg-transparent !shadow-none !border-transparent"
          >
            <div className="w-3 h-3 bg-purple-500 rounded-[2px] shadow-xs border border-purple-600/30" />
            <span>百度</span>
          </button>
        </div>

        {/* Find Bar */}
        {findOpen && (
          <div className="absolute right-6 top-[66px] z-30 bg-white border border-gray-300 rounded shadow-md px-2.5 py-1.5 flex items-center gap-2">
            <input
              type="text"
              value={findQuery}
              onChange={e => setFindQuery(e.target.value)}
              placeholder="在页面中查找..."
              autoFocus
              className="w-44"
            />
            <button type="button" className="!min-w-0 !px-1.5 !h-5" onClick={() => setFindOpen(false)}>
              ×
            </button>
          </div>
        )}

        {/* Content Viewport */}
        <div className="flex-1 relative bg-white overflow-hidden flex flex-col">
          {renderContent()}
        </div>
      </div>
    </Win7Window>
  );
};
