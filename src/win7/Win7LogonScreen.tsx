import { BlueScreen } from "./BlueScreen";
import React, { useEffect, useState } from 'react';
import { useOS } from './OSContext';
import { WIN7_ICONS } from './assets';
import { win7Sound } from './sounds';

export const Win7LogonScreen: React.FC = () => {
  const { powerMode, setPowerMode } = useOS();
  const [loggingIn, setLoggingIn] = useState(false);
  const [spinFrame, setSpinFrame] = useState(0);

  useEffect(() => {
    if (!loggingIn && powerMode !== 'restarting' && powerMode !== 'shutdown') return;
    const t = window.setInterval(() => {
      setSpinFrame(f => (f + 1) % 18);
    }, 55);
    return () => window.clearInterval(t);
  }, [loggingIn, powerMode]);

  useEffect(() => {
    if (powerMode === 'restarting') {
      win7Sound.play('shutdown');
      const t = window.setTimeout(() => {
        setPowerMode('locked');
      }, 2400);
      return () => window.clearTimeout(t);
    }
    if (powerMode === 'shutdown') {
      win7Sound.play('shutdown');
    }
  }, [powerMode, setPowerMode]);

  if (powerMode === 'desktop') return null;
  if (powerMode === 'bsod') return <BlueScreen />;

  const busyImg = `/win7/cursors/busy_${String(spinFrame).padStart(2, '0')}.png`;

  if (powerMode === 'sleep') {
    return (
      <div
        className="fixed inset-0 z-[50000] bg-black flex flex-col items-center justify-center text-white/75 select-none cursor-pointer"
        onClick={() => {
          win7Sound.play('logon');
          setPowerMode('locked');
        }}
      >
        <div className="text-[13px] tracking-widest opacity-60 animate-pulse">
          计算机已进入睡眠状态 · 点击任意位置唤醒
        </div>
      </div>
    );
  }

  if (powerMode === 'shutdown') {
    return (
      <div
        className="fixed inset-0 z-[50000] bg-black flex flex-col items-center justify-center text-white select-none"
      >
        <div className="text-[15px] text-white/80 mb-5">Windows 7 计算机已关机</div>
        <button
          type="button"
          className="px-5 py-2 text-[13px]"
          onClick={() => {
            win7Sound.play('startup');
            setPowerMode('locked');
          }}
        >
          按下电源键开机
        </button>
      </div>
    );
  }

  const handleLogin = () => {
    if (loggingIn) return;
    setLoggingIn(true);
    win7Sound.play('logon');
    window.setTimeout(() => {
      setLoggingIn(false);
      setPowerMode('desktop');
    }, 1250);
  };

  return (
    <div
      className="fixed inset-0 z-[50000] flex flex-col items-center justify-center select-none"
      style={{
        background: `#1a63c6 url(${WIN7_ICONS.logonBg}) center/cover no-repeat`,
        fontFamily: '"Segoe UI", "Microsoft YaHei", sans-serif',
      }}
    >
      {powerMode === 'restarting' ? (
        <div className="flex items-center gap-3 text-white text-[22px] font-light drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
          <img src={busyImg} alt="" className="w-7 h-7" />
          <span>正在重新启动...</span>
        </div>
      ) : loggingIn ? (
        <div className="flex items-center gap-3 text-white text-[26px] font-light drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
          <img src={busyImg} alt="" className="w-8 h-8" />
          <span>欢迎</span>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <div
            onClick={handleLogin}
            className="flex flex-col items-center cursor-pointer group p-4 rounded-lg transition-all hover:bg-white/10"
          >
            <div className="relative w-[164px] h-[162px] flex items-center justify-center">
              <img
                src={WIN7_ICONS.logonAvatar}
                alt="Administrator"
                className="w-[126px] h-[126px] object-cover rounded-[3px] shadow-md group-hover:brightness-110 transition-all"
                draggable={false}
              />
              <img
                src={WIN7_ICONS.logonFrame}
                alt=""
                className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                draggable={false}
              />
            </div>
            <div className="mt-2 text-white text-[21px] font-normal tracking-wide drop-shadow-[0_2px_5px_rgba(0,0,0,0.75)]">
              Administrator
            </div>
            <div className="mt-1 text-white/85 text-[12px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)]">
              点击头像登录到 Windows 7
            </div>
          </div>
        </div>
      )}

      {/* Bottom Windows 7 Ultimate Logo */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 pointer-events-none opacity-95">
        <img src={WIN7_ICONS.logonLogo} alt="Windows 7" className="h-[34px] object-contain" draggable={false} />
        <span className="text-white text-[18px] font-light tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)]">
          旗舰版
        </span>
      </div>

      {/* Bottom-left Ease of Access */}
      <div className="fixed bottom-6 left-7 z-20">
        <div
          role="button"
          tabIndex={0}
          title="轻松访问"
          onClick={() => {}}
          className="w-[46px] h-[36px] flex items-center justify-center rounded cursor-pointer hover:brightness-115 active:scale-95 transition-all"
        >
          <img src={WIN7_ICONS.logonEase} alt="轻松访问" className="w-[46px] h-[36px] object-contain" draggable={false} />
        </div>
      </div>

      {/* Bottom-right Shutdown button */}
      <div className="fixed bottom-6 right-7 z-20">
        <div
          role="button"
          tabIndex={0}
          title="关机"
          onClick={() => setPowerMode('shutdown')}
          className="w-[69px] h-[36px] flex items-center justify-center rounded cursor-pointer hover:brightness-115 active:scale-95 transition-all"
        >
          <img src={WIN7_ICONS.logonShutdown} alt="关机" className="w-[69px] h-[36px] object-contain" draggable={false} />
        </div>
      </div>
    </div>
  );
};
