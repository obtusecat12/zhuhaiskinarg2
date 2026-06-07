import React, { useState, useEffect, useRef } from 'react';

interface Win7TaskbarProps {
  isWindowOpen: boolean;
  isMinimized: boolean;
  onWindowToggle: () => void;
  onShowDesktop: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  isQQLoggedIn?: boolean;
  isQQChatOpen?: boolean;
}

export default function Win7Taskbar({ isWindowOpen, isMinimized, onWindowToggle, onShowDesktop, onContextMenu, isQQLoggedIn, isQQChatOpen }: Win7TaskbarProps) {
  const [time, setTime] = useState(() => {
    const d = new Date();
    d.setFullYear(2016);
    return d;
  });
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [volumeOpen, setVolumeOpen] = useState(false);
  const [volume, setVolume] = useState(50);
  const [batteryOpen, setBatteryOpen] = useState(false);
  const [networkOpen, setNetworkOpen] = useState(false);
  const taskbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      now.setFullYear(2016);
      setTime(now);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Close popups when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (taskbarRef.current && !taskbarRef.current.contains(e.target as Node)) {
        setStartMenuOpen(false);
        setVolumeOpen(false);
        setBatteryOpen(false);
        setNetworkOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatTime = (date: Date) => {
    let hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // Hour '0' should be '12'
    return `${hours}:${minutes} ${ampm}`;
  };

  const formatDate = (date: Date) => {
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const y = date.getFullYear();
    return `${m}/${d}/${y}`;
  };

  const togglePopup = (type: 'start' | 'volume' | 'battery' | 'network') => {
    if (type === 'start') {
       setStartMenuOpen(!startMenuOpen);
       setVolumeOpen(false);
       setBatteryOpen(false);
       setNetworkOpen(false);
    } else if (type === 'volume') {
       setVolumeOpen(!volumeOpen);
       setStartMenuOpen(false);
       setBatteryOpen(false);
       setNetworkOpen(false);
    } else if (type === 'battery') {
       setBatteryOpen(!batteryOpen);
       setStartMenuOpen(false);
       setVolumeOpen(false);
       setNetworkOpen(false);
    } else if (type === 'network') {
       setNetworkOpen(!networkOpen);
       setStartMenuOpen(false);
       setVolumeOpen(false);
       setBatteryOpen(false);
    }
  };

  return (
    <div ref={taskbarRef} className="fixed bottom-0 left-0 right-0 h-[40px] flex items-center z-[5000] select-none" onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); if(onContextMenu) onContextMenu(e); }} style={{
      background: 'linear-gradient(to bottom, rgba(162,217,246,0.5) 0%, rgba(56,134,184,0.7) 10%, rgba(13,87,143,0.7) 50%, rgba(20,95,145,0.7) 100%)',
      backdropFilter: 'blur(10px)',
      borderTop: '1px solid rgba(255,255,255,0.5)',
      boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.3)',
      fontFamily: '"Segoe UI", sans-serif'
    }}>
      
      {/* Start Button */}
      <div 
        className="relative h-full w-[54px] flex items-center justify-center cursor-pointer"
        onClick={() => togglePopup('start')}
      >
        <div className={`start-btn-orb ${startMenuOpen ? 'active' : ''}`} />
      </div>

      {/* Taskbar Items Area */}
      <div className="flex-1 flex items-center px-1 h-full gap-[2px] overflow-hidden">
        {isWindowOpen && (
          <div 
            onClick={onWindowToggle}
            className={`flex flex-shrink-0 items-center justify-center cursor-pointer win7-taskbar-app-btn ${!isMinimized ? 'active' : ''}`}
            style={{
              height: '36px',
              width: '56px',
            }}
          >
            <img src="https://i.imgur.com/5Bx46kH.png" alt="Chrome" className="w-[24px] h-[24px] object-contain" />
          </div>
        )}
        {isQQChatOpen && (
          <div 
            className="flex flex-shrink-0 items-center justify-center cursor-pointer win7-taskbar-app-btn active"
            style={{
              height: '36px',
              width: '56px',
            }}
          >
            <img src="https://i.imgur.com/TuuRp9z.png" alt="QQ" className="w-[24px] h-[24px] object-contain" />
          </div>
        )}
      </div>

      {/* Tray Area */}
      <div className="flex items-center h-full pl-2 pr-0 gap-[2px] right-tray">
        <div className="flex items-center justify-center w-[24px] cursor-pointer rounded-sm h-[90%] mx-1 win7-taskbar-btn">
          <svg width="10" height="10" viewBox="0 0 16 16">
            <path d="M8 4L2 10h12z" fill="white" stroke="#333" strokeLinejoin="round" strokeWidth="0.5"/>
          </svg>
        </div>
        {/* Desktop icon missing shield and flag */}
        {isQQLoggedIn && (
          <div 
            className="flex items-center justify-center w-[24px] cursor-pointer rounded-sm h-[90%] mx-0.5 win7-taskbar-btn"
            onClick={() => {
              if ((window as any).toggleQQMainPanel) {
                (window as any).toggleQQMainPanel();
              }
            }}
            title="腾讯QQ - 在线"
          >
            <img src="https://i.imgur.com/TuuRp9z.png" alt="QQ" className="w-[16px] h-[16px] object-contain animate-pulse" />
          </div>
        )}
        <div 
          className="flex items-center justify-center w-[24px] cursor-pointer rounded-sm h-[90%] win7-taskbar-btn"
          onClick={() => togglePopup('network')}
        >
          <img src="https://i.imgur.com/l8b0LtH.png" alt="Network" className="w-[16px] object-contain" />
        </div>
        <div 
          className="flex items-center justify-center w-[24px] cursor-pointer rounded-sm h-[90%] win7-taskbar-btn"
          onClick={() => togglePopup('battery')}
        >
          <img src="https://i.imgur.com/TFBDsbl.png" alt="Battery" className="w-[16px] object-contain" />
        </div>
        <div 
          className="flex items-center justify-center w-[24px] cursor-pointer rounded-sm h-[90%] win7-taskbar-btn"
          onClick={() => togglePopup('volume')}
        >
          <img src={volume === 0 ? "https://i.imgur.com/hyyUzxC.png" : volume < 33 ? "https://i.imgur.com/CSmi8RS.png" : volume < 66 ? "https://i.imgur.com/X3flBTv.png" : volume < 100 ? "https://i.imgur.com/zHmfF76.png" : "https://i.imgur.com/ZpwIASl.png"} alt="Volume" className="w-[17px] object-contain" />
        </div>
        
        {/* DateTime */}
        <div 
          className="flex flex-col items-center justify-center h-[90%] px-2.5 cursor-pointer text-white mx-1 rounded-sm win7-taskbar-btn"
          style={{
            fontFamily: '"Segoe UI", "SegoeUI", "Segoe WP", "Microsoft YaHei", sans-serif',
            textShadow: '0 0 4px rgba(255,255,255,0.45), 1px 1px 1px rgba(0,0,0,0.85)',
            lineHeight: '1.25',
          }}
        >
          <span className="text-[11px] font-normal tracking-[0.2px]" style={{ fontFamily: '"Segoe UI", "SegoeUI", "Segoe WP", sans-serif' }}>{formatTime(time)}</span>
          <span className="text-[11px] font-normal tracking-[0.2px]" style={{ fontFamily: '"Segoe UI", "SegoeUI", "Segoe WP", sans-serif' }}>{formatDate(time)}</span>
        </div>

        {/* Show Desktop */}
        <div 
          className="h-full flex-shrink-0 cursor-pointer win7-show-desktop-btn" 
          onClick={onShowDesktop}
          title="显示桌面"
        />
      </div>

      {/* --- Popups --- */}
      <div style={{ position: 'absolute', bottom: '40px', left: 0, right: 0, height: 0, pointerEvents: 'none' }}>
      
      {/* Start Menu */}
      {startMenuOpen && (
        <div className="window glass flex flex-col z-[5001]" style={{
           position: 'absolute', bottom: '0px', left: '0px', width: '420px', height: '500px', 
           borderBottom: 'none',
           borderTopLeftRadius: '6px', borderTopRightRadius: '6px',
           padding: '8px 8px 0 8px',
           margin: 0,
           pointerEvents: 'auto'
        }}>
          <div className="flex-1 flex border border-gray-400 rounded-sm shadow-sm" style={{ height: 'calc(100% - 16px)' }}>
            <div className="w-[60%] flex flex-col relative" style={{ background: '#ffffff' }}>
              <div className="flex-1 has-scrollbar p-1 bg-white" style={{ overflowY: 'auto' }}>
                 {[
                   { name: '谷歌浏览器', icon: 'https://i.imgur.com/5Bx46kH.png', arrow: true },
                   { name: '文件资源管理器', icon: 'https://i.imgur.com/nflM56P.png' },
                   { name: '记事本', icon: 'https://i.imgur.com/9gM0eJ4.png' },
                   { name: '命令提示符', icon: 'https://i.imgur.com/xlfayf8.png' },
                   { name: '截图工具', icon: 'https://i.imgur.com/Zp9vfsB.png' },
                   { name: '计算器', icon: 'https://i.imgur.com/Qdxan8e.png' },
                   { name: '主题', icon: 'https://i.imgur.com/TzUcDjA.png' },
                   { name: '关于', icon: 'https://i.imgur.com/sDKDEuL.png' },
                   { name: 'Windows Media Player', icon: 'https://i.imgur.com/7kfFBsW.png', arrow: true }
                 ].map(app => {
                  return (
                  <div key={app.name} className="flex items-center px-1 py-1 mb-1 border border-transparent hover:border-[#98d1ea] hover:bg-[#e0eef8] rounded cursor-pointer gap-2 transition-colors">
                     <div className="w-8 h-8 flex items-center justify-center p-[2px]">
                       <img src={app.icon} alt={app.name} className="w-[26px] h-[26px] object-contain" />
                     </div>
                     <span className="text-black text-[13px] leading-tight flex-1">{app.name}</span>
                     {app.arrow && (
                       <svg width="8" height="10" viewBox="0 0 16 16" fill="black" className="mr-2 opacity-60"><path d="M4 2l8 6-8 6V2z"/></svg>
                     )}
                  </div>
                  );
                })}
              </div>
              <div className="px-3 py-1.5 border-t border-gray-200 hover:bg-[#e0eef8] cursor-pointer text-gray-700 flex items-center gap-2 font-semibold text-xs">
                 <span className="text-[14px]">▶</span>
                 所有程序
              </div>
              <div className="px-2 py-2 border-t border-gray-200">
                <input type="search" placeholder="搜索程序和文件" style={{ width: '100%', padding: '3px 6px', fontSize: '12px', border: '1px solid #a8c1d5', borderRadius: '2px' }} />
              </div>
            </div>
            
            <div className="w-[40%] flex flex-col p-2 relative" style={{ background: 'linear-gradient(to right, #4c6c94 0%, #304e75 100%)', borderLeft: '1px solid #203651' }}>
              {/* Avatar */}
              <div className="absolute -top-[24px] right-3 w-16 h-16 border border-gray-400 rounded bg-white shadow-[0_2px_10px_rgba(0,0,0,0.5)] flex items-center justify-center overflow-hidden p-[2px] z-10" style={{ background: 'linear-gradient(to bottom, #eeeeee, #ffffff)' }}>
                 <img src="https://static.wikitide.net/windowswallpaperwiki/7/7b/User_%28Windows_7%29.png" alt="User" className="w-full h-full object-cover rounded-sm border border-gray-300" />
              </div>
              
              <div className="mt-12 flex flex-col text-white text-[12px] gap-[2px] font-semibold">
                 <div className="py-1 px-3 hover:bg-white/20 cursor-pointer rounded border border-transparent hover:border-white/30 transition-colors shadow-none hover:shadow-inner">Todd Duran</div>
                 <div className="my-[4px] mx-2 border-b border-black/30 shadow-[0_1px_0_rgba(255,255,255,0.1)]" />
                 <div className="py-1 px-3 hover:bg-white/20 cursor-pointer rounded border border-transparent hover:border-white/30 transition-colors shadow-none hover:shadow-inner">文档</div>
                 <div className="py-1 px-3 hover:bg-white/20 cursor-pointer rounded border border-transparent hover:border-white/30 transition-colors shadow-none hover:shadow-inner">图片</div>
                 <div className="py-1 px-3 hover:bg-white/20 cursor-pointer rounded border border-transparent hover:border-white/30 transition-colors shadow-none hover:shadow-inner">音乐</div>
                 <div className="my-[4px] mx-2 border-b border-black/30 shadow-[0_1px_0_rgba(255,255,255,0.1)]" />
                 <div className="py-1 px-3 hover:bg-white/20 cursor-pointer rounded border border-transparent hover:border-white/30 transition-colors shadow-none hover:shadow-inner">计算机</div>
                 <div className="my-[4px] mx-2 border-b border-black/30 shadow-[0_1px_0_rgba(255,255,255,0.1)]" />
                 <div className="py-1 px-3 hover:bg-white/20 cursor-pointer rounded border border-transparent hover:border-white/30 transition-colors shadow-none hover:shadow-inner">控制面板</div>
                 <div className="py-1 px-3 hover:bg-white/20 cursor-pointer rounded border border-transparent hover:border-white/30 transition-colors shadow-none hover:shadow-inner">设备和打印机</div>
                 <div className="py-1 px-3 hover:bg-white/20 cursor-pointer rounded border border-transparent hover:border-white/30 transition-colors shadow-none hover:shadow-inner">默认程序</div>
                 <div className="py-1 px-3 hover:bg-white/20 cursor-pointer rounded border border-transparent hover:border-white/30 transition-colors shadow-none hover:shadow-inner">帮助和支持</div>
              </div>

              <div className="mt-auto px-1 py-2 pb-1 flex justify-end font-sans gap-0 items-center">
                 <button style={{ padding: '2px 10px', height: '24px', marginRight: '-1px' }}>关机</button>
                 <button style={{ padding: '0px 5px', height: '24px', minWidth: '16px' }}><svg width="6" height="8" viewBox="0 0 16 16" fill="currentColor"><path d="M4 2l8 6-8 6V2z"/></svg></button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Volume Popup */}
      {volumeOpen && (
        <div className="window glass z-[5001]" style={{ position: 'absolute', bottom: '0px', right: '60px', width: '90px', margin: 0, pointerEvents: 'auto' }}>
          <div className="title-bar"></div>
          <div className="window-body m-0 flex flex-col items-center justify-between pb-4 pt-4 bg-white shadow-inner" style={{ height: '260px' }}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div className="is-vertical">
                <input className="has-box-indicator" type="range" min="0" max="100" step="1" value={volume} onChange={(e) => setVolume(Number(e.target.value))} style={{ width: '180px', margin: 0 }} />
              </div>
            </div>
            <div className="text-center w-full flex justify-center mt-2">
              <img src={volume === 0 ? "https://i.imgur.com/lHXre07.png" : "https://i.imgur.com/bgNAUJg.png"} alt="Volume" className="w-[36px] object-contain cursor-pointer" onClick={() => setVolume(volume === 0 ? 50 : 0)} />
            </div>
          </div>
        </div>
      )}

      {/* Battery Popup */}
      {batteryOpen && (
        <div className="window glass z-[5001]" style={{ position: 'absolute', bottom: '0px', right: '100px', width: '280px', margin: 0, pointerEvents: 'auto' }}>
          <div className="title-bar"></div>
          <div className="window-body m-0 p-3 pt-3 text-[12px] text-black bg-white shadow-inner">
            <div className="flex items-center gap-3 border-b border-gray-300 pb-3 mb-3">
               <img src="https://i.imgur.com/3lmOKjp.png" alt="Battery popup" className="w-[32px] h-[32px] object-contain" />
               <div>
                  <span className="font-[600]">完全充电 (100%)</span>
               </div>
            </div>
             
            <div className="mb-4 px-1">
               <div className="mb-2">选择电源计划:</div>
               <div className="flex flex-col gap-1">
                 <div className="field-row">
                   <input type="radio" id="plan1" name="plan" defaultChecked />
                   <label htmlFor="plan1">平衡</label>
                 </div>
                 <div className="field-row">
                   <input type="radio" id="plan2" name="plan" />
                   <label htmlFor="plan2">节能</label>
                 </div>
               </div>
            </div>

            <div className="border border-gray-300 bg-[#f8f8f8] p-3 -mx-3 -mb-3 mt-2 shadow-inner">
               <div className="mb-3 pl-1">调整屏幕亮度</div>
               <div className="flex items-center gap-2">
                  <input type="range" min="0" max="100" defaultValue="70" className="flex-1 has-box-indicator w-full" />
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Network Popup */}
      {networkOpen && (
        <div className="window glass z-[5001]" style={{ position: 'absolute', bottom: '0px', right: '140px', width: '280px', margin: 0, pointerEvents: 'auto' }}>
          <div className="title-bar"></div>
          <div className="window-body m-0 p-0 text-[12px] text-black bg-white shadow-inner flex flex-col font-sans" style={{ minHeight: '304px', overflow: 'hidden' }}>
            {/* Top header: Currently connected to */}
            <div className="p-3 bg-white flex flex-col select-none">
              <div className="flex items-center justify-between text-gray-500 font-normal text-[11px] mb-1">
                <span>当前连接到:</span>
                <img src="https://i.imgur.com/n2ACtJc.png" alt="connected" className="w-[16px] h-[16px] object-contain" />
              </div>
              <div className="flex items-start gap-2.5 mt-1.5 pl-0.5">
                <img src="https://i.imgur.com/OJ9rqBr.png" alt="house" className="w-[32px] h-[32px] object-contain flex-shrink-0" />
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-800 text-[12px] leading-tight flex items-center gap-1">dlink</span>
                  <span className="text-gray-500 text-[11px] mt-[2px]">Internet 访问</span>
                </div>
              </div>
            </div>

            {/* Wireless Network Connection section header */}
            <div className="px-3 py-1.5 bg-[#f0f0f0] border-t border-b border-gray-300 flex items-center justify-between font-normal text-gray-600 select-none">
              <span className="text-[11px] font-[600]">无线网络连接</span>
              <span className="text-[9px] cursor-pointer opacity-80 hover:opacity-100">▲</span>
            </div>

            {/* List of networks */}
            <div className="flex-1 bg-white text-[12px] flex flex-col" style={{ overflow: 'hidden' }}>
              {wifiList.map((wifi) => {
                const isConnected = wifi.id === 'dlink';
                return (
                  <div 
                    key={wifi.id}
                    className="border-b border-gray-100 hover:bg-[#e0eef8] hover:border-[#98d1ea] px-3.5 py-2.5 flex items-center justify-between cursor-pointer"
                    style={{ minHeight: '38px' }}
                  >
                    <div className="flex items-center min-w-0 flex-1 pr-2">
                      <span className={`text-[12px] hover:underline truncate ${isConnected ? 'text-[#0066cc] font-semibold' : 'text-[#0066cc] font-normal'}`}>
                        {wifi.name}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {isConnected && (
                        <span className="text-[#000000] text-[11px] font-semibold mr-1 select-none">已连接</span>
                      )}
                      <img 
                        src={wifi.signalIcon} 
                        alt="signal strength" 
                        className="w-[18px] h-[16px] object-contain select-none" 
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom link box: Open Network and Sharing Center */}
            <div className="border-t border-gray-300 bg-[#f8f8f8] hover:bg-[#ebf3f9] p-2.5 shadow-inner text-center">
              <span 
                className="text-[#0066cc] hover:text-[#004499] hover:underline cursor-pointer text-[12px] inline-block font-normal"
                onClick={() => alert('已打开网络和共享中心')}
              >
                打开网络和共享中心
              </span>
            </div>
          </div>
        </div>
      )}

      </div>
    </div>
  );
}

const wifiList = [
  { id: 'dlink', name: 'dlink', signalIcon: 'https://i.imgur.com/VvCIoqi.png' },
  { id: 'dlink_WPA', name: 'dlink_WPA', signalIcon: 'https://i.imgur.com/4gBUqwm.png' },
  { id: '2WIRE105', name: '2WIRE105', signalIcon: 'https://i.imgur.com/SOz0jNU.png' },
  { id: 'Belkin_N_Wireless_A9ECF5', name: 'Belkin_N_Wireless_A9ECF5', signalIcon: 'https://i.imgur.com/4gBUqwm.png' },
  { id: 'FAST_539A', name: 'FAST_539A', signalIcon: 'https://i.imgur.com/SOz0jNU.png' }
];
