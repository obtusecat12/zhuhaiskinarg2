import React, { useState, useRef, useEffect } from "react";
import {
  Search,
  Phone,
  Video,
  Monitor,
} from "lucide-react";
import { Contact, USER_INFO } from "./types";
import { useOS } from "../../win7/OSContext";
import { WIN7_ICONS } from "../../win7/assets";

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
  const { vfs,openVfsNode,openApp, openContextMenu, notify } = useOS();
  const [ctrlSend,setCtrlSend]=useState(false);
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
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && ctrlSend===e.ctrlKey) {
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
    url: Array.from("😀😅😂🤣😘😍😎😋😭😳😴😈😜😇😱😡")[i],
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
        zIndex: 6300,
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

      {/* Header Area (Authentic 2016 PC QQ Blue Gradient + Real Sprites) */}
      <div
        className="w-full h-[52px] relative flex items-center justify-between px-3 text-white flex-shrink-0 cursor-move"
        style={{ background: "linear-gradient(135deg, #1b9bf0 0%, #2ab2f8 55%, #45c7fa 100%)" }}
      >
        <div className="flex items-center gap-2.5 z-10 pl-0.5 qq-no-drag">
          <img
            src={activeContact.avatar}
            alt=""
            className="w-[34px] h-[34px] rounded-full border-[1.5px] border-white/75 object-cover pointer-events-none shadow-sm"
          />
          <div className="flex flex-col">
            <span className="font-bold text-[14px] leading-tight drop-shadow-[0_1px_1px_rgba(0,0,0,0.22)]">
              {activeContact.name}
            </span>
            <span className="text-[11px] text-white/85 leading-tight block max-w-[240px] truncate">
              {activeContact.signature || "没有个性签名"}
            </span>
          </div>
        </div>

        <div className="absolute top-0 right-0 flex qq-no-drag z-10 items-start">
          <div
            onClick={(e) => {
              e.stopPropagation();
              onMinimize();
            }}
            className="w-[27px] h-[27px] flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer"
            title="最小化"
          >
            <img src="/win7/qq/btn_mini_normal.png" alt="最小化" className="w-[25px] h-[26px] object-contain" draggable={false} />
          </div>
          <div
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="w-[28px] h-[27px] flex items-center justify-center hover:bg-[#e84c3d] transition-colors cursor-pointer"
            title="关闭"
          >
            <img src="/win7/qq/btn_close_normal.png" alt="关闭" className="w-[25px] h-[26px] object-contain" draggable={false} />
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
          <div className="h-[36px] flex items-center border-t border-[#EBEBEB] bg-white">
            <div className="flex-1 flex items-center justify-center cursor-pointer" title="消息">
              <img src="/win7/qq/tab_msg_selected.png" className="w-[20px] h-[20px] object-contain" alt="消息" draggable={false} />
            </div>
            <div className="flex-1 flex items-center justify-center cursor-pointer hover:bg-[#f2f8fc] h-full transition-colors" title="联系人">
              <img src="/win7/qq/tab_contacts_normal.png" className="w-[20px] h-[20px] object-contain" alt="联系人" draggable={false} />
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
                onClick={() => notify("腾讯 QQ", `正在向 ${activeContact.name} 发起语音通话...`, WIN7_ICONS.qq)}
                className="w-8 h-8 rounded hover:bg-[#F2F2F2] flex items-center justify-center text-[#666] cursor-pointer"
                title="语音通话"
              >
                <Phone size={18} />
              </div>
              <div
                onClick={() => notify("腾讯 QQ", "未检测到可用的视频摄像头设备。", WIN7_ICONS.qq)}
                className="w-8 h-8 rounded hover:bg-[#F2F2F2] flex items-center justify-center text-[#666] cursor-pointer"
                title="视频通话"
              >
                <Video size={18} />
              </div>
              <div
                onClick={() => notify("腾讯 QQ", `已向 ${activeContact.name} 发送远程协助请求。`, WIN7_ICONS.qq)}
                className="w-8 h-8 rounded hover:bg-[#F2F2F2] flex items-center justify-center text-[#666] cursor-pointer"
                title="远程协助"
              >
                <Monitor size={18} />
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 bg-[#F5F5F5] block [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
            <div className="text-center mb-6">
              <span className="text-[11px] text-[#999]">{activeContact.messages[0]?.time}</span>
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
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      openContextMenu(e.clientX, e.clientY, [
                        {
                          label: "复制消息内容",
                          onClick: () => {
                            navigator.clipboard?.writeText(msg.content).catch(() => {});
                            notify("腾讯 QQ", "已复制消息文本。");
                          },
                        },
                        {
                          label: "查看好友资料",
                          onClick: () => onOpenProfile(activeContact),
                        },
                      ]);
                    }}
                    className={`relative px-3 py-2 text-[14px] leading-relaxed break-words shadow-[0_1px_2px_rgba(0,0,0,0.05)] cursor-text select-text ${
                      msg.sender === "me"
                        ? "bg-[#a2e7ff] text-[#111] rounded-[5px] after:absolute after:top-3 after:-right-1 after:w-2 after:h-2 after:rotate-45 after:bg-[#a2e7ff]"
                        : "bg-white text-[#111] rounded-[5px] after:absolute after:top-3 after:-left-1 after:w-2 after:h-2 after:rotate-45 after:bg-white"
                    }`}
                  >
                    {msg.isImage ? <img src={msg.content} alt="聊天图片" className="max-w-52 max-h-40 cursor-zoom-in" onClick={()=>{const photo=vfs.find(n=>!n.deletedAt&&n.mediaUrl===msg.content);if(photo)openVfsNode(photo)}}/> : msg.content}
                  </div>
                </div>
              </div>
            ))}
            <div ref={msgEndRef}></div>
          </div>

          {/* Editor Toolbar — Real Extracted Tencent QQ aio_quickbar Sprites */}
          <div className="h-[34px] border-t border-[#EBEBEB] bg-white flex items-center px-2.5 justify-between flex-shrink-0 z-10 relative text-[#666]">
            <div className="flex items-center gap-1 h-full">
              <div
                className="w-[26px] h-[26px] hover:bg-[#e8f4fc] rounded-[2px] flex items-center justify-center cursor-pointer transition-colors"
                title="字体选择"
                onClick={() => notify("字体设置", "当前字体：微软雅黑 10pt", WIN7_ICONS.qq)}
              >
                <img src="/win7/qq/chat_font.png" className="w-[19px] h-[19px] object-contain" alt="字体" draggable={false} />
              </div>
              <div
                className="w-[26px] h-[26px] hover:bg-[#e8f4fc] rounded-[2px] flex items-center justify-center cursor-pointer transition-colors"
                title="选择表情"
                onClick={() => setShowEmoticonGrid(!showEmoticonGrid)}
              >
                <img src="/win7/qq/chat_face.png" className="w-[19px] h-[19px] object-contain" alt="表情" draggable={false} />
                {showEmoticonGrid && (
                  <div className="absolute left-1 bottom-full mb-1 bg-white border border-[#E5E5E5] shadow-lg p-2 w-[180px] grid grid-cols-4 grid-rows-4 gap-1 z-50 rounded-[3px]">
                    {emoticons.map((emo) => (
                      <div
                        key={emo.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setInputText((prev) => prev + emo.url);
                          setShowEmoticonGrid(false);
                        }}
                        className="hover:bg-[#F2F2F2] flex items-center justify-center h-8 rounded cursor-pointer"
                      >
                        <span className="text-xl">{emo.url}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div
                className="w-[26px] h-[26px] hover:bg-[#e8f4fc] rounded-[2px] flex items-center justify-center cursor-pointer transition-colors"
                title="魔法表情"
                onClick={() => setShowEmoticonGrid(!showEmoticonGrid)}
              >
                <img src="/win7/qq/chat_magic.png" className="w-[18px] h-[18px] object-contain" alt="魔法表情" draggable={false} />
              </div>
              <div
                className="w-[26px] h-[26px] hover:bg-[#e8f4fc] rounded-[2px] flex items-center justify-center cursor-pointer transition-colors"
                title="向好友发送窗口抖动"
                onClick={handleNudge}
              >
                <img src="/win7/qq/chat_nudge.png" className="w-[19px] h-[19px] object-contain" alt="窗口抖动" draggable={false} />
              </div>
              <div
                className="w-[26px] h-[26px] hover:bg-[#e8f4fc] rounded-[2px] flex items-center justify-center cursor-pointer transition-colors"
                title="发送图片 / 文件"
                onClick={() => openApp("explorer", { folderId: "folder_pictures", title: "图片" })}
              >
                <img src="/win7/qq/chat_file.png" className="w-[19px] h-[19px] object-contain" alt="发送文件" draggable={false} />
              </div>
              <div
                className="w-[26px] h-[26px] hover:bg-[#e8f4fc] rounded-[2px] flex items-center justify-center cursor-pointer transition-colors"
                title="屏幕截图 (Ctrl+Alt+A)"
                onClick={() => openApp("snipping")}
              >
                <img src="/win7/qq/chat_cut.png" className="w-[19px] h-[19px] object-contain" alt="截图" draggable={false} />
              </div>
            </div>
            <div
              onClick={() => notify("消息记录", `正在查看与 ${activeContact.name} 的本地消息记录。`, WIN7_ICONS.qq)}
              className="flex items-center gap-1 text-[11.5px] text-[#666] hover:text-[#12B7F5] cursor-pointer px-1.5 py-0.5 rounded hover:bg-[#f2f8fc]"
              title="消息记录"
            >
              <img src="/win7/qq/chat_history.png" className="w-[16px] h-[16px] object-contain" alt="" draggable={false} />
              <span>消息记录</span>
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
              <button onClick={onClose} className="bg-[#12b7f5] hover:bg-[#39c5f9] text-white text-xs rounded-[3px] w-[69px] h-[24px] mr-2">关闭(C)</button>
              <button onClick={handleSend} title="按 Enter 发送" className="bg-[#12b7f5] hover:bg-[#39c5f9] text-white text-xs rounded-l-[3px] w-[69px] h-[24px]">发送(S)</button>
              <button onClick={e=>{openContextMenu(e.clientX,e.clientY,[{label:ctrlSend?"按 Enter 发送":"✓ 按 Enter 发送",onClick:()=>setCtrlSend(false)},{label:ctrlSend?"✓ 按 Ctrl+Enter 发送":"按 Ctrl+Enter 发送",onClick:()=>setCtrlSend(true)}])}} className="bg-[#12b7f5] hover:bg-[#39c5f9] border-l border-white/30 text-white text-xs rounded-r-[3px] w-[19px] h-[24px]">▾</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
