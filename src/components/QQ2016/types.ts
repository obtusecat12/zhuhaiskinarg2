export interface Contact {
  id: string;
  name: string;
  avatar: string;
  signature: string;
  status: "online" | "qme" | "busy" | "away" | "offline" | "invisible";
  messages: Message[];
  unreadCount?: number;
  members?: string[];
  count?: string;
  updated?: number;
  lastMsgTime?: string;
}

export interface Message {
  id: string;
  sender: "me" | "them";
  content: string;
  time: string;
  isImage?: boolean;
  author?: string;
  fileId?: string;
  nudge?: boolean;
  sent?: boolean;
  color?: string;
  size?: number;
}

export const USER_INFO = {
  name: "随便看看",
  avatar: "/edition/3.jpg",
  signature: "",
  qqNumber: "10****36",
  gender: "",
  age: "",
  zodiac: "",
  location: "",
  status: "online" as const,
};
const friends = [
  [
    "wei",
    "阿伟",
    "4",
    "五黑差一，来个辅助",
    "在不在啊，晚上来两把？",
    "几点",
    "八点老地方",
    "online",
  ],
  [
    "sky",
    "晴天ゞ",
    "2",
    "一半晴朗，一半自由",
    "海边拍的，没加滤镜",
    "好看啊 还有原图没",
    "有啊 我传空间了",
    "qme",
  ],
  [
    "furry",
    "锅盖儿",
    "6",
    "家里又多了个拆迁队长",
    "你看它又在门口等吃的",
    "哈哈哈",
    "一听见塑料袋就来",
    "online",
  ],
  [
    "hoop",
    "小马",
    "8",
    "睡醒了去打球",
    "今天场地没人",
    "你们先去吧",
    "行 我带球",
    "away",
  ],
  [
    "tea",
    "巷口小卖部",
    "5",
    "充话费 代收快递",
    "门口新开的小店还可以",
    "这是什么面",
    "番茄鸡蛋的，六块",
    "busy",
  ],
  [
    "rain",
    "木棉",
    "7",
    "下雨天，听歌天",
    "又下雨啦",
    "带伞没",
    "在车上了",
    "offline",
  ],
  [
    "cat",
    "喵了个咪",
    "1",
    "铲屎官一枚",
    "它睡着了。。。",
    "这也能睡",
    "饭盆都收不走",
    "online",
  ],
  [
    "pc",
    "老周装机",
    "9",
    "电脑维修，清灰换硅脂",
    "桌面壁纸发你了",
    "收到了 谢啦",
    "不客气",
    "offline",
  ],
] as const;
export const INITIAL_CONTACTS: Contact[] = friends.map(
  ([id, name, img, signature, a, b, c, status], i) => ({
    id,
    name,
    avatar: "/edition/" + img + ".jpg",
    status,
    signature,
    lastMsgTime: i < 3 ? "10:3" + (4 - i) : "昨天",
    unreadCount: i === 1 ? 1 : 0,
    messages: [a, "/edition/" + img + ".jpg", b, c].map((content, j) => ({
      id: id + j,
      sender: j === 2 ? "me" : "them",
      content,
      time: "10:" + (31 - i + j),
      isImage: j === 1,
    })),
  }),
);
