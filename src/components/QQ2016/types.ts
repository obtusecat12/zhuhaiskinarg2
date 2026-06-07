export interface Contact {
  id: string;
  name: string;
  avatar: string;
  signature: string;
  status: "online" | "qme" | "busy" | "away" | "offline" | "invisible";
  messages: Message[];
  unreadCount?: number;
  lastMsgTime?: string;
}

export interface Message {
  id: string;
  sender: "me" | "them";
  content: string;
  time: string;
  isImage?: boolean;
}

export const USER_INFO = {
  name: "ZAN神233",
  avatar:
    "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80", 
  signature: "北工大金鼎公寓5号楼，LOL一区双排求带飞……👻",
  qqNumber: "482910542",
  gender: "male",
  age: 20,
  zodiac: "天蝎座",
  location: "北京 石景山",
  status: "online" as const,
};

export const INITIAL_CONTACTS: Contact[] = [
  {
    id: "xiaozhang",
    name: "浩子 (宿舍二床)",
    avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=120&auto=format&fit=crop", 
    signature: "守望先锋真好玩，今晚有无开黑的老哥？🎮",
    status: "online",
    lastMsgTime: "10:30",
    unreadCount: 0,
    messages: [
      { id: "s1", sender: "them", content: "胖哥，醒了没？去不去一食堂吃板面啊？[流鼻涕]", time: "10:25" },
      { id: "s2", sender: "me", content: "不起不起，昨天熬夜写图形学作业太困了，你帮我带一碗呗？", time: "10:27" },
      {
        id: "s3",
        sender: "them",
        content: "行，给你带个大碗加加蛋。刘老师那班会你去吗，听说要催大创的立项表了。",
        time: "10:28",
      },
      { id: "s4", sender: "me", content: "去去去，我把咱们寝室那个排课系统交上去就行了。几点开始来着？", time: "10:30" },
    ],
  },
  {
    id: "xiaoli",
    name: "刘雅婷",
    avatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop", 
    signature: "高数和离散数学都要及格啊……保佑！🙏",
    status: "online",
    lastMsgTime: "09:48",
    unreadCount: 1,
    messages: [
      { id: "e1", sender: "them", content: "李东洋，你《操作系统》的实验报告写得怎么样了啊？可以发我参考一下吗？", time: "09:40" },
      {
        id: "e2",
        sender: "me",
        content: "写完了。你哪部分没写出来？那个虚拟内存调页算法？",
        time: "09:42",
      },
      {
        id: "e3",
        sender: "them",
        content: "对呀，那个FIFO和LRU的模拟一直越界报错，人都看傻了，找不出bug。😭",
        time: "09:45",
      },
      {
        id: "e4",
        sender: "me",
        content: "等我爬起来把报告文档发你，你先对着看看代码逻辑。",
        time: "09:48",
      },
    ],
  },
  {
    id: "mami",
    name: "老妈",
    avatar:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop", 
    signature: "家和万事兴",
    status: "online",
    lastMsgTime: "Oct 1",
    unreadCount: 0,
    messages: [
      {
        id: "m1",
        sender: "them",
        content: "东洋，最近北京降温了没有？记得把棉袄从箱子里翻出来晒晒，别冻着。",
        time: "Oct 1 09:00",
      },
      {
        id: "m2",
        sender: "me",
        content: "知道啦妈，我刚跟室友去超市买了棉被，不冷。",
        time: "Oct 1 09:05",
      },
      {
        id: "m3",
        sender: "them",
        content: "那就好。在外面多吃点好的，钱不够了就给妈打电话。听你爸说你最近学习挺辛苦的，别太累了。",
        time: "Oct 1 09:10",
      },
    ],
  },
  {
    id: "xiaojie",
    name: "阿杰 (一区钻五)",
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop", 
    signature: "S6总决赛RNG加油！小虎冲啊！⚽",
    status: "away",
    lastMsgTime: "Yesterday",
    unreadCount: 0,
    messages: [
      {
        id: "j1",
        sender: "them",
        content: "胖哥东洋，今晚走着？网吧五连坐搞起来，带我上一波分！",
        time: "Yesterday 18:03",
      },
      {
        id: "j2",
        sender: "me",
        content: "走起！等我把手头这行代码调通了，昨晚写得全是bug。",
        time: "Yesterday 18:05",
      },
      {
        id: "j3",
        sender: "them",
        content: "哈哈，不愧是北工大第一妖姬，那晚上七点我们在西街避风塘网吧门口集合，谁不来谁是狗！",
        time: "Yesterday 18:08",
      },
    ],
  },
  {
    id: "prof_liu",
    name: "高数-刘老师",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&auto=format&fit=crop", 
    signature: "格物致知，知行合一",
    status: "busy",
    lastMsgTime: "Monday",
    unreadCount: 0,
    messages: [
      {
        id: "l1",
        sender: "them",
        content: "李东洋同学，上一次你们寝室提交的大学生数学建模大赛的报名表，信息有一处填错了。",
        time: "Monday 14:20",
      },
      {
        id: "l2",
        sender: "me",
        content: "好的刘老师，真是不好意思。那我现在重新改一下，打印完送到您办公室可以吗？",
        time: "Monday 14:25",
      },
      {
        id: "l3",
        sender: "them",
        content: "今天下午我都在广学楼503，你直接送过来就行。",
        time: "Monday 14:28",
      },
    ],
  },
];
