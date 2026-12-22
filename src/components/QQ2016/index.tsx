import React, { useState, useEffect, useRef } from "react";
import QQLogin from "./QQLogin";
import QQMain from "./QQMain";
import QQChat from "./QQChat";
import QQSettings from "./QQSettings";
import { win7Sound } from "../../win7/sounds";
import { reply, chatKey, restore } from "./conversations";
import { useOS } from "../../win7/OSContext";
import { Contact, Message, USER_INFO, INITIAL_CONTACTS } from "./types";
import {
  X,
  User,
  Heart,
  Image as ImageIcon,
  MapPin,
  Calendar,
  Compass,
  Star,
  Settings,
  Minus,
} from "lucide-react";

interface QQ2016Props {
  onMinimizeTrayIcon?: () => void;
  onLoggedStateChange?: (loggedIn: boolean) => void;
  onChatStateChange?: (isOpen: boolean) => void;
}

// Global variable tracking QQ login
declare global {
  interface Window {
    QQ_LOGGED_IN?: boolean;
  }
}

export default function QQ2016Controller({
  onMinimizeTrayIcon,
  onLoggedStateChange,
  onChatStateChange,
}: QQ2016Props) {
  const [contacts, setContacts] = useState<Contact[]>(restore);

  // Window open/close states
  const [showLogin, setShowLogin] = useState(false);
  const [showMain, setShowMain] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Focus states
  const [activeContactId, setActiveContactId] = useState<string | null>(null);
  const [activeProfileContact, setActiveProfileContact] = useState<any | null>(
    null,
  );

  // Initialize and check global login tracker
  useEffect(() => {
    // If logged in from a previous mount, we restore main panel directly
    if (window.QQ_LOGGED_IN) {
      setShowMain(true);
      onLoggedStateChange?.(true);
    }
  }, []);

  const {focusQQ,activeWindowId,settings,notify}=useOS();
  useEffect(() => {
    (window as any).openQQApplet = () => {
      focusQQ();
      if (window.QQ_LOGGED_IN) {
        // Logged in before: directly open Main Panel
        setShowMain(true);
        setShowLogin(false);
      } else {
        // First-time open: show Login pane
        setShowLogin(true);
        setShowMain(false);
        setTimeout(() => {
          const submitBtn = document.getElementById("qq-login-submit-btn");
          if (submitBtn) {
            submitBtn.click();
          }
        }, 500);
      }
    };

    (window as any).toggleQQMainPanel = () => {
      focusQQ();
      if (window.QQ_LOGGED_IN) {
        setShowMain((prev) => !prev);
      }
    };

    return () => {
      delete (window as any).openQQApplet;
      delete (window as any).toggleQQMainPanel;
    };
  }, [focusQQ]);

  const handleLoginSuccess = () => {
    window.QQ_LOGGED_IN = true;
    setShowLogin(false);
    setShowMain(true);
    onLoggedStateChange?.(true);

    win7Sound.play("notify");
  };
  const [typing, setTyping] = useState<Record<string, boolean>>({});
  const [minimized, minimize] = useState(false);
  const [historyOpen, history] = useState(false);
  const viewing = useRef<string | null>(null);
  viewing.current = showChat ? activeContactId : null;
  const timers = useRef<Record<string, number>>({});
  const online = useRef(true);
  online.current = settings.wifiConnected;
  useEffect(
    () => () => Object.values(timers.current).forEach(clearTimeout),
    [],
  );
  useEffect(() => {
    try {
      localStorage.setItem(
        chatKey,
        JSON.stringify(
          Object.fromEntries(
            contacts.map((c) => [
              c.id,
              {
                log: c.messages.filter((m) => m.sent).slice(-180),
                unread: c.unreadCount,
                updated: c.updated,
              },
            ]),
          ),
        ),
      );
    } catch {
      notify("QQ", "本地空间不足，聊天记录未能保存。");
    }
  }, [contacts]);
  useEffect(() => {
    const toggle = () => {
      focusQQ();
      if (activeWindowId && (showChat||showMain)) return;
      if (showChat) {
        hide(true);
      } else if (minimized && activeContactId)
        handleContactOpenChat(activeContactId);
      else setShowMain((v) => !v);
    };
    window.addEventListener("qq:task", toggle);
    return () => window.removeEventListener("qq:task", toggle);
  }, [showChat, minimized, activeContactId, activeWindowId, showMain, focusQQ]);
  function hide(toTray: boolean) {
    minimize(toTray);
    setShowChat(false);
    onChatStateChange?.(false);
  }
  function append(
    id: string,
    sender: Message["sender"],
    content: string,
    data: Partial<Message>,
  ) {
    const now = Date.now(),
      time = new Date(now).toTimeString().slice(0, 8);
    const m: Message = {
      ...data,
      id: id + now,
      sent: true,
      sender,
      content,
      time,
    };
    const unread = sender === "them" && viewing.current !== id;
    setContacts((prev) =>
      prev
        .map((c) =>
          c.id !== id
            ? c
            : {
                ...c,
                updated: now,
                lastMsgTime: time.slice(0, 5),
                unreadCount: unread ? (c.unreadCount || 0) + 1 : 0,
                messages: [...c.messages, m],
              },
        )
        .sort((a, b) => (b.updated || 0) - (a.updated || 0)),
    );
  }
  function handleSendMessage(
    id: string,
    text: string,
    kind: Partial<Message> = {},
  ) {
    if (!online.current) {
      notify("QQ", "网络已断开，请重新连接后发送。");
      return false;
    }
    const c = contacts.find((c) => c.id === id);
    if (!c) return false;
    append(id, "me", text, kind);
    const response = reply(c, text, kind);
    if (!response?.content) return true;
    clearTimeout(timers.current[id]);
    setTyping((old) => ({ ...old, [id]: true }));
    timers.current[id] = window.setTimeout(
      () => {
        setTyping((old) => ({ ...old, [id]: false }));
        if (!online.current) return;
        append(id, "them", response.content!, response);
        if (viewing.current !== id) win7Sound.play("notify");
      },
      (c.status === "away" ? 4200 : c.status === "busy" ? 2900 : 1250) +
        Math.min(text.length * 65, 1000),
    );
    return true;
  }
  const handleContactOpenChat = (contactId: string, showHistory = false) => {
    minimize(false);
    history(showHistory);
    setActiveContactId(contactId);
    setContacts((prev) =>
      prev.map((c) => {
        if (c.id === contactId) {
          return { ...c, unreadCount: 0 };
        }
        return c;
      }),
    );
    setShowChat(true);
    onChatStateChange?.(true);
  };

  const handleProfileSendMessage = (contact: any) => {
    setActiveProfileContact(null);
    if (contact.id === "me") {
      alert("不能与自己发起会话哦～");
      return;
    }
    handleContactOpenChat(contact.id);
  };

  return (
    <div onPointerDownCapture={focusQQ} style={{position:"absolute",inset:"0 0 40px",zIndex:activeWindowId?140:6600}} className="qq-layer">
      {/* 1. Login Panel (Independent) */}
      {showLogin && (
        <QQLogin
          onLoginSuccess={handleLoginSuccess}
          onClose={() => setShowLogin(false)}
        />
      )}

      {/* 2. Main Dashboard (Independent) */}
      {showMain && (
        <QQMain
          contacts={contacts}
          onContactClick={handleContactOpenChat}
          onClose={() => setShowMain(false)}
          onMinimize={() => {
            setShowMain(false);
            onMinimizeTrayIcon?.();
          }}
          isOpen={showMain}
          onOpenProfile={(c) => setActiveProfileContact(c)}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {/* 2.5 System Settings Panel popup */}
      {showSettings && <QQSettings onClose={() => setShowSettings(false)} />}

      {/* 3. Splitted Chat Window (Independent) */}
      {showChat && (
        <QQChat
          contacts={contacts}
          activeContactId={activeContactId}
          onContactSelect={(id) => {
            setActiveContactId(id);
            setContacts((prev) =>
              prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c)),
            );
          }}
          onSendMessage={handleSendMessage}
          typing={typing}
          historyOpen={historyOpen}
          onClose={() => hide(false)}
          onMinimize={() => hide(true)}
          onLaunch={() => {
            setShowMain(false);
            hide(true);
          }}
          isOpen={showChat}
          onOpenProfile={(c) => setActiveProfileContact(c)}
        />
      )}

      {/* 4. Draggable Profile Card "资料卡" popup (Item 11 in image 2) */}
      {activeProfileContact && (
        <ProfileCard
          contact={activeProfileContact}
          onClose={() => setActiveProfileContact(null)}
          onSendMessage={handleProfileSendMessage}
        />
      )}
    </div>
  );
}

// Subcomponent: Profile Card (Draggable matching Item 11 of Image 2)
function ProfileCard({
  contact,
  onClose,
  onSendMessage,
}: {
  contact: any;
  onClose: () => void;
  onSendMessage: (contact: any) => void;
}) {
  const [activeSubTab, setActiveSubTab] = useState<
    "info" | "album" | "dynamic" | "tags"
  >("info");

  // Draggable state for Profile Card
  const [position, setPosition] = useState({
    x: Math.max(120, window.innerWidth / 2 - 155),
    y: Math.max(80, window.innerHeight / 2 - 215),
  });
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const posStart = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      (e.target as HTMLElement).closest("button") ||
      (e.target as HTMLElement).closest("a")
    ) {
      return;
    }
    isDragging.current = true;
    dragStart.current = { x: e.clientX, y: e.clientY };
    posStart.current = { ...position };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setPosition({
      x: posStart.current.x + dx,
      y: posStart.current.y + dy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const bio = {
    qq:
      contact.id === "me"
        ? USER_INFO.qqNumber
        : "****" +
          (3102 + INITIAL_CONTACTS.findIndex((c) => c.id === contact.id) * 121),
    birth: "保密",
    age: "保密",
    zodiac: "保密",
    loc: "保密",
    signature: contact.signature,
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="absolute bg-white shadow-2xl flex flex-col font-sans select-none overflow-hidden pb-0 border cursor-move"
      style={{
        width: "340px",
        height: "430px",
        left: `clamp(0px,${position.x}px,100vw - 340px)`,
        top: `clamp(0px,${position.y}px,100vh - 470px)`,
        maxHeight:"calc(100vh - 40px)",maxWidth:"100vw",overflow:"auto",
        zIndex: 6660,
        borderRadius: "5px",
        borderColor: "rgba(0, 145, 227, 0.4)",
        boxShadow: "0 16px 40px rgba(0,0,0,0.3)",
        animation: "fade-in 0.15s ease-out",
      }}
    >
      <div
        className="w-full relative flex-shrink-0 flex flex-col bg-cover bg-center"
        style={{
          height: "170px",
          background: "linear-gradient(to bottom, #5CA9F8 0%, #8CC2FB 100%)",
        }}
      >
        <div className="absolute inset-0 opacity-[0.9] bg-[url('/edition/2.jpg')] bg-cover bg-center mix-blend-overlay"></div>
        <div className="absolute right-0 top-0 flex items-center z-[100] qq-no-drag">
          <div
            className="w-[30px] h-[28px] flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer text-white"
            title="最小化"
          >
            <Minus size={15} />
          </div>
          <div
            onClick={onClose}
            className="w-[36px] h-[28px] flex items-center justify-center hover:bg-[#F06A6A] hover:text-white transition-colors cursor-pointer text-white"
            title="关闭"
          >
            <X size={15} />
          </div>
        </div>

        {/* Info Layout fully matching Image 2 */}
        <div className="mt-[36px] px-[22px] flex gap-4 w-full relative z-10 shrink-0">
          <div className="shrink-0 relative">
            <div className="w-[84px] h-[84px] rounded-full bg-white shadow-sm overflow-hidden relative border border-white/20">
              <img
                src={contact.avatar}
                className="w-full h-full object-cover p-[2px] rounded-full"
                draggable={false}
              />
            </div>
            <div className="absolute left-[64px] top-[64px] w-[15px] h-[15px] bg-[#2ECC71] rounded-full border-[2px] border-white shadow-sm"></div>
          </div>

          <div className="flex flex-col flex-1 min-w-0 justify-center">
            <div className="text-white text-[16px] font-semibold drop-shadow-sm truncate tracking-wide">
              {contact.name}
            </div>

            <div className="flex items-center gap-[6px] mt-[4px]">
              <span className="text-white text-[12px] font-sans drop-shadow-sm">
                QQ: {bio.qq}
              </span>
              <img
                src="/win7/qq/lv.png"
                className="h-[14px] object-contain ml-1 select-none"
                alt="vip-level"
                draggable={false}
              />
            </div>
          </div>
        </div>

        <div className="absolute bottom-[10px] left-[122px] right-4 text-[12px] text-white/95 truncate hover:opacity-80 active:opacity-60 cursor-pointer drop-shadow-sm transition-opacity">
          {contact.id === "me"
            ? "编辑个性签名"
            : bio.signature || "编辑个性签名"}
        </div>
      </div>

      {/* Horizontal tabs (white bg, blue text for active) */}
      <div className="flex h-[36px] bg-[#F7F9FA] border-b border-[#E5E5E5] text-[13px] text-[#333] relative shrink-0">
        <div
          onClick={() => setActiveSubTab("info")}
          className={`flex-1 flex items-center justify-center cursor-pointer transition-colors hover:text-[#12B7F5] relative ${activeSubTab === "info" ? "text-[#12B7F5]" : ""}`}
        >
          资料
          {activeSubTab === "info" && (
            <div className="absolute bottom-0 w-[46px] h-[2px] bg-[#12B7F5]"></div>
          )}
        </div>
        <div
          onClick={() => setActiveSubTab("album")}
          className={`flex-1 flex items-center justify-center cursor-pointer transition-colors hover:text-[#12B7F5] relative ${activeSubTab === "album" ? "text-[#12B7F5]" : ""}`}
        >
          相册
          {activeSubTab === "album" && (
            <div className="absolute bottom-0 w-[46px] h-[2px] bg-[#12B7F5]"></div>
          )}
        </div>
        <div
          onClick={() => setActiveSubTab("dynamic")}
          className={`flex-1 flex items-center justify-center cursor-pointer transition-colors hover:text-[#12B7F5] relative ${activeSubTab === "dynamic" ? "text-[#12B7F5]" : ""}`}
        >
          动态
          {activeSubTab === "dynamic" && (
            <div className="absolute bottom-0 w-[46px] h-[2px] bg-[#12B7F5]"></div>
          )}
        </div>
        <div
          onClick={() => setActiveSubTab("tags")}
          className={`flex-1 flex items-center justify-center cursor-pointer transition-colors hover:text-[#12B7F5] relative ${activeSubTab === "tags" ? "text-[#12B7F5]" : ""}`}
        >
          标签
          {activeSubTab === "tags" && (
            <div className="absolute bottom-0 w-[46px] h-[2px] bg-[#12B7F5]"></div>
          )}
        </div>
        <div className="flex-1 flex items-center justify-center cursor-pointer transition-colors hover:text-[#12B7F5] relative">
          账户
        </div>
      </div>

      {/* Attributes Contents strictly matching Image 2 */}
      <div
        className="flex-1 overflow-y-auto bg-white text-[12.5px] text-[#333] [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {activeSubTab === "info" && (
          <div className="flex flex-col pt-[18px] px-8">
            <div className="flex items-start mb-[10px]">
              <div className="w-[66px] text-[#555] shrink-0 tracking-wide font-[500]">
                昵&#12288;&#12288;称：
              </div>
              <div className="text-[#333] ml-1">{contact.name}</div>
            </div>
            <div className="flex items-start mb-[10px]">
              <div className="w-[66px] text-[#555] shrink-0 tracking-wide font-[500]">
                帐&#12288;&#12288;号：
              </div>
              <div className="text-[#333] ml-1">{bio.qq}</div>
            </div>
            <div className="flex items-start mb-[10px]">
              <div className="w-[66px] text-[#555] shrink-0 tracking-wide font-[500]">
                生&#12288;&#12288;日：
              </div>
              <div className="text-[#333] ml-1">{bio.birth}</div>
            </div>
            <div className="flex items-start mb-[10px]">
              <div className="w-[66px] text-[#555] shrink-0 tracking-wide font-[500]">
                年&#12288;&#12288;龄：
              </div>
              <div className="text-[#333] ml-1">{bio.age}</div>
            </div>
            <div className="flex items-start mb-[10px]">
              <div className="w-[66px] text-[#555] shrink-0 tracking-wide font-[500]">
                星&#12288;&#12288;座：
              </div>
              <div className="text-[#333] ml-1">{bio.zodiac}</div>
            </div>
            <div className="flex items-start mb-[10px]">
              <div className="w-[66px] text-[#555] shrink-0 font-[500]">
                所&ensp;在&ensp;地：
              </div>
              <div className="text-[#333] ml-1">{bio.loc}</div>
            </div>
          </div>
        )}

        {activeSubTab === "album" && (
          <div className="grid grid-cols-3 gap-2">
            {[
              "/edition/6.jpg",
              "/edition/1.jpg",
              "/edition/2.jpg",
              "/edition/8.jpg",
            ].map((img, idx) => (
              <div
                key={idx}
                className="h-14 border rounded overflow-hidden shadow-sm hover:scale-105 duration-200 cursor-zoom-in"
                onClick={() =>
                  alert("相册原图目前正在本地同步压缩，请稍后查阅")
                }
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        )}

        {activeSubTab === "dynamic" && (
          <div className="flex flex-wrap gap-2 pt-1">
            <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded border border-blue-100 font-semibold text-[10px]">
              # 解谜爱好者
            </span>
            <span className="bg-rose-50 text-rose-600 px-2 py-1 rounded border border-rose-100 font-semibold text-[10px]">
              # 时光行者
            </span>
            <span className="bg-emerald-50 text-emerald-600 px-2 py-1 rounded border border-emerald-100 font-semibold text-[10px]">
              # 樱花粉樱
            </span>
            <span className="bg-amber-50 text-amber-600 px-2 py-1 rounded border border-amber-100 font-semibold text-[10px]">
              # 太烧脑了
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
