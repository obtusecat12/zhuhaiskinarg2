import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Minus,
  Search,
  Plus,
  ChevronRight,
  ChevronDown,
  Smartphone,
  Laptop,
  UserPlus,
  Calendar,
  Gamepad2,
  LayoutGrid,
  Music,
  CloudSun,
  User,
} from "lucide-react";
import { Contact, USER_INFO } from "./types";

// Inline hidden scrollbar styles to support transparent wheel scroll
const HIDE_SCROLLBAR_STYLE = `
  .hide-scrollbar::-webkit-scrollbar {
    display: none !important;
  }
  .hide-scrollbar {
    scrollbar-width: none !important;
    -ms-overflow-style: none !important;
  }
`;

interface QQMainProps {
  contacts: Contact[];
  onContactClick: (contactId: string) => void;
  onClose: () => void;
  onMinimize: () => void;
  onStatusChange?: (status: string) => void;
  isOpen: boolean;
  onOpenProfile: (contact: any) => void;
  onOpenSettings: () => void; // Wire the gear / ☰ button to open Settings!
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
  // Set tab defaults to 'chats' (消息) to perfectly display Chats Layout matching Image 3
  const [activeTab, setActiveTab] = useState<"chats" | "contacts" | "qzone">(
    "chats",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [userStatus, setUserStatus] = useState<
    "online" | "qme" | "busy" | "away" | "invisible"
  >("online");
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [isSignatureEditing, setIsSignatureEditing] = useState(false);
  const [signatureText, setSignatureText] = useState(USER_INFO.signature);

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {
      devices: true,
      bestFriends: true,
      friends: false,
      family: false,
      blacklist: false,
    },
  );

  const [position, setPosition] = useState({
    x: window.innerWidth - 302,
    y: Math.max(20, window.innerHeight / 2 - 350),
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
    online: { label: "在线", color: "bg-emerald-500" },
    qme: { label: "Q我吧", color: "bg-indigo-500" },
    busy: { label: "忙碌", color: "bg-rose-500" },
    away: { label: "离开", color: "bg-amber-500" },
    invisible: { label: "隐身", color: "bg-zinc-400" },
  };

  // Re-order and restructure chat list data to match the high-fidelity elements of Image 3:
  const getOrderedChats = () => {
    const orderedIds = [
      "xiaoli",
      "xiaozhang",
      "xiaojie",
      "mami",
      "prof_liu",
    ];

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

    // Append any extra contacts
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

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="absolute bg-white flex flex-col overflow-hidden select-none"
      id="qq-main-panel"
      style={{
        width: "282px",
        height: "670px",
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 9000,
        fontFamily: '"Microsoft YaHei", "Segoe UI", sans-serif',
        borderRadius: "3px",
        boxShadow: "0 12px 35px rgba(0,0,0,0.25), 0 0 1px rgba(0,0,0,0.3)",
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: HIDE_SCROLLBAR_STYLE }} />

      {/* 1. High-Fidelity Header Banner Area mimicking the sunset-beach photo in Image 3 (132px) */}
      <div
        className="w-full relative flex-shrink-0 flex flex-col justify-between pt-1 cursor-move"
        style={{
          height: "135px",
          backgroundImage:
            'url("https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&q=80")',
          backgroundSize: "cover",
          backgroundPosition: "center 45%",
        }}
      >
        {/* Soft dark tinted overlay gradient to make text elements legibly white */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/5 to-black/25 pointer-events-none"></div>

        {/* Top title and Windows size control buttons */}
        <div className="flex items-center justify-between px-2 h-7 z-10 qq-no-drag">
          {/* Top light silhouette app label */}
          <div className="flex items-center gap-1.5 opacity-90 pl-1">
            <img src="https://i.imgur.com/xbM7MX9.png" className="w-[16px] h-[16px] object-contain drop-shadow-sm" draggable="false" />
            <span className="text-white text-[11px] drop-shadow-sm">QQ</span>
          </div>

          <div className="absolute top-0 right-0 flex items-start opacity-90 transition-opacity qq-no-drag z-10">
            <div
              onClick={(e) => {
                e.stopPropagation();
                onMinimize();
              }}
              className="w-[30px] h-[28px] flex items-center justify-center text-white hover:bg-white/20 transition-colors cursor-pointer"
              title="最小化"
            >
              <Minus size={15} />
            </div>
            <div
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              className="w-[36px] h-[28px] flex items-center justify-center text-white hover:bg-[#F06A6A] transition-colors cursor-pointer"
              title="关闭"
            >
              <X size={16} />
            </div>
          </div>
        </div>

        {/* Weather Indicator widget, positioned top-right (As seen in Image 3) */}
        <div
          className="absolute right-3 top-9 flex flex-col items-end text-white text-[10px] bg-black/10 hover:bg-black/20 rounded px-1.5 py-0.5 transition-colors cursor-pointer qq-no-drag"
          title="天气：阜阳 晴间多云"
        >
          <div className="flex items-center gap-1">
            {/* Simple weather icon */}
            <img src="https://openweathermap.org/img/wn/01d.png" className="w-[18px] h-[18px]" style={{ filter: "brightness(0) invert(1)" }} draggable="false" />
            <span>28°C</span>
          </div>
        </div>

        {/* User Card Details */}
        <div className="flex items-center px-4 gap-3 z-10 pb-3.5 qq-no-drag">
          <div className="relative">
            <div
              onClick={() =>
                onOpenProfile({
                  ...USER_INFO,
                  id: "me",
                  signature: signatureText,
                  status: userStatus,
                })
              }
              className="w-[52px] h-[52px] rounded-full border-[2px] border-white/80 shadow-[0_1px_4px_rgba(0,0,0,0.15)] bg-white overflow-hidden cursor-pointer hover:scale-105 transition-all duration-200"
              title="查看我的资料卡"
            >
              <img
                src={USER_INFO.avatar}
                alt="Me"
                className="w-full h-full object-cover"
                draggable={false}
              />
            </div>
            {/* Status dot button */}
            <div
              onClick={() => setShowStatusMenu(!showStatusMenu)}
              className={`absolute bottom-[1px] right-[1px] w-[13px] h-[13px] rounded-full border-[1.5px] border-white cursor-pointer ${StatusLabelMap[userStatus].color} flex items-center justify-center`}
              title="切换在线状态"
            >
              {userStatus === "busy" && (
                <div className="w-[5px] h-[1.3px] bg-white"></div>
              )}
            </div>

            {showStatusMenu && (
              <div className="absolute left-0 mt-1 w-[90px] bg-white border border-[#DDD] shadow-lg py-1 z-[100] text-[#333] text-[11.5px] rounded-[2px]">
                {Object.entries(StatusLabelMap).map(([key, item]) => (
                  <div
                    key={key}
                    onClick={() => {
                      setUserStatus(key as any);
                      onStatusChange?.(key);
                      setShowStatusMenu(false);
                    }}
                    className="px-2.5 py-1.5 hover:bg-[#EBEBEB] flex items-center gap-2 cursor-pointer"
                  >
                    <div
                      className={`w-[7px] h-[7px] rounded-full ${item.color}`}
                    ></div>
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 text-white select-text">
            {/* Layout name + badges resembling Image 3 */}
            <div className="flex items-center gap-1 drop-shadow-sm align-middle">
              <span className="font-bold text-[14.5px] truncate max-w-[120px]">
                {USER_INFO.name}
              </span>
              <img src="https://i.imgur.com/ueoRDCx.png" className="h-[14px] object-contain ml-1 select-none" alt="vip-level" draggable={false} />
            </div>

            {/* Display / edit signatures */}
            {isSignatureEditing ? (
              <input
                type="text"
                value={signatureText}
                onChange={(e) => setSignatureText(e.target.value)}
                onBlur={() => setIsSignatureEditing(false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setIsSignatureEditing(false);
                }}
                className="w-full bg-white text-[#333] text-[11px] rounded-sm px-1 py-[1.5px] outline-none mt-1 shadow-inner !appearance-none !shadow-none"
                style={{ backgroundImage: "none" }}
                autoFocus
                maxLength={40}
              />
            ) : (
              <div
                onClick={() => setIsSignatureEditing(true)}
                className="text-[11px] text-white/95 hover:bg-white/15 px-1 py-[1.5px] -ml-1 mt-1 rounded-[2px] truncate cursor-pointer transition-colors max-w-full drop-shadow-sm font-sans"
                title={`${signatureText || "输入个性签名"} (点击编辑)`}
              >
                {signatureText || "谱个个性签名"}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Narrower search row */}
      <div className="bg-white px-2 py-1.5 flex items-center gap-1.5 qq-no-drag flex-shrink-0">
        <div className="flex-1 bg-[#F5F5F5] hover:bg-[#F0F0F0] focus-within:bg-white border border-[#EBEBEB] focus-within:border-[#12B7F5] transition-colors rounded-[3px] px-2 h-[26px] flex items-center gap-1.5">
          <Search size={13} className="text-[#AAAAAA]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索"
            className="flex-1 text-[12px] text-[#333] outline-none bg-transparent placeholder:text-[#999999] p-0 m-0 !appearance-none !shadow-none"
            style={{ backgroundImage: "none" }}
          />
          {searchQuery && (
            <div
              onClick={() => setSearchQuery("")}
              className="text-[#999] hover:text-[#666] font-bold text-sm cursor-pointer px-1"
            >
              ×
            </div>
          )}
        </div>
        <div
          className="w-[26px] h-[26px] flex items-center justify-center bg-[#F5F5F5] hover:bg-[#EBEBEB] rounded-[3px] cursor-pointer transition-colors text-[#666]"
          title="添加好友/群"
        >
          <Plus size={15} />
        </div>
      </div>

      {/* 3. Horizontal Navigation Tabs matching titles of Image 3 exactly */}
      <div className="flex h-[36px] bg-white qq-no-drag relative flex-shrink-0 text-[13px] font-sans">
        <div className="absolute bottom-0 left-0 w-full h-[1px] bg-[#EBEBEB]"></div>

        {/* Tab 1: 消息 */}
        <div
          onClick={() => setActiveTab("chats")}
          className={`flex-1 flex items-center justify-center cursor-pointer transition-all relative ${activeTab === "chats" ? "text-[#12B7F5] font-bold" : "text-[#555] hover:text-black"}`}
        >
          <span>消息</span>
          {activeTab === "chats" && (
            <div className="absolute bottom-0 left-[25%] w-[50%] h-[2px] bg-[#12B7F5] z-10 transition-all"></div>
          )}
        </div>

        {/* Tab 2: 联系人 */}
        <div
          onClick={() => setActiveTab("contacts")}
          className={`flex-1 flex items-center justify-center cursor-pointer transition-all relative ${activeTab === "contacts" ? "text-[#12B7F5] font-bold" : "text-[#555] hover:text-black"}`}
        >
          <span>联系人</span>
          {activeTab === "contacts" && (
            <div className="absolute bottom-0 left-[25%] w-[50%] h-[2px] bg-[#12B7F5] z-10 transition-all"></div>
          )}
        </div>

        {/* Tab 3: 空间 ˅ */}
        <div
          onClick={() => setActiveTab("qzone")}
          className={`flex-1 flex items-center justify-center cursor-pointer transition-all relative ${activeTab === "qzone" ? "text-[#12B7F5] font-bold" : "text-[#555] hover:text-black"}`}
        >
          <span className="flex items-center gap-0.5">
            空间{" "}
            <span className="scale-[0.8] text-[9px] text-[#A0A0A0]">▼</span>
          </span>
          {activeTab === "qzone" && (
            <div className="absolute bottom-0 left-[25%] w-[50%] h-[2px] bg-[#12B7F5] z-10 transition-all"></div>
          )}
        </div>

        {/* Tab 4: 频道 */}
        <div
          onClick={() => alert("频道微服务当前加载离线中")}
          className="flex-1 flex items-center justify-center cursor-pointer text-[#555] hover:text-black"
        >
          <span>频道</span>
        </div>
      </div>

      {/* 4. Lists view (No Scrollbar but wheel scrollable) */}
      <div className="flex-1 overflow-y-auto bg-white qq-no-drag hide-scrollbar [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
        {activeTab === "chats" && (
          <div className="flex flex-col">
            {currentChatsDisplayList.map((c, index) => (
              <div
                key={`chat-order-${c.id}-${index}`}
                onClick={() => onContactClick(c.id)}
                className="flex items-center px-[11px] py-[8.5px] hover:bg-[#F5F8FA] active:bg-[#EAF1F5] border-b border-[#F7F9FA] cursor-pointer transition-colors relative"
              >
                {/* Profile Image with subtle Win7 active shadow */}
                <div className="relative flex-shrink-0">
                  <img
                    src={c.avatar}
                    alt=""
                    className="w-[38px] h-[38px] rounded-full object-cover shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
                  />

                  {/* Unread message count badge, correctly positioned as in Image 3 */}
                  {c.chatBadge > 0 ? (
                    <div className="bg-[#FF3B30] text-white text-[10px] font-bold rounded-full min-w-[15px] h-[15px] px-[3.5px] absolute left-[26px] top-[-3px] flex items-center justify-center ring-[1.5px] ring-white">
                      {c.chatBadge}
                    </div>
                  ) : null}
                </div>

                <div className="ml-[11px] flex-1 min-w-0 pr-1 select-none">
                  {/* Row 1: Display Name vs. Message Date */}
                  <div className="flex justify-between items-baseline mb-[1.5px]">
                    <span className="font-semibold text-[13px] text-[#000] truncate">
                      {c.name}
                    </span>
                    <span className="text-[10px] text-[#999] tracking-wide font-mono scale-[0.95] origin-right">
                      {c.chatTime}
                    </span>
                  </div>
                  {/* Row 2: Message preview text */}
                  <div className="text-[11.5px] text-[#7F8C8D] truncate leading-relaxed">
                    {c.chatText}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* --- Contacts tab panels --- */}
        {activeTab === "contacts" && (
          <div className="flex flex-col text-[12.5px] text-[#000]">
            {searchQuery ? (
              <div className="flex flex-col">
                {filteredContacts.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => onContactClick(c.id)}
                    className="flex items-center px-4 py-2 hover:bg-[#F2F2F2] cursor-pointer"
                  >
                    <img
                      src={c.avatar}
                      alt=""
                      className="w-[32px] h-[32px] rounded-full"
                    />
                    <div className="ml-3 flex flex-col min-w-0">
                      <span className="font-medium text-[13px]">{c.name}</span>
                      <span className="text-[10.5px] text-[#999] truncate">
                        {c.signature}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                {/* Accordion List 1: 我的设备 */}
                <div className="flex flex-col">
                  <div
                    onClick={() => toggleGroup("devices")}
                    className="flex items-center px-2 py-[7px] hover:bg-[#F2F2F2] cursor-pointer"
                  >
                    <div className="w-4 h-4 flex items-center justify-center text-[#999] mr-0.5">
                      {expandedGroups.devices ? (
                        <ChevronDown size={13} />
                      ) : (
                        <ChevronRight size={13} />
                      )}
                    </div>
                    <span className="flex-1 font-semibold text-[12px] text-gray-700">
                      我的设备
                    </span>
                    <span className="text-[10.5px] text-[#A0A0A0] pr-1 font-mono">
                      1/2
                    </span>
                  </div>
                  {expandedGroups.devices && (
                    <div className="flex flex-col py-0.5 bg-gray-50/20">
                      <div className="flex items-center px-4 py-1.5 hover:bg-[#F2F2F2] cursor-pointer pl-6">
                        <Smartphone size={16} className="text-[#12B7F5] mr-3" />
                        <span className="text-[12.5px]">我的Android手机</span>
                      </div>
                      <div className="flex items-center px-4 py-1.5 hover:bg-[#F2F2F2] cursor-pointer pl-6 opacity-50">
                        <Laptop size={16} className="text-[#999] mr-3" />
                        <span className="text-[12.5px]">我的办公台式机</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Accordion List 2: 我的好友 */}
                <div className="flex flex-col">
                  <div
                    onClick={() => toggleGroup("bestFriends")}
                    className="flex items-center px-2 py-[7px] hover:bg-[#F2F2F2] cursor-pointer"
                  >
                    <div className="w-4 h-4 flex items-center justify-center text-[#999] mr-0.5">
                      {expandedGroups.bestFriends ? (
                        <ChevronDown size={13} />
                      ) : (
                        <ChevronRight size={13} />
                      )}
                    </div>
                    <span className="flex-1 font-semibold text-[12px] text-gray-700">
                      我的好友
                    </span>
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
                          className="flex items-center px-[13px] py-[6px] hover:bg-[#F5F8FA] border-b border-[#F7F9FA] cursor-pointer"
                        >
                          <div className="relative flex-shrink-0">
                            <img
                              src={contact.avatar}
                              alt=""
                              className={`w-[32px] h-[32px] rounded-full object-cover transition-all ${contact.status === "offline" ? "grayscale opacity-70" : ""}`}
                            />
                            {contact.status !== "offline" && (
                              <div
                                className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white ${StatusLabelMap[contact.status as keyof typeof StatusLabelMap]?.color}`}
                              ></div>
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
                                <span className="text-[9px] text-[#A0A0A0]">
                                  (离线)
                                </span>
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

                {/* Accordion List 3: 朋友 */}
                <div className="flex items-center px-2 py-[7px] hover:bg-[#F2F2F2] cursor-pointer">
                  <div className="w-4 h-4 flex items-center justify-center text-[#999] mr-0.5">
                    <ChevronRight size={13} />
                  </div>
                  <span className="flex-1 font-semibold text-[12px] text-gray-700">
                    讨论组朋友
                  </span>
                  <span className="text-[10.5px] text-[#A0A0A0] pr-1 font-mono">
                    0/0
                  </span>
                </div>

                {/* Accordion List 4: 黑名单 */}
                <div className="flex items-center px-2 py-[7px] hover:bg-[#F2F2F2] cursor-pointer">
                  <div className="w-4 h-4 flex items-center justify-center text-[#999] mr-0.5">
                    <ChevronRight size={13} />
                  </div>
                  <span className="flex-1 font-semibold text-[12px] text-gray-700">
                    黑名单
                  </span>
                  <span className="text-[10.5px] text-[#A0A0A0] pr-1 font-mono">
                    1/1
                  </span>
                </div>
              </>
            )}
          </div>
        )}

        {/* --- Qzone Panel tab --- */}
        {activeTab === "qzone" && (
          <div className="flex flex-col bg-[#F5F7FA] min-h-full p-2 gap-2 text-[#333]">
            {/* Post 1: 阿杰 LOL Ranting & Toxic game complain */}
            <div className="bg-white rounded-[4px] p-2.5 shadow-sm border border-[#E5E5E5] flex flex-col">
              <div className="flex items-center gap-2 mb-2">
                <img
                  src={contacts[3]?.avatar || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop"}
                  className="w-[28px] h-[28px] rounded-full"
                  alt="avatar"
                />
                <div className="flex flex-col">
                  <span className="text-[12.5px] font-bold text-[#12B7F5]">
                    {contacts[3]?.name || "阿杰 (一区钻五)"}
                  </span>
                  <span className="text-[9.5px] text-[#999]">
                    3天前 来自 iPhone 6s
                  </span>
                </div>
              </div>
              <div className="text-[11.5px] leading-normal mb-2 selection:bg-[#12B7F5] selection:text-white cursor-text">
                垃圾匹配系统，今晚单排连遇4个神仙亲妈爆炸，下路0/8的孤儿ADC一直打问号甩锅，打野盲僧一级抢老子两个红buff，还特么带个惩戒不抢龙。玩个男枪抓爆三路硬是给智障队友送没了，脑残吧！明天再喊我上号谁是狗！[怒火][再见] (下附今晚窒息操作视频)
              </div>
              <div className="w-full h-[100px] bg-black rounded cursor-pointer relative overflow-hidden group">
                <img
                  src="https://images.unsplash.com/photo-1542751371-adc38448a05e?w=300"
                  className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity"
                  alt="video thumb"
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-8 h-8 bg-black/60 rounded-full flex items-center justify-center">
                    <div className="w-0 h-0 border-t-[5px] border-t-transparent border-l-[8px] border-l-white border-b-[5px] border-b-transparent ml-0.5"></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Post 2: 刘雅婷 Classic quote sharing + college lost & found + complain */}
            <div className="bg-white rounded-[4px] p-2.5 shadow-sm border border-[#E5E5E5] flex flex-col">
              <div className="flex items-center gap-2 mb-2">
                <img
                  src={contacts[1]?.avatar || "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop"}
                  className="w-[28px] h-[28px] rounded-full"
                  alt="avatar"
                />
                <div className="flex flex-col">
                  <span className="text-[12.5px] font-bold text-[#12B7F5]">
                    {contacts[1]?.name || "刘雅婷"}
                  </span>
                  <span className="text-[9.5px] text-[#999]">
                    5天前 来自 动态墙
                  </span>
                </div>
              </div>
              <div className="text-[11.5px] leading-normal selection:bg-[#12B7F5] selection:text-white cursor-text">
                “有些人，一旦错过就是一辈子。我们的青春，就像一张单程车票，回不去，也带不走……”🍂 (感觉写得太好了，转一个~) <br /><br />
                顺便求助一下大家！今天下午在广学楼3F中大教室自习，有人捡到一个浅粉色泰迪熊保温杯吗？那是我好闺蜜送我的生日礼物，对我真的很重要！😭 谁顺手拿走了求求你还给我，请喝水果捞！顺杯子的人考试必挂科，气死我了！
              </div>
            </div>

            {/* Post 3: 浩子 Overwatch Launch craze in 2016 */}
            <div className="bg-white rounded-[4px] p-2.5 shadow-sm border border-[#E5E5E5] flex flex-col">
              <div className="flex items-center gap-2 mb-2">
                <img
                  src={contacts[0]?.avatar || "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=120&auto=format&fit=crop"}
                  className="w-[28px] h-[28px] rounded-full"
                  alt="avatar"
                />
                <div className="flex flex-col">
                  <span className="text-[12.5px] font-bold text-[#12B7F5]">
                    {contacts[0]?.name || "浩子 (宿舍二床)"}
                  </span>
                  <span className="text-[9.5px] text-[#999]">
                    7天前 来自 守望先锋客户端
                  </span>
                </div>
              </div>
              <div className="text-[11.5px] leading-normal selection:bg-[#12B7F5] selection:text-white cursor-text">
                守望先锋这游戏绝对有毒！！！今天上完高数整下午都在宿舍打源氏，满脑子都是“有基佬开我裤链”拔刀斩。感觉整个人都要吸了！晚饭都没胃口。今晚有去校门口西街红客网吧包夜开五人车的老哥吗？急缺个奶妈天使，上车的速Q我，一等四！🎮✨
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 5. Custom High-Fidelity Bottom Toolbar mimicking Image 3 (40px) */}
      <div className="h-[40px] bg-[#FAFAFA] border-t border-[#E8ECEF] flex items-center justify-between px-2.5 text-[#555] qq-no-drag">
        {/* Aligning horizontal flat tray buttons */}
        <div className="flex items-center gap-1.5 h-full">
          {/* Menu button ☰ in a light box highlighted in Image 3 red rectangle */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              onOpenSettings();
            }}
            className="w-[25px] h-[25px] border border-[#D5DCE1] bg-[#FCFDFE] hover:bg-[#ECF5FC] text-[#555] hover:text-[#12B7F5] flex items-center justify-center rounded-[2px] cursor-pointer transition-colors hover:shadow-xs font-semibold"
            title="系统设置 (点击菜单打开)"
            id="qq-main-menu-trigger"
          >
            ☰
          </div>

          {/* Icon 2: Add icon (user with a small plus badge, 👤+) */}
          <div
            className="w-[24px] h-[24px] flex items-center justify-center cursor-pointer rounded hover:bg-gray-100 transition-colors"
            title="添加好友/群"
          >
            <img src="https://img.icons8.com/ios-glyphs/30/737373/add-user-male.png" className="w-[15px] h-[15px] opacity-70" alt="add" draggable="false" />
          </div>

          {/* Icon 3: Calendar / Booklet list icon */}
          <div
            className="w-[24px] h-[24px] flex items-center justify-center cursor-pointer rounded hover:bg-gray-100 transition-colors"
            title="日程日历"
          >
            <img src="https://img.icons8.com/ios-glyphs/30/737373/calendar.png" className="w-[15px] h-[15px] opacity-70" alt="calendar" draggable="false" />
          </div>

          {/* Icon 4: Game slot wheel controller */}
          <div
            className="w-[24px] h-[24px] flex items-center justify-center cursor-pointer rounded hover:bg-gray-100 transition-colors"
            title="游戏大厅"
          >
            <img src="https://img.icons8.com/ios-glyphs/30/737373/controller.png" className="w-[15px] h-[15px] opacity-70" alt="game at" draggable="false" />
          </div>

          {/* Icon 5: Penguin mobile index icon */}
          <div
            className="w-[24px] h-[24px] flex items-center justify-center cursor-pointer rounded hover:bg-gray-100 transition-colors"
            title="QQ应用中心"
          >
            <img src="https://img.icons8.com/ios-glyphs/30/737373/iphone.png" className="w-[15px] h-[15px] opacity-70" alt="phone apps" draggable="false" />
          </div>
        </div>

        {/* Small version index label */}
        <div className="text-[10px] text-[#A0A0A0] px-[2px] font-mono hover:text-[#555] cursor-default transition-colors">
          QQ 2016
        </div>
      </div>
    </div>
  );
}
