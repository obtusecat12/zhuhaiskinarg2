import { INITIAL_CONTACTS, type Contact, type Message } from "./types";
export const faces: Record<string, string> = {
  微笑: "weixiao",
  撇嘴: "piezui",
  发呆: "fadai",
  得意: "deyi",
  流泪: "liulei",
  害羞: "haixiu",
  闭嘴: "bizui",
  睡: "shui",
  大哭: "daku",
  尴尬: "ganga",
  发怒: "fanu",
  调皮: "tiaopi",
  呲牙: "ciya",
  惊讶: "jingya",
  难过: "nanguo",
  酷: "ku",
  冷汗: "lenghan",
  抓狂: "zhuakuang",
  吐: "tu",
  偷笑: "touxiao",
  可爱: "keai",
  白眼: "baiyan",
  傲慢: "aoman",
  困: "kun",
  惊恐: "jingkong",
  流汗: "liuhan",
  憨笑: "hanxiao",
  奋斗: "fendou",
  疑问: "yiwen",
  嘘: "xu",
  晕: "yun",
  敲打: "qiaoda",
  再见: "zaijian",
  擦汗: "cahan",
  抠鼻: "koubi",
  鼓掌: "guzhang",
  坏笑: "huaixiao",
  哈欠: "haqian",
  委屈: "weiqu",
  可怜: "kelian",
  西瓜: "xigua",
  咖啡: "kafei",
  玫瑰: "meigui",
  爱心: "aixin",
  蛋糕: "dangao",
  强: "qiang",
  握手: "woshou",
  胜利: "shengli",
  抱拳: "baoquan",
  OK: "ok",
};
export const faceURL = (name: string) =>
  "/win7/qq/faces/" + faces[name] + ".gif";
export const groups: Contact[] = [
  [
    "badminton",
    "周末羽毛球",
    "14/48",
    "周六下午三点，二号场，记得带球。",
    ["小马", "阿新", "木棉", "晴天ゞ", "豆沙包"],
    [
      "这星期还打吗",
      "订好场了，还是老地方",
      "我带两筒球",
      "[OK] 加我一个",
      "三点啊 别又两点就去了[呲牙]",
    ],
  ],
  [
    "team",
    "开黑小分队",
    "4/5",
    "晚上八点上歪歪，先到的建房间。",
    ["阿伟", "小马", "锅盖儿", "阿新"],
    [
      "人呢人呢",
      "更新还有十分钟",
      "先把语音开了",
      "今天我打野啊",
      "差个辅助，谁来？",
    ],
  ],
  [
    "market",
    "二手闲置交流",
    "18/126",
    "买卖双方请当面验货。",
    ["老周装机", "小北", "锅盖儿", "巷口小卖部", "大鱼"],
    [
      "有没有人出个显示器",
      "多大的",
      "22寸左右的就行",
      "我这有一台，晚点发图",
      "顺便求一对小音箱",
    ],
  ],
].map(
  ([id, name, count, signature, members, lines]: [
    string,
    string,
    string,
    string,
    string[],
    string[],
  ]) => ({
    id,
    name,
    count,
    signature,
    members,
    avatar: "/win7/qq/tab_group_selected.png",
    status: "online",
    lastMsgTime: "昨天",
    messages: lines.map((content, i) => ({
      id: id + i,
      content,
      sender: "them",
      author: members[[0, 1, 2, 3, 0][i]],
      time: "昨天 20:" + (12 + i),
    })),
  }),
);
const pictures: Record<string, string> = {
  sky: "sea",
  rain: "rain",
  cat: "cat",
  pc: "glass",
  tea: "supper",
};
const extra: Record<string, string[]> = {
  wei: [
    "我把那破鼠标换了",
    "给你看看，灯还能变色[呲牙]",
    "这灯晚上不晃眼么",
    "亮度能调啊",
  ],
  sky: ["等会儿我看看", "拍了好多张", "压缩完好糊，给你发原图吧"],
  furry: ["拆家第一名", "这眼神[偷笑]"],
  cat: ["换了个地方睡", "哈哈 这一小团[可爱]"],
  rain: ["雨停了叫我", "路上还堵着呢"],
  pc: ["蓝色的那张有吗", "有，等下"],
  hoop: ["昨天打到几点", "天黑就回来了"],
  tea: ["今天吃的啥", "看图看图"],
};
export const initial = [
  ...INITIAL_CONTACTS.map((c) => {
    const lines = extra[c.id];
    const old = lines.map((content, i): Message => ({
      id: c.id + "old" + i,
      sender:
        i === (c.id === "wei" ? 2 : ["cat", "furry"].includes(c.id) ? 1 : 0)
          ? "me"
          : "them",
      content,
      time: "前天 19:" + (32 + i),
    }));
    const messages = c.messages.map((m, i) => ({
      ...m,
      content:
        m.isImage && pictures[c.id]
          ? "/keepsakes/" + pictures[c.id] + ".jpg"
          : m.content,
      time: "昨天 " + m.time,
    }));
    if (c.id === "wei") {
      old.splice(2, 0, { ...messages[1], time: "前天 19:33" });
      messages.splice(1, 1, {
        id: "invite",
        sender: "them",
        content: "我们四个人了 就差你了[偷笑]",
        time: "昨天 10:31",
      });
    }
    if (c.id === "sky")
      messages.push({
        id: "link",
        sender: "them",
        content: "顺便帮我挑一张壁纸呗 http://desk.zol.com.cn/",
        time: "昨天 10:33",
      });
    return { ...c, lastMsgTime: "昨天", messages: [...old, ...messages] };
  }),
  ...groups,
];
export function preview(m?: Message) {
  return !m
    ? ""
    : (m.author ? m.author + "：" : "") +
        (m.isImage ? "[图片]" : m.fileId ? "[文件] " + m.content : m.content);
}
export function reply(
  c: Contact,
  text: string,
  kind: Partial<Message> = {},
): Partial<Message> | undefined {
  if (c.status === "offline") return;
  const n = c.messages.filter((m) => m.sender === "me").length;
  const author = c.members?.[n % c.members.length];
  const say = (content: string) => ({ content, author });
  if (kind.nudge) return say("干嘛呀 吓我一跳[惊讶]");
  if (kind.isImage || kind.fileId)
    return say(kind.isImage ? "看到了[呲牙]" : "收到，我等下打开看看");
  if (/拜拜|下了|晚安|回头聊/.test(text)) return say("好，回头聊[再见]");
  if (/在吗|在不|在么|在嘛|你好|^hi$|^嗨/i.test(text))
    return say(
      c.status === "busy"
        ? "在忙呢 你先说"
        : c.id === "wei"
          ? "在啊，正等你呢[呲牙]"
          : "在的，怎么啦",
    );
  if (/图|照片|原图|壁纸|猫|狗/.test(text)) {
    const pic = c.messages.find((m) => m.isImage);
    if (pic) return { content: pic.content, isImage: true, author };
  }
  if (/几点|时间|什么时候/.test(text))
    return say(
      (
        {
          wei: "八点啊，别迟到[呲牙]",
          team: "8点，先更新客户端啊",
          badminton: "周六下午三点，二号场",
          hoop: "五点半吧，还能打一小时",
          tea: "开到晚上十点",
        } as Record<string, string>
      )[c.id] || "等我到家，晚点跟你说",
    );
  if (/不了|不去|没空|不打/.test(text)) return say("行，那下次再约吧");
  if (/谢谢|谢了/.test(text)) return say("客气啥[握手]");
  if (/哈哈|\[呲牙\]|233/.test(text)) return say("[偷笑][偷笑]");
  const choices: Record<string, string[]> = {
    wei: ["你先上，我去倒杯水", "等会儿拉你", "进了喊我一声啊[OK]"],
    sky: ["我再翻翻相册", "发空间里了，看看呗", "好呀~"],
    furry: ["刚遛完回来", "它又饿了。。。"],
    hoop: ["行啊，老地方", "球给你留着"],
    tea: ["好嘞", "路上慢点"],
    cat: ["刚才又睡着啦", "哈哈哈[可爱]"],
    team: ["我开好房了", "先进语音"],
    badminton: ["算你一个", "记得带拍啊"],
    market: ["我帮你问问", "成色怎么样？"],
  };
  const opts = choices[c.id] || ["好嘞", "知道啦"];
  return say(opts[n % opts.length]);
}
export const chatKey = "desktop2016.qq.history.v2";
export function restore(): Contact[] {
  try {
    const data = JSON.parse(localStorage.getItem(chatKey) || "{}");
    return initial
      .map((c) => {
        const item = data[c.id];
        if (!item || !Array.isArray(item.log)) return c;
        const log: Message[] = item.log.filter(
          (m: Message) =>
            m &&
            typeof m.time === "string" &&
            typeof m.content === "string" &&
            (!m.isImage ||
              /^\/(edition|keepsakes|win7)\/[\w./-]+$/.test(m.content) ||
              /^data:image\/(png|jpeg|webp|gif);base64,/.test(m.content)),
        );
        return {
          ...c,
          unreadCount: item.unread,
          lastMsgTime: log.at(-1)?.time || c.lastMsgTime,
          messages: [...c.messages, ...log],
          updated: item.updated || 0,
        };
      })
      .sort((a, b) => (b.updated || 0) - (a.updated || 0));
  } catch {
    return initial;
  }
}
