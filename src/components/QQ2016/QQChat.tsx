import React, { useState, useEffect, useRef, useLayoutEffect } from "react";
import { Contact, Message, USER_INFO } from "./types";
import { faces, faceURL, preview } from "./conversations";
import { useOS } from "../../win7/OSContext";
import { getNodePath } from "../../win7/vfs";
import "./chat.css";
interface Props {
  onLaunch: () => void;
  contacts: Contact[];
  activeContactId: string | null;
  onContactSelect: (id: string) => void;
  onSendMessage: (id: string, text: string, info?: Partial<Message>) => boolean;
  onClose: () => void;
  onMinimize: () => void;
  isOpen: boolean;
  onOpenProfile: (contact: any) => void;
  typing: Record<string, boolean>;
  historyOpen: boolean;
}
const asset = (s: string) => "/win7/qq/" + s + ".png";
const draftKey = (id: string) => "desktop2016.qq.draft." + id;
function draft(id: string) {
  try {
    return sessionStorage.getItem(draftKey(id)) || "";
  } catch {
    return "";
  }
}
export default function QQChat({
  onLaunch,
  contacts,
  activeContactId,
  onContactSelect,
  onSendMessage,
  onClose,
  onMinimize,
  onOpenProfile,
  typing,
  historyOpen,
}: Props) {
  const { vfs, openVfsNode, openApp, openContextMenu, notify } = useOS();
  const c = contacts.find((a) => a.id === activeContactId) || contacts[0];
  const [text, write] = useState(() => draft(c.id)),
    [filter, query] = useState(""),
    [tab, setTab] = useState(0),
    [search, find] = useState("");
  const [popup, show] = useState(""),
    [history, toggle] = useState(historyOpen),
    [zoom, view] = useState(""),
    [max, enlarge] = useState(false);
  const [size, font] = useState(14),
    [color, ink] = useState("#242424"),
    [ctrl, control] = useState(false),
    [shake, nudge] = useState(false);
  const [pos, move] = useState(() => ({
    x: Math.max(10, (innerWidth - 1072) / 2),
    y: Math.max(10, (innerHeight - 612) / 2),
  }));
  const drag = useRef<number[] | null>(null),
    body = useRef<HTMLDivElement>(null),
    area = useRef<HTMLTextAreaElement>(null);
  const bottom = () => {
    const el = body.current;
    if (el) el.scrollTop = el.scrollHeight;
  };
  useEffect(() => {
    const clamp = () =>
      move((p) => ({
        x: Math.max(0, Math.min(innerWidth - 792, p.x)),
        y: Math.max(0, Math.min(innerHeight - 606, p.y)),
      }));
    window.addEventListener("resize", clamp);
    return () => window.removeEventListener("resize", clamp);
  }, []);
  useLayoutEffect(() => {
    bottom();
  }, [c.messages, history, max]);
  useLayoutEffect(() => {
    write(draft(c.id));
    show("");
    find("");
    area.current?.focus();
  }, [c.id]);
  useEffect(() => toggle(historyOpen), [historyOpen]);
  function update(value: string) {
    write(value);
    try {
      sessionStorage.setItem(draftKey(c.id), value);
    } catch {}
  }
  function send(value = text, info: Partial<Message> = {}) {
    if (!value.trim()) return;
    if (onSendMessage(c.id, value, { size, color, ...info })) {
      if (!info.nudge && !info.fileId) update("");
      show("");
      area.current?.focus();
    }
  }
  const insert = (s: string) => {
    const t = area.current,
      a = t.selectionStart;
    update(text.slice(0, a) + s + text.slice(t.selectionEnd));
    show("");
    requestAnimationFrame(() => {
      t.focus();
      t.setSelectionRange(a + s.length, a + s.length);
    });
  };
  function launch(url: string) {
    onLaunch();
    openApp("chrome", { initialUrl: url });
  }
  const rich = (s: string) =>
    s
      .split(/(https?:\/\/[^\s\u3000-\u9fff]+|\[[^\]\n]{1,4}\])/g)
      .map((part, i) =>
        /^https?:/.test(part) ? (
          <a key={i} onClick={() => launch(part)}>
            {part}
          </a>
        ) : part[0] === "[" && Object.hasOwn(faces, part.slice(1, -1)) ? (
          <img
            key={i}
            className="q-emo"
            alt={part}
            src={faceURL(part.slice(1, -1))}
          />
        ) : (
          part
        ),
      );
  const files = vfs.filter(
    (n) =>
      ["text", "document", "archive", "image"].includes(n.type) &&
      !getNodePath(vfs, n.id).some((p) => p.id === "root_recycle") &&
      !n.deletedAt,
  );
  function fileOpen(m: Message) {
    const node = files.find((n) => n.id === m.fileId);
    if (node) {
      onLaunch();
      openVfsNode(node);
    } else notify("QQ", "文件已移动或删除。");
  }
  const contact = (name: string) => contacts.find((p) => p.name === name);
  const picture = (name: string, i: number) =>
    contact(name)?.avatar || "/edition/" + ((i % 9) + 1) + ".jpg";
  const group = c.members;
  const list = contacts.filter(
    (a) =>
      (tab === 1 ? !a.members : !a.members || a.updated || a.id === c.id) &&
      (a.name + preview(a.messages.at(-1)))
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  const status = {
    online: "我在线上",
    away: "离开",
    busy: "忙碌",
    offline: "离线，请留言",
    qme: "Q我吧",
    invisible: "隐身",
  };
  const tools: [string, string, () => void][] = [
    ["font", "字体选择", () => panel("font")],
    ["face", "选择表情", () => panel("face")],
    ["magic", "常用语", () => panel("quick")],
    [
      "nudge",
      "窗口抖动",
      () => {
        if (!shake) {
          nudge(true);
          send("您发送了一个窗口抖动。", { nudge: true });
          setTimeout(() => nudge(false), 450);
        }
      },
    ],
    ["file", "发送图片或文件", () => panel("file")],
    [
      "cut",
      "截图",
      () => {
        onLaunch();
        openApp("snipping");
      },
    ],
  ];
  const panel = (id: string) => show(popup === id ? "" : id);
  return (
    <div
      id="qq-chat-panel"
      className={(max ? "q-max " : "") + (shake ? "q-shake" : "")}
      style={{ left: pos.x, top: pos.y }}
      onPointerDown={(e) => {
        if (!(e.target as HTMLElement).closest(".q-pop,.q-tools,.q-buttons"))
          show("");
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") {
          if (zoom) view("");
          else if (popup) show("");
          else if (history) toggle(false);
          else onClose();
        }
      }}
    >
      <header
        onDoubleClick={(e) => {
          if (!(e.target as HTMLElement).closest("button")) enlarge(!max);
        }}
        onPointerDown={(e) => {
          if (max || e.button !== 0 || (e.target as Element).closest("button"))
            return;
          drag.current = [e.clientX - pos.x, e.clientY - pos.y];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current) {
            const el = e.currentTarget.parentElement;
            move({
              x: Math.max(
                0,
                Math.min(
                  innerWidth - el.offsetWidth,
                  e.clientX - drag.current[0],
                ),
              ),
              y: Math.max(
                0,
                Math.min(
                  innerHeight - 40 - el.offsetHeight,
                  e.clientY - drag.current[1],
                ),
              ),
            });
          }
        }}
        onLostPointerCapture={() => (drag.current = null)}
      >
        <button
          className="q-profile"
          onClick={() => (group ? toggle(!history) : onOpenProfile(c))}
        >
          <img src={c.avatar} />
        </button>
        <div>
          <strong>{c.name}</strong>
          <span>
            {typing[c.id]
              ? "对方正在输入…"
              : group
                ? "群聊  " + c.count
                : status[c.status]}
          </span>
          <p>{c.signature}</p>
        </div>
        <section>
          <button title="最小化" onClick={onMinimize}>
            <img src={asset("btn_mini_normal")} />
          </button>
          <button title="最大化/还原" onClick={() => enlarge(!max)}>
            {max ? "❐" : "□"}
          </button>
          <button title="关闭" onClick={onClose}>
            <img src={asset("btn_close_normal")} />
          </button>
        </section>
        <nav>
          {[
            ["chat_file", "发送文件"],
            ["chat_addhuman", "发起多人聊天"],
            ["chat_app", "应用"],
            ["chat_tool", "消息设置"],
          ].map(([icon, title], i) => (
            <button
              key={icon}
              title={title}
              onClick={() => panel(["file", "groups", "quick", "options"][i])}
            >
              <img src={asset(icon)} />
            </button>
          ))}
        </nav>
      </header>
      <main>
        <aside className="q-side">
          <label>
            <img src={asset("search_icon")} />
            <input
              placeholder="搜索"
              value={filter}
              onChange={(e) => query(e.target.value)}
            />
          </label>
          <div className="q-rows">
            {list.map((a) => (
              <button
                className={a.id === c.id ? "current" : ""}
                key={a.id}
                onClick={() => onContactSelect(a.id)}
              >
                <img
                  src={a.avatar}
                  className={a.status === "offline" ? "offline" : ""}
                />
                <div>
                  <time>{a.lastMsgTime}</time>
                  <strong>{a.name}</strong>
                  {!!a.unreadCount && <b>{a.unreadCount}</b>}
                  <p>
                    {a.id !== c.id && draft(a.id)
                      ? "[草稿] " + draft(a.id)
                      : tab
                        ? a.signature
                        : preview(a.messages.at(-1))}
                  </p>
                </div>
              </button>
            ))}
            {!list.length && <p>没有找到联系人</p>}
          </div>
          <footer>
            {["msg", "contacts"].map((id, i) => (
              <button
                key={id}
                title={i ? "联系人" : "最近会话"}
                onClick={() => setTab(i)}
              >
                <img
                  src={asset(
                    "tab_" + id + (tab === i ? "_selected" : "_normal"),
                  )}
                />
              </button>
            ))}
          </footer>
        </aside>
        <article>
          <div className="q-body" ref={body}>
            {c.messages.map((m, i) => {
              const mine = m.sender === "me",
                who = mine ? USER_INFO.name : m.author || c.name;
              const prev = c.messages[i - 1],
                day = (s: string) =>
                  s.includes(" ") ? s.split(" ")[0] : "今天";
              return (
                <React.Fragment key={m.id}>
                  {(!prev ||
                    day(prev.time) !== day(m.time) ||
                    m.sent !== prev.sent) && (
                    <div className="q-time">
                      {day(m.time)}　{m.time.split(" ").at(-1)}
                    </div>
                  )}
                  {m.nudge ? (
                    <div className="q-time">{m.content}</div>
                  ) : (
                    <div
                      data-message={m.id}
                      className={"q-line" + (mine ? " mine" : "")}
                    >
                      <img
                        className="q-av"
                        src={
                          mine
                            ? USER_INFO.avatar
                            : group
                              ? picture(who, group.indexOf(who))
                              : c.avatar
                        }
                        title={who}
                        onClick={() => {
                          const a = mine
                            ? { ...USER_INFO, id: "me" }
                            : contact(who);
                          if (a) onOpenProfile(a);
                        }}
                      />
                      <div>
                        {group && !mine && <small>{who}</small>}
                        <div
                          className="q-bubble"
                          title={m.time}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            openContextMenu(e.clientX, e.clientY, [
                              {
                                label: "引用消息",
                                onClick: () =>
                                  insert(
                                    "「" +
                                      who +
                                      "」 " +
                                      preview(m).slice(0, 80) +
                                      "\n",
                                  ),
                              },
                              {
                                label: "复制",
                                onClick: () =>
                                  navigator.clipboard
                                    ?.writeText(preview(m))
                                    .catch(() =>
                                      notify("QQ", "无法访问剪贴板。"),
                                    ),
                              },
                              {
                                label: "消息记录",
                                onClick: () => toggle(true),
                              },
                            ]);
                          }}
                          style={{ fontSize: m.size, color: m.color }}
                        >
                          {m.isImage ? (
                            <img
                              className="q-photo"
                              src={m.content}
                              onLoad={bottom}
                              onClick={() => view(m.content)}
                              alt="聊天图片"
                            />
                          ) : m.fileId ? (
                            <button
                              className="q-file"
                              onClick={() => fileOpen(m)}
                            >
                              <img
                                src={
                                  files.find((f) => f.id === m.fileId)?.icon ||
                                  asset("chat_file")
                                }
                              />
                              {m.content}
                              <br />
                              打开文件
                            </button>
                          ) : (
                            rich(m.content)
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
          <div className="q-entry">
            <div className="q-tools">
              {tools.map(([id, title, run]) => (
                <button key={id} title={title} onClick={run}>
                  <img src={asset("chat_" + id)} />
                </button>
              ))}
              <button
                className="q-history"
                onClick={() => {
                  toggle(!history);
                  show("");
                }}
              >
                <img src={asset("chat_history")} />
                消息记录
              </button>
            </div>
            <textarea
              ref={area}
              aria-label="输入消息"
              spellCheck={false}
              maxLength={4000}
              style={{ fontSize: size, color }}
              value={text}
              onChange={(e) => update(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing &&
                  ctrl === e.ctrlKey
                ) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <div className="q-buttons">
              <button onClick={onClose}>关闭(C)</button>
              <button
                title={ctrl ? "按 Ctrl+Enter 发送" : "按 Enter 发送"}
                onClick={() => send()}
              >
                发送(S)
              </button>
              <button title="发送快捷键" onClick={() => panel("options")}>
                ▾
              </button>
            </div>
            {popup && (
              <section className={"q-pop " + popup}>
                {popup === "face" ? (
                  <>
                    <div className="q-grid">
                      {Object.keys(faces).map((f) => (
                        <button
                          key={f}
                          title={f}
                          onClick={() => insert("[" + f + "]")}
                        >
                          <img src={faceURL(f)} />
                        </button>
                      ))}
                    </div>
                    <p>经典表情</p>
                  </>
                ) : popup === "font" ? (
                  <div>
                    微软雅黑　
                    {[12, 14, 16, 18, 22].map((n) => (
                      <button
                        key={n}
                        onClick={() => font(n)}
                        className={size === n ? "current" : ""}
                      >
                        {n}
                      </button>
                    ))}
                    　
                    {[
                      "#242424",
                      "#0a70c3",
                      "#cd2342",
                      "#208241",
                      "#9234b3",
                    ].map((col) => (
                      <button
                        key={col}
                        style={{ backgroundColor: col }}
                        title={col}
                        onClick={() => ink(col)}
                      />
                    ))}
                  </div>
                ) : popup === "file" ? (
                  <>
                    <p>发送图片或文件　·　我的电脑</p>
                    {files.map((n) => (
                      <button
                        key={n.id}
                        onClick={() =>
                          send(
                            n.type === "image" && n.mediaUrl
                              ? n.mediaUrl
                              : n.name,
                            {
                              fileId: n.id,
                              isImage: n.type === "image" && !!n.mediaUrl,
                            },
                          )
                        }
                      >
                        <img src={n.type === "image" ? n.mediaUrl : n.icon} />
                        {n.name}
                      </button>
                    ))}
                  </>
                ) : popup === "groups" ? (
                  contacts
                    .filter((a) => a.members)
                    .map((a) => (
                      <button key={a.id} onClick={() => onContactSelect(a.id)}>
                        {a.name}　{a.count}
                      </button>
                    ))
                ) : popup === "quick" ? (
                  [
                    "在吗？",
                    "等我一下哈",
                    "[呲牙][呲牙]",
                    "先下了，回头聊[再见]",
                  ].map((t) => (
                    <button key={t} onClick={() => insert(t)}>
                      {rich(t)}
                    </button>
                  ))
                ) : (
                  ["Enter", "Ctrl+Enter"].map((k, i) => (
                    <button
                      key={k}
                      onClick={() => {
                        control(!!i);
                        show("");
                      }}
                    >
                      {ctrl === !!i ? "✓ " : "　"}按 {k} 发送消息
                    </button>
                  ))
                )}
              </section>
            )}
          </div>
        </article>
        {history ? (
          <aside className="q-log">
            <p>
              消息记录<button onClick={() => toggle(false)}>×</button>
            </p>
            <input
              placeholder="查找聊天记录"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
            <div>
              {c.messages
                .filter((m) =>
                  preview(m).toLowerCase().includes(search.toLowerCase()),
                )
                .map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      const el = body.current.querySelector<HTMLElement>(
                        '[data-message="' + m.id + '"]',
                      );
                      if (el) {
                        el.scrollIntoView({ block: "center" });
                        el.animate(
                          [
                            { background: "#fff2a1" },
                            { background: "transparent" },
                          ],
                          1100,
                        );
                      }
                    }}
                  >
                    <small>
                      {m.author ||
                        (m.sender === "me" ? USER_INFO.name : c.name)}
                      　{m.time}
                    </small>
                    {preview(m)}
                  </button>
                ))}
            </div>
          </aside>
        ) : (
          group && (
            <aside className="q-members">
              <p>群公告</p>
              <div>{c.signature}</div>
              <p>群成员　{c.count}</p>
              {group.map((name, i) => (
                <button key={name} onClick={() => insert("@" + name + " ")}>
                  <img src={picture(name, i)} />
                  {name}
                </button>
              ))}
            </aside>
          )
        )}
      </main>
      {zoom && (
        <div className="q-zoom" onClick={() => view("")}>
          <img src={zoom} />
          <span>单击返回聊天</span>
        </div>
      )}
    </div>
  );
}
