import React, { useState, useRef } from "react";
import {
  ChevronRight,
  ChevronDown,
  Smartphone,
  Laptop,
} from "lucide-react";
import { Contact, USER_INFO } from "./types";
import { useOS } from "../../win7/OSContext";
import { WIN7_ICONS } from "../../win7/assets";

const HIDE_SCROLLBAR_STYLE = `
  .hide-scrollbar::-webkit-scrollbar {
    display: none !important;
  }
  .hide-scrollbar {
    scrollbar-width: none !important;
    -ms-overflow-style: none !important;
  }
`;

// Authentic 2016 PC QQ 8.x selectable header skins (cycled via the top-right T-shirt skin hanger!)
const QQ_SKINS = [
  {
    name: "经典天蓝",
    headerBg:
      "radial-gradient(ellipse at 82% 18%, rgba(162, 232, 255, 0.55) 0%, transparent 52%), linear-gradient(135deg, #1b9bf0 0%, #2ab2f8 46%, #45c7fa 100%)",
    searchBg: "rgba(18, 120, 195, 0.28)",
    footerBg: "#f2f8fd",
  },
  {
    name: "海洋深蓝",
    headerBg:
      "radial-gradient(ellipse at 20% 20%, rgba(112, 200, 255, 0.42) 0%, transparent 56%), linear-gradient(135deg, #0d5da6 0%, #1b82d1 55%, #37a5e8 100%)",
    searchBg: "rgba(12, 74, 138, 0.34)",
    footerBg: "#f0f6fc",
  },
  {
    name: "暮色海岸",
    headerBg:
      "linear-gradient(135deg, #2b5876 0%, #4e4376 55%, #89608e 100%)",
    searchBg: "rgba(42, 34, 72, 0.32)",
    footerBg: "#f6f4fa",
  },
  {
    name: "清新薄荷",
    headerBg:
      "radial-gradient(ellipse at 80% 15%, rgba(190, 252, 230, 0.45) 0%, transparent 55%), linear-gradient(135deg, #1a9b8c 0%, #2cb8a6 55%, #4cd0ba 100%)",
    searchBg: "rgba(18, 118, 106, 0.28)",
    footerBg: "#f2faf8",
  },
];

interface QQMainProps {
  contacts: Contact[];
  onContactClick: (contactId: string) => void;
  onClose: () => void;
  onMinimize: () => void;
  onStatusChange?: (status: string) => void;
  isOpen: boolean;
  onOpenProfile: (contact: any) => void;
  onOpenSettings: () => void;
}

export default function QQMain({
  contacts,
  onContactClick,
  onClose,
  onMinimize,
  onStatusChange,
  isOpen,
  onOpenProfile,
  onOpenSettings,
}: QQMainProps) {
  const { openApp, openContextMenu, unreadMailCount, notify } = useOS();
  const [activeTab, setActiveTab] = useState<"chats" | "contacts" | "groups" | "qzone">("chats");
  const [searchQuery, setSearchQuery] = useState("");
  const [userStatus, setUserStatus] = useState<"online" | "qme" | "busy" | "away" | "invisible">("online");
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [isSignatureEditing, setIsSignatureEditing] = useState(false);
  const [signatureText, setSignatureText] = useState(USER_INFO.signature);
  const [skinIdx, setSkinIdx] = useState(0);
  const [hoverMin, setHoverMin] = useState(false);
  const [hoverClose, setHoverClose] = useState(false);
  const [hoverMenu, setHoverMenu] = useState(false);

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    devices: true,
    bestFriends: true,
    friends: false,
    family: false,
    blacklist: false,
  });

  const [position, setPosition] = useState({
    x: window.innerWidth - 302,
    y: Math.max(20, window.innerHeight / 2 - 345),
  });

  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const posStart = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".qq-no-drag")) return;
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

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!isOpen) return null;

  const filteredContacts = contacts.filter(
    (contact) =>
      contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.signature.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const onlineCount = contacts.filter((c) => c.status !== "offline").length;
  const totalCount = contacts.length;

  const StatusLabelMap = {
    online: { label: "我在线上", color: "bg-emerald-500" },
    qme: { label: "Q我吧", color: "bg-indigo-500" },
    busy: { label: "忙碌", color: "bg-rose-500" },
    away: { label: "离开", color: "bg-amber-500" },
    invisible: { label: "隐身", color: "bg-zinc-400" },
  };

  const getOrderedChats = () => {
    const orderedIds = ["xiaoli", "xiaozhang", "xiaojie", "mami", "prof_liu"];
    const result: any[] = [];
    orderedIds.forEach((id) => {
      const found = contacts.find((c) => c.id === id);
      if (found) {
        const baseMsg = found.messages[found.messages.length - 1];
        result.push({
          ...found,
          chatTime: found.lastMsgTime || "12:00",
          chatBadge: found.unreadCount || 0,
          chatText: baseMsg ? baseMsg.content : found.signature,
        });
      }
    });
    contacts.forEach((c) => {
      if (!orderedIds.includes(c.id)) {
        const baseMsg = c.messages[c.messages.length - 1];
        result.push({
          ...c,
          chatTime: c.lastMsgTime || "12:00",
          chatBadge: c.unreadCount || 0,
          chatText: baseMsg ? baseMsg.content : c.signature,
        });
      }
    });
    return result;
  };

  const currentChatsDisplayList = getOrderedChats();
  const skin = QQ_SKINS[skinIdx];

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="absolute bg-white flex flex-col overflow-hidden select-none"
      id="qq-main-panel"
      style={{
        width: "282px",
        height: "664px",
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 6200,
        fontFamily: '"Microsoft YaHei", "Segoe UI", sans-serif',
        borderRadius: "3px",
        border: "1px solid rgba(25, 86, 140, 0.55)",
        boxShadow: "0 10px 30px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.4)",
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: HIDE_SCROLLBAR_STYLE }} />

      {/* 1. Authentic 2016 PC QQ 8.x Header Banner (with real extracted Tencent QQ sprites!) */}
      <div
        className="w-full relative flex-shrink-0 flex flex-col cursor-move"
        style={{
          background: skin.headerBg,
        }}
      >
        {/* Subtle QQ 2016 glossy top light sheen */}
        <div
          className="absolute inset-x-0 top-0 h-[56px] pointer-events-none"
          style={{
            background: "linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.03) 65%, transparent 100%)",
          }}
        />

        {/* Row 1: Top System Bar (27px) — Classic QQ Logo + Medal Wall + Security Shield + Real Min/Close */}
        <div className="flex items-center justify-between h-[27px] pl-2.5 pr-0 z-10">
          <div className="flex items-center gap-1 pointer-events-none">
            <img
              src="/win7/qq/qqlogoclassic.png"
              alt="QQ"
              className="h-[17px] w-auto object-contain drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]"
              draggable={false}
            />
          </div>

          <div className="flex items-center h-full qq-no-drag">
            <button
              type="button"
              onClick={() => notify("QQ 勋章墙", "已点亮 4 枚勋章：QQ安全达人、电脑管家加速、QQ空间达人、连续登录。", WIN7_ICONS.qq)}
              className="w-[24px] h-[27px] flex items-center justify-center hover:bg-white/20 transition-colors border-none bg-transparent p-0"
              title="QQ勋章墙"
            >
              <img src="/win7/qq/btn_medalwall_dark.png" alt="勋章墙" className="w-[18px] h-[18px] object-contain" draggable={false} />
            </button>
            <button
              type="button"
              onClick={() => notify("QQ 安全中心", "当前帐号安全防护已开启（无异常登录风险）。", WIN7_ICONS.qq)}
              className="w-[22px] h-[27px] flex items-center justify-center hover:bg-white/20 transition-colors border-none bg-transparent p-0"
              title="QQ安全中心"
            >
              <img src="/win7/qq/AccProt_disable.png" alt="安全" className="w-[13px] h-[14px] object-contain" draggable={false} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onMinimize();
              }}
              onMouseEnter={() => setHoverMin(true)}
              onMouseLeave={() => setHoverMin(false)}
              className="w-[26px] h-[27px] flex items-center justify-center border-none bg-transparent p-0"
              title="最小化"
            >
              <img
                src={hoverMin ? "/win7/qq/btn_mini_hover.png" : "/win7/qq/btn_mini_normal.png"}
                alt="最小化"
                className="w-[25px] h-[26px] object-contain"
                draggable={false}
              />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              onMouseEnter={() => setHoverClose(true)}
              onMouseLeave={() => setHoverClose(false)}
              className="w-[27px] h-[27px] flex items-center justify-center border-none bg-transparent p-0"
              title="关闭"
            >
              <img
                src={hoverClose ? "/win7/qq/btn_close_hover.png" : "/win7/qq/btn_close_normal.png"}
                alt="关闭"
                className="w-[25px] h-[26px] object-contain"
                draggable={false}
              />
            </button>
          </div>
        </div>

        {/* Row 2: User Avatar + Nickname + Status + Level + Signature + Weather */}
        <div className="flex items-center px-3 pt-1 pb-2 gap-2.5 z-10 qq-no-drag relative">
          {/* Avatar + Online Status Badge */}
          <div className="relative flex-shrink-0">
            <div
              onClick={() =>
                onOpenProfile({
                  ...USER_INFO,
                  id: "me",
                  signature: signatureText,
                  status: userStatus,
                })
              }
              className="w-[54px] h-[54px] rounded-full border-[2px] border-white/85 shadow-[0_2px_6px_rgba(0,0,0,0.22)] bg-white overflow-hidden cursor-pointer hover:brightness-105 transition-all"
              title="点击查看个人资料卡"
            >
              <img
                src={USER_INFO.avatar}
                alt="Me"
                className="w-full h-full object-cover"
                draggable={false}
              />
            </div>

            {/* Online Status Dot (authentic QQ StatusSucceeded green badge) */}
            <div
              onClick={() => setShowStatusMenu(!showStatusMenu)}
              className="absolute bottom-[0px] right-[0px] w-[15px] h-[15px] rounded-full cursor-pointer flex items-center justify-center"
              title={`在线状态：${StatusLabelMap[userStatus].label}`}
            >
              {userStatus === "online" ? (
                <img src="/win7/qq/StatusSucceeded.png" alt="在线" className="w-[15px] h-[15px] object-contain" draggable={false} />
              ) : (
                <div className={`w-[13px] h-[13px] rounded-full border-[1.5px] border-white ${StatusLabelMap[userStatus].color}`} />
              )}
            </div>

            {showStatusMenu && (
              <div className="absolute left-0 mt-1 w-[104px] bg-white border border-[#bfd0e2] shadow-lg py-1 z-[100] text-[#333] text-[11.5px] rounded-[2px]">
                {Object.entries(StatusLabelMap).map(([key, item]) => (
                  <div
                    key={key}
                    onClick={() => {
                      setUserStatus(key as any);
                      onStatusChange?.(key);
                      setShowStatusMenu(false);
                    }}
                    className="px-2.5 py-1 hover:bg-[#e5f3fc] flex items-center gap-2 cursor-pointer"
                  >
                    <div className={`w-[8px] h-[8px] rounded-full ${item.color}`} />
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Nickname, Level Badge & Signature */}
          <div className="flex-1 min-w-0 text-white">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[15px] leading-tight truncate max-w-[108px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]">
                {USER_INFO.name}
              </span>
              {/* Authentic QQ golden LV badge */}
              <span
                className="inline-flex items-center gap-[2px] px-1 h-[14px] rounded-[2px] bg-black/20 text-[#ffd24d] text-[9.5px] font-bold leading-none flex-shrink-0"
                title="QQ等级：31级"
              >
                <img src="/win7/qq/lv.png" alt="LV" className="h-[7px] w-auto object-contain" draggable={false} />
                <span>31</span>
              </span>
              {/* Subtle local 2016 Weather Widget on right */}
              <div
                className="ml-auto flex items-center gap-0.5 text-white/95 text-[11px] bg-black/10 hover:bg-black/20 rounded px-1 py-0.5 cursor-pointer flex-shrink-0"
                title="北京 · 晴间多云 3°C / -4°C"
              >
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="3.4" fill="#ffe169" />
                  <path d="M8 1.5V3M8 13V14.5M1.5 8H3M13 8H14.5M3.4 3.4L4.5 4.5M11.5 11.5L12.6 12.6M12.6 3.4L11.5 4.5M4.5 11.5L3.4 12.6" stroke="#fff3b0" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
                <span>3°</span>
              </div>
            </div>

            {/* Editable Signature */}
            {isSignatureEditing ? (
              <input
                type="text"
                value={signatureText}
                onChange={(e) => setSignatureText(e.target.value)}
                onBlur={() => setIsSignatureEditing(false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setIsSignatureEditing(false);
                }}
                className="w-full bg-white text-[#333] text-[11px] rounded-[2px] px-1 py-[1px] outline-none mt-1 !appearance-none !shadow-none"
                style={{ backgroundImage: "none" }}
                autoFocus
                maxLength={40}
              />
            ) : (
              <div
                onClick={() => setIsSignatureEditing(true)}
                className="text-[11px] text-white/95 hover:bg-white/15 px-1 py-[1px] -ml-1 mt-1 rounded-[2px] truncate cursor-pointer transition-colors drop-shadow-[0_1px_1px_rgba(0,0,0,0.22)]"
                title={`${signatureText || "编辑个性签名"} (点击修改)`}
              >
                {signatureText || "编辑个性签名"}
              </div>
            )}
          </div>
        </div>

        {/* Row 3: Iconic 2016 PC QQ Quick-App Icon Strip (QZone / Mail / Video / Shop / Game / Music + Skin Hanger!) */}
        <div className="flex items-center justify-between px-2.5 pb-1.5 pt-0.5 z-10 qq-no-drag">
          <div className="flex items-center gap-[3px]">
            <button
              type="button"
              onClick={() => setActiveTab("qzone")}
              className="w-[22px] h-[22px] rounded-[2px] hover:bg-white/25 flex items-center justify-center border-none bg-transparent p-0"
              title="QQ空间"
            >
              <img src="/win7/qq/app_qzone.png" alt="空间" className="w-[16px] h-[16px] object-contain" draggable={false} />
            </button>
            <button
              type="button"
              onClick={() => openApp("mail")}
              className="relative w-[22px] h-[22px] rounded-[2px] hover:bg-white/25 flex items-center justify-center border-none bg-transparent p-0"
              title="QQ邮箱 / 打开邮件客户端"
            >
              <img src="/win7/qq/app_mail.png" alt="邮箱" className="w-[16px] h-[16px] object-contain" draggable={false} />
              {unreadMailCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-[#ff3b30] text-white text-[8.5px] font-bold rounded-full min-w-[12px] h-[12px] px-0.5 flex items-center justify-center leading-none">
                  {unreadMailCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => notify("腾讯视频", "2016 热门剧集与直播频道正在加载中。", WIN7_ICONS.qq)}
              className="w-[22px] h-[22px] rounded-[2px] hover:bg-white/25 flex items-center justify-center border-none bg-transparent p-0"
              title="腾讯视频"
            >
              <img src="/win7/qq/app_video.png" alt="视频" className="w-[16px] h-[16px] object-contain" draggable={false} />
            </button>
            <button
              type="button"
              onClick={() => notify("京东购物", "已连接 QQ 快捷登录。", WIN7_ICONS.qq)}
              className="w-[22px] h-[22px] rounded-[2px] hover:bg-white/25 flex items-center justify-center border-none bg-transparent p-0"
              title="京东购物"
            >
              <img src="/win7/qq/app_shop.png" alt="购物" className="w-[16px] h-[16px] object-contain" draggable={false} />
            </button>
            <button
              type="button"
              onClick={() => notify("QQ游戏大厅", "QQ游戏 2016 未安装在本地。", WIN7_ICONS.qq)}
              className="w-[22px] h-[22px] rounded-[2px] hover:bg-white/25 flex items-center justify-center border-none bg-transparent p-0"
              title="QQ游戏"
            >
              <img src="/win7/qq/app_game.png" alt="游戏" className="w-[16px] h-[16px] object-contain" draggable={false} />
            </button>
            <button
              type="button"
              onClick={() => openApp("wmp")}
              className="w-[22px] h-[22px] rounded-[2px] hover:bg-white/25 flex items-center justify-center border-none bg-transparent p-0"
              title="QQ音乐 / 媒体播放器"
            >
              <img src="/win7/qq/app_music.png" alt="音乐" className="w-[16px] h-[16px] object-contain" draggable={false} />
            </button>
          </div>

          {/* Authentic QQ Skin / Appearance Hanger Button (cycles real QQ 2016 themes!) */}
          <button
            type="button"
            onClick={() => setSkinIdx((i) => (i + 1) % QQ_SKINS.length)}
            className="w-[22px] h-[22px] rounded-[2px] hover:bg-white/25 flex items-center justify-center border-none bg-transparent p-0"
            title={`更改外观皮肤（当前：${skin.name}）`}
          >
            <img src="/win7/qq/skin_icon.png" alt="皮肤" className="w-[15px] h-[15px] object-contain" draggable={false} />
          </button>
        </div>

        {/* Row 4: Authentic QQ 2016 Translucent Tinted Search Strip */}
        <div
          className="h-[28px] px-2.5 flex items-center gap-1.5 qq-no-drag"
          style={{ background: skin.searchBg }}
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索：联系人、讨论组、群"
            className="flex-1 text-[11.5px] text-white outline-none bg-transparent placeholder:text-white/75 p-0 m-0 !appearance-none !shadow-none"
            style={{ backgroundImage: "none" }}
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="text-white/90 hover:text-white text-[13px] font-bold border-none bg-transparent px-1"
            >
              ×
            </button>
          ) : (
            <img
              src="/win7/qq/search_icon.png"
              alt="搜索"
              className="w-[16px] h-[16px] object-contain opacity-85 flex-shrink-0"
              draggable={false}
            />
          )}
        </div>
      </div>

      {/* 2. Authentic 2016 PC QQ Icon Navigation Tabs (using real extracted tab/icon_*.png sprites!) */}
      <div className="flex h-[35px] bg-[#fafdff] qq-no-drag relative flex-shrink-0 border-b border-[#e2ebf3]">
        {(
          [
            {
              id: "chats",
              title: "会话消息",
              sel: "/win7/qq/tab_msg_selected.png",
              norm: "/win7/qq/tab_msg_normal.png",
            },
            {
              id: "contacts",
              title: "联系人",
              sel: "/win7/qq/tab_contacts_selected.png",
              norm: "/win7/qq/tab_contacts_normal.png",
            },
            {
              id: "groups",
              title: "群 / 讨论组",
              sel: "/win7/qq/tab_group_selected.png",
              norm: "/win7/qq/tab_group_normal.png",
            },
            {
              id: "qzone",
              title: "QQ空间动态",
              sel: "/win7/qq/app_qzone.png",
              norm: "/win7/qq/app_qzone.png",
            },
          ] as const
        ).map((t) => {
          const isAct = activeTab === t.id;
          return (
            <div
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              title={t.title}
              className="flex-1 flex items-center justify-center cursor-pointer relative hover:bg-[#eef7fe] transition-colors"
            >
              <img
                src={isAct ? t.sel : t.norm}
                alt={t.title}
                className={`w-[20px] h-[20px] object-contain ${t.id === "qzone" && !isAct ? "opacity-65 grayscale-[45%]" : ""}`}
                draggable={false}
              />
              {isAct && (
                <div className="absolute bottom-0 left-[18%] w-[64%] h-[2px] bg-[#12B7F5]" />
              )}
            </div>
          );
        })}
      </div>

      {/* 3. Lists View (Chats / Contacts / Groups / QZone — 100% original contacts & messages preserved) */}
      <div
        className="flex-1 overflow-y-auto bg-white qq-no-drag hide-scrollbar [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {activeTab === "chats" && (
          <div className="flex flex-col">
            {currentChatsDisplayList
              .filter(
                (c) =>
                  !searchQuery.trim() ||
                  c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  c.chatText.toLowerCase().includes(searchQuery.toLowerCase()),
              )
              .map((c, index) => (
                <div
                  key={`chat-order-${c.id}-${index}`}
                  onClick={() => onContactClick(c.id)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openContextMenu(e.clientX, e.clientY, [
                      { label: "发送即时消息", bold: true, icon: WIN7_ICONS.qq, onClick: () => onContactClick(c.id) },
                      { label: "查看好友资料", onClick: () => onOpenProfile(c) },
                      { label: "发送电子邮件", icon: WIN7_ICONS.mail, onClick: () => openApp("mail", { compose: true }) },
                    ]);
                  }}
                  className="flex items-center px-[11px] py-[8px] hover:bg-[#f2f8fc] active:bg-[#e5f1fa] border-b border-[#f5f7f9] cursor-pointer transition-colors relative"
                >
                  <div className="relative flex-shrink-0">
                    <img
                      src={c.avatar}
                      alt=""
                      className="w-[38px] h-[38px] rounded-full object-cover shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
                    />
                    {c.chatBadge > 0 ? (
                      <div className="bg-[#FF3B30] text-white text-[10px] font-bold rounded-full min-w-[15px] h-[15px] px-[3.5px] absolute left-[26px] top-[-3px] flex items-center justify-center ring-[1.5px] ring-white">
                        {c.chatBadge}
                      </div>
                    ) : null}
                  </div>

                  <div className="ml-[10px] flex-1 min-w-0 pr-1 select-none">
                    <div className="flex justify-between items-baseline mb-[1px]">
                      <span className="font-semibold text-[12.5px] text-[#000] truncate">{c.name}</span>
                      <span className="text-[10px] text-[#999] tracking-wide font-mono">{c.chatTime}</span>
                    </div>
                    <div className="text-[11.5px] text-[#7F8C8D] truncate leading-relaxed">{c.chatText}</div>
                  </div>
                </div>
              ))}
          </div>
        )}

        {activeTab === "contacts" && (
          <div className="flex flex-col text-[12.5px] text-[#000]">
            {searchQuery ? (
              <div className="flex flex-col">
                {filteredContacts.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => onContactClick(c.id)}
                    className="flex items-center px-3.5 py-2 hover:bg-[#f2f8fc] cursor-pointer"
                  >
                    <img src={c.avatar} alt="" className="w-[32px] h-[32px] rounded-full object-cover" />
                    <div className="ml-2.5 flex flex-col min-w-0">
                      <span className="font-medium text-[12.5px]">{c.name}</span>
                      <span className="text-[10.5px] text-[#999] truncate">{c.signature}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="flex flex-col">
                  <div
                    onClick={() => toggleGroup("devices")}
                    className="flex items-center px-2 py-[6px] hover:bg-[#f2f8fc] cursor-pointer"
                  >
                    <div className="w-4 h-4 flex items-center justify-center text-[#999] mr-0.5">
                      {expandedGroups.devices ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    </div>
                    <span className="flex-1 font-semibold text-[12px] text-gray-700">我的设备</span>
                    <span className="text-[10.5px] text-[#A0A0A0] pr-1 font-mono">1/2</span>
                  </div>
                  {expandedGroups.devices && (
                    <div className="flex flex-col py-0.5">
                      <div className="flex items-center px-4 py-1.5 hover:bg-[#f2f8fc] cursor-pointer pl-6">
                        <Smartphone size={15} className="text-[#12B7F5] mr-2.5" />
                        <span className="text-[12px]">我的Android手机</span>
                      </div>
                      <div className="flex items-center px-4 py-1.5 hover:bg-[#f2f8fc] cursor-pointer pl-6 opacity-50">
                        <Laptop size={15} className="text-[#999] mr-2.5" />
                        <span className="text-[12px]">我的办公台式机</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col">
                  <div
                    onClick={() => toggleGroup("bestFriends")}
                    className="flex items-center px-2 py-[6px] hover:bg-[#f2f8fc] cursor-pointer"
                  >
                    <div className="w-4 h-4 flex items-center justify-center text-[#999] mr-0.5">
                      {expandedGroups.bestFriends ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    </div>
                    <span className="flex-1 font-semibold text-[12px] text-gray-700">我的好友</span>
                    <span className="text-[10.5px] text-[#A0A0A0] pr-1 font-mono">
                      {onlineCount}/{totalCount}
                    </span>
                  </div>
                  {expandedGroups.bestFriends && (
                    <div className="flex flex-col">
                      {contacts.map((contact) => (
                        <div
                          key={`friend-${contact.id}`}
                          onDoubleClick={() => onContactClick(contact.id)}
                          onClick={() => onContactClick(contact.id)}
                          className="flex items-center px-[12px] py-[6px] hover:bg-[#f2f8fc] border-b border-[#f7f9fa] cursor-pointer"
                        >
                          <div className="relative flex-shrink-0">
                            <img
                              src={contact.avatar}
                              alt=""
                              className={`w-[32px] h-[32px] rounded-full object-cover ${contact.status === "offline" ? "grayscale opacity-70" : ""}`}
                            />
                            {contact.status !== "offline" && (
                              <div
                                className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white ${StatusLabelMap[contact.status as keyof typeof StatusLabelMap]?.color}`}
                              />
                            )}
                          </div>
                          <div className="ml-[10px] flex flex-col min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`text-[12.5px] font-medium truncate ${contact.status === "offline" ? "text-[#7F8C8D]" : "text-[#000]"}`}
                              >
                                {contact.name}
                              </span>
                              {contact.status === "offline" && (
                                <span className="text-[9.5px] text-[#A0A0A0]">(离线)</span>
                              )}
                            </div>
                            <span className="text-[11px] text-[#95A5A6] truncate leading-tight mt-[1px]">
                              {contact.signature}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center px-2 py-[6px] hover:bg-[#f2f8fc] cursor-pointer">
                  <div className="w-4 h-4 flex items-center justify-center text-[#999] mr-0.5">
                    <ChevronRight size={13} />
                  </div>
                  <span className="flex-1 font-semibold text-[12px] text-gray-700">讨论组朋友</span>
                  <span className="text-[10.5px] text-[#A0A0A0] pr-1 font-mono">0/0</span>
                </div>

                <div className="flex items-center px-2 py-[6px] hover:bg-[#f2f8fc] cursor-pointer">
                  <div className="w-4 h-4 flex items-center justify-center text-[#999] mr-0.5">
                    <ChevronRight size={13} />
                  </div>
                  <span className="flex-1 font-semibold text-[12px] text-gray-700">黑名单</span>
                  <span className="text-[10.5px] text-[#A0A0A0] pr-1 font-mono">1/1</span>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === "groups" && (
          <div className="flex flex-col text-[12px] text-[#222] py-1">
            {[
              { name: "2014级计科二班通知群", members: "42/48", last: "班委：下周三交期末实验报告" },
              { name: "宿舍五黑开黑车队", members: "4/5", last: "浩子：今晚守望先锋来不来" },
              { name: "大学高数互助讨论组", members: "18/26", last: "已上传历年真题压缩包" },
            ].map((g) => (
              <div
                key={g.name}
                onClick={() => notify("QQ 群", `已选中群聊“${g.name}”（${g.members} 人在线）。`, WIN7_ICONS.qq)}
                className="flex items-center gap-2.5 px-3 py-2 hover:bg-[#f2f8fc] border-b border-[#f5f7f9] cursor-pointer"
              >
                <div className="w-[34px] h-[34px] rounded-full bg-[#e3f4fd] border border-[#b7dff7] flex items-center justify-center flex-shrink-0">
                  <img src="/win7/qq/tab_group_selected.png" alt="" className="w-5 h-5 object-contain" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#111] truncate">{g.name}</span>
                    <span className="text-[10px] text-[#999]">{g.members}</span>
                  </div>
                  <div className="text-[11px] text-[#7f8c8d] truncate">{g.last}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "qzone" && (
          <div className="flex flex-col bg-[#F5F7FA] min-h-full p-2 gap-2 text-[#333]">
            <div className="bg-white rounded-[4px] p-2.5 shadow-sm border border-[#E5E5E5] flex flex-col">
              <div className="flex items-center gap-2 mb-2">
                <img
                  src={contacts[3]?.avatar || ""}
                  className="w-[28px] h-[28px] rounded-full object-cover"
                  alt="avatar"
                />
                <div className="flex flex-col">
                  <span className="text-[12.5px] font-bold text-[#12B7F5]">
                    {contacts[3]?.name || "阿杰 (一区钻五)"}
                  </span>
                  <span className="text-[9.5px] text-[#999]">3天前 来自 iPhone 6s</span>
                </div>
              </div>
              <div className="text-[11.5px] leading-normal mb-2 selection:bg-[#12B7F5] selection:text-white cursor-text">
                垃圾匹配系统，今晚单排连遇4个神仙亲妈爆炸，下路0/8的孤儿ADC一直打问号甩锅，打野盲僧一级抢老子两个红buff，还特么带个惩戒不抢龙。玩个男枪抓爆三路硬是给智障队友送没了，脑残吧！明天再喊我上号谁是狗！[怒火][再见] (下附今晚窒息操作视频)
              </div>
            </div>

            <div className="bg-white rounded-[4px] p-2.5 shadow-sm border border-[#E5E5E5] flex flex-col">
              <div className="flex items-center gap-2 mb-2">
                <img
                  src={contacts[1]?.avatar || ""}
                  className="w-[28px] h-[28px] rounded-full object-cover"
                  alt="avatar"
                />
                <div className="flex flex-col">
                  <span className="text-[12.5px] font-bold text-[#12B7F5]">
                    {contacts[1]?.name || "刘雅婷"}
                  </span>
                  <span className="text-[9.5px] text-[#999]">5天前 来自 动态墙</span>
                </div>
              </div>
              <div className="text-[11.5px] leading-normal selection:bg-[#12B7F5] selection:text-white cursor-text">
                “有些人，一旦错过就是一辈子。我们的青春，就像一张单程车票，回不去，也带不走……”🍂 (感觉写得太好了，转一个~)
                <br />
                <br />
                顺便求助一下大家！今天下午在广学楼3F中大教室自习，有人捡到一个浅粉色泰迪熊保温杯吗？那是我好闺蜜送我的生日礼物，对我真的很重要！😭 谁顺手拿走了求求你还给我，请喝水果捞！顺杯子的人考试必挂科，气死我了！
              </div>
            </div>

            <div className="bg-white rounded-[4px] p-2.5 shadow-sm border border-[#E5E5E5] flex flex-col">
              <div className="flex items-center gap-2 mb-2">
                <img
                  src={contacts[0]?.avatar || ""}
                  className="w-[28px] h-[28px] rounded-full object-cover"
                  alt="avatar"
                />
                <div className="flex flex-col">
                  <span className="text-[12.5px] font-bold text-[#12B7F5]">
                    {contacts[0]?.name || "浩子 (宿舍二床)"}
                  </span>
                  <span className="text-[9.5px] text-[#999]">7天前 来自 守望先锋客户端</span>
                </div>
              </div>
              <div className="text-[11.5px] leading-normal selection:bg-[#12B7F5] selection:text-white cursor-text">
                守望先锋这游戏绝对有毒！！！今天上完高数整下午都在宿舍打源氏，满脑子都是“有基佬开我裤链”拔刀斩。感觉整个人都要吸了！晚饭都没胃口。今晚有去校门口西街红客网吧包夜开五人车的老哥吗？急缺个奶妈天使，上车的速Q我，一等四！🎮✨
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. Authentic 2016 PC QQ 2-Row Bottom System Toolbar (using 100% real extracted bottom/*.png sprites!) */}
      <div
        className="flex flex-col border-t border-[#dde7f0] flex-shrink-0 qq-no-drag"
        style={{ background: skin.footerBg }}
      >
        {/* Row 1: Quick Mini Apps Bar (24px) */}
        <div className="h-[24px] px-2 flex items-center justify-between border-b border-[#e5edf5]">
          <div className="flex items-center gap-1">
            {[
              { icon: "/win7/qq/app_cloud.png", title: "腾讯微云" },
              { icon: "/win7/qq/app_music.png", title: "QQ音乐" },
              { icon: "/win7/qq/app_wallet.png", title: "QQ钱包" },
              { icon: "/win7/qq/app_news.png", title: "腾讯新闻" },
            ].map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => notify(item.title, `正在启动 ${item.title}...`, WIN7_ICONS.qq)}
                className="w-[22px] h-[20px] rounded-[2px] hover:bg-[#dceefa] flex items-center justify-center border-none bg-transparent p-0"
                title={item.title}
              >
                <img src={item.icon} alt={item.title} className="w-[15px] h-[15px] object-contain" draggable={false} />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => notify("应用管理器", "已固定 4 个常用 QQ 应用。", WIN7_ICONS.qq)}
            className="w-[22px] h-[20px] rounded-[2px] hover:bg-[#dceefa] flex items-center justify-center border-none bg-transparent p-0"
            title="打开应用管理器"
          >
            <img src="/win7/qq/bottom_apps.png" alt="应用" className="w-[14px] h-[14px] object-contain" draggable={false} />
          </button>
        </div>

        {/* Row 2: Main Menu / Settings / Message Manager / Favorites / File Assistant / Find + 应用宝 */}
        <div className="h-[30px] px-1.5 flex items-center justify-between">
          <div className="flex items-center gap-[2px]">
            <button
              type="button"
              id="qq-main-menu-trigger"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSettings();
              }}
              onMouseEnter={() => setHoverMenu(true)}
              onMouseLeave={() => setHoverMenu(false)}
              className="w-[25px] h-[24px] rounded-[2px] hover:bg-[#dceefa] flex items-center justify-center border-none bg-transparent p-0"
              title="主菜单 (系统设置)"
            >
              <img
                src={hoverMenu ? "/win7/qq/bottom_menu_hover.png" : "/win7/qq/bottom_menu.png"}
                alt="主菜单"
                className="w-[20px] h-[20px] object-contain"
                draggable={false}
              />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSettings();
              }}
              className="w-[25px] h-[24px] rounded-[2px] hover:bg-[#dceefa] flex items-center justify-center border-none bg-transparent p-0"
              title="打开系统设置"
            >
              <img src="/win7/qq/bottom_tools.png" alt="设置" className="w-[20px] h-[20px] object-contain" draggable={false} />
            </button>
            <button
              type="button"
              onClick={() => notify("消息管理器", "本地聊天记录已同步保存至 Documents\\Tencent Files。", WIN7_ICONS.qq)}
              className="w-[25px] h-[24px] rounded-[2px] hover:bg-[#dceefa] flex items-center justify-center border-none bg-transparent p-0"
              title="打开消息管理器"
            >
              <img src="/win7/qq/bottom_message.png" alt="消息管理器" className="w-[20px] h-[20px] object-contain" draggable={false} />
            </button>
            <button
              type="button"
              onClick={() => notify("我的收藏", "当前收藏夹为空。", WIN7_ICONS.qq)}
              className="w-[25px] h-[24px] rounded-[2px] hover:bg-[#dceefa] flex items-center justify-center border-none bg-transparent p-0"
              title="我的收藏"
            >
              <img src="/win7/qq/bottom_fav.png" alt="我的收藏" className="w-[20px] h-[20px] object-contain" draggable={false} />
            </button>
            <button
              type="button"
              onClick={() => openApp("explorer", { folderId: "folder_downloads", title: "下载" })}
              className="w-[25px] h-[24px] rounded-[2px] hover:bg-[#dceefa] flex items-center justify-center border-none bg-transparent p-0"
              title="打开文件助手"
            >
              <img src="/win7/qq/bottom_file.png" alt="文件助手" className="w-[20px] h-[20px] object-contain" draggable={false} />
            </button>
            <button
              type="button"
              onClick={() => notify("查找好友/群", "请输入对方 QQ 号码或昵称进行查找。", WIN7_ICONS.qq)}
              className="w-[25px] h-[24px] rounded-[2px] hover:bg-[#dceefa] flex items-center justify-center border-none bg-transparent p-0"
              title="查找好友/群"
            >
              <img src="/win7/qq/bottom_find.png" alt="查找" className="w-[20px] h-[20px] object-contain" draggable={false} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => notify("腾讯应用宝", "应用宝 PC 连接模块 (QQ 2016)。", WIN7_ICONS.qq)}
            className="px-1.5 h-[22px] rounded-[2px] hover:bg-[#dceefa] text-[11px] text-[#45637d] border-none bg-transparent"
            title="打开应用宝"
          >
            应用宝
          </button>
        </div>
      </div>
    </div>
  );
}
