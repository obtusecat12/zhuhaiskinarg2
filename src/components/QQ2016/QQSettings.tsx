import React, { useState, useRef } from "react";
import { X, Search, Shield, Settings, Lock } from "lucide-react";

// Custom Checkbox that guarantees zero styling interference
const CustomCheck = ({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) => (
  <div
    className="flex items-start gap-2 select-none cursor-pointer text-[#333] hover:text-[#000] text-[12px] py-0.5"
    onClick={onChange}
  >
    <div
      className={`w-[13px] h-[13px] flex-shrink-0 flex items-center justify-center border mt-[1px] transition-colors ${checked ? "bg-[#12B7F5] border-[#12B7F5]" : "bg-white border-[#BCBCBC]"} rounded-[1px]`}
    >
      {checked && (
        <svg
          width="10"
          height="10"
          viewBox="0 0 24 24"
          fill="none"
          stroke="white"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      )}
    </div>
    <span className="leading-tight">{label}</span>
  </div>
);

// Custom Radio that guarantees zero styling interference
const CustomRadio = ({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) => (
  <div
    className="flex items-center gap-1.5 select-none cursor-pointer text-[#333] hover:text-[#000] text-[12px] py-1"
    onClick={onChange}
  >
    <div
      className={`w-[13px] h-[13px] rounded-full flex items-center justify-center border transition-colors ${checked ? "border-[#12B7F5]" : "border-[#BCBCBC]"} bg-white`}
    >
      {checked && (
        <div className="w-[7px] h-[7px] bg-[#12B7F5] rounded-full"></div>
      )}
    </div>
    <span>{label}</span>
  </div>
);

interface QQSettingsProps {
  onClose: () => void;
}

export default function QQSettings({ onClose }: QQSettingsProps) {
  // Navigation tabs (horizontal)
  const [activeTopTab, setActiveTopTab] = useState<
    "basic" | "security" | "permissions"
  >("basic");

  // Left side menu sidebar active category
  const [activeSideCategory, setActiveSideCategory] = useState<string>("登录");

  // Search filter query
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Settings mock state values matching Image 4
  const [autoStart, setAutoStart] = useState(false);
  const [autoLogin, setAutoLogin] = useState(false);
  const [alwaysLoginTip, setAlwaysLoginTip] = useState(true);
  const [mobileSync, setMobileSync] = useState(true);
  const [videoSubscribe, setVideoSubscribe] = useState(true);
  const [newsSubscribe, setNewsSubscribe] = useState(true);

  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [dockEdgeHide, setDockEdgeHide] = useState(true);
  const [trayIcon, setTrayIcon] = useState(true);
  const [showWeather, setShowWeather] = useState(true);

  const [closeAction, setCloseAction] = useState<"hide" | "quit">("quit");

  // Draggable window state
  const [position, setPosition] = useState({
    x: Math.max(100, window.innerWidth / 2 - 340),
    y: Math.max(80, window.innerHeight / 2 - 230),
  });
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const posStart = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".set-no-drag")) return;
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

  // 11 Categories derived from Image 4 left vertical panel
  const categories = [
    "登录",
    "主面板",
    "状态",
    "会话窗口",
    "信息展示",
    "提醒",
    "热键",
    "显示",
    "声音",
    "软件更新",
    "文件管理",
  ];

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="absolute bg-white overflow-hidden shadow-2xl flex flex-col font-sans select-none border border-black/10"
      style={{
        width: "680px",
        height: "480px",
        left: `clamp(0px,${position.x}px,100vw - 680px)`,
        top: `clamp(0px,${position.y}px,100vh - 520px)`,
        maxHeight:"calc(100vh - 40px)",maxWidth:"100vw",overflow:"auto",
        zIndex: 6670,
        boxShadow: "0 16px 48px rgba(0,0,0,0.3)",
        borderRadius: "5px",
      }}
    >
      {/* top title bar mimicking Windows 7 title style but matching the primary QQ look */}
      <div
        className="h-10 text-white flex items-center justify-between px-3 cursor-move flex-shrink-0"
        style={{
          background: "linear-gradient(to right, #0091E3, #12B7F5)",
        }}
      >
        <div className="flex items-center gap-1.5">
          <Settings size={15} className="text-white drop-shadow-sm" />
          <span className="text-[13.5px] font-medium tracking-wide drop-shadow-sm">
            系统设置
          </span>
        </div>

        {/* Close control (no-drag) */}
        <div className="absolute top-0 right-0 flex items-start h-full set-no-drag">
          <div
            onClick={onClose}
            className="w-[36px] h-[28px] flex items-center justify-center hover:bg-[#F06A6A] hover:text-white text-white/90 transition-colors cursor-pointer"
            title="关闭设置"
          >
            <X size={15} />
          </div>
        </div>
      </div>

      {/* Top horizontal configuration classes (Image 4 tabs) */}
      <div className="h-[46px] bg-[#F2F4F7] border-b border-[#D5D8DC] flex items-center justify-between px-4 text-[#333] flex-shrink-0 set-no-drag">
        {/* Multi tabs row */}
        <div className="flex gap-1 h-full pt-[6px]">
          <div
            onClick={() => setActiveTopTab("basic")}
            className={`flex items-center gap-1.5 px-4 h-full border-t border-x rounded-t-[3px] cursor-pointer text-[13px] transition-all ${activeTopTab === "basic" ? "bg-white border-[#D5D8DC] border-b-white text-[#12B7F5] font-bold shadow-sm" : "border-transparent hover:bg-gray-100 text-[#555]"}`}
          >
            <Settings
              size={14}
              className={
                activeTopTab === "basic" ? "text-[#12B7F5]" : "text-gray-500"
              }
            />
            <span>基本设置</span>
          </div>

          <div
            onClick={() => setActiveTopTab("security")}
            className={`flex items-center gap-1.5 px-4 h-full border-t border-x rounded-t-[3px] cursor-pointer text-[13px] transition-all ${activeTopTab === "security" ? "bg-white border-[#D5D8DC] border-b-white text-[#12B7F5] font-bold shadow-sm" : "border-transparent hover:bg-gray-100 text-[#555]"}`}
          >
            <Shield
              size={14}
              className={
                activeTopTab === "security" ? "text-[#12B7F5]" : "text-gray-500"
              }
            />
            <span>安全设置</span>
          </div>

          <div
            onClick={() => setActiveTopTab("permissions")}
            className={`flex items-center gap-1.5 px-4 h-full border-t border-x rounded-t-[3px] cursor-pointer text-[13px] transition-all ${activeTopTab === "permissions" ? "bg-white border-[#D5D8DC] border-b-white text-[#12B7F5] font-bold shadow-sm" : "border-transparent hover:bg-gray-100 text-[#555]"}`}
          >
            <Lock
              size={14}
              className={
                activeTopTab === "permissions"
                  ? "text-[#12B7F5]"
                  : "text-gray-500"
              }
            />
            <span>权限设置</span>
          </div>
        </div>

        {/* Top Right setting search bar */}
        <div className="w-[180px] h-[24px] bg-white border border-[#CCCCCC] rounded-[2px] flex items-center px-2">
          <input
            type="text"
            placeholder="搜索设置项"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 text-[11.5px] text-[#333] outline-none bg-transparent m-0 p-0 !border-none !shadow-none"
            style={{ backgroundImage: "none" }}
          />
          <Search size={12} className="text-gray-400 cursor-pointer" />
        </div>
      </div>

      {/* Main Body Splitter Layout: Left Side bar rail vs. Right configs list */}
      <div className="flex-grow flex overflow-hidden bg-white set-no-drag">
        {/* Left category list panels (Image 4 standard) */}
        <div
          className="w-[130px] border-r border-[#E5E9EC] bg-[#F7F9FA] flex flex-col overflow-y-auto [&::-webkit-scrollbar]:hidden"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <div className="flex flex-col py-1">
            {categories.map((cat) => (
              <div
                key={cat}
                onClick={() => setActiveSideCategory(cat)}
                className={`px-6 py-[9px] text-[12px] cursor-pointer transition-colors ${activeSideCategory === cat ? "bg-[#E5EFF8] text-[#12B7F5] font-bold border-l-4 border-[#12B7F5]" : "text-gray-700 hover:bg-gray-100"}`}
              >
                {cat}
              </div>
            ))}
          </div>
        </div>

        {/* Right Scrollable configuration areas */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col text-[#333] text-[12.5px] space-y-6 [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
          {searchQuery ? (
            <div className="space-y-4">
              <div className="border-b border-[#E5E9EC] pb-1.5">
                <span className="font-bold text-[#12B7F5]">搜索结果：</span>
              </div>
              <div className="space-y-2">
                <p className="text-[11px] text-gray-400">
                  目前为您过滤包含 "{searchQuery}" 的核心设置项：
                </p>
                <CustomCheck
                  checked={autoStart}
                  onChange={() => setAutoStart(!autoStart)}
                  label="开机时自动启动QQ"
                />
                <CustomCheck
                  checked={alwaysOnTop}
                  onChange={() => setAlwaysOnTop(!alwaysOnTop)}
                  label="始终保持在其他窗口前端"
                />
                <CustomCheck
                  checked={showWeather}
                  onChange={() => setShowWeather(!showWeather)}
                  label="在主面板上显示天气"
                />
              </div>
            </div>
          ) : (
            <>
              {/* Category Section: 登录 */}
              {activeSideCategory === "登录" && (
                <div className="space-y-4 font-sans text-[12.5px]">
                  {/* Row 1: Left Topic tag spacer vs. Right list */}
                  <div className="flex items-start">
                    <div className="w-[80px] font-bold text-gray-500 pt-[1px]">
                      登录：
                    </div>
                    <div className="flex-1 flex flex-col gap-2.5">
                      <CustomCheck
                        checked={autoStart}
                        onChange={() => setAutoStart(!autoStart)}
                        label="开机时自动启动QQ"
                      />
                      <CustomCheck
                        checked={autoLogin}
                        onChange={() => setAutoLogin(!autoLogin)}
                        label="启动QQ时为我自动登录"
                      />
                      <CustomCheck
                        checked={alwaysLoginTip}
                        onChange={() => setAlwaysLoginTip(!alwaysLoginTip)}
                        label="总是打开登录提示"
                      />
                      <CustomCheck
                        checked={mobileSync}
                        onChange={() => setMobileSync(!mobileSync)}
                        label="离线时自动启动QQ手机版(仅支持AndroidQQ5.2及以上版本)"
                      />
                      <CustomCheck
                        checked={videoSubscribe}
                        onChange={() => setVideoSubscribe(!videoSubscribe)}
                        label="订阅“腾讯视频”，获取量身定制视频资讯"
                      />
                      <CustomCheck
                        checked={newsSubscribe}
                        onChange={() => setNewsSubscribe(!newsSubscribe)}
                        label="订阅“每日精选”，了解最新商品资讯"
                      />
                    </div>
                  </div>

                  <div className="h-[1px] bg-slate-100 w-full my-4"></div>

                  {/* Row 2: 主面板 options inside the '登录' layout screen matching Image 4 */}
                  <div className="flex items-start pt-1.5">
                    <div className="w-[80px] font-bold text-gray-500 pt-[1px]">
                      主面板：
                    </div>
                    <div className="flex-1 flex flex-col gap-2.5">
                      <CustomCheck
                        checked={alwaysOnTop}
                        onChange={() => setAlwaysOnTop(!alwaysOnTop)}
                        label="始终保持在其他窗口前端"
                      />
                      <CustomCheck
                        checked={dockEdgeHide}
                        onChange={() => setDockEdgeHide(!dockEdgeHide)}
                        label="停靠在桌面边缘时自动隐藏"
                      />
                      <CustomCheck
                        checked={trayIcon}
                        onChange={() => setTrayIcon(!trayIcon)}
                        label="在任务栏通知区域显示QQ图标"
                      />
                      <CustomCheck
                        checked={showWeather}
                        onChange={() => setShowWeather(!showWeather)}
                        label="显示天气"
                      />
                    </div>
                  </div>

                  <div className="h-[1px] bg-slate-100 w-full my-4"></div>

                  {/* Row 3: 关闭主面板时 radio trigger */}
                  <div className="flex items-start pt-1.5">
                    <div className="w-[80px] font-bold text-gray-500 pt-[3px]">
                      关闭主面板时：
                    </div>
                    <div className="flex-1 flex flex-col gap-1">
                      <CustomRadio
                        checked={closeAction === "hide"}
                        onChange={() => setCloseAction("hide")}
                        label="隐藏到任务栏通知区域，不退出程序"
                      />
                      <CustomRadio
                        checked={closeAction === "quit"}
                        onChange={() => setCloseAction("quit")}
                        label="退出程序"
                      />
                    </div>
                  </div>

                  {/* Row 4: Custom styled Interface Manager flat button */}
                  <div className="pt-6 flex justify-start pl-[80px]">
                    <div
                      onClick={() =>
                        alert("目前处于时空复刻沙盒状态，界面管理器模块已固定")
                      }
                      className="border border-[#BFCDDB] bg-[#F3F7FA] hover:bg-[#E3EFFD] active:bg-[#D5E6F8] px-5 py-[5px] rounded-[2px] text-xs text-[#305280] font-medium transition-colors cursor-pointer"
                    >
                      界面管理器
                    </div>
                  </div>
                </div>
              )}

              {/* Other stub categories just to make settings feel 100% genuine */}
              {activeSideCategory !== "登录" && (
                <div className="space-y-3 pt-6 flex flex-col items-center justify-center text-gray-400 py-20">
                  <Settings size={48} className="text-slate-300" />
                  <p className="font-semibold text-gray-400">
                    "{activeSideCategory}" 选项卡设置已是最佳预设状态
                  </p>
                  <p className="text-[11px] text-gray-400">
                    当前已按照2016版推荐配置进行安全隔离
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
