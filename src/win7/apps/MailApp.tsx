import React, { useState, useEffect, useRef } from 'react';
import { useOS } from '../OSContext';
import { WIN7_ICONS } from '../assets';
import { WinWindow } from '../types';
import { win7Sound } from '../sounds';
import { Win7Window } from '../Win7Window';

interface MailMessage {
  id: string;
  folder: 'inbox' | 'drafts' | 'sent' | 'junk' | 'trash';
  fromName: string;
  fromEmail: string;
  to: string;
  subject: string;
  date: string;
  body: string;
  read: boolean;
  starred: boolean;
  replied?: boolean;
  attachment?: string;
}

const INITIAL_MAILS: MailMessage[] = [
  {
    id: 'm1',
    folder: 'inbox',
    fromName: 'Windows Live 团队',
    fromEmail: 'welcome@mail.live.com',
    to: 'user@hotmail.com',
    subject: '欢迎使用 Windows Live Mail 2012',
    date: '2016/12/13 08:10',
    read: false,
    starred: true,
    body: `欢迎使用 Windows Live Mail 2012！

您现在可以在 Windows 7 桌面上统一管理您的所有电子邮件帐户、日历与联系人。

主要功能：
• 离线阅读和撰写电子邮件，重新联网后自动同步
• 内置照片邮件、快速视图与垃圾邮件过滤
• 支持 POP3 / IMAP / Exchange ActiveSync 协议

感谢您选择 Microsoft Windows Essentials 2012。
Windows Live 团队`,
  },
  {
    id: 'm2',
    folder: 'inbox',
    fromName: 'Microsoft 帐户团队',
    fromEmail: 'account-security-noreply@accountprotection.microsoft.com',
    to: 'user@hotmail.com',
    subject: 'Microsoft 帐户安全信息提醒',
    date: '2016/12/12 19:42',
    read: false,
    starred: false,
    body: `您好：

我们检测到您刚刚在一台运行 Windows 7 (Chrome 浏览器) 的设备上登录了 Microsoft 帐户。

登录时间：2016年12月12日 19:40 (UTC+08:00)
操作系统：Windows 7 旗舰版 SP1
登录位置：中国 北京

如果这是您本人操作，您可以安全地忽略此电子邮件。

此致
Microsoft 帐户团队`,
  },
  {
    id: 'm3',
    folder: 'inbox',
    fromName: '京东商城 (JD.com)',
    fromEmail: 'service@jd.com',
    to: 'user@hotmail.com',
    subject: '您的订单 #2016121188421 已出库，正在配送中',
    date: '2016/12/11 16:25',
    read: false,
    starred: false,
    attachment: '电子发票_JD20161211.pdf',
    body: `尊敬的京东会员，您好！

您在京东商城购买的商品已经由北京一号库打包出库，预计明天上午送达。

商品明细：
1. 罗技 (Logitech) G102 游戏鼠标 × 1    ￥149.00
2. 金士顿 (Kingston) 32GB USB3.0 U盘 × 1  ￥69.90

订单合计：￥218.90（在线支付已付款）
配送方式：京东快递

感谢您在京东购物，祝您生活愉快！`,
  },
  {
    id: 'm4',
    folder: 'inbox',
    fromName: '12306 铁路客户服务中心',
    fromEmail: '12306@rails.com.cn',
    to: 'user@hotmail.com',
    subject: '网上购票系统——用户购票通知',
    date: '2016/12/09 10:15',
    read: true,
    starred: false,
    replied: true,
    body: `尊敬的旅客：

您于 2016年12月09日 在中国铁路客户服务中心网站 (www.12306.cn) 成功预订车票，订单号：E892410322。

车次信息：G107 次  北京南 → 南京南
乘车日期：2017年01月18日 08:05 开
席别：二等座 05车 12F 号

请您持二代居民身份证原件提前到车站或代售点换取纸质车票进站乘车。
祝您旅途愉快！`,
  },
  {
    id: 'm5',
    folder: 'sent',
    fromName: '我',
    fromEmail: 'user@hotmail.com',
    to: 'support@example.com',
    subject: '关于课程资料打印的确认',
    date: '2016/12/08 14:10',
    read: true,
    starred: false,
    body: `您好，

附件文档已经核对完毕，下午下课前发到打印店双面打印即可。

谢谢！`,
  },
  {
    id: 'm6',
    folder: 'drafts',
    fromName: '我',
    fromEmail: 'user@hotmail.com',
    to: '',
    subject: '(无主题) 周末聚餐时间',
    date: '2016/12/10 21:05',
    read: true,
    starred: false,
    body: '周六晚上六点半大家有空吗？',
  },
];

type FolderId = MailMessage['folder'] | 'qv_unread' | 'qv_flagged';

const RIBBON_THEMES = [
  { name: '默认蓝', tabBg: 'linear-gradient(to bottom, #f5f9ff, #e4edf8)', bodyBg: 'linear-gradient(to bottom, #f7fafe 0%, #e9f1fb 52%, #dee8f6 54%, #edf4fc 100%)', border: '#b6c7dc' },
  { name: '石墨灰', tabBg: 'linear-gradient(to bottom, #f6f7f9, #e6e9ee)', bodyBg: 'linear-gradient(to bottom, #f8f9fa 0%, #eaedf1 52%, #dfe3e9 54%, #eef0f4 100%)', border: '#c0c6cf' },
  { name: '淡青绿', tabBg: 'linear-gradient(to bottom, #f2fbf8, #e0f2ec)', bodyBg: 'linear-gradient(to bottom, #f5fcfa 0%, #e5f4ef 52%, #d8ece6 54%, #eaf7f2 100%)', border: '#b0cfc5' },
  { name: '丁香紫', tabBg: 'linear-gradient(to bottom, #f7f4fc, #eae4f6)', bodyBg: 'linear-gradient(to bottom, #f9f7fd 0%, #eee9f8 52%, #e4ddf3 54%, #f2eefb 100%)', border: '#c3b8d9' },
];

// December 2016 calendar matrix (Dec 1, 2016 = Thursday)
const DEC_2016_WEEKS = [
  [27, 28, 29, 30, 1, 2, 3],
  [4, 5, 6, 7, 8, 9, 10],
  [11, 12, 13, 14, 15, 16, 17],
  [18, 19, 20, 21, 22, 23, 24],
  [25, 26, 27, 28, 29, 30, 31],
];

export const MailApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { setUnreadMailCount, openContextMenu, notify, closeWindow, openApp, setWindowTitle } = useOS();
  const [mails, setMails] = useState<MailMessage[]>(INITIAL_MAILS);
  const [folder, setFolder] = useState<FolderId>('inbox');
  const [selectedId, setSelectedId] = useState<string>('m1');
  const [search, setSearch] = useState('');
  const [ribbonTab, setRibbonTab] = useState<'home' | 'folder' | 'view' | 'accounts'>('home');
  const [ribbonCollapsed, setRibbonCollapsed] = useState(false);
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [offline, setOffline] = useState(false);
  const [sortAsc, setSortAsc] = useState(false);
  const [showCalendarPane, setShowCalendarPane] = useState(true);
  const [themeIdx, setThemeIdx] = useState(0);
  const [activeSwitcher, setActiveSwitcher] = useState<'mail' | 'calendar' | 'contacts' | 'feeds' | 'newsgroups'>('mail');
  const [quickEvent, setQuickEvent] = useState('');
  const [todayEvents, setTodayEvents] = useState<string[]>([]);
  const [composeOpen, setComposeOpen] = useState(Boolean(win.payload?.compose));
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [syncing, setSyncing] = useState(false);

  const fileMenuRef = useRef<HTMLDivElement>(null);

  const folderLabelMap: Record<FolderId, string> = {
    inbox: '收件箱',
    drafts: '草稿',
    sent: '已发送邮件',
    junk: '垃圾邮件',
    trash: '已删除邮件',
    qv_unread: '未读电子邮件',
    qv_flagged: '已标记邮件',
  };

  useEffect(() => {
    const unread = mails.filter(m => m.folder === 'inbox' && !m.read).length;
    setUnreadMailCount(unread);
  }, [mails, setUnreadMailCount]);

  useEffect(() => {
    setWindowTitle(win.id, `${folderLabelMap[folder]} - Windows Live Mail`, WIN7_ICONS.mail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder, win.id]);

  useEffect(() => {
    if (win.payload?.compose) setComposeOpen(true);
    if (win.payload?.folder) setFolder(win.payload.folder);
  }, [win.payload?.compose, win.payload?.folder]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (fileMenuRef.current && !fileMenuRef.current.contains(e.target as Node)) {
        setFileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const folderMails = mails
    .filter(m => {
      if (folder === 'qv_unread') return !m.read && m.folder !== 'trash';
      if (folder === 'qv_flagged') return m.starred && m.folder !== 'trash';
      return m.folder === folder;
    })
    .filter(m => {
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        m.subject.toLowerCase().includes(q) ||
        m.fromName.toLowerCase().includes(q) ||
        m.body.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => (sortAsc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));

  const selectedMail = folderMails.find(m => m.id === selectedId) || folderMails[0] || null;
  const totalUnread = mails.filter(m => !m.read && m.folder !== 'trash').length;
  const totalFlagged = mails.filter(m => m.starred && m.folder !== 'trash').length;
  const inboxUnread = mails.filter(m => m.folder === 'inbox' && !m.read).length;

  const selectMail = (m: MailMessage) => {
    setSelectedId(m.id);
    if (!m.read) {
      setMails(prev => prev.map(x => (x.id === m.id ? { ...x, read: true } : x)));
    }
  };

  const toggleRead = (id: string) => {
    setMails(prev => prev.map(m => (m.id === id ? { ...m, read: !m.read } : m)));
  };

  const toggleStar = (id: string) => {
    setMails(prev => prev.map(m => (m.id === id ? { ...m, starred: !m.starred } : m)));
  };

  const deleteMail = (id: string) => {
    setMails(prev =>
      prev
        .map(m => (m.id === id ? (m.folder === 'trash' ? null : { ...m, folder: 'trash' as const }) : m))
        .filter(Boolean) as MailMessage[]
    );
    win7Sound.play('recycle');
  };

  const markJunk = (id: string) => {
    setMails(prev => prev.map(m => (m.id === id ? { ...m, folder: 'junk' } : m)));
    notify('Windows Live Mail', '已将所选邮件移至“垃圾邮件”。', WIN7_ICONS.mail);
  };

  const markAllRead = () => {
    setMails(prev => prev.map(m => (m.folder === folder || folder === 'qv_unread' ? { ...m, read: true } : m)));
  };

  const openCompose = () => {
    setComposeTo('');
    setComposeSubject('');
    setComposeBody('');
    setComposeOpen(true);
  };

  const openReply = (m: MailMessage, prefix: string) => {
    setComposeTo(prefix === '转发: ' ? '' : m.fromEmail);
    setComposeSubject(`${prefix}${m.subject}`);
    setComposeBody(
      `\n\n------------------ 原始邮件 ------------------\n发件人: ${m.fromName} <${m.fromEmail}>\n发送时间: ${m.date}\n主题: ${m.subject}\n\n${m.body}`
    );
    setComposeOpen(true);
  };

  const handleSend = () => {
    if (!composeTo.trim()) {
      win7Sound.play('exclamation');
      notify('Windows Live Mail', '请输入收件人电子邮箱地址。', WIN7_ICONS.warning);
      return;
    }
    const now = new Date();
    const dateStr = `2016/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const sent: MailMessage = {
      id: `sent_${Date.now()}`,
      folder: 'sent',
      fromName: '我',
      fromEmail: 'user@hotmail.com',
      to: composeTo.trim(),
      subject: composeSubject.trim() || '(无主题)',
      date: dateStr,
      body: composeBody,
      read: true,
      starred: false,
    };
    setMails(prev => [sent, ...prev]);
    setComposeOpen(false);
    setComposeTo('');
    setComposeSubject('');
    setComposeBody('');
    win7Sound.play('notify');
    notify('Windows Live Mail', `邮件已发送至 ${sent.to}`, WIN7_ICONS.mail);
  };

  const handleSync = () => {
    if (offline) {
      notify('Windows Live Mail', '当前处于脱机状态，请先取消“脱机工作”。', WIN7_ICONS.mail);
      return;
    }
    setSyncing(true);
    window.setTimeout(() => {
      setSyncing(false);
      notify('Windows Live Mail', '发送/接收完成，当前没有新邮件。', WIN7_ICONS.mail);
    }, 850);
  };

  const handleMailCtx = (e: React.MouseEvent, m: MailMessage) => {
    e.preventDefault();
    e.stopPropagation();
    selectMail(m);
    openContextMenu(e.clientX, e.clientY, [
      { label: '回复(R)', bold: true, onClick: () => openReply(m, '回复: ') },
      { label: '全部回复(L)', onClick: () => openReply(m, '回复: ') },
      { label: '转发(F)', dividerAfter: true, onClick: () => openReply(m, '转发: ') },
      { label: m.read ? '标记为未读(U)' : '标记为已读(Q)', onClick: () => toggleRead(m.id) },
      { label: m.starred ? '清除标记' : '标记邮件', dividerAfter: true, onClick: () => toggleStar(m.id) },
      { label: '移至垃圾邮件(J)', onClick: () => markJunk(m.id) },
      { label: '删除(D)', onClick: () => deleteMail(m.id) },
    ]);
  };

  const folders: { id: MailMessage['folder']; label: string; icon: string }[] = [
    { id: 'inbox', label: '收件箱', icon: '/win7/mail/mail_16.png' },
    { id: 'drafts', label: '草稿', icon: '/win7/mail/draft_env_16.png' },
    { id: 'sent', label: '已发送邮件', icon: '/win7/mail/sent_env_16.png' },
    { id: 'junk', label: '垃圾邮件', icon: '/win7/mail/junk_16.png' },
    { id: 'trash', label: '已删除邮件', icon: '/win7/mail/delete_16.png' },
  ];

  const theme = RIBBON_THEMES[themeIdx];

  // Authentic Windows Live Mail 2012 Aero Glass Title Bar with Embedded Quick Access Toolbar (QAT)
  const qatTitleBar = (
    <div className="flex items-center flex-1 min-w-0 h-[28px] pr-2">
      {/* App icon + QAT buttons */}
      <div className="flex items-center gap-[1px] win7-no-drag flex-shrink-0">
        <img src={WIN7_ICONS.mail} alt="" className="w-4 h-4 object-contain mr-1" draggable={false} />
        <span className="win7-qat-sep" />
        <button
          type="button"
          className="win7-qat-btn"
          title="保存 (Ctrl+S)"
          onClick={() => notify('Windows Live Mail', '已将当前邮件保存至本地存储文件夹。', WIN7_ICONS.mail)}
        >
          <img src="/win7/mail/save_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
        </button>
        <button
          type="button"
          className="win7-qat-btn"
          title="打印 (Ctrl+P)"
          onClick={() => notify('打印', '未检测到已连接的默认打印机。')}
        >
          <img src="/win7/mail/print_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
        </button>
        <button
          type="button"
          className="win7-qat-btn"
          title="删除 (Del)"
          onClick={() => selectedMail && deleteMail(selectedMail.id)}
        >
          <img src="/win7/mail/delete_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
        </button>
        <button
          type="button"
          className="win7-qat-btn"
          title="发送/接收 (F5)"
          onClick={handleSync}
        >
          <img src="/win7/mail/sync_16.png" alt="" className={`w-4 h-4 object-contain ${syncing ? 'animate-spin' : ''}`} draggable={false} />
        </button>
        <button
          type="button"
          className="win7-qat-btn !w-[13px] text-[9px] text-[#111]"
          title="自定义快速访问工具栏"
          onClick={e => {
            openContextMenu(e.clientX, e.clientY, [
              { label: '保存', checked: true, onClick: () => {} },
              { label: '打印', checked: true, onClick: () => {} },
              { label: '删除', checked: true, onClick: () => {} },
              { label: '发送/接收', checked: true, dividerAfter: true, onClick: () => {} },
              { label: ribbonCollapsed ? '展开功能区' : '最小化功能区', onClick: () => setRibbonCollapsed(v => !v) },
            ]);
          }}
        >
          ▾
        </button>
        <span className="win7-qat-sep" />
      </div>

      {/* Aero glowing title text matching wlm_wiki.png */}
      <div className="win7-aero-title-text !pl-1">
        <span className="truncate">{folderLabelMap[folder]} - Windows Live Mail</span>
      </div>
    </div>
  );

  return (
    <Win7Window win={win} customTitleBarContent={qatTitleBar} titleBarClassName="win7-wlm-titlebar">
      <div className="flex flex-col w-full h-full bg-white text-[12px] text-black select-none relative">
        {/* Authentic Windows Live Mail 2012 Ribbon Tab Row */}
        <div
          className="win7-ribbon-tabs items-end relative"
          style={{ background: theme.tabBg, borderBottomColor: theme.border }}
        >
          {/* Royal Blue File Button with authentic WLM 2012 dropdown */}
          <div className="relative" ref={fileMenuRef}>
            <button
              type="button"
              className="win7-ribbon-file-btn flex items-center gap-1.5"
              onClick={() => setFileMenuOpen(v => !v)}
            >
              <span>文件</span>
              <span className="text-[9px] opacity-90">▾</span>
            </button>
            {fileMenuOpen && (
              <div
                className="absolute left-0 top-[24px] w-[224px] bg-[#fbfdff] border border-[#8ba2be] shadow-[0_6px_18px_rgba(0,0,0,0.28)] z-50 py-1 text-[12px]"
                style={{ borderRadius: '0 3px 3px 3px' }}
              >
                {[
                  { icon: '/win7/mail/new_email_32.png', label: '新建电子邮件', action: openCompose },
                  { icon: '/win7/mail/save_32.png', label: '保存', action: () => notify('Windows Live Mail', '邮件已保存。', WIN7_ICONS.mail) },
                  { icon: '/win7/mail/print_32.png', label: '打印', action: () => notify('打印', '未检测到默认打印机。') },
                  { icon: '/win7/mail/work_offline_32.png', label: offline ? '切换为联机工作' : '脱机工作', action: () => setOffline(v => !v) },
                  { icon: '/win7/mail/account_props_32.png', label: '选项 (邮件 / 帐户)', action: () => setRibbonTab('accounts') },
                ].map(item => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setFileMenuOpen(false);
                      item.action();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[#dcebfc] text-left text-[#1e395b]"
                  >
                    <img src={item.icon} alt="" className="w-5 h-5 object-contain" />
                    <span>{item.label}</span>
                  </button>
                ))}
                <div className="my-1 border-t border-[#d8e3f0]" />
                <button
                  type="button"
                  onClick={() => closeWindow(win.id)}
                  className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[#dcebfc] text-left text-[#1e395b]"
                >
                  <img src="/win7/mail/delete_16.png" alt="" className="w-4 h-4 object-contain ml-0.5" />
                  <span>退出 Windows Live Mail</span>
                </button>
              </div>
            )}
          </div>

          {(
            [
              { id: 'home', label: '主页' },
              { id: 'folder', label: '文件夹' },
              { id: 'view', label: '视图' },
              { id: 'accounts', label: '帐户' },
            ] as const
          ).map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setRibbonTab(t.id);
                setRibbonCollapsed(false);
              }}
              className={`win7-ribbon-tab ${ribbonTab === t.id && !ribbonCollapsed ? 'active' : ''}`}
            >
              {t.label}
            </button>
          ))}

          {/* Right side: Minimize Ribbon chevron & real Help icon matching wlm_wiki.png */}
          <div className="ml-auto flex items-center gap-1 pb-[3px]">
            <button
              type="button"
              onClick={() => setRibbonCollapsed(v => !v)}
              title={ribbonCollapsed ? '展开功能区' : '最小化功能区'}
              className="w-5 h-5 rounded-[2px] hover:bg-white/70 border border-transparent hover:border-[#b7cce2] flex items-center justify-center text-[#1e395b] text-[10px]"
            >
              {ribbonCollapsed ? '⌄' : '⌃'}
            </button>
            <button
              type="button"
              onClick={() => notify('Windows Live Mail 帮助', 'Windows Live Mail 2012 (版本 16.4.3528.0331)\nMicrosoft Windows Essentials 2012', WIN7_ICONS.mail)}
              title="Windows Live Mail 帮助 (F1)"
              className="w-5 h-5 rounded-[2px] hover:bg-white/70 border border-transparent hover:border-[#b7cce2] flex items-center justify-center"
            >
              <img src="/win7/mail/help_16.png" alt="帮助" className="w-4 h-4 object-contain" draggable={false} />
            </button>
          </div>
        </div>

        {/* Authentic Windows Live Mail 2012 Multi-Color 3D Scenic Ribbon */}
        {!ribbonCollapsed && (
          <div
            className="win7-ribbon-body !min-h-[88px] !py-[3px] !px-2 !gap-1 overflow-x-auto"
            style={{ background: theme.bodyBg, borderBottomColor: theme.border }}
          >
            {ribbonTab === 'home' && (
              <>
                {/* Group 1: 新建 (New) */}
                <div className="win7-ribbon-group !px-1.5">
                  <div className="flex items-start gap-0.5">
                    <button type="button" className="win7-ribbon-btn !px-1.5 whitespace-nowrap" onClick={openCompose}>
                      <img src="/win7/mail/new_email_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="leading-[13px] text-[11px]">电子邮件</span>
                    </button>
                    <button
                      type="button"
                      className="win7-ribbon-btn !px-1.5 whitespace-nowrap"
                      onClick={() => {
                        setComposeTo('');
                        setComposeSubject('分享照片');
                        setComposeBody('附件为刚刚拍摄的照片，请查收。');
                        setComposeOpen(true);
                      }}
                    >
                      <img src="/win7/mail/photo_email_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="leading-[13px] text-[11px]">照片邮件</span>
                    </button>
                    <button
                      type="button"
                      className="win7-ribbon-btn !px-1.5 whitespace-nowrap"
                      onClick={openCompose}
                    >
                      <img src="/win7/mail/items_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="leading-[13px] text-[11px]">项目 ▾</span>
                    </button>
                  </div>
                  <div className="win7-ribbon-group-title">新建</div>
                </div>

                {/* Group 2: 删除 (Delete) */}
                <div className="win7-ribbon-group !px-1.5">
                  <div className="flex items-start gap-0.5">
                    <button
                      type="button"
                      className="win7-ribbon-btn !px-1.5 whitespace-nowrap disabled:opacity-40"
                      disabled={!selectedMail}
                      onClick={() => selectedMail && markJunk(selectedMail.id)}
                    >
                      <img src="/win7/mail/junk_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="leading-[13px] text-[11px]">垃圾邮件 ▾</span>
                    </button>
                    <button
                      type="button"
                      className="win7-ribbon-btn !px-1.5 whitespace-nowrap disabled:opacity-40"
                      disabled={!selectedMail}
                      onClick={() => selectedMail && deleteMail(selectedMail.id)}
                    >
                      <img src="/win7/mail/delete_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="leading-[13px] text-[11px]">删除</span>
                    </button>
                  </div>
                  <div className="win7-ribbon-group-title">删除</div>
                </div>

                {/* Group 3: 回复 (Respond) */}
                <div className="win7-ribbon-group !px-1.5">
                  <div className="flex items-start gap-0.5">
                    <button
                      type="button"
                      className="win7-ribbon-btn !px-1.5 whitespace-nowrap disabled:opacity-40"
                      disabled={!selectedMail}
                      onClick={() => selectedMail && openReply(selectedMail, '回复: ')}
                    >
                      <img src="/win7/mail/reply_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="leading-[13px] text-[11px]">回复</span>
                    </button>
                    <button
                      type="button"
                      className="win7-ribbon-btn !px-1.5 whitespace-nowrap disabled:opacity-40"
                      disabled={!selectedMail}
                      onClick={() => selectedMail && openReply(selectedMail, '回复: ')}
                    >
                      <img src="/win7/mail/reply_all_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="leading-[13px] text-[11px]">全部回复</span>
                    </button>
                    <button
                      type="button"
                      className="win7-ribbon-btn !px-1.5 whitespace-nowrap disabled:opacity-40"
                      disabled={!selectedMail}
                      onClick={() => selectedMail && openReply(selectedMail, '转发: ')}
                    >
                      <img src="/win7/mail/forward_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="leading-[13px] text-[11px]">转发</span>
                    </button>
                    <button
                      type="button"
                      className="win7-ribbon-btn !px-1.5 whitespace-nowrap"
                      onClick={() => notify('Windows Live Messenger', '正在联机服务不可用，请使用 QQ 与好友即时通讯。', WIN7_ICONS.mail)}
                    >
                      <img src="/win7/mail/im_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="leading-[13px] text-[11px]">即时消息</span>
                    </button>
                  </div>
                  <div className="win7-ribbon-group-title">回复</div>
                </div>

                {/* Group 4: 操作 (Actions) — 3 big 32x32 + 2 stacked columns of 16x16 matching wlm_wiki.png */}
                <div className="win7-ribbon-group !px-1.5">
                  <div className="flex items-start gap-0.5">
                    <button
                      type="button"
                      className="win7-ribbon-btn !px-1.5 whitespace-nowrap"
                      onClick={() => {
                        setShowCalendarPane(true);
                        if (selectedMail) {
                          setTodayEvents(prev => [...prev, selectedMail.subject.slice(0, 18)]);
                          notify('日历', '已将该邮件主题添加到今天日程。', WIN7_ICONS.mail);
                        }
                      }}
                    >
                      <img src="/win7/mail/add_cal_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="leading-[12px] text-[11px] text-center">添加到<br />日历</span>
                    </button>
                    <button
                      type="button"
                      className="win7-ribbon-btn !px-1.5 whitespace-nowrap disabled:opacity-40"
                      disabled={!selectedMail}
                      onClick={() => selectedMail && toggleRead(selectedMail.id)}
                    >
                      <img src="/win7/mail/unread_read_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="leading-[13px] text-[11px]">未读/已读 ▾</span>
                    </button>
                    <button
                      type="button"
                      className="win7-ribbon-btn !px-1.5 whitespace-nowrap disabled:opacity-40"
                      disabled={!selectedMail}
                      onClick={() => selectedMail && notify('移动到', `请选择 "${selectedMail.subject}" 的目标文件夹。`, WIN7_ICONS.mail)}
                    >
                      <img src="/win7/mail/move_to_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="leading-[13px] text-[11px]">移动到</span>
                    </button>

                    {/* Stacked 16x16 Column 1: Flag / Watch / Encoding */}
                    <div className="flex flex-col justify-center gap-[1px] pl-0.5">
                      <button
                        type="button"
                        className="win7-ribbon-sm-btn"
                        disabled={!selectedMail}
                        onClick={() => selectedMail && toggleStar(selectedMail.id)}
                      >
                        <img src="/win7/mail/flag_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>标记</span>
                      </button>
                      <button
                        type="button"
                        className="win7-ribbon-sm-btn"
                        onClick={() => notify('监视会话', '已将当前会话加入监视列表。', WIN7_ICONS.mail)}
                      >
                        <img src="/win7/mail/watch_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>监视</span>
                      </button>
                      <button
                        type="button"
                        className="win7-ribbon-sm-btn"
                        onClick={() => notify('编码', '当前邮件字符集：Unicode (UTF-8)', WIN7_ICONS.mail)}
                      >
                        <img src="/win7/mail/encoding_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>编码 ▾</span>
                      </button>
                    </div>

                    {/* Stacked 16x16 Column 2: Copy to / Copy / Find */}
                    <div className="flex flex-col justify-center gap-[1px] pl-0.5">
                      <button
                        type="button"
                        className="win7-ribbon-sm-btn"
                        disabled={!selectedMail}
                        onClick={() => selectedMail && notify('复制到', '已复制邮件副本到剪贴板。', WIN7_ICONS.mail)}
                      >
                        <img src="/win7/mail/copy_to_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>复制到</span>
                      </button>
                      <button
                        type="button"
                        className="win7-ribbon-sm-btn"
                        disabled={!selectedMail}
                        onClick={() => {
                          if (selectedMail && navigator.clipboard) {
                            navigator.clipboard.writeText(selectedMail.body).catch(() => {});
                          }
                          notify('Windows Live Mail', '已复制邮件文本。', WIN7_ICONS.mail);
                        }}
                      >
                        <img src="/win7/mail/copy_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>复制</span>
                      </button>
                      <button
                        type="button"
                        className="win7-ribbon-sm-btn"
                        onClick={() => {
                          const input = document.getElementById('wlm-search-input') as HTMLInputElement | null;
                          input?.focus();
                        }}
                      >
                        <img src="/win7/mail/find_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>查找 ▾</span>
                      </button>
                    </div>
                  </div>
                  <div className="win7-ribbon-group-title">操作</div>
                </div>

                {/* Group 5: 工具 (Tools) */}
                <div className="win7-ribbon-group !px-1.5">
                  <div className="flex items-start gap-0.5">
                    <button type="button" className="win7-ribbon-btn !px-1.5 whitespace-nowrap" onClick={handleSync}>
                      <img src="/win7/mail/send_receive_32.png" alt="" className={`w-8 h-8 object-contain ${syncing ? 'animate-pulse' : ''}`} draggable={false} />
                      <span className="leading-[13px] text-[11px]">{syncing ? '同步中' : '发送/接收 ▾'}</span>
                    </button>
                    <button
                      type="button"
                      className={`win7-ribbon-btn !px-1.5 whitespace-nowrap ${offline ? 'active' : ''}`}
                      onClick={() => setOffline(v => !v)}
                    >
                      <img
                        src={offline ? '/win7/mail/work_online_32.png' : '/win7/mail/work_offline_32.png'}
                        alt=""
                        className="w-8 h-8 object-contain"
                        draggable={false}
                      />
                      <span className="leading-[13px] text-[11px]">{offline ? '联机工作' : '脱机工作'}</span>
                    </button>
                    <button
                      type="button"
                      className="win7-ribbon-btn !px-1.5 whitespace-nowrap"
                      onClick={() => notify('Microsoft 帐户', '当前已登录：user@hotmail.com', WIN7_ICONS.mail)}
                    >
                      <img src="/win7/mail/sign_in_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span className="leading-[13px] text-[11px]">登录</span>
                    </button>
                  </div>
                  <div className="win7-ribbon-group-title">工具</div>
                </div>
              </>
            )}

            {ribbonTab === 'folder' && (
              <>
                <div className="win7-ribbon-group !px-2">
                  <div className="flex items-start gap-1">
                    <button type="button" className="win7-ribbon-btn" onClick={() => notify('新建文件夹', '当前帐户不支持在脱机演示模式下新建服务器文件夹。', WIN7_ICONS.mail)}>
                      <img src="/win7/mail/new_folder_32.png" alt="" className="w-8 h-8 object-contain" />
                      <span className="text-[11px]">新建文件夹</span>
                    </button>
                    <button type="button" className="win7-ribbon-btn" onClick={handleSync}>
                      <img src="/win7/mail/folder_sync_32.png" alt="" className="w-8 h-8 object-contain" />
                      <span className="text-[11px]">同步文件夹</span>
                    </button>
                  </div>
                  <div className="win7-ribbon-group-title">文件夹</div>
                </div>
                <div className="win7-ribbon-group !px-2">
                  <div className="flex items-start gap-1">
                    <button type="button" className="win7-ribbon-btn" onClick={markAllRead}>
                      <img src="/win7/mail/mark_all_read_32.png" alt="" className="w-8 h-8 object-contain" />
                      <span className="text-[11px]">全部标为已读</span>
                    </button>
                    <button
                      type="button"
                      className="win7-ribbon-btn"
                      onClick={() => {
                        setMails(prev => prev.filter(m => m.folder !== 'trash'));
                        notify('Windows Live Mail', '已清空“已删除邮件”文件夹。', WIN7_ICONS.mail);
                      }}
                    >
                      <img src="/win7/mail/empty_folder_32.png" alt="" className="w-8 h-8 object-contain" />
                      <span className="text-[11px]">清空已删除</span>
                    </button>
                  </div>
                  <div className="win7-ribbon-group-title">操作</div>
                </div>
              </>
            )}

            {ribbonTab === 'view' && (
              <>
                <div className="win7-ribbon-group !px-2">
                  <div className="flex items-start gap-1">
                    <button
                      type="button"
                      className={`win7-ribbon-btn ${showCalendarPane ? 'active' : ''}`}
                      onClick={() => setShowCalendarPane(v => !v)}
                    >
                      <img src="/win7/mail/reading_pane_32.png" alt="" className="w-8 h-8 object-contain" />
                      <span className="text-[11px]">日历窗格</span>
                    </button>
                    <button type="button" className="win7-ribbon-btn" onClick={() => setSortAsc(v => !v)}>
                      <img src="/win7/mail/sort_32.png" alt="" className="w-8 h-8 object-contain" />
                      <span className="text-[11px]">{sortAsc ? '按日期升序' : '按日期降序'}</span>
                    </button>
                    <button type="button" className="win7-ribbon-btn" onClick={() => setThemeIdx(i => (i + 1) % RIBBON_THEMES.length)}>
                      <img src="/win7/mail/theme_color_32.png" alt="" className="w-8 h-8 object-contain" />
                      <span className="text-[11px]">颜色 ({theme.name})</span>
                    </button>
                  </div>
                  <div className="win7-ribbon-group-title">布局与外观</div>
                </div>
              </>
            )}

            {ribbonTab === 'accounts' && (
              <div className="win7-ribbon-group !px-2">
                <div className="flex items-start gap-1">
                  <button type="button" className="win7-ribbon-btn" onClick={() => notify('添加电子邮件帐户', '已配置 Hotmail (user@hotmail.com) ActiveSync 同步。', WIN7_ICONS.mail)}>
                    <img src="/win7/mail/add_account_32.png" alt="" className="w-8 h-8 object-contain" />
                    <span className="text-[11px]">电子邮件</span>
                  </button>
                  <button type="button" className="win7-ribbon-btn" onClick={() => notify('帐户属性', '服务器：m.hotmail.com\n协议：Exchange ActiveSync (SSL)\n状态：已联机', WIN7_ICONS.mail)}>
                    <img src="/win7/mail/account_props_32.png" alt="" className="w-8 h-8 object-contain" />
                    <span className="text-[11px]">属性</span>
                  </button>
                  <button type="button" className="win7-ribbon-btn" onClick={handleSync}>
                    <img src="/win7/mail/send_receive_32.png" alt="" className="w-8 h-8 object-contain" />
                    <span className="text-[11px]">发送/接收</span>
                  </button>
                </div>
                <div className="win7-ribbon-group-title">帐户</div>
              </div>
            )}
          </div>
        )}

        {/* Authentic 4-Column Windows Live Mail 2012 Workspace */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Pane 1: Quick Views + Folder Tree + 5 Bottom Switchers */}
          <div
            className="w-[162px] flex-shrink-0 border-r border-[#c8d6e6] flex flex-col pt-2 pb-1 px-1"
            style={{ background: 'linear-gradient(180deg, #fafcfe 0%, #f1f6fc 100%)' }}
          >
            {/* Quick Views (快速视图) */}
            <div className="px-2 py-0.5 text-[11.5px] font-semibold text-[#1c4b85]">快速视图</div>
            <div className="flex flex-col gap-[1px] mb-2">
              <div
                onClick={() => setFolder('qv_unread')}
                className={`flex items-center gap-1.5 pl-4 pr-2 h-[22px] rounded-[2px] cursor-pointer text-[11.5px] ${
                  folder === 'qv_unread'
                    ? 'bg-[#d5e8fa] border border-[#8bb4dc] font-semibold text-[#0c315d]'
                    : 'hover:bg-[#e5f1fc] border border-transparent text-[#222]'
                }`}
              >
                <img src="/win7/mail/unread_env_16.png" alt="" className="w-3.5 h-3.5 object-contain flex-shrink-0" />
                <span className="truncate">未读电子邮件</span>
                {totalUnread > 0 && <span className="text-[#0055aa] font-bold">({totalUnread})</span>}
              </div>
              <div
                onClick={() => setFolder('qv_flagged')}
                className={`flex items-center gap-1.5 pl-4 pr-2 h-[22px] rounded-[2px] cursor-pointer text-[11.5px] ${
                  folder === 'qv_flagged'
                    ? 'bg-[#d5e8fa] border border-[#8bb4dc] font-semibold text-[#0c315d]'
                    : 'hover:bg-[#e5f1fc] border border-transparent text-[#222]'
                }`}
              >
                <img src="/win7/mail/flag_16.png" alt="" className="w-3.5 h-3.5 object-contain flex-shrink-0" />
                <span className="truncate">已标记邮件</span>
                {totalFlagged > 0 && <span className="text-[#0055aa] font-bold">({totalFlagged})</span>}
              </div>
              <div
                onClick={() => notify('快速视图', '当前没有未读 RSS 源。', WIN7_ICONS.mail)}
                className="flex items-center gap-1.5 pl-4 pr-2 h-[22px] rounded-[2px] cursor-pointer text-[11.5px] hover:bg-[#e5f1fc] border border-transparent text-[#444]"
              >
                <img src="/win7/mail/feeds_16.png" alt="" className="w-3.5 h-3.5 object-contain flex-shrink-0" />
                <span className="truncate">未读源</span>
              </div>
            </div>

            {/* Account Section */}
            <div className="px-2 py-0.5 text-[11.5px] font-semibold text-[#1c4b85] truncate">Hotmail (user)</div>
            <div className="flex flex-col gap-[1px]">
              {folders.map(f => {
                const unreadCount = mails.filter(m => m.folder === f.id && !m.read).length;
                const totalCount = mails.filter(m => m.folder === f.id).length;
                return (
                  <div
                    key={f.id}
                    onClick={() => setFolder(f.id)}
                    className={`flex items-center gap-1.5 pl-3.5 pr-2 h-[22px] rounded-[2px] cursor-pointer text-[11.5px] ${
                      folder === f.id
                        ? 'bg-[#d5e8fa] border border-[#8bb4dc] font-semibold text-[#0c315d]'
                        : 'hover:bg-[#e5f1fc] border border-transparent text-[#222]'
                    }`}
                  >
                    <img src={f.icon} alt="" className="w-3.5 h-3.5 object-contain flex-shrink-0" />
                    <span className="flex-1 truncate">{f.label}</span>
                    {f.id === 'inbox' && unreadCount > 0 ? (
                      <span className="text-[11px] font-bold text-[#0055aa]">({unreadCount})</span>
                    ) : totalCount > 0 ? (
                      <span className="text-[10.5px] text-gray-500">{totalCount}</span>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div className="px-2 pt-2.5 text-[11.5px] font-semibold text-[#1c4b85]">发件箱</div>

            {/* Bottom 5 WLM 2012 Switchers matching wlm_wiki.png */}
            <div className="mt-auto border-t border-[#d0dceb] pt-1.5 flex flex-col gap-[1px]">
              {(
                [
                  { id: 'mail', label: '邮件', icon: '/win7/mail/mail_16.png' },
                  { id: 'calendar', label: '日历', icon: '/win7/mail/calendar_16.png' },
                  { id: 'contacts', label: '联系人', icon: '/win7/mail/contacts_16.png' },
                  { id: 'feeds', label: '源', icon: '/win7/mail/feeds_16.png' },
                  { id: 'newsgroups', label: '新闻组', icon: '/win7/mail/newsgroups_16.png' },
                ] as const
              ).map(sw => (
                <div
                  key={sw.id}
                  onClick={() => {
                    setActiveSwitcher(sw.id);
                    if (sw.id === 'calendar') setShowCalendarPane(true);
                    else if (sw.id !== 'mail') notify('Windows Live Mail', `当前在离线演示模式下默认展示“邮件”视图。`, WIN7_ICONS.mail);
                  }}
                  className={`win7-wlm-switcher ${activeSwitcher === sw.id ? 'active' : ''}`}
                >
                  <img src={sw.icon} alt="" className="w-4 h-4 object-contain flex-shrink-0" draggable={false} />
                  <span>{sw.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Pane 2: Message List with TOP Search Box (matching wlm_wiki.png!) */}
          <div className="w-[264px] flex-shrink-0 border-r border-[#c8d6e6] bg-white flex flex-col min-h-0">
            {/* Search box inside Pane 2 */}
            <div className="px-2 py-1.5 bg-[#f4f8fc] border-b border-[#dde6f0]">
              <div className="flex items-center bg-white border border-[#a9bdd4] focus-within:border-[#3c7fb1] rounded-[2px] px-2 h-[22px]">
                <input
                  id="wlm-search-input"
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="搜索邮件"
                  className="flex-1 bg-transparent border-none outline-none text-[11.5px] text-black italic focus:not-italic placeholder:text-[#6f839c]"
                />
                <img src="/win7/mail/find_16.png" alt="" className="w-3.5 h-3.5 object-contain opacity-80 flex-shrink-0" />
              </div>
            </div>

            {/* Sort Header Row */}
            <div className="px-2.5 py-1 bg-white border-b border-[#e2e9f2] text-[11px] text-[#3a5575] flex items-center justify-between">
              <span>按日期排序 (对话) ▾</span>
              <button
                type="button"
                onClick={() => setSortAsc(v => !v)}
                className="bg-transparent border-none text-[11px] text-[#3a5575] hover:text-[#0055aa] cursor-pointer px-1"
              >
                {sortAsc ? '升序 ↑' : '降序 ↓'}
              </button>
            </div>

            {/* Message Items */}
            <div className="flex-1 overflow-y-auto has-scrollbar p-1 space-y-0.5">
              {folderMails.length === 0 ? (
                <div className="p-6 text-center text-gray-500 text-[11.5px]">此文件夹中没有邮件。</div>
              ) : (
                folderMails.map(m => {
                  const isSel = selectedMail?.id === m.id;
                  return (
                    <div
                      key={m.id}
                      onClick={() => selectMail(m)}
                      onContextMenu={e => handleMailCtx(e, m)}
                      className={`px-2 py-1.5 cursor-pointer rounded-[2px] border transition-colors ${
                        isSel
                          ? 'border-[#8eb8e0]'
                          : 'border-transparent hover:bg-[#eef6ff] hover:border-[#cde1f5]'
                      }`}
                      style={
                        isSel
                          ? { background: 'linear-gradient(to bottom, #e5f1fc 0%, #cde4fa 100%)' }
                          : undefined
                      }
                    >
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <img
                          src={
                            !m.read
                              ? '/win7/mail/unread_env_16.png'
                              : m.replied
                              ? '/win7/mail/replied_16.png'
                              : '/win7/mail/mail_16.png'
                          }
                          alt=""
                          className="w-3.5 h-3.5 object-contain flex-shrink-0"
                        />
                        <span className={`flex-1 truncate text-[11.5px] ${m.read ? 'font-normal text-[#222]' : 'font-bold text-[#000]'}`}>
                          {m.subject}
                        </span>
                        <span className="text-[10.5px] text-[#5c6f84] flex-shrink-0">{m.date.slice(5, 10)}</span>
                      </div>
                      <div className="flex items-center justify-between pl-5 gap-1">
                        <span className={`truncate text-[11px] ${m.read ? 'text-[#555]' : 'text-[#004c99] font-medium'}`}>
                          {m.fromName}
                        </span>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {m.attachment && (
                            <img src="/win7/mail/attach_16.png" alt="附件" className="w-3.5 h-3.5 object-contain" />
                          )}
                          <img
                            src="/win7/mail/flag_16.png"
                            alt="标记"
                            className={`w-3.5 h-3.5 object-contain cursor-pointer ${m.starred ? 'opacity-100' : 'opacity-20 hover:opacity-65'}`}
                            onClick={e => {
                              e.stopPropagation();
                              toggleStar(m.id);
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Pane 3: Reading Pane */}
          <div className="flex-1 bg-white flex flex-col min-h-0 overflow-hidden">
            {selectedMail ? (
              <>
                <div className="px-4 py-3 bg-white border-b border-[#d9e4f0]">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="m-0 text-[15px] font-semibold text-[#0c4a8c] leading-snug">
                      {selectedMail.subject}
                    </h3>
                    <button
                      type="button"
                      onClick={() => notify('打印', '未检测到已连接的默认打印机。')}
                      title="打印邮件"
                      className="p-1 rounded hover:bg-[#eaf3fc] flex-shrink-0"
                    >
                      <img src="/win7/mail/print_16.png" alt="打印" className="w-4 h-4 object-contain" />
                    </button>
                  </div>
                  <div className="mt-1.5 text-[11.5px] text-[#333] space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="truncate">
                        <strong className="text-[#111]">{selectedMail.fromName}</strong>{' '}
                        <span className="text-[#5c6f84]">({selectedMail.fromEmail})</span>
                        <span
                          className="ml-2 text-[#0066cc] hover:underline cursor-pointer"
                          onClick={() => notify('联系人', `已将 ${selectedMail.fromName} 添加到联系人列表。`, WIN7_ICONS.mail)}
                        >
                          添加到联系人
                        </span>
                      </div>
                      <span className="text-[#5c6f84] flex-shrink-0">{selectedMail.date}</span>
                    </div>
                    <div>
                      <span className="text-[#5c6f84]">收件人：</span>
                      <span>{selectedMail.to}</span>
                    </div>
                  </div>
                  {selectedMail.attachment && (
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] bg-[#f4f8fc] border border-[#c6d6e8] text-[11px] text-[#0055aa]">
                      <img src="/win7/mail/attach_16.png" alt="" className="w-3.5 h-3.5 object-contain" />
                      <span>{selectedMail.attachment}</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 overflow-y-auto has-scrollbar p-4 whitespace-pre-wrap text-[12.5px] leading-[1.7] text-[#222] select-text">
                  {selectedMail.body}
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-400 gap-2">
                <img src={WIN7_ICONS.mail} alt="" className="w-12 h-12 opacity-40" />
                <span>选择一封邮件以在此处阅读</span>
              </div>
            )}
          </div>

          {/* Pane 4: Optional Right Today / Mini-Calendar Strip matching wlm_wiki.png */}
          {showCalendarPane && (
            <div className="w-[162px] flex-shrink-0 border-l border-[#d0dceb] bg-[#fafcfe] flex flex-col p-2.5 text-[11px]">
              <div className="flex items-center justify-between text-[#1e4a84] font-semibold mb-1.5 px-1">
                <span className="text-[10px] text-[#6d85a3]">◂</span>
                <span>2016年12月</span>
                <span className="text-[10px] text-[#6d85a3]">▸</span>
              </div>
              <div className="grid grid-cols-7 text-center text-[10px] text-[#66788d] pb-1 border-b border-[#e1e9f3]">
                {['日', '一', '二', '三', '四', '五', '六'].map(d => (
                  <span key={d}>{d}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 text-center gap-y-0.5 pt-1 text-[10.5px]">
                {DEC_2016_WEEKS.flat().map((d, idx) => {
                  const isPrev = idx < 4;
                  const isToday = !isPrev && d === 13;
                  return (
                    <span
                      key={idx}
                      className={`py-[1px] rounded-[2px] ${
                        isToday
                          ? 'bg-[#d5e8fa] border border-[#5a96d6] font-bold text-[#004499]'
                          : isPrev
                          ? 'text-[#b0bcc9]'
                          : 'text-[#222]'
                      }`}
                    >
                      {d}
                    </span>
                  );
                })}
              </div>

              <div className="mt-4 pt-2 border-t border-[#e1e9f3] flex-1 flex flex-col">
                <div className="text-[13px] font-normal text-[#1d5494] mb-1">今天</div>
                {todayEvents.length === 0 ? (
                  <div className="text-[#6d7c8d] leading-snug">未来一个月内没有计划的事件</div>
                ) : (
                  <div className="space-y-1">
                    {todayEvents.map((ev, i) => (
                      <div key={i} className="px-1.5 py-1 bg-[#e8f2fc] border-l-2 border-[#2b7cd3] text-[#1e395b] truncate">
                        {ev}
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={e => {
                    e.preventDefault();
                    if (!quickEvent.trim()) return;
                    setTodayEvents(prev => [...prev, quickEvent.trim()]);
                    setQuickEvent('');
                  }}
                  className="mt-auto"
                >
                  <input
                    type="text"
                    value={quickEvent}
                    onChange={e => setQuickEvent(e.target.value)}
                    placeholder="键入今天的快速事件 (12/13)"
                    className="w-full h-[38px] px-1.5 py-1 bg-white border border-[#c3d3e4] rounded-[2px] text-[10.5px] text-[#333] outline-none focus:border-[#3c7fb1]"
                  />
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Authentic Windows Live Mail 2012 Status Bar */}
        <div className="win7 flex-shrink-0">
          <div className="status-bar" style={{ margin: 0, borderLeft: 0, borderRight: 0, borderBottom: 0 }}>
            <p className="status-bar-field">
              {folderMails.length} 封邮件{inboxUnread > 0 ? `，${inboxUnread} 封未读` : ''}
            </p>
            <p className="status-bar-field" style={{ flexGrow: 0, minWidth: '150px', justifyContent: 'flex-end', gap: '6px' }}>
              <span>{offline ? '正在脱机工作' : '正在联机工作'}</span>
              <img
                src={offline ? '/win7/mail/work_offline_32.png' : '/win7/mail/work_online_32.png'}
                alt=""
                className="w-3.5 h-3.5 object-contain"
              />
            </p>
          </div>
        </div>

        {/* Compose Mail Overlay Modal */}
        {composeOpen && (
          <div className="win7 absolute inset-0 bg-black/25 z-40 flex items-center justify-center p-4">
            <div className="window glass active w-[540px] max-w-full flex flex-col" style={{ margin: 0 }}>
              <div className="title-bar">
                <div className="title-bar-text">
                  <img src={WIN7_ICONS.mail} alt="" className="w-4 h-4 mr-1.5" />
                  撰写新邮件 - Windows Live Mail
                </div>
                <div className="title-bar-controls">
                  <button type="button" aria-label="Close" onClick={() => setComposeOpen(false)} />
                </div>
              </div>
              <div className="window-body p-3 bg-[#f5f8fc] flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-14 text-right text-gray-600">收件人:</span>
                  <input
                    type="text"
                    value={composeTo}
                    onChange={e => setComposeTo(e.target.value)}
                    placeholder="example@domain.com"
                    className="flex-1"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-14 text-right text-gray-600">主题:</span>
                  <input
                    type="text"
                    value={composeSubject}
                    onChange={e => setComposeSubject(e.target.value)}
                    placeholder="输入邮件主题"
                    className="flex-1"
                  />
                </div>
                <textarea
                  value={composeBody}
                  onChange={e => setComposeBody(e.target.value)}
                  rows={9}
                  placeholder="在此输入邮件正文..."
                  className="w-full resize-none p-2 select-text"
                />
                <div className="flex justify-end gap-2 pt-1">
                  <button type="button" className="default" onClick={handleSend}>
                    发送
                  </button>
                  <button type="button" onClick={() => setComposeOpen(false)}>
                    取消
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Win7Window>
  );
};
