import React, { useState, useRef } from "react";
import {
  X,
  Settings,
  Minus,
  ChevronDown,
  RefreshCw,
  User,
  Lock,
  Keyboard,
  QrCode,
  Check,
} from "lucide-react";
import { USER_INFO } from "./types";

// Custom Checkbox mimicking Image 2 precisely: white box, thin gray border, blue check icon
const CustomCheck = ({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
}) => (
  <div
    className={`flex items-center gap-[5px] select-none ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer group"}`}
    onClick={() => !disabled && onChange()}
  >
    <div
      className={`w-[12px] h-[12px] border flex items-center justify-center transition-all ${
        checked ? "border-[#009BFF] bg-white" : "border-[#C1C1C1] bg-white group-hover:border-[#009BFF]"
      }`}
      style={{ borderRadius: "1px" }}
    >
      {checked && <Check size={9} strokeWidth={4.5} className="text-[#009BFF]" />}
    </div>
    <span className="text-[12px] text-[#999999] group-hover:text-[#666666] tracking-wide">{label}</span>
  </div>
);

interface QQLoginProps {
  onLoginSuccess: () => void;
  onClose: () => void;
}

export default function QQLogin({ onLoginSuccess, onClose }: QQLoginProps) {
  const [username, setUsername] = useState("10****36");
  const [password, setPassword] = useState("••••");
  const [rememberPwd, setRememberPwd] = useState(true);
  const [autoLogin, setAutoLogin] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [useQrCode, setUseQrCode] = useState(false);

  const [position, setPosition] = useState({
    x: Math.max(50, window.innerWidth / 2 - 215),
    y: Math.max(50, window.innerHeight / 2 - 165),
  });

  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const posStart = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".qq-no-drag")) {
      return;
    }
    isDragging.current = true;
    dragStart.current = { x: e.clientX, y: e.clientY };
    posStart.current = { ...position };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current) return;
    setPosition({
      x: posStart.current.x + (e.clientX - dragStart.current.x),
      y: posStart.current.y + (e.clientY - dragStart.current.y),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const handleLoginSubmit = () => {
    if (isLoggingIn) return;
    setIsLoggingIn(true);
    setTimeout(() => {
      onLoginSuccess();
      setIsLoggingIn(false);
    }, 2800);
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="absolute bg-white overflow-hidden select-none flex flex-col font-sans"
      id="qq-login"
      style={{
        width: "430px",
        height: "345px",
        left: `clamp(0px,${position.x}px,100vw - 430px)`,
        top: `clamp(0px,${position.y}px,100vh - 385px)`,
        maxHeight:"calc(100vh - 40px)",maxWidth:"100vw",overflow:"auto",
        zIndex: 6400,
        borderRadius: "4px",
        boxShadow: "0 10px 30px rgba(0,0,0,0.22), 0 0 1px rgba(0,0,0,0.3)",
      }}
    >
      {/* 1. Aurora Gradient Header Area (135px) */}
      <div
        className="w-full relative flex-shrink-0 cursor-move overflow-hidden"
        style={{ height: "135px" }}
      >
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes aurora-bg-color {
            0% { background: #1a65ff; }
            50% { background: #2ba7ff; }
            100% { background: #1a65ff; }
          }
          @keyframes wave-flow-1 {
            0% { transform: rotate(0deg) scale(1); border-radius: 43% 57% 65% 35% / 40% 45% 55% 60%; }
            50% { transform: rotate(180deg) scale(1.1); border-radius: 54% 46% 38% 62% / 55% 50% 45% 45%; }
            100% { transform: rotate(360deg) scale(1); border-radius: 43% 57% 65% 35% / 40% 45% 55% 60%; }
          }
          @keyframes wave-flow-2 {
            0% { transform: rotate(0deg) scale(1.1); border-radius: 35% 65% 54% 46% / 45% 55% 45% 55%; }
            50% { transform: rotate(-180deg) scale(1); border-radius: 65% 35% 44% 56% / 55% 45% 55% 45%; }
            100% { transform: rotate(-360deg) scale(1.1); border-radius: 35% 65% 54% 46% / 45% 55% 45% 55%; }
          }
        `}} />
        
        {/* Base fluid animated background */}
        <div 
          className="absolute inset-0 transition-colors duration-1000"
          style={{
            animation: 'aurora-bg-color 20s infinite ease-in-out'
          }}
        ></div>

        {/* Waves intersecting for genuine glassmorphic aurora look */}
        <div 
          className="absolute mix-blend-screen opacity-75"
          style={{
            width: '240%', height: '240%', top: '-70%', left: '-80%',
            background: 'linear-gradient(135deg, rgba(82, 230, 255, 0.8), rgba(118, 172, 255, 0.3))',
            animation: 'wave-flow-1 25s infinite linear'
          }}
        ></div>
        <div 
          className="absolute mix-blend-screen opacity-85"
          style={{
            width: '180%', height: '180%', top: '-25%', left: '-15%',
            background: 'linear-gradient(45deg, rgba(46, 175, 255, 0.85), rgba(115, 255, 235, 0.25))',
            animation: 'wave-flow-2 30s infinite linear'
          }}
        ></div>

        <div className="absolute inset-0 bg-[url('/win7/qq/skin_bg.jpg')] opacity-[0.03] mix-blend-overlay pointer-events-none"></div>

        {/* Top left title logo */}
        <div className="absolute top-[8px] left-[10px] flex items-center gap-[6px] pointer-events-none z-20">
           <img 
             src="/win7/icons/qq.png" 
             className="w-[17px] h-[17px] object-contain drop-shadow-sm" 
             alt="QQ" 
             draggable={false}
           />
           <span className="text-white text-[13px] tracking-wide font-normal drop-shadow-sm" style={{ fontFamily: 'sans-serif' }}>QQ</span>
        </div>

        {/* Flat style controllers exactly matching Image 2 */}
        <div className="absolute top-0 right-0 flex items-start z-20 qq-no-drag">
          <div className="w-[28px] h-[26px] flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer text-white/90 hover:text-white" title="设置">
            <Settings size={13} strokeWidth={1.5} />
          </div>
          <div className="w-[28px] h-[26px] flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer text-white/90 hover:text-white" title="最小化">
            <Minus size={14} strokeWidth={1.5} />
          </div>
          <div className="w-[34px] h-[26px] flex items-center justify-center hover:bg-[#F06A6A] transition-colors cursor-pointer text-white/90 hover:text-white" onClick={onClose} title="关闭">
            <X size={15} strokeWidth={1.5} />
          </div>
        </div>
      </div>

      {/* 2. Overlapping Circular Avatar */}
      <div 
        className="absolute w-[84px] h-[84px] rounded-full z-20 cursor-default bg-[#D43D3D] p-1.5 flex items-center justify-center border-[3.5px] border-white shadow-[0_2px_8px_rgba(0,0,0,0.18)]" 
        style={{ top: "93px", left: "50%", transform: "translateX(-50%)" }}
      >
        {/* Origami Paper Crane SVG - Custom Facets (No-Handpaint Simple Polygonal Vector) */}
        <svg viewBox="0 0 100 100" className="w-[46px] h-[46px] text-white" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" draggable={false}>
          {/* Main geometric wing structures */}
          <path d="M50 15 L26 55 L50 46 Z" fill="rgba(255,255,255,0.18)" stroke="currentColor" />
          <path d="M50 15 L74 55 L50 46 Z" fill="rgba(255,255,255,0.12)" stroke="currentColor" />
          {/* Triangular head and tail origami vertices */}
          <path d="M26 55 L16 41 L50 15" stroke="currentColor" />
          <path d="M74 55 L84 41 L50 15" stroke="currentColor" />
          <path d="M50 46 L50 82 L34 62" stroke="currentColor" />
          <path d="M50 82 L66 62" stroke="currentColor" />
        </svg>

        {/* Green status badge at bottom-right */}
        <div className="absolute bottom-[0px] right-[0px] w-[15px] h-[15px] bg-[#2ECC71] rounded-full border-[2.5px] border-white z-30 shadow-sm"></div>
      </div>

      {/* 3. Bottom White Area containing borderless inputs and precise formatting */}
      <div className="flex-1 bg-white flex flex-col items-center qq-no-drag cursor-default relative text-gray-600">
        {!useQrCode ? (
          <div className="flex flex-col w-[260px] mt-[36px]">
            {/* Account Input with generic baseline underline */}
            <div className="flex items-center h-[30px] border-b border-[#E5E5E5] transition-colors hover:border-[#12B7F5]/50 focus-within:border-[#009BFF]">
              <div className="w-[26px] flex items-center justify-start text-[#A2A2A2]">
                <User size={15} strokeWidth={2.2} />
              </div>
              <input
                type="text"
                readOnly value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoggingIn}
                className="flex-1 bg-transparent border-0 outline-none text-[14px] text-[#333333] pl-0.5 focus:ring-0 focus:outline-none"
                style={{ border: "none", background: "transparent", outline: "none", boxShadow: "none", padding: "0" }}
              />
              <div className="w-[18px] flex items-center justify-end text-[#999999] hover:text-[#555555] cursor-pointer" title="历史记录">
                <ChevronDown size={14} />
              </div>
            </div>

            {/* Password Input with focused Blue Underline */}
            <div className="flex items-center h-[30px] border-b-[1.5px] border-[#009BFF] mt-[8px] transition-colors">
              <div className="w-[26px] flex items-center justify-start text-[#009BFF]">
                <Lock size={15} strokeWidth={2.2} />
              </div>
              <input
                readOnly autoComplete="off" type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoggingIn}
                className="flex-1 bg-transparent border-0 outline-none text-[15px] text-[#333333] pl-0.5 focus:ring-0 focus:outline-none tracking-widest"
                style={{ border: "none", background: "transparent", outline: "none", boxShadow: "none", padding: "0" }}
              />
              <div className="w-[18px] flex items-center justify-end text-[#999999] hover:text-[#555555] cursor-pointer" title="软键盘">
                <Keyboard size={15} />
              </div>
            </div>

            {/* Checkboxes parameters in one flat row */}
            <div className="flex justify-between items-center w-full mt-[8px]">
              <div className="flex items-center gap-[15px]">
                <CustomCheck
                  checked={autoLogin}
                  onChange={() => setAutoLogin(!autoLogin)}
                  label="自动登录"
                  disabled={isLoggingIn}
                />
                <CustomCheck
                  checked={rememberPwd}
                  onChange={() => setRememberPwd(!rememberPwd)}
                  label="记住密码"
                  disabled={isLoggingIn}
                />
              </div>
              <span
                className="text-[12px] text-[#999999] hover:text-[#009BFF] cursor-pointer transition-colors"
                title="找回密码"
              >
                找回密码
              </span>
            </div>

            {/* Solid cyan-blue Login Button matching color precisely */}
            <div
              id="qq-login-submit-btn"
              onClick={handleLoginSubmit}
              className={`w-full h-[35px] mt-[10px] rounded-[3px] flex items-center justify-center text-white text-[15px] tracking-[6px] pl-[6px] transition-all relative ${
                isLoggingIn 
                  ? "bg-[#0090E6] cursor-not-allowed opacity-90" 
                  : "bg-[#00A3FF] hover:bg-[#0090E6] active:bg-[#007CCC] cursor-pointer"
              }`}
            >
              {isLoggingIn && (
                <RefreshCw size={13} className="animate-spin absolute left-[65px]" />
              )}
              <span>{isLoggingIn ? "登录中..." : "登录"}</span>
            </div>
          </div>
        ) : (
          /* QR Code scanner fallback */
          <div className="flex-1 w-[260px] mx-auto flex flex-col items-center pt-[40px]">
            <div className="w-[100px] h-[100px] border border-gray-100 shadow-sm p-1.5 flex items-center justify-center bg-gray-50/20">
              <img
                src="/win7/qq/qqlogoclassic.png"
                className="w-full h-full object-contain"
                alt=""
                draggable="false"
              />
            </div>
            <p className="text-[11.5px] text-[#888888] mt-2 text-center leading-relaxed font-normal">
              当前处于离线状态
              <br />
              请使用本地帐号登录
            </p>
          </div>
        )}

        {/* Floating Bottom links */}
        <div className="absolute bottom-[12px] left-[15px] flex items-center text-[12px] z-50">
          <div
            className="text-[#999999] hover:text-[#009BFF] hover:underline cursor-pointer transition-colors"
            title="注册新企鹅账号"
          >
            注册账号
          </div>
        </div>
        <div className="absolute bottom-[9px] right-[12px] z-50">
          {/* QR trigger toggle buttons */}
          <div
            className="w-[28px] h-[28px] flex items-center justify-center cursor-pointer text-[#A0A0A0] hover:text-[#009BFF] transition-colors rounded hover:bg-gray-100"
            onClick={() => setUseQrCode(!useQrCode)}
            title={useQrCode ? "返回账号密码登录" : "使用二维码快捷登录"}
          >
            <QrCode size={20} strokeWidth={1.5} />
          </div>
        </div>
      </div>
    </div>
  );
}
