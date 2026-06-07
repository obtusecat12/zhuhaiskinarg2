import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Minus,
  Square,
  Search,
  Phone,
  Video,
  Smile,
  FolderOpen,
  Scissors,
  Info,
  Monitor,
} from "lucide-react";
import { Contact, USER_INFO } from "./types";

interface QQChatProps {
  contacts: Contact[];
  activeContactId: string | null;
  onContactSelect: (contactId: string) => void;
  onSendMessage: (contactId: string, text: string) => void;
  onClose: () => void;
  onMinimize: () => void;
  isOpen: boolean;
  onOpenProfile: (contact: any) => void;
}

export default function QQChat({
  contacts,
  activeContactId,
  onContactSelect,
  onSendMessage,
  onClose,
  onMinimize,
  isOpen,
  onOpenProfile,
}: QQChatProps) {
  const [sessionSearch, setSessionSearch] = useState("");
  const [inputText, setInputText] = useState("");
  const [isNudging, setIsNudging] = useState(false);
  const [showEmoticonGrid, setShowEmoticonGrid] = useState(false);

  const msgEndRef = useRef<HTMLDivElement>(null);

  const [position, setPosition] = useState({
    x: Math.max(80, window.innerWidth / 2 - 300),
    y: Math.max(40, window.innerHeight / 2 - 280),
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

  const activeContact =
    contacts.find((c) => c.id === activeContactId) || contacts[0];

  useEffect(() => {
    if (msgEndRef.current) {
      msgEndRef.current.scrollIntoView({ behavior: "auto" });
    }
  }, [activeContact?.messages, isOpen]);

  if (!isOpen || !activeContact) return null;

  const handleSend = () => {
    if (!inputText.trim()) return;
    onSendMessage(activeContact.id, inputText);
    setInputText("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleNudge = () => {
    if (isNudging) return;
    setIsNudging(true);
    onSendMessage(activeContact.id, "📢 向对方发送了一个窗口抖动！");
    setTimeout(() => setIsNudging(false), 500);
  };

  const filteredSessions = contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(sessionSearch.toLowerCase()) ||
      c.signature.toLowerCase().includes(sessionSearch.toLowerCase()),
  );

  const emoticons = Array.from({ length: 16 }, (_, i) => ({
    url: `https://qzonestyle.gtimg.cn/qzone/em/e${100 + i}.gif`,
    id: `e${100 + i}`,
  }));

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={`absolute flex flex-col overflow-hidden select-none ${isNudging ? "shake-window" : ""}`}
      id="qq-chat-panel"
      style={{
        width: "740px",
        height: "560px",
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 9100,
        fontFamily: '"Microsoft YaHei", "Segoe UI", sans-serif',
        borderRadius: "2px",
        boxShadow: "0 8px 30px rgba(0,0,0,0.2), 0 0 1px rgba(0,0,0,0.4)",
        background: "#fff",
      }}
    >
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
          10%, 30%, 50%, 70%, 90% { transform: translate(-4px, -2px) rotate(-1deg); }
          20%, 40%, 60%, 80% { transform: translate(4px, 2px) rotate(1deg); }
        }
        .shake-window {
          animation: shake 0.4s ease-in-out !important;
        }
      `}</style>

      {/* Header Area (Blue Gradient) */}
      <div
        className="w-full h-[52px] relative flex items-center justify-between px-3 text-white flex-shrink-0 cursor-move"
        style={{ background: "linear-gradient(to right, #0091E3, #12B7F5)" }}
      >
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay pointer-events-none"></div>

        <div className="flex items-center gap-2 z-10 pl-1 qq-no-drag">
          <img
            src={activeContact.avatar}
            alt=""
            className="w-[30px] h-[30px] rounded-full border border-white/50 object-cover pointer-events-none"
          />
          <div className="flex flex-col">
            <span className="font-bold text-[14px] leading-tight drop-shadow-sm">
              {activeContact.name}
            </span>
            <span className="text-[11px] text-white/80 leading-tight block max-w-[200px] truncate">
              {activeContact.signature || "没有个性签名"}
            </span>
          </div>
        </div>

        <div className="absolute top-0 right-0 flex opacity-90 hover:opacity-100 transition-opacity qq-no-drag z-10 items-start">
          <div
            onClick={(e) => {
              e.stopPropagation();
              onMinimize();
            }}
            className="w-[30px] h-[28px] flex items-center justify-center text-white/90 hover:bg-white/20 transition-colors cursor-pointer"
          >
            <Minus size={15} />
          </div>
          <div className="w-[30px] h-[28px] flex items-center justify-center text-white/90 hover:bg-white/20 transition-colors cursor-pointer">
            <Square size={13} strokeWidth={2.5} />
          </div>
          <div
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="w-[36px] h-[28px] flex items-center justify-center text-white/90 hover:bg-[#F06A6A] hover:text-white transition-colors cursor-pointer"
          >
            <X size={15} />
          </div>
        </div>
      </div>

      <div className="flex-1 flex min-h-0 bg-white qq-no-drag">
        {/* Left Sessions Panel */}
        <div className="w-[200px] bg-[#FAFAFA] border-r border-[#EBEBEB] flex flex-col flex-shrink-0 min-h-0">
          <div className="p-[10px] pb-2">
            <div className="w-full bg-[#EBEBEB] focus-within:bg-white border border-transparent focus-within:border-[#12B7F5] rounded-[3px] h-[26px] flex items-center px-2 transition-colors">
              <Search size={12} className="text-[#999999] flex-shrink-0" />
              <input
                type="text"
                value={sessionSearch}
                onChange={(e) => setSessionSearch(e.target.value)}
                placeholder="搜索"
                className="w-full text-[12px] bg-transparent outline-none ml-1.5 p-0 m-0 !appearance-none !shadow-none !border-0 placeholder:text-[#999] text-[#333]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto block [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
            {filteredSessions.map((contact, index) => (
              <div
                key={contact.id + index}
                onClick={() => onContactSelect(contact.id)}
                className={`flex items-center px-3 py-2.5 cursor-pointer transition-colors relative ${
                  activeContactId === contact.id
                    ? "bg-[#EBEBEB]"
                    : "hover:bg-[#F2F2F2]"
                }`}
              >
                <img
                  src={contact.avatar}
                  className={`w-[36px] h-[36px] rounded-full object-cover flex-shrink-0 shadow-sm ${contact.status === "offline" ? "grayscale opacity-70" : ""}`}
                  alt=""
                />
                <div className="ml-2.5 flex-1 min-w-0 pr-1">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="font-medium text-[13px] text-[#000] truncate">
                      {contact.name}
                    </span>
                    <span className="text-[11px] text-[#999]">
                      {contact.lastMsgTime}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] text-[#999] truncate pt-[1px]">
                      {contact.messages[contact.messages.length - 1]?.content ||
                        contact.signature}
                    </p>
                    {contact.unreadCount &&
                    contact.unreadCount > 0 &&
                    activeContactId !== contact.id ? (
                      <span className="bg-[#FF3B30] text-white text-[10px] font-bold rounded-full min-w-[16px] h-[16px] px-1 flex items-center justify-center">
                        {contact.unreadCount}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Tabs for Chat Window */}
          <div className="h-[38px] flex items-center border-t border-[#EBEBEB] bg-white text-[#999]">
            <div className="flex-1 flex items-center justify-center cursor-pointer text-[#12B7F5] transition-colors" title="消息">
              <img src="https://img.icons8.com/ios-filled/50/12b7f5/speech-bubble-with-dots.png" className="w-[18px] h-[18px]" alt="Messages" draggable="false" />
            </div>
            <div className="flex-1 flex items-center justify-center cursor-pointer hover:text-[#333] transition-colors" title="联系人">
              <img src="https://img.icons8.com/ios-filled/50/999999/user.png" className="w-[18px] h-[18px] opacity-70" alt="Contacts" draggable="false" />
            </div>
          </div>
        </div>

        {/* Right Active Chat Panel */}
        <div className="flex-1 flex flex-col min-h-0 bg-white">
          <div className="h-[46px] border-b border-[#EBEBEB] px-4 flex items-center justify-between bg-white flex-shrink-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-[#333] text-[16px]">
                {activeContact.name}
              </span>
              <span
                className={`text-[12px] px-[4px] py-[1px] rounded ${activeContact.status === "offline" ? "text-[#999]" : "text-emerald-500"}`}
              >
                {activeContact.status === "offline" ? "离线" : "手机在线"}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div
                onClick={() => alert("语音通话")}
                className="w-8 h-8 rounded hover:bg-[#F2F2F2] flex items-center justify-center text-[#666] cursor-pointer"
                title="语音通话"
              >
                <Phone size={18} />
              </div>
              <div
                onClick={() => alert("视频通话")}
                className="w-8 h-8 rounded hover:bg-[#F2F2F2] flex items-center justify-center text-[#666] cursor-pointer"
                title="视频通话"
              >
                <Video size={18} />
              </div>
              <div
                onClick={() => alert("远程协助")}
                className="w-8 h-8 rounded hover:bg-[#F2F2F2] flex items-center justify-center text-[#666] cursor-pointer"
                title="远程协助"
              >
                <Monitor size={18} />
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 bg-[#F5F5F5] block [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
            <div className="text-center mb-6">
              <span className="text-[11px] text-[#999]">今天 12:00</span>
            </div>
            {activeContact.messages.map((msg, idx) => (
              <div
                key={msg.id || idx}
                className={`flex ${msg.sender === "me" ? "flex-row-reverse" : "flex-row"} mb-4 items-start`}
              >
                <img
                  onClick={() =>
                    msg.sender === "them"
                      ? onOpenProfile(activeContact)
                      : undefined
                  }
                  src={
                    msg.sender === "me"
                      ? USER_INFO.avatar
                      : activeContact.avatar
                  }
                  className={`w-[36px] h-[36px] rounded-full object-cover flex-shrink-0 shadow-sm ${msg.sender === "them" ? "cursor-pointer" : ""}`}
                  alt="avatar"
                />
                <div className={`max-w-[360px] mx-[14px]`}>
                  {msg.sender === "them" && (
                    <div className="text-[11px] text-[#999] mb-1 leading-none">
                      {activeContact.name} {msg.time}
                    </div>
                  )}
                  <div
                    className={`p-2.5 text-[14px] leading-relaxed break-words shadow-[0_1px_2px_rgba(0,0,0,0.05)] cursor-text select-text ${
                      msg.sender === "me"
                        ? "bg-[#12B7F5] text-white rounded-lg rounded-tr-sm"
                        : "bg-white text-[#333] border border-[#E5E5E5] rounded-lg rounded-tl-sm"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              </div>
            ))}
            <div ref={msgEndRef}></div>
          </div>

          {/* Editor Toolbar */}
          <div className="h-[36px] border-t border-[#EBEBEB] bg-white flex items-center px-3 justify-between flex-shrink-0 shadow-sm z-10 relative text-[#666]">
            <div className="flex items-center gap-1.5 h-full pt-[2px]">
              <div
                className="w-[30px] h-[30px] hover:bg-[#F2F2F2] rounded flex items-center justify-center cursor-pointer transition-colors"
                onClick={() => setShowEmoticonGrid(!showEmoticonGrid)}
              >
                <img src="https://img.icons8.com/ios-glyphs/30/737373/happy.png" className="w-[18px] h-[18px] opacity-70" alt="QQ Emoji" draggable="false" />
                {showEmoticonGrid && (
                  <div className="absolute left-1 bottom-full mb-1 bg-white border border-[#E5E5E5] shadow-lg p-2 w-[180px] grid grid-cols-4 grid-rows-4 gap-1 z-50 rounded-[3px]">
                    {emoticons.map((emo) => (
                      <div
                        key={emo.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setInputText((prev) => prev + `[${emo.id}]`);
                          setShowEmoticonGrid(false);
                        }}
                        className="hover:bg-[#F2F2F2] flex items-center justify-center h-8 rounded cursor-pointer"
                      >
                        <img
                          src={emo.url}
                          className="w-[24px] h-[24px]"
                          draggable="false"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div
                className="w-[30px] h-[30px] hover:bg-[#F2F2F2] rounded flex items-center justify-center cursor-pointer transition-colors"
                title="发送图片"
              >
                <FolderOpen size={17} />
              </div>
              <div
                className="w-[30px] h-[30px] hover:bg-[#F2F2F2] rounded flex items-center justify-center cursor-pointer transition-colors"
                title="屏幕截图"
                onClick={() => alert("截图截取中...")}
              >
                <Scissors size={17} />
              </div>
              <div
                className="w-[80px] h-[30px] hover:bg-[#F2F2F2] rounded flex items-center justify-center cursor-pointer transition-colors font-bold text-[12px] text-[#F39C12] gap-1"
                onClick={handleNudge}
              >
                <img src="https://img.icons8.com/ios-glyphs/30/f39c12/flex-biceps.png" className="w-[16px] h-[16px]" alt="Nudge" draggable="false" />
                <span>窗口抖动</span>
              </div>
            </div>
            <div
              className="text-[12px] text-[#CCC] cursor-default font-semibold"
              title="消息记录"
            >
              消息记录
            </div>
          </div>

          <div className="h-[120px] flex flex-col bg-white">
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 w-full px-4 pt-1 pb-2 font-sans text-[14px] text-[#333] outline-none placeholder:text-[#CCC] resize-none !appearance-none !border-0 !shadow-none bg-transparent"
            />
            <div className="h-[30px] flex items-center justify-end px-4 pb-3">
              <span className="text-[12px] text-[#CCC]">按 Enter 发送</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
