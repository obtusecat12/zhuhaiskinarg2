import React, { useState, useEffect, useRef } from "react";
import QQLogin from "./QQLogin";
import QQMain from "./QQMain";
import QQChat from "./QQChat";
import QQSettings from "./QQSettings";
import { Contact, INITIAL_CONTACTS, USER_INFO } from "./types";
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
  const [contacts, setContacts] = useState<Contact[]>(INITIAL_CONTACTS);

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

  // Expose triggers on global window for desktop items (ARG requirement: automatic login / direct panel)
  useEffect(() => {
    (window as any).openQQApplet = () => {
      if (window.QQ_LOGGED_IN) {
        // Logged in before: directly open Main Panel
        setShowMain(true);
        setShowLogin(false);
      } else {
        // First-time open: show Login pane
        setShowLogin(true);
        setShowMain(false);
        // Automatically start automatic login after 400ms to preserve the puzzle's fluid immersion
        setTimeout(() => {
          const submitBtn = document.getElementById("qq-login-submit-btn");
          if (submitBtn) {
            submitBtn.click();
          }
        }, 500);
      }
    };

    (window as any).toggleQQMainPanel = () => {
      if (window.QQ_LOGGED_IN) {
        setShowMain((prev) => !prev);
      }
    };

    return () => {
      delete (window as any).openQQApplet;
      delete (window as any).toggleQQMainPanel;
    };
  }, [showLogin, showMain]);

  const handleLoginSuccess = () => {
    window.QQ_LOGGED_IN = true;
    setShowLogin(false);
    setShowMain(true);
    onLoggedStateChange?.(true);

    // Add default system online feedback
    setTimeout(() => {
      const audio = new Audio(
        "https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg",
      ); // Fallback trigger
      audio.volume = 0.05;
      audio.play().catch(() => {}); // Safely bypass gesture restriction
    }, 100);
  };

  const handleSendMessage = (contactId: string, text: string) => {
    const timestamp = new Date().toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
    });

    // Append the sent message
    setContacts((prev) =>
      prev.map((c) => {
        if (c.id === contactId) {
          const updatedMsgs = [
            ...c.messages,
            {
              id: `msg_${Date.now()}`,
              sender: "me" as const,
              content: text,
              time: timestamp,
            },
          ];
          return {
            ...c,
            messages: updatedMsgs,
            unreadCount: 0,
            lastMsgTime: timestamp,
          };
        }
        return c;
      }),
    );

    // Trigger AI custom smart reply for ARG immersion
    triggerBotResponse(contactId, text, timestamp);
  };

  const triggerBotResponse = (
    contactId: string,
    userText: string,
    defaultTime: string,
  ) => {
    let reply = "";
    const lowerText = userText.toLowerCase();

    if (contactId === "xiaozhang") {
      if (
        lowerText.includes("面") ||
        lowerText.includes("吃") ||
        lowerText.includes("饭") ||
        lowerText.includes("食堂")
      ) {
        reply = "牛逼啊胖哥，那我这就去一食堂点餐了，到时候给你占个座，你直接过来吃板面。";
      } else if (
        lowerText.includes("lol") ||
        lowerText.includes("开黑") ||
        lowerText.includes("守望")
      ) {
        reply = "行啊胖哥，晚上叫上阿杰通宵，把一区钻五那个号也带上，今晚必定开车飞起！";
      } else {
        reply = "OKOK，那广学楼班会见，老位置听刘老师念经去。";
      }
    } else if (contactId === "xiaoli") {
      if (
        lowerText.includes("实验") ||
        lowerText.includes("大作业") ||
        lowerText.includes("报告") ||
        lowerText.includes("系统") ||
        lowerText.includes("代码")
      ) {
        reply = "哇塞！太感谢胖哥东洋啦，你真的是咱们班的救星！那下午两点自习室见，水果捞我一定要请。";
      } else {
        reply = "好哒胖哥，那到时候在图书馆四楼碰头，正好我也复习一下离散数学。";
      }
    } else if (contactId === "mami") {
      if (
        lowerText.includes("冷") ||
        lowerText.includes("钱") ||
        lowerText.includes("身体")
      ) {
        reply = "好，钱够花就好。你在北方工业大学听老师的话，别整天淘气。有时间给你爸打个电话。";
      } else {
        reply = "好孩子，在外面多注意安全，平时多喝水，多吃水果。";
      }
    } else if (contactId === "xiaojie") {
      if (
        lowerText.includes("lol") ||
        lowerText.includes("开黑") ||
        lowerText.includes("钻五") ||
        lowerText.includes("网吧")
      ) {
        reply = "必须的老哥！今晚我要选劫中单了，你亮瞎他们！咱们不见不散！";
      } else {
        reply = "确实，听说这学期绩点不达标还要找家长，咱们打游戏得低调点了。";
      }
    } else if (contactId === "prof_liu") {
      if (
        lowerText.includes("改") ||
        lowerText.includes("送") ||
        lowerText.includes("办公室")
      ) {
        reply = "好的，李东洋同学。你慢慢改，不用着急，我也在准备下午教案。";
      } else {
        reply = "李东洋同学，大学期间要好好打牢专业基础，将来争取保研到更好的学校去。";
      }
    }

    if (!reply) return;

    // Send mock response after 900ms delay to feel organic
    setTimeout(() => {
      setContacts((prev) =>
        prev.map((c) => {
          if (c.id === contactId) {
            const updatedMsgs = [
              ...c.messages,
              {
                id: `msg_${Date.now()}_bot`,
                sender: "them" as const,
                content: reply,
                time: defaultTime,
              },
            ];
            return {
              ...c,
              messages: updatedMsgs,
              unreadCount:
                activeContactId === contactId ? 0 : (c.unreadCount || 0) + 1,
              lastMsgTime: defaultTime,
            };
          }
          return c;
        }),
      );
    }, 900);
  };

  const handleContactOpenChat = (contactId: string) => {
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
    <>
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
          onClose={() => { setShowChat(false); onChatStateChange?.(false); }}
          onMinimize={() => { setShowChat(false); onChatStateChange?.(false); }}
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
    </>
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

  // Mock biographical data per character to construct full realism
  const getBioData = () => {
    const isMe = contact.id === "me";
    if (isMe) {
      return {
        qq: "482910542",
        gender: "男",
        birth: "1996年11月08日",
        age: 20,
        zodiac: "天蝎座",
        loc: "北京 石景山",
        signature: contact.signature || USER_INFO.signature,
      };
    }

    // Map existing contacts
    switch (contact.id) {
      case "xiaozhang":
        return {
          qq: "432901928",
          gender: "男",
          birth: "1996年10月12日",
          age: 20,
          zodiac: "天秤座",
          loc: "天津",
          signature: contact.signature,
        };
      case "xiaoli":
        return {
          qq: "785921094",
          gender: "女",
          birth: "1997年09月05日",
          age: 19,
          zodiac: "处女座",
          loc: "河北 石家庄",
          signature: contact.signature,
        };
      case "mami":
        return {
          qq: "994850123",
          gender: "女",
          birth: "1968年05月20日",
          age: 48,
          zodiac: "金牛座",
          loc: "山东 济南",
          signature: contact.signature,
        };
      case "xiaojie":
        return {
          qq: "529104592",
          gender: "男",
          birth: "1996年04月01日",
          age: 20,
          zodiac: "白羊座",
          loc: "北京 朝阳",
          signature: contact.signature,
        };
      case "prof_liu":
        return {
          qq: "203912044",
          gender: "男",
          birth: "1964年08月15日",
          age: 52,
          zodiac: "狮子座",
          loc: "北京 海淀",
          signature: contact.signature,
        };
      default:
        return {
          qq: "482910542",
          gender: "男",
          birth: "1996年11月08日",
          age: 20,
          zodiac: "天蝎座",
          loc: "北京 石景山",
          signature: contact.signature,
        };
    }
  };

  const bio = getBioData();

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="absolute bg-white shadow-2xl flex flex-col font-sans select-none overflow-hidden pb-0 border cursor-move"
      style={{
        width: "340px",
        height: "430px",
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 10500,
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
          background: "linear-gradient(to bottom, #5CA9F8 0%, #8CC2FB 100%)"
        }}
      >
        <div className="absolute inset-0 opacity-[0.9] bg-[url('https://images.unsplash.com/photo-1541887054170-eb502c3ea0e6?w=600&auto=format&fit=crop')] bg-cover bg-center mix-blend-overlay"></div>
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
               <img src={contact.avatar} className="w-full h-full object-cover p-[2px] rounded-full" draggable={false} />
             </div>
             <div className="absolute left-[64px] top-[64px] w-[15px] h-[15px] bg-[#2ECC71] rounded-full border-[2px] border-white shadow-sm"></div>
          </div>
          
          <div className="flex flex-col flex-1 min-w-0 justify-center">
            <div className="text-white text-[16px] font-semibold drop-shadow-sm truncate tracking-wide">{contact.name}</div>
            
            <div className="flex items-center gap-[6px] mt-[4px]">
              <span className="text-white text-[12px] font-sans drop-shadow-sm">QQ: {bio.qq}</span>
              <img src="https://i.imgur.com/ueoRDCx.png" className="h-[14px] object-contain ml-1 select-none" alt="vip-level" draggable={false} />
            </div>
          </div>
        </div>

        <div className="absolute bottom-[10px] left-[122px] right-4 text-[12px] text-white/95 truncate hover:opacity-80 active:opacity-60 cursor-pointer drop-shadow-sm transition-opacity">
           {contact.id === "me" ? "编辑个性签名" : bio.signature || "编辑个性签名"}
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
      <div className="flex-1 overflow-y-auto bg-white text-[12.5px] text-[#333] [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
        {activeSubTab === "info" && (
           <div className="flex flex-col pt-[18px] px-8">
            <div className="flex items-start mb-[10px]">
               <div className="w-[66px] text-[#555] shrink-0 tracking-wide font-[500]">昵&#12288;&#12288;称：</div>
               <div className="text-[#333] ml-1">{contact.name}</div>
            </div>
            <div className="flex items-start mb-[10px]">
               <div className="w-[66px] text-[#555] shrink-0 tracking-wide font-[500]">帐&#12288;&#12288;号：</div>
               <div className="text-[#333] ml-1">{bio.qq}</div>
            </div>
            <div className="flex items-start mb-[10px]">
               <div className="w-[66px] text-[#555] shrink-0 tracking-wide font-[500]">生&#12288;&#12288;日：</div>
               <div className="text-[#333] ml-1">{bio.birth}</div>
            </div>
            <div className="flex items-start mb-[10px]">
               <div className="w-[66px] text-[#555] shrink-0 tracking-wide font-[500]">年&#12288;&#12288;龄：</div>
               <div className="text-[#333] ml-1">{bio.age}</div>
            </div>
            <div className="flex items-start mb-[10px]">
               <div className="w-[66px] text-[#555] shrink-0 tracking-wide font-[500]">星&#12288;&#12288;座：</div>
               <div className="text-[#333] ml-1">{bio.zodiac}</div>
            </div>
            <div className="flex items-start mb-[10px]">
               <div className="w-[66px] text-[#555] shrink-0 font-[500]">所&ensp;在&ensp;地：</div>
               <div className="text-[#333] ml-1">{bio.loc}</div>
            </div>
          </div>
        )}

        {activeSubTab === "album" && (
          <div className="grid grid-cols-3 gap-2">
            {[
              "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=100",
              "https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=100",
              "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=100",
              "https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=100",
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
