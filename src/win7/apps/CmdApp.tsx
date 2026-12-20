import React, { useState, useRef, useEffect } from 'react';
import { useOS } from '../OSContext';
import { WinWindow } from '../types';
import { getNodePathString } from '../vfs';

export const CmdApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { vfs, windows, closeWindow, openApp, settings } = useOS();
  const [cwdId, setCwdId] = useState('user_home');
  const [fgColor, setFgColor] = useState('#cccccc');
  const [input, setInput] = useState('');
  const [lines, setLines] = useState<string[]>([
    'Microsoft Windows [版本 6.1.7601]',
    '版权所有 (c) 2009 Microsoft Corporation。保留所有权利。',
    '',
  ]);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [lines]);

  const cwdPath = getNodePathString(vfs, cwdId);

  const runCommand = (raw: string) => {
    const cmdLine = raw.trim();
    const out: string[] = [`${cwdPath}>${raw}`];
    if (!cmdLine) {
      setLines(prev => [...prev, ...out]);
      return;
    }

    const parts = cmdLine.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ');

    switch (cmd) {
      case 'help':
        out.push(
          '有关某个命令的详细信息，请键入 HELP 命令名',
          'CLS            清除屏幕。',
          'COLOR          设置默认控制台前景颜色 (例如: color 0a, color 07)。',
          'DATE           显示当前系统日期。',
          'DIR            显示目录中的文件和子目录列表。',
          'CD             更改当前目录 (例如: cd 桌面, cd ..)。',
          'TYPE           显示文本文件的内容。',
          'IPCONFIG       显示 Windows IP 网络配置。',
          'PING           向远程主机发送 ICMP 回显请求。',
          'TASKLIST       显示当前正在运行的进程列表。',
          'SYSTEMINFO     显示关于计算机和系统的详细信息。',
          'WHOAMI         显示当前用户名。',
          'VER            显示 Windows 版本。',
          'WINVER         打开「关于 Windows」对话框。',
          'EXIT           退出 CMD.EXE 程序。'
        );
        break;
      case 'cls':
        setLines([]);
        return;
      case 'ver':
        out.push('', 'Microsoft Windows [版本 6.1.7601]');
        break;
      case 'winver':
        openApp('winver');
        out.push('正在打开 关于 Windows...');
        break;
      case 'whoami':
        out.push('win7-pc\\administrator');
        break;
      case 'date':
        out.push(`当前日期: 2016/12/13 周二`);
        break;
      case 'time':
        out.push(`当前时间: ${new Date().toTimeString().slice(0, 8)}.42`);
        break;
      case 'echo':
        out.push(arg);
        break;
      case 'color': {
        const map: Record<string, string> = {
          '0a': '#00ff66',
          '0b': '#38e8ff',
          '0c': '#ff5555',
          '0e': '#ffee55',
          '0f': '#ffffff',
          '07': '#cccccc',
        };
        if (map[arg.toLowerCase()]) {
          setFgColor(map[arg.toLowerCase()]);
        } else {
          out.push('支持示例: color 0a (黑底绿字), color 0b, color 0e, color 07 (默认)');
        }
        break;
      }
      case 'dir': {
        const children = vfs.filter(n => n.parentId === cwdId);
        out.push(` 驱动器 C 中的卷是 Windows 7`, ` ${cwdPath} 的目录`, '');
        children.forEach(c => {
          const tag = c.type === 'folder' || c.type === 'drive' ? '<DIR>     ' : String(c.sizeBytes).padStart(10, ' ');
          out.push(`${c.modifiedAt}    ${tag}  ${c.name}`);
        });
        out.push(`               ${children.length} 个项目`);
        break;
      }
      case 'cd': {
        if (!arg || arg === '.') break;
        if (arg === '..') {
          const cur = vfs.find(n => n.id === cwdId);
          if (cur?.parentId) setCwdId(cur.parentId);
          break;
        }
        const target = vfs.find(
          n => n.parentId === cwdId && (n.type === 'folder' || n.type === 'drive') && n.name.toLowerCase() === arg.toLowerCase()
        );
        if (target) setCwdId(target.id);
        else out.push('系统找不到指定的路径。');
        break;
      }
      case 'type': {
        const target = vfs.find(n => n.parentId === cwdId && n.name.toLowerCase() === arg.toLowerCase());
        if (target && target.content) {
          out.push(...target.content.split('\n'));
        } else {
          out.push('系统找不到指定的文件。');
        }
        break;
      }
      case 'ipconfig':
        out.push(
          '',
          'Windows IP 配置',
          '',
          '无线局域网适配器 无线网络连接:',
          `   连接特定的 DNS 后缀 . . . . . . . : ${settings.activeWifi}.local`,
          '   本地链接 IPv6 地址. . . . . . . . : fe80::a812:4c21:90f3:1b22%11',
          `   IPv4 地址 . . . . . . . . . . . . : ${settings.wifiConnected ? '192.168.0.108' : '媒体已断开'}`,
          '   子网掩码  . . . . . . . . . . . . : 255.255.255.0',
          '   默认网关. . . . . . . . . . . . . : 192.168.0.1'
        );
        break;
      case 'ping': {
        const host = arg || 'www.baidu.com';
        out.push(
          `正在 Ping ${host} [119.75.217.109] 具有 32 字节的数据:`,
          '来自 119.75.217.109 的回复: 字节=32 时间=18ms TTL=54',
          '来自 119.75.217.109 的回复: 字节=32 时间=21ms TTL=54',
          '来自 119.75.217.109 的回复: 字节=32 时间=19ms TTL=54',
          '数据包: 已发送 = 3，已接收 = 3，丢失 = 0 (0% 丢失)'
        );
        break;
      }
      case 'tasklist':
        out.push(
          '映像名称                       PID 会话名              内存使用',
          '========================= ======== ================ ===========',
          'System Idle Process              0 Services                24 K',
          'explorer.exe                  1840 Console             42,612 K',
          'dwm.exe                       1624 Console             31,420 K',
          'QQ.exe                        3412 Console             98,320 K',
          ...windows.map((w, i) => `${(w.appId + '.exe').padEnd(25, ' ')} ${String(4100 + i * 124).padStart(8, ' ')} Console             ${(18 + i * 7)},420 K`)
        );
        break;
      case 'systeminfo':
        out.push(
          '主机名:           WIN7-PC',
          'OS 名称:          Microsoft Windows 7 旗舰版',
          'OS 版本:          6.1.7601 Service Pack 1 Build 7601',
          '系统型号:         ThinkPad E450',
          '处理器:           Intel(R) Core(TM) i5-4210M CPU @ 2.60GHz',
          '物理内存总量:     8,192 MB',
          '时区:             (UTC+08:00) 北京，重庆，香港特别行政区，乌鲁木齐'
        );
        break;
      case 'exit':
        closeWindow(win.id);
        return;
      default:
        out.push(`'${parts[0]}' 不是内部或外部命令，也不是可运行的程序或批处理文件。`);
    }

    setLines(prev => [...prev, ...out, '']);
  };

  return (
    <div
      className="w-full h-full bg-black overflow-y-auto has-scrollbar p-2 select-text"
      style={{
        color: fgColor,
        fontFamily: '"Consolas", "SimSun", monospace',
        fontSize: '13px',
        lineHeight: 1.4,
      }}
      onClick={() => inputRef.current?.focus()}
    >
      {lines.map((line, i) => (
        <div key={i} className="whitespace-pre-wrap break-all">
          {line || '\u00A0'}
        </div>
      ))}
      <div className="flex items-center">
        <span className="whitespace-pre">{cwdPath}&gt;</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          autoFocus
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              runCommand(input);
              setInput('');
            }
          }}
          className="flex-1 bg-transparent border-none outline-none !p-0 !m-0"
          style={{ color: fgColor, fontFamily: 'inherit', fontSize: 'inherit', boxShadow: 'none' }}
          spellCheck={false}
        />
      </div>
      <div ref={endRef} />
    </div>
  );
};
