import { WIN7_ICONS as icons } from "./assets";
import type { VfsNode } from "./types";

// Virtual names and dates stay independent of the static, same-origin resource path.
const sizes: Record<string, number> = {
  "009.png": 39778,
  "012.png": 39780,
  "050.png": 35507,
  "132.png": 51213,
  "aero.zip": 349379,
  "bug.jpg": 62938,
  "calc.png": 38996,
  "cat.jpg": 24164,
  "cloud.pptx": 32219,
  "dusk.jpg": 200281,
  "eaves.jpg": 49299,
  "glass.jpg": 61382,
  "icons.jpg": 63116,
  "lake.jpg": 26704,
  "list.xlsx": 5420,
  "lotus.jpg": 32166,
  "movie.docx": 37037,
  "mp3.jpg": 56768,
  "oldfiles.zip": 35043,
  "patience.jpg": 129675,
  "print.docx": 37051,
  "rain.jpg": 34647,
  "river.jpg": 214869,
  "sea.jpg": 22904,
  "snow.jpg": 72257,
  "stairs.jpg": 38054,
  "supper.jpg": 27381,
  "taskmgr.png": 66625,
  "timetable.xlsx": 5429,
  "usb.jpg": 31331,
  "winver.png": 58706,
};
const files: VfsNode[] = [];
const desktop = "folder_desktop",
  downloads = "folder_downloads",
  docs = "folder_documents",
  photos = "folder_pictures";
function folder(
  parentId: string,
  id: string,
  name: string,
  date: string,
  readonly = false,
) {
  files.push({
    parentId,
    id,
    name,
    modifiedAt: date,
    icon: icons.folder,
    type: "folder",
    sizeBytes: 0,
    readonly,
  });
  return id;
}
const phone = folder(photos, "phone_16", "手机导出", "2016/11/19 22:06");
const screens = folder(photos, "qq_captures", "QQ截图", "2016/12/04 15:33");
const backgrounds = folder(
  photos,
  "wallpaper_16",
  "桌面壁纸",
  "2016/02/15 12:10",
);
const loose = folder(downloads, "aero_icons", "Win7图标", "2016/07/09 12:12");
const old = folder("d_backup", "card_dcim", "100CANON", "2016/10/09 16:31");
const local = folder(
  folder("user_home", "appdata", "AppData", "2016/01/10 12:42", true),
  "local",
  "Local",
  "2016/01/10 12:42",
  true,
);
folder(local, "local_temp", "Temp", "2016/09/07 13:40", true);
folder("c_windows", "system32", "System32", "2016/11/16 03:10", true);
function file(parentId: string, key: string, name: string, modifiedAt: string) {
  const mode = ["docx", "xlsx", "pptx"].indexOf(key.split(".").pop()!);
  const archive = key.endsWith(".zip"),
    mediaUrl = "/keepsakes/" + key;
  const type = archive ? "archive" : mode >= 0 ? "document" : "image";
  const icon = archive
    ? "/winrar/rar.png"
    : mode >= 0
      ? ["/office/wps.png", "/office/et.png", "/office/wpp.png"][mode]
      : mediaUrl;
  files.push({
    id: "media_" + key,
    parentId,
    name,
    type,
    modifiedAt,
    mediaUrl,
    icon,
    sizeBytes: sizes[key],
  });
}
files.push({
  id: "snap_1",
  parentId: phone,
  name: "吃饭啦.jpg",
  type: "image",
  mediaUrl: "/edition/1.jpg",
  icon: "/edition/1.jpg",
  sizeBytes: 28543,
  modifiedAt: "2016/11/18 19:21",
});
files.push({
  id: "snap_2",
  parentId: phone,
  name: "海边_副本.jpg",
  type: "image",
  mediaUrl: "/edition/2.jpg",
  icon: "/edition/2.jpg",
  sizeBytes: 26419,
  modifiedAt: "2016/11/18 19:22",
});
files.push({
  id: "snap_3",
  parentId: downloads,
  name: "表情_发呆.jpg",
  type: "image",
  mediaUrl: "/edition/3.jpg",
  icon: "/edition/3.jpg",
  sizeBytes: 17848,
  modifiedAt: "2016/11/18 19:23",
});
files.push({
  id: "snap_4",
  parentId: phone,
  name: "20161007_192115.jpg",
  type: "image",
  mediaUrl: "/edition/4.jpg",
  icon: "/edition/4.jpg",
  sizeBytes: 34163,
  modifiedAt: "2016/11/18 19:24",
});
files.push({
  id: "snap_5",
  parentId: phone,
  name: "IMG_20161021_120241.jpg",
  type: "image",
  mediaUrl: "/edition/5.jpg",
  icon: "/edition/5.jpg",
  sizeBytes: 39161,
  modifiedAt: "2016/11/18 19:25",
});
files.push({
  id: "snap_6",
  parentId: phone,
  name: "mmexport1479234352.jpg",
  type: "image",
  mediaUrl: "/edition/6.jpg",
  icon: "/edition/6.jpg",
  sizeBytes: 33673,
  modifiedAt: "2016/11/18 19:26",
});
files.push({
  id: "snap_7",
  parentId: phone,
  name: "雨.jpg",
  type: "image",
  mediaUrl: "/edition/7.jpg",
  icon: "/edition/7.jpg",
  sizeBytes: 53181,
  modifiedAt: "2016/11/18 19:27",
});
files.push({
  id: "snap_8",
  parentId: phone,
  name: "IMG_20161102_170638.jpg",
  type: "image",
  mediaUrl: "/edition/8.jpg",
  icon: "/edition/8.jpg",
  sizeBytes: 27163,
  modifiedAt: "2016/11/18 19:28",
});
files.push({
  id: "snap_9",
  parentId: backgrounds,
  name: "蓝天草地.jpg",
  type: "image",
  mediaUrl: "/edition/9.jpg",
  icon: "/edition/9.jpg",
  sizeBytes: 38606,
  modifiedAt: "2016/11/18 19:29",
});
file(desktop, "cat.jpg", "未命名.jpg", "2016/09/16 17:12");
file(desktop, "list.xlsx", "清单(2).xlsx", "2016/11/18 22:05");
file(desktop, "calc.png", "QQ截图20161209190928.png", "2016/12/09 19:09");
file(photos, "river.jpg", "IMG_0473.JPG", "2016/10/03 11:35");
file(photos, "lotus.jpg", "荷花.jpg", "2016/06/25 14:46");
file(photos, "snow.jpg", "冬天_副本.jpg", "2016/02/02 20:23");
file(photos, "sea.jpg", "IMG_20160911_153512.jpg", "2016/09/11 15:35");
file(photos, "dusk.jpg", "IMG_20161108_175443.jpg", "2016/11/08 17:54");
file(phone, "stairs.jpg", "IMG_20160529_083051.jpg", "2016/05/29 08:30");
file(phone, "supper.jpg", "IMG_20160613_121202.jpg", "2016/06/13 12:12");
file(phone, "rain.jpg", "IMG_20160809_184836.jpg", "2016/08/09 18:48");
file(phone, "usb.jpg", "mmexport1478527359000.jpg", "2016/11/07 22:02");
file(old, "eaves.jpg", "IMG_0451.JPG", "2016/10/02 14:41");
file(screens, "taskmgr.png", "QQ截图20161012215810.png", "2016/10/12 21:58");
file(screens, "winver.png", "QQ截图20160416101241.png", "2016/04/16 10:12");
file(screens, "patience.jpg", "纸牌.jpg", "2016/11/23 20:06");
file(backgrounds, "glass.jpg", "蓝色梦幻.jpg", "2016/02/15 12:10");
file(backgrounds, "bug.jpg", "清新护眼壁纸.jpg", "2016/02/15 12:11");
file(downloads, "lake.jpg", "20130515_223428_01.jpg", "2016/04/21 12:13");
file(
  downloads,
  "mp3.jpg",
  "TB2gtVNmpXXXXaZXXXXXXXXXXXX.jpg",
  "2016/07/12 21:07",
);
file(downloads, "icons.jpg", "效果预览.jpg", "2016/07/09 12:09");
file(downloads, "aero.zip", "Aero透明图标32枚.zip", "2016/07/09 12:08");
for (const k of ["009", "012", "050", "132"])
  file(loose, k + ".png", k + ".png", "2016/07/09 12:13");
file(downloads, "timetable.xlsx", "课程表模板.xlsx", "2016/09/03 10:42");
file("desk_misc", "cloud.pptx", "云的种类.pptx", "2016/09/21 20:02");
file(docs, "movie.docx", "借用清单.docx", "2016/11/17 17:06");
file(docs, "print.docx", "打印价格.docx", "2016/11/18 10:21");
file("d_backup", "oldfiles.zip", "活动资料_备份.zip", "2016/11/19 18:35");
function text(parentId: string, name: string, date: string, body: string) {
  const content = body.replace(/\n/g, "\r\n");
  files.push({
    id: "note_" + name,
    name,
    parentId,
    type: "text",
    icon: icons.notepadDoc,
    content,
    modifiedAt: date,
    sizeBytes: new TextEncoder().encode(content).length,
  });
}
text(
  desktop,
  "新建文本文档 (3).txt",
  "2016/12/05 20:11",
  "二楼复印机要选手动双面\n\nA4  210×297\n照片  6寸  10.2×15.2\n\n换一根长点的线试试",
);
text(
  docs,
  "报价-旧.csv",
  "2016/08/15 11:04",
  "项目,规格,数量,单价,备注\n相纸,6寸,50,0.45,光面\n卡纸,A4,10,0.7,浅灰\n塑封,6寸,3,1.5,\n挂绳,白色,6,1.2,",
);
text(
  docs,
  "做法.txt",
  "2016/04/26 18:58",
  "可乐鸡翅\n\n鸡中翅十个，生抽两勺，姜切片。\n两边各划两刀，下锅煎到发黄。倒可乐差不多没过就行。\n小火十五分钟，最后别走开，一收汁就容易糊。",
);
text(
  downloads,
  "使用说明.txt",
  "2016/07/09 12:08",
  "透明图标 PNG 格式，解压后使用。\n预览图只有一张，图标是单独的文件。\n直接在白底上看，有些边缘会不太明显。",
);
text(
  "d_software",
  "player.ini",
  "2016/10/17 23:04",
  "[Player]\nVolume=62\nRepeat=0\nLastPath=D:\\Music\\\n[Skin]\nName=BlueGlass\nShowLyrics=1",
);
text(
  "d_backup",
  "同步记录.log",
  "2016/11/19 22:12",
  "2016-11-19 22:08:07  检测到可移动磁盘\n2016-11-19 22:08:11  DCIM\\\\Camera\n2016-11-19 22:12:04  复制结束，已跳过同名文件 2 个",
);
text(
  "folder_music",
  "试听列表.m3u",
  "2016/09/04 16:32",
  "#EXTM3U\n#EXTINF:5,Windows 7 启动音效\nWindows 7 启动音效.wav\n#EXTINF:2,Windows 通知音\nWindows 通知音.wav",
);
text(
  "folder_videos",
  "字幕测试.srt",
  "2016/05/22 13:02",
  "1\n00:00:02,000 --> 00:00:04,500\n前面就到了。\n\n2\n00:00:06,200 --> 00:00:09,000\n等等，那边好像还在下雨。",
);
text(
  "desk_misc",
  "电脑入门.txt",
  "2016/09/28 09:15",
  "1. 新建一个目录，复制两份文件。\n2. 比较复制和移动后原文件的位置。\n3. 显示扩展名，再把列表保存到文本。",
);
text(
  "d_backup",
  "索引.bak",
  "2016/03/10 09:58",
  "[2015]\n照片：光盘 1、光盘 2\n驱动：光盘 3\n\n[2016]\n七月份的压缩包在旧硬盘。",
);
export const keepsakes = files;
export function exportFile(node: VfsNode) {
  const a = document.createElement("a");
  a.download = node.name;
  const url =
    node.mediaUrl ??
    URL.createObjectURL(
      new Blob([node.bytes ?? node.content ?? ""], {
        type: node.bytes
          ? "application/octet-stream"
          : "text/plain;charset=utf-8",
      }),
    );
  a.href = url;
  a.click();
  if (!node.mediaUrl) setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function openBundledFile(
  path: string,
  name: string,
  open: (file: File) => void,
  fail: () => void,
) {
  const controller = new AbortController();
  async function fetchFile() {
    if (
      !path.startsWith("/keepsakes/") ||
      !Object.hasOwn(sizes, path.slice(11))
    )
      throw Error("Unknown resource");
    const response = await fetch(path, { signal: controller.signal });
    if (!response.ok) throw Error("Missing asset");
    const blob = await response.blob();
    if (!controller.signal.aborted)
      open(new File([blob], name, { type: blob.type }));
  }
  fetchFile().catch(() => {
    if (!controller.signal.aborted) fail();
  });
  return () => controller.abort();
}
