export interface SearchResultItem {
  title: string;
  snippet: string;
  url: string;
  dateStr: string;
  isSpecial?: boolean;
}

// 30 classic websites of the 2000s and 2012 era
export const WEBSITES = [
  { name: "360doc个人图书馆", domain: "www.360doc.com" },
  { name: "和讯网新闻联播", domain: "news.hexun.com" },
  { name: "中华网科技频道", domain: "tech.china.com" },
  { name: "17k小说网手机端", domain: "www.17k.com" },
  { name: "起点中文网官方", domain: "www.qidian.com" },
  { name: "红袖添香小说家", domain: "www.hongxiu.com" },
  { name: "电脑之家PChome", domain: "www.pchome.net" },
  { name: "IT168评测中心", domain: "www.it168.com" },
  { name: "西西软件园官方", domain: "www.cr173.com" },
  { name: "第一视频新闻网", domain: "www.v1.cn" },
  { name: "天极网游戏频道", domain: "www.yesky.com" },
  { name: "3DM游戏网汉化", domain: "www.3dmgame.com" },
  { name: "游民星空单机站", domain: "www.gamersky.com" },
  { name: "华军软件园下载", domain: "www.onlinedown.net" },
  { name: "机锋网安卓论坛", domain: "bbs.gfan.com" },
  { name: "安卓网软件专区", domain: "www.hiapk.com" },
  { name: "威锋论坛iPhone", domain: "bbs.feng.com" },
  { name: "多玩游戏网主页", domain: "www.duowan.com" },
  { name: "绿色软件联盟站", domain: "www.xdowns.com" },
  { name: "非凡软件下载站", domain: "www.crsky.com" },
  { name: "豆丁网学术文档", domain: "www.docin.com" },
  { name: "卡饭安全技术坛", domain: "bbs.kafan.cn" },
  { name: "泡泡网硬件数码", domain: "www.pcpop.com" },
  { name: "中关村在线手机", domain: "www.zol.com.cn" },
  { name: "太平洋电脑网硬", domain: "www.pconline.com.cn" },
  { name: "新浪博客精品爆", domain: "blog.sina.com.cn" },
  { name: "百度知道生活助手", domain: "zhidao.baidu.com" },
  { name: "百度贴吧精品热", domain: "tieba.baidu.com" },
  { name: "天涯社区网络家", domain: "bbs.tianya.cn" },
  { name: "猫扑大杂烩BT版", domain: "dzh.mop.com" }
];

// Special keywords of Baike for the murder mystery
export const BAIKE_KEYWORDS = ["珠海", "412", "刘铮铮", "刘欣悦", "蒋阳宏", "剥皮", "海天大厦"];

export const BAIKE_FAKE_RESULT: SearchResultItem = {
  title: "<b>4·12海天大厦事件</b>_百度百科",
  snippet: "<b>4·12海天大厦事件</b>（4·12 Haitian Building Incident），指2001年4月发生于广东省珠海市的一起特大恶性刑事案件。该案件涉及宏大建设集团...",
  url: "http://baike.baidu.com/view/412.htm",
  dateStr: "2009-08-14",
  isSpecial: true
};

// Deterministic hash function to make sure same query always produces identical results
export const getDeterministicHash = (str: string): number => {
  let hash = 5381;
  const lowerStr = str.toLowerCase().trim();
  for (let i = 0; i < lowerStr.length; i++) {
    hash = ((hash << 5) + hash) + lowerStr.charCodeAt(i);
  }
  return Math.abs(hash);
};

// Dynamic search terms high-fidelity highlight function
export const highlightKeywords = (text: string, query: string): string => {
  if (!query || !query.trim()) return text;
  
  const escapeRegExp = (string: string) => {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  };

  // Split query into keywords (avoid small fragments and special punctuation)
  const terms = query.split(/[\s,，.。+_\-|]+/).filter(t => t.length > 0);
  const uniqueTerms = Array.from(new Set([query.trim(), ...terms]));
  
  // Sort by length descending to do larger replacements first
  uniqueTerms.sort((a, b) => b.length - a.length);
  
  let highlighted = text;
  
  for (const term of uniqueTerms) {
    if (term.length === 0) continue;
    try {
      const escaped = escapeRegExp(term);
      const regex = new RegExp(`(${escaped})`, 'gi');
      
      // Temporarily use special unique placeholders to prevent re-highlighting tags
      highlighted = highlighted.replace(regex, 'em_start$1em_end');
    } catch (e) {
      // Ignore regex failures
    }
  }
  
  highlighted = highlighted
    .replace(/em_start/g, '<em>')
    .replace(/em_end/g, '</em>');
    
  return highlighted;
};

// Curated 2012 Real-World Search Database
export const getCuratedResults = (query: string): SearchResultItem[] | null => {
  const q = query.toLowerCase().trim();

  const hasKeywords = (keywords: string[]) => {
    return keywords.some(k => q.includes(k) || k.includes(q));
  };

  // 1. world end / 2012 / Maya
  if (hasKeywords(["2012", "世界末日", "末日", "玛雅", "玛雅人", "玛雅历", "玛雅预言", "三天黑夜", "诺亚方舟"])) {
    return [
      {
        title: "玛雅预言“2012世界末日”是真的吗？科学家辟谣 - 腾讯科技",
        snippet: "随着2012年12月21日的临近，关于玛雅预言中所描述的‘世界末日’谣言愈演愈烈。NASA科学家公开辟谣称所谓的三天黑夜纯属子虚乌有，希望广大群众不信谣不传谣。太阳12月22日依然照常升起...",
        url: "http://tech.qq.com/a/20121115/000213.htm",
        dateStr: "2012-11-15"
      },
      {
        title: "【高票房推荐】电影《2012》国语中文字幕 1080P高清在线观看 - 土豆网",
        snippet: "土豆电影频道为您提供灾难科幻巨制《2012》超清完全版。末日火山爆发、海啸袭来，诺亚方舟成为人类最后的庇护所。罗兰·艾默里奇导演，约翰·库萨克主演...",
        url: "http://www.tudou.com/programs/view/m6d8f8A9/",
        dateStr: "2012-03-10"
      },
      {
        title: "末日倒计时！百度贴吧“2012吧”吧友热议如何准备末日避难 - 百度贴吧",
        snippet: "2012吧热议：如果21号真是世界末日，你需要带上哪些求生装备？有人买蜡烛，有人囤切糕，甚至有人建议联手建造诺亚方舟。进来看看神贴吧友们的神回复...",
        url: "http://tieba.baidu.com/f?kw=2012",
        dateStr: "2012-12-01"
      },
      {
        title: "2012年世界末日黑夜三天传言流播，多地市民抢购蜡烛和食盐 - 东方早报",
        snippet: "由于受到玛雅预言‘12月21日地球将迎来连续三天黑夜’谣言的影响，四川双流、江苏等全国多地超市出现抢购白蜡烛、火柴和食盐的狂潮。专家呼吁市民保持理性...",
        url: "http://www.dfdaily.com/html/2012/12/08/9079.shtml",
        dateStr: "2012-12-08"
      }
    ];
  }

  // 2. Gangnam Style
  if (hasKeywords(["style", "江南", "鸟叔", "骑马舞", "gangnam", "psy", "歌谣"])) {
    return [
      {
        title: "鸟叔PSY《江南Style》骑马舞席卷全球 YouTube点击突破9亿打破世界纪录 - 新浪娱乐",
        snippet: "新浪娱乐讯 韩国歌手鸟叔（PSY）凭借动感神曲《江南Style》及标志性‘骑马舞’风靡全球。不仅奥巴马、潘基文等政要大咖纷纷效仿，连布兰妮等欧美流行大牌也为之疯狂。2012最红神曲！",
        url: "http://ent.sina.com.cn/y/2012-11-28/1042.shtml",
        dateStr: "2012-11-28"
      },
      {
        title: "【超清MV】PSY - GANGNAM STYLE (江南Style) 高清中文字幕 - 优酷视频",
        snippet: "优酷娱乐专区提供鸟叔招牌骑马舞《江南Style》原版官方MV超轻播放，神曲副歌极具洗脑效果。Oppa Gangnam style! 戴墨镜摇摆起来，体验纯粹的解压和快乐吧...",
        url: "http://v.youku.com/v_show/id_XNDI5NTg0Mjg4.html",
        dateStr: "2012-07-15"
      },
      {
        title: "江南style MP3手机铃声 经典最火爆彩铃完全版免费下载 - 铃声之家",
        snippet: "2012最热门手机彩铃《江南style》高潮部分128K MP3下载，已经过专业淡入淡出处理，无爆音，完美适配iPhone 4S、小米M2、三星等各品牌智能机型，让你的来电拉风无比。",
        url: "http://www.ringhome.com/ring/20121102.shtml",
        dateStr: "2012-11-02"
      },
      {
        title: "吐槽：各种版本《江南Style》神级改编，雪姨、客家、理工男版大比拼 - 猫扑大杂烩",
        snippet: "江南style彻底被国内网友玩坏了！继雪姨版‘贱人Style’后，又有客家话版和清华理工男版闪亮登场。快来膜拜一下高材生用代码与物理电磁波弹奏的科技级骑马舞...",
        url: "http://dzh.mop.com/topic/read_1102943.html",
        dateStr: "2012-10-18"
      }
    ];
  }

  // 3. Xiaomi
  if (hasKeywords(["小米", "雷军", "米2", "m2", "1999", "小米手机", "xiaomi"])) {
    return [
      {
        title: "雷军正式发布小米手机2（M2）：超级APQ8064四核仅售1999元！ - 泡泡网",
        snippet: "为发烧而生！2012年8月16日，雷军在北京798亲自主持首发小米手机2（M2）新品大秀。搭载28纳米高通APQ8064四核、2GB运存、防指纹背壳，性价比再次颠覆行业想象力限制。",
        url: "http://www.pcpop.com/doc/0/825/8256.shtml",
        dateStr: "2012-08-16"
      },
      {
        title: "小米手机2（M2）首轮5万台抢购倒计时：抢购秘籍与网络加速脚本推荐 - 手机中国",
        snippet: "小米手机2将于今天中午12点正式开放公开秒杀，服务器预估将再次陷入瘫痪。手机中国特邀‘米粉’代表撰写终极秒杀指南：使用极速浏览器、彻底清空系统缓存能提升两倍成功率...",
        url: "http://www.cnmo.com/news/198751.html",
        dateStr: "2012-10-30"
      },
      {
        title: "【深度评测】1999元四核神器？小米手机2（M2）工程机第一手严苛拆解 - 中关村在线",
        snippet: "中关村在线评测室：备受关注的小米手机2跑分到底有多高？我们通过深度拆解其主板芯片，发现APQ8064发热控制良好，2GB超大RAM在大型安卓游戏及多任务切换上如丝般顺滑...",
        url: "http://mobile.zol.com.cn/317/31754.html",
        dateStr: "2012-08-25"
      }
    ];
  }

  // 4. WeChat
  if (hasKeywords(["微信", "朋友圈", "wechat", "微信4.0", "扫码"])) {
    return [
      {
        title: "腾讯微信4.0官方最新版上线：新增朋友圈与相册功能 开启照片社交时代 - 36氪",
        snippet: "36氪消息，腾讯今日推出微信4.0大版本更新。本次更新最核心的是‘朋友圈’（Moments）以及明星相册的加入。每一位微信用户都可以分享生活瞬间，并限制只有通讯录熟人可以进行互动...",
        url: "http://36kr.com/p/109841.html",
        dateStr: "2012-04-19"
      },
      {
        title: "怎么注册微信？微信网页客户端（电脑扫码登录）完整说明书 - 百度知道",
        snippet: "最佳答案: 微信是腾讯在2011年推出、并于2012年风靡全国的智能手机聊天APP。2012年中微信加入了全新的网页版登录。只需要在电脑浏览器打开wx.qq.com，然后拿起手机扫描上面显示的二维码即可...",
        url: "http://zhidao.baidu.com/question/402941.html",
        dateStr: "2012-07-22"
      },
      {
        title: "微信总注册用户破2亿！马化腾微博发文致谢，距离上线仅20个月 - 腾讯科技",
        snippet: "腾讯官方宣布微信（WeChat）全球注册数在本周四成功超越2亿。微信正成长为移动互联网时代的巨轮，其功能也延伸出了附近的人、摇一摇、朋友圈和手机漂流瓶等社交玩法...",
        url: "http://tech.qq.com/a/20120918/0001.htm",
        dateStr: "2012-09-18"
      }
    ];
  }

  // 5. You xingfu ma
  if (hasKeywords(["幸福", "你幸福吗", "我姓曾", "曾大爷", "姓曾"])) {
    return [
      {
        title: "央视国庆特别调查“你幸福吗”爆红：‘我姓曾’成2012年度街头神回复 - 人民网",
        snippet: "人民网北京2012年10月电 CCTV新闻频道在双节期间走访基层：‘你幸福吗？’。一位正准备挑担坐车的大爷面对镜头淡定回应：‘我姓曾’。这戏剧性的画面和牛头不对马嘴的回答，瞬间成为全网讨论焦点...",
        url: "http://media.people.com.cn/n/2012/1004/c40606.html",
        dateStr: "2012-10-04"
      },
      {
        title: "【看一次笑一次】央视“你幸福吗”奇葩采访：耳朵不好、收荒匠大叔神配合 - 优酷视频",
        snippet: "优酷爆笑排行第一名：2012年央视神级快闪街头采访。大叔‘我姓曾’、捡垃圾大爷‘我不幸福，我耳朵聋’、打工小哥‘幸福不幸福得问我老板’。这才是真正最真实的群像世界...",
        url: "http://tv.sohu.com/20121005/v718.shtml",
        dateStr: "2012-10-05"
      }
    ];
  }

  // 6. Zhen Huan Zhuan
  if (hasKeywords(["甄嬛", "华妃", "孙俪", "陈建斌", "矫情", "后宫甄嬛传", "甄嬛传", "贱人就是矫情"])) {
    return [
      {
        title: "《后宫甄嬛传》霸屏热播：孙俪、陈建斌演绎极致残酷清宫斗争 - 搜狐视频独播",
        snippet: "搜狐视频为您独家奉献2012最震撼的宫廷古装剧《甄嬛传》高清全集。孙俪饰演 of 甄嬛从纯真少女历经阴谋背叛最终君临后宫，跌宕起伏的经典台词更是引爆了全民‘甄嬛体’表达风尚...",
        url: "http://tv.sohu.com/hgzhz/",
        dateStr: "2012-04-12"
      },
      {
        title: "“贱人就是矫情！” 盘点《甄嬛传》中华妃凉凉火爆网络的十大金句 - 贴吧娱乐",
        snippet: "由蒋欣饰演的‘华妃’因在剧中的嚣张跋扈却绝美痴情赢得了无数网友的推崇。其经典蔑视台词‘贱人就是矫情’被各大网络论坛制作成表情包，红遍猫扑、天涯、新浪微博...",
        url: "http://tieba.baidu.com/p/1642958288",
        dateStr: "2012-05-10"
      },
      {
        title: "甄嬛传大结局引爆泪腺，网友自创‘甄嬛体’造句大赛火热进行中 - 天涯社区",
        snippet: "本帖最后由‘碎红阁主管’于2012-05-20修改：‘方才看到各大卫视连着播大结局，真真叫人心里动容。若是在炎炎热暑，能喝上一碗冰镇酸梅汤，想必是极好的，倒也不负大好光阴...’...",
        url: "http://bbs.tianya.cn/post-ent-778841-1.shtml",
        dateStr: "2012-05-20"
      }
    ];
  }

  // 7. Voice of China
  if (hasKeywords(["好声音", "第一季好声音", "梁博", "吴莫愁", "莫愁", "吉克隽逸", "中国好声音", "李代沫", "张玮"])) {
    return [
      {
        title: "浙江卫视《中国好声音》第一季完美收官 摇滚黑马梁博斩获年度总冠军 - 浙江卫视官网",
        snippet: "2012年9月30日晚，全国瞩目的音乐选秀巨作《中国好声音》第一季总决赛在上海八万人体育馆激情唱响。黑马学员梁博凭借质朴高亢的摇滚嗓音问鼎‘年度好声音’。吴莫愁斩获亚军...",
        url: "http://www.zjstv.com/voice2012/news/1.shtml",
        dateStr: "2012-09-30"
      },
      {
        title: "【争议八卦】吴莫愁狂野台风招致部分家长恶评 吉克隽逸身价飙升传闻解密 - 搜狐娱乐",
        snippet: "搜狐娱乐独家专稿：中国好声音落下毁灭式大红，让学员们的商业价值迅速引爆。传闻吴莫愁单支广告外代言已经突破百万，而极具民族辨识度的吉克隽逸则婉拒了多间唱片巨头的签约，身价堪比一线巨星...",
        url: "http://ent.sohu.com/20121010/n3541.shtml",
        dateStr: "2012-10-10"
      },
      {
        title: "中国好声音第一季 12期全集高清音频 MP3及无损FLAC音乐打包下载 - 音乐之家",
        snippet: "提供2012浙江卫视中国好声音一整季热门歌曲精选打包。包含李代沫《我的歌声里》、张玮《High歌》、金志文《为爱痴狂》、多亮《小情歌》等超高清音质单曲，绿色免安装极速下载。",
        url: "http://www.51sing.com/download/haoshengyin2012/",
        dateStr: "2012-10-03"
      }
    ];
  }

  // 8. London Olympics
  if (hasKeywords(["奥运", "伦敦", "刘翔", "孙杨", "叶诗文", "伦敦奥运", "金牌榜", "跨栏"])) {
    return [
      {
        title: "2012年伦敦奥运会总奖牌榜：中国代表团斩获38枚金牌 稳坐世界第二 - 新浪体育",
        snippet: "新浪体育2012伦敦奥运专题：伟大的奥运征程尘埃落定！中国体育代表团豪夺38枚金牌、27枚银牌、23枚铜牌。不仅孙杨、叶诗文打破世界纪录，中国泳军和乒羽天团更是展现了无懈可击的绝对统治力...",
        url: "http://2012.sina.com.cn/medals/",
        dateStr: "2012-08-13"
      },
      {
        title: "【悲壮】刘翔伦敦奥运110米栏首轮因伤摔倒退赛，单脚跳完全程吻别栏架 - 网易体育",
        snippet: "网易体育伦敦报道：北京时间2012年8月7日，伦敦奥运赛道迎来让人心碎的一幕。110米栏预赛第一组，刘翔在第一栏跨越时跟腱断裂摔倒。然而，他挣扎起身后，用单脚蹦完了整段赛道，并深深吻别了最后一个栏架...",
        url: "http://sports.163.com/12/0807/17/889I32.shtml",
        dateStr: "2012-08-07"
      },
      {
        title: "孙杨夺得伦敦奥运男单400米自由泳冠军，打破世界纪录，中国男泳首金！ - 腾讯体育",
        snippet: "腾讯伦敦电：2012年7月29日，孙杨在男子400米自由泳决赛中发挥完美，以3分40秒14打破奥运纪录夺冠。夺冠后孙杨霸气捶水怒吼，全场观众为之起立鼓掌。这是属于中国男子游泳队的辉煌巅峰...",
        url: "http://sports.qq.com/a/20120729/000045.htm",
        dateStr: "2012-07-29"
      }
    ];
  }

  // 9. Yuanfang
  if (hasKeywords(["元芳", "你怎么看", "狄仁杰", "李元芳"])) {
    return [
      {
        title: "“元芳，你怎么看”体一夜蹿红：揭秘神探狄仁杰经典口头禅背后的流行风暴 - 天涯社区",
        snippet: "天涯杂谈焦点：‘元芳，你怎么看？’在2012年秋成为微博和各大社区最热神梗。网友针对买房买车、世界末日都习惯问上一句李元芳。扮演者张子健在接受采访时戏称，自己也没想到十年前戏里的台词能再次在网络爆红...",
        url: "http://bbs.tianya.cn/post-free-289410-1.shtml",
        dateStr: "2012-10-14"
      },
      {
        title: "李元芳：‘大人，此事定有蹊跷’。狄仁杰与李元芳经典表情包及头像大全 - 百度贴吧",
        snippet: "狄吧、微博精选2012爆笑截图：元芳：‘大人，此事定有蹊跷，背后一定有一个天大的秘密！’。狄仁杰：‘元芳，你怎么看？’。快把这些高清幽默好玩的图片带回去聊天用吧，让你的好友大开眼界！",
        url: "http://tieba.baidu.com/p/181204091",
        dateStr: "2012-10-20"
      }
    ];
  }

  // 10. Qiegao
  if (hasKeywords(["切糕", "天价切糕", "岳阳", "核桃糖"])) {
    return [
      {
        title: "岳阳警方通报新疆人因纠纷打破整车切糕最终赔偿16万元事件引争议 - 搜狐新闻",
        snippet: "搜狐新闻讯 北京时间2012年12月3日，湖南岳阳公安局公布了一起村民与切糕商贩因买卖口角导致打破切糕车，最终赔偿16万元人民币的高额民事赔偿案。该通报立刻引起全国网民哗然，对‘天价切糕’的暴利展开密集质询...",
        url: "http://news.sohu.com/20121203/n359.shtml",
        dateStr: "2012-12-03"
      },
      {
        title: "【恶搞神梗】切糕：2012年最新最炫硬通货！网友热评‘切糕恒久远、一克永流传’ - 猫扑大杂烩",
        snippet: "猫扑大杂烩爆笑收集：现在送礼不送黄金，送一盒核桃糖（俗称切糕）。听说开着装满切糕的皮卡在深圳、北京买房都不需要交首付。快来看看网友自制的买切糕神梗图，2012年底搞笑精选...",
        url: "http://dzh.mop.com/topic/read_20121204.html",
        dateStr: "2012-12-04"
      }
    ];
  }

  // 11. iPhone 5 / Jobs
  if (hasKeywords(["iphone", "苹果5", "乔布斯", "iphone5", "lightning", "苹果公司"])) {
    return [
      {
        title: "苹果发布全新iPhone 5：拉长至4寸屏、全新Lightning接口、iOS 6亮相 - 中关村在线",
        snippet: "中关村在线2012年9月13日旧金山专电 苹果公司于芳草地艺术中心召开全球发布会。iPhone 5重磅发布。机身拉长至4英寸视网膜屏幕，弃用老款30PIN使用全新正反可插闪电接口，更薄、更轻、更快...",
        url: "http://mobile.zol.com.cn/319/319324.html",
        dateStr: "2012-09-13"
      },
      {
        title: "重磅对比：iPhone 5与iPhone 4S有什么区别？哪个更值得买？ - 太平洋电脑网",
        snippet: "太平洋移动网评测：后乔布斯时代的第一部真正大作。相比上代4S，iPhone 5处理器升级为A6，宽度保持不变但拉高了比例。我们为您深度解析两款真机的屏幕色彩、外壳掉漆Bug、发热情况以及系统流畅度...",
        url: "http://mobile.pconline.com.cn/315/3154812.html",
        dateStr: "2012-09-20"
      },
      {
        title: "乔布斯逝世一周年纪念专题：改变世界的天才和他的无形帝国 - 腾讯科技专题",
        snippet: "腾讯科技2012年10月5日：今日是苹果公司前掌门人史蒂夫·乔布斯逝世一周年的纪念日。苹果主页发布了高层致敬视频，全世界粉丝依然在自发纪念这位靠工业设计与科技美学颠覆数字生活的学说传奇...",
        url: "http://tech.qq.com/jobs_memorial/",
        dateStr: "2012-10-05"
      }
    ];
  }

  // 12. Diaosi
  if (hasKeywords(["吊丝", "屌丝", "大鹏", "屌丝男士", "屌丝文化"])) {
    return [
      {
        title: "大鹏自制爆笑迷你剧《屌丝男士》第一季 柳岩、李响爆笑客串 在线合集 - 搜狐视频独播",
        snippet: "搜狐视频自制大剧《屌丝男士》由大鹏（董成鹏）自编自导自演。完美迎合当下互联网盛行的自嘲‘屌丝亚文化’。各路明星在剧中客串无厘头无节操的幽默滑稽片段，爆笑不停，诚挚奉献！",
        url: "http://tv.sohu.com/diorsman1/",
        dateStr: "2012-10-10"
      },
      {
        title: "“屌丝”爆红引深层反思：大都市奋斗青年的精神防卫性自嘲。 - 百度百科解读",
        snippet: "‘屌丝’（Diors），最初发源于百度贴吧李毅吧（帝吧）。由于其极具讽刺自嘲的生命力，迅速超越阶层，演变为2012年度最瞩目的青年文化符号。其主要反映了高房价低工资下在北上广苦苦打拼的底层青年...",
        url: "http://baike.baidu.com/view/778841.htm",
        dateStr: "2012-04-18"
      }
    ];
  }

  // 13. Mo Yan
  if (hasKeywords(["莫言", "诺贝尔", "红高粱", "檀香刑", "生死疲劳", "莫言获奖"])) {
    return [
      {
        title: "中国作家莫言荣获2012年诺贝尔文学奖！实现本土作家零的突破 - 央视网新闻",
        snippet: "北京时间2012年10月11日19时，瑞典学院正式在斯德哥尔摩宣布：将2012年诺贝尔文学奖授予中国作文章莫言。官方颁奖评词称：‘他在魔幻现实主义中将民间神话、历史以及现代融为一炉。’...",
        url: "http://news.cntv.cn/2012/10/11/ARTI.shtml",
        dateStr: "2012-10-11"
      },
      {
        title: "莫言小说全集免费下载阅读：《红高粱》《檀香刑》《生死疲劳》《蛙》 - 榕树下文学网",
        snippet: "热烈祝贺中国著名作家莫言夺得高不可攀的诺贝尔文学奖，特此汇总莫言迄今为止最经典的长本、中篇、短篇名作。支持电脑TXT阅读和手机EPUB打包绿色安全下载...",
        url: "http://www.rongshuxia.com/author/moyan2012.html",
        dateStr: "2012-10-12"
      }
    ];
  }

  // 14. LOL
  if (hasKeywords(["lol", "英雄联盟", "we战队", "若风", "厂长", "微笑", "草莓", "卷毛", "ipl5", "we冠军"])) {
    return [
      {
        title: "【神迹】恭喜Team WE 3：1击败Fnatic 勇夺中国首个英雄联盟世界冠军（IPL5） - 17173游戏专区",
        snippet: "2012年12月3日清晨，在美国拉斯维加斯举办的IPL5总决赛中，由草莓、厂长(Clearlove)、若风(Misaya)、微笑(Weixiao)、卷毛组成的中国WE战队在不败金身状态下力克强敌，夺得中国英雄联盟历史上第一个世界冠军！",
        url: "http://lol.17173.com/news/20121203/we_champion.shtml",
        dateStr: "2012-12-03"
      },
      {
        title: "英雄联盟全英雄出装加点及新皮肤大全（2012最新S2版本） - 星际/多玩LOL掌盟",
        snippet: "多玩LOL盒子友情推荐：为您呈献英雄联盟最新版本傲之追猎者雷恩加尔、暗夜猎手薇恩、放逐之刃锐雯的S2职业神级天赋符文配置、打野套路教学以及高玩实战视频评测...",
        url: "http://lol.duowan.com/s2_guide/",
        dateStr: "2012-09-12"
      }
    ];
  }

  // 15. Diaoyudao / Baodiao
  if (hasKeywords(["钓鱼岛", "保钓", "保钓行动", "登岛"])) {
    return [
      {
        title: "两岸四地保钓人士联合登岛成功，我国政府重申钓鱼岛神圣主权 - 人民网",
        snippet: "人民网2012年8月15日电：搭载两岸四地保钓志愿者的人员成功在钓鱼岛登陆。外交部对日方非法扣押中方保钓人员提出极其严正声明，强调钓鱼岛及其附属岛屿自古以来就是中国固有领土...",
        url: "http://politics.people.com.cn/n/2012/0815.shtml",
        dateStr: "2012-08-15"
      },
      {
        title: "保钓行动进展汇总：全国数十城市民自发举行理性抗议集会 - 新浪新闻",
        snippet: "新浪新闻电：近日，全国多个省会及地级城市举行了大规模集会抗议日方买岛阴谋。各方呼吁市民在表达爱国热情时遵循理性守法，不破坏公共财物，共同维护国际外交利益与稳定...",
        url: "http://news.sina.com.cn/c/2012-09-16/1239.shtml",
        dateStr: "2012-09-16"
      }
    ];
  }

  // 16. Shenzhou 9 / Liu Yang
  if (hasKeywords(["神九", "神舟九号", "刘洋", "手控对接", "景海鹏"])) {
    return [
      {
        title: "神舟九号飞船胜利发射，首位女航天员刘洋飞天，中国航天新突破！ - 央视网",
        snippet: "2012年6月16日18时37分，神舟九号载人飞船在酒泉卫星发射中心成功升空。航天员景海鹏、刘旺、刘洋状态神勇。这是中国航天史上首次实现手控交会对接，女航天员刘洋填补了中国女性飞天空白...",
        url: "http://news.cntv.cn/space/shen9/index.shtml",
        dateStr: "2012-06-16"
      },
      {
        title: "神舟九号天宫一号手控交会对接成功！刘旺完美操纵载入史册 - 腾讯科技",
        snippet: "腾讯科技电：北京时间2012年6月24日12时55分，天神组合在距离地球343公里的高度，由航天员刘旺精细手动操纵成功对接。精度甚至优于自动系统误差，标志着我国完全掌握太空对接关键控制技术...",
        url: "http://tech.qq.com/zt2012/shen9/index.htm",
        dateStr: "2012-06-24"
      }
    ];
  }

  // 17. Tianya / Mop
  if (hasKeywords(["天涯", "天涯社区", "猫扑", "猫扑大杂烩", "贴子"])) {
    return [
      {
        title: "天涯社区官网：全球华人网上精神家园与思想交流核心论坛",
        snippet: "天涯社区（tianya.cn）创建于1999年，在2012年依然是中国最火、极具原创力和思想深度的综合性大论坛。包含天涯杂谈、蓬莱鬼话、娱乐八卦、国际观察等多个王牌板块...",
        url: "http://bbs.tianya.cn/",
        dateStr: "2012-05-12"
      },
      {
        title: "猫扑大杂烩电脑端：两亿潮人汇聚的中国互联网亚文化发源地",
        snippet: "猫扑网（mop.com）大杂烩专区，2012精品热帖搞笑汇。收集当下最雷人、最热血的网络表情、热门人物以及吐槽段子。BT精神和火辣评论与你零距离接触...",
        url: "http://dzh.mop.com/",
        dateStr: "2012-07-16"
      }
    ];
  }

  // Specific 412 Case keywords (the mystery story)
  if (BAIKE_KEYWORDS.some(k => q.includes(k))) {
    return [
      BAIKE_FAKE_RESULT,
      {
        title: "【天涯论坛】惊世骇俗！聊聊广东珠海情侣路特大悬案“412海天大厦剥皮命案” - 蓬莱鬼话",
        snippet: "本帖最后由‘南海隐士’于2012-08-20 23:14:12修改：楼主是当年跟此案打过交道的知情人员，前阵子看到天涯鬼话在说‘海天大厦地下水泥怪谈’，其实事情真相远比流传得更惊悚。蒋老板的皮现在都没找到...",
        url: "http://bbs.tianya.cn/post-ghost-4122012-1.shtml",
        dateStr: "2012-08-20"
      },
      {
        title: "谁知道‘刘铮铮坠井’跟‘蒋阳宏剥皮案’有什么联系？当年红旗医院爆料真的被删了吗？ - 百度贴吧",
        snippet: "1楼：看贴吧之前有水友说1996年那个桩井压死的架子工刘铮铮，就是后面死掉那个刘欣悦的亲生父亲。这也太神鬼邪乎了，好像说是刘先生借尸还魂，强夺蒋阳宏的一身皮骨重返人间？2楼回复：快别说了，红旗医院的刘德东当时被吓傻了...",
        url: "http://tieba.baidu.com/p/1412201299",
        dateStr: "2012-10-11"
      },
      {
        title: "珠海海天烂尾大厦十余年清算无法恢复 案件处于挂起状态 - 南方都市报",
        snippet: "南方都市报珠海报道：长年伫立于香洲情侣路黄金地段的‘特区之伤’海天大厦自2001年特大双人命案（412专案，死者为宏大建设董事长蒋某及前其失踪养女刘某）后彻底停工，案件迄今长达十年悬而未决，相关债权纠纷错综复杂...",
        url: "http://news.sina.com.cn/c/2012-04-12/1230412.shtml",
        dateStr: "2012-04-12"
      }
    ];
  }

  return null;
};

// Specialized long-sentence templates to simulate natural query matches
export const getLongSentenceResults = (query: string): SearchResultItem[] => {
  const safeQuery = query.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const len = safeQuery.length;
  const chunk1 = safeQuery.substring(0, Math.min(len, 10));
  const chunk2 = safeQuery.substring(Math.max(0, len - 10));
  
  const hash = getDeterministicHash(query);
  const site1 = WEBSITES[hash % WEBSITES.length];
  const site2 = WEBSITES[(hash + 1) % WEBSITES.length];
  const site3 = WEBSITES[(hash + 2) % WEBSITES.length];
  const site4 = WEBSITES[(hash + 3) % WEBSITES.length];

  const toDateStr = (days: number, s: number): string => {
    const year = 2001 + (s % 12);
    const start = new Date(year, 0, 1);
    start.setDate(days % 365 + 1);
    const y = start.getFullYear();
    const m = (start.getMonth() + 1).toString().padStart(2, '0');
    const d = start.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  return [
    {
      title: `【天涯神贴】关于“${chunk1}...”的深度追踪以及网友讨论纪实 - ${site1.name}`,
      snippet: `天涯论坛热帖：很多懂行的人都在私底下讨论关于“<strong>${safeQuery}</strong>”的问题。在这个长帖里，楼主精心梳理了始末线索。进来围观的吧友已经顶贴超过五千层楼，里面各种高能神回复爆料不断，不容错过...`,
      url: `http://${site1.domain}/post/tianya_${hash % 500000}-1.shtml`,
      dateStr: toDateStr((hash % 300) + 10, hash)
    },
    {
      title: `请问大家，听说“${chunk1}”这事真的假的？求高人科普指点！ - ${site2.name}`,
      snippet: `楼主您好，关于您问的“${safeQuery}”这个问题。在贴吧、百度知道及新浪博客上存在多重的解读。大多数有理性的资深群众将其定性为当时互联网的虚构言论狂欢，建议您科学冷静看待，切莫猎奇信谣...`,
      url: `http://${site2.domain}/question/qa_detail_${hash % 1000000}.html`,
      dateStr: toDateStr(((hash + 50) % 300) + 10, hash + 50)
    },
    {
      title: `【深度汇总】全视角还原：“${chunk1}...${chunk2}”的核心起源与前世今生 - ${site3.name}`,
      snippet: `豆丁网360doc推荐文档：这是一篇专门针对“<strong>${safeQuery}</strong>”的专题文献检索与综合性考据手册。内容全面扎实，深刻揭示了隐藏在事件背后的离奇人际纠葛和特区都市发展秘辛。支持打包下载...`,
      url: `http://360doc.${site3.domain}/doc/file_${hash % 200000}.pdf`,
      dateStr: toDateStr(((hash + 120) % 300) + 10, hash + 120)
    },
    {
      title: `追踪曝光：关于“${chunk2}”事件，官方权威媒体今日怎么说？ - ${site4.name}`,
      snippet: `本站特派热点直击：针对此前传闻一时的“<strong>${safeQuery}</strong>”，有关调查清算组今日回答了南方都市报记者的提质询。并重申切实体谅大众关切，工程建设由于多重复杂诉讼目前依旧挂起，维持治安稳定...`,
      url: `http://news.${site4.domain}/report/${hash % 900000}.htm`,
      dateStr: toDateStr(((hash + 210) % 300) + 10, hash + 210)
    }
  ];
};

// Generate highly detailed period-accurate search entries
export const generateDynamicMockResult = (query: string, seed: number, index: number): SearchResultItem => {
  const safeQuery = query.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const site = WEBSITES[seed % WEBSITES.length];
  const templateType = (seed + index) % 60; // 60 templates
  
  // Date between 2001 and 2012
  const toDateStr = (days: number, s: number): string => {
    const year = 2001 + (s % 12); // 2001 - 2012
    const start = new Date(year, 0, 1);
    start.setDate(days % 365 + 1);
    const y = start.getFullYear();
    const m = (start.getMonth() + 1).toString().padStart(2, '0');
    const d = start.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${d}`;
  };
  const dateStr = toDateStr((seed % 350) + 1, seed);
  const articleId = (seed % 90000000) + 10000000;
  
  // Helper dictionaries for flavor words
  const androidLibs = ["破解汉化版", "绿色无病毒版", "完美破解助手", "注册机生成器", "塞班SIS免费版", "一键极速工具"];
  const scienceLibs = ["太空总署解密", "世界末日谣言", "太阳黑子爆发", "三天三夜无光", "玛雅预言谜团", "超级灾难大片"];
  const generalEndings = ["多少钱一套", "怎么完美解决", "好不好玩测评", "有什么内幕", "到底哪家好", "怎么彻底卸载"];
  
  const word1 = androidLibs[seed % androidLibs.length];
  const word2 = scienceLibs[(seed + 3) % scienceLibs.length];
  const word3 = generalEndings[(seed + 7) % generalEndings.length];

  let title = "";
  let snippet = "";
  let url = `http://${site.domain}/view/${articleId}.html`;

  switch(templateType) {
    case 0: // Download Page
      title = `【绿色版】${safeQuery} 2012官方最新免费精选版下载 - ${site.name}`;
      snippet = `最新绿色版：${site.name}为您提供${safeQuery}${word1}极速分发下载。全面完美支持Symbian S60V5、Windows XP和Win7旗舰版。安全查杀无后门、附带完美注册机补丁...`;
      url = `http://${site.domain}/soft/file_${articleId}.html`;
      break;
    case 1: // Blog Journal
      title = `闲聊2012：我对近期关于${safeQuery}热潮的一些感喟与真实想法 - ${site.name}`;
      snippet = `今天下午下雨，在阳台喝茶突然想起前几天朋友们频繁说起关于${safeQuery}的各种消息，深感2012快到了大家都活得很焦虑。希望新的一年里，少一些世俗浮躁，多关注生活本身...`;
      url = `http://blog.${site.domain}/static/${articleId}.shtml`;
      break;
    case 2: // Q&A Thread (知道/贴吧)
      title = `请教：有没有大侠知道最近大火的${safeQuery}是什么梗？ - ${site.name}`;
      snippet = `网友精品最佳解答：楼主您好！其实这个${safeQuery}主要是指近期天涯和微博上关于${word2}讨论中常提到的特殊语境。许多猫扑和帝吧的水友也喜欢用它来进行搞笑和自嘲，您可以看看...`;
      url = `http://${site.domain}/question/detail_${articleId}.tpl`;
      break;
    case 3: // Library Doc Sharing
      title = `最全干货整理：论${safeQuery}在智能互联时代的核心作用及策略研究 - ${site.name}`;
      snippet = `免费共享精品文档：本篇详细课件致力于全视角深度解析有关${safeQuery}的技术机理和发展趋势。涵盖一整套关于${safeQuery}的历史演变报告。推荐参考阅读，支持TXT与超清PDF一键打印打包...`;
      url = `http://doc.${site.domain}/paper/${articleId}.pdf`;
      break;
    case 4: // News report
      title = `社会民生直击：【${safeQuery}】风尚惊现街头，社会心理学家作出理性警示 - ${site.name}`;
      snippet = `本站特约深度报道：近期在多个城市的很多社区和商圈，一些市民由于对${safeQuery}抱有非比寻常的猎奇心理，甚至开始盲目跟风，买蜡烛抢白盐。复旦大学教授指出这反映了末日谣言下的心理安慰机制...`;
      url = `http://${site.domain}/news/local/2012-${(seed % 11) + 1}/${articleId}.html`;
      break;
    case 5: // Gossip Forum Secret Folder
      title = `【高能爆料】关于${safeQuery}，有些不得不说甚至可能被删的行业惊天机密... - ${site.name}`;
      snippet = `楼主冒着被管理员禁言扣分的危险来${site.name}公布这份关于${safeQuery}的重磅爆贴。此前关于某知名民营企业和跨国投资集团的合并博弈很多人被蒙在鼓里，实际上根本就另有玄机，看底下爆贴实锤...`;
      url = `http://${site.domain}/post/thread_${articleId}_1.shtml`;
      break;
    case 6: // Web crawler spam listing
      title = `【特价热推】低价批发零售：${safeQuery}专区 - 2012最热单品网`;
      snippet = `${safeQuery}哪里好、便宜购买${safeQuery}、定制设计${safeQuery}、名牌正品${safeQuery}厂家直销、${safeQuery}效果反馈评价、二手交易${safeQuery}价格。2012年度最新超爽购物排行推荐指南...`;
      url = `http://shop.${site.domain}/category_${articleId}/index.html`;
      break;
    case 7: // Gibberish coding bug (锟斤拷/烫烫烫)
      title = `锟斤拷烫烫烫：【${safeQuery}】å¯¹è½¬æ— æ•ˆæ??æ?æ? - ${site.name}`;
      snippet = `æ— æ•ˆå¯¹è½¬ã€?${safeQuery}ã€‘烫烫烫屯屯屯???å¯¹ è½¬ æ— æ•ˆ å¯①è½￢ã€?å®‰å?æ?è¯?ã€‘æ— æ•ˆæ–‡ä»¶ æ— æ•ˆå¯¹è½¬æ— æ•ˆæ?è¯ å ¯ä»¥è§£å†³ 锟斤拷锟斤拷锟斤拷 ${word1} æ— æ•ˆæ ‡...`;
      url = `http://${site.domain}/cgi-bin/error.cgi?id=${articleId}&lang=zh-cn`;
      break;
    case 8: // Net novel
      title = `极高人气网络小说：《都市神瞳：逆天狂少之${safeQuery}》最新章节免费阅读 - ${site.name}`;
      snippet = `第七十二章：震撼突破！神王殿中，主角凭靠着一手惊天动地的${safeQuery}法术击退了四大护法，令全场天骄折服赞叹。本站为您提供全网极速无删减TXT大一整包下载，作者：${site.name}王牌作者...`;
      url = `http://novel.${site.domain}/book/read_${articleId}.html`;
      break;
    case 9: // Online Video watch (Youku/Tudou style)
      title = `【极清视频】爆笑恶搞剪辑：当《江南Style》遇上《${safeQuery}》，笑出猪叫！ - ${site.name}`;
      snippet = `本网络视频推荐专区：2012年度网络最神级鬼畜合相爆笑巨制！由知名UP主倾力剪辑，把鸟叔招牌骑马舞、雪姨‘贱人就是矫情’和${safeQuery}进行神配音完美结合。已有32万热度点击围观...`;
      url = `http://video.${site.domain}/v_show/id_${articleId}.html`;
      break;
    case 10: // Gaming Forums guides
      title = `【LOL攻略心得】英雄联盟S2终极实战技巧：如何用${safeQuery}实现黄金段位上分？ - ${site.name}`;
      snippet = `本游戏资讯分享：在新发布的S2排位段位积分赛中，WE战队的若风、厂长对${safeQuery}的高端搭配发表了意见。多玩游戏网编辑特意整理了极度详细的天赋、符文和带线抢野教学，绝无虚套...`;
      url = `http://game.${site.domain}/lol/topic_${articleId}.html`;
      break;
    case 11: // Secondhand Trading Listings
      title = `【个人闲置】九成新国行正品带票【${safeQuery}】，急需资金周转低价出让 - ${site.name}`;
      snippet = `本来是贴身自用的超值二手${safeQuery}，因乔布斯去世一周年有些伤感换了iPhone 5，特此低廉大甩卖。无任何暗病、支持同城实体店或面交，外省走淘宝顺丰包邮，欢迎打扰详谈...`;
      url = `http://market.${site.domain}/ershou/${articleId}.html`;
      break;
    case 12: // Group Buy promotional card
      title = `【拉手网特惠】超值专享双人券：经典原生态${safeQuery}，仅收19.9元全城派送 - ${site.name}`;
      snippet = `限时抢购热销商品：本次团购包含极具地方风情且香气溢人的${safeQuery}巨划算组合大餐。支持手机短信接收消费凭证，全市六店通用，周末节假日不加价...`;
      url = `http://tuan.${site.domain}/deal/${articleId}.html`;
      break;
    case 13: // Old Mobile App Symbian/Nokia
      title = `经典手机移植版：【${safeQuery}】增强助手 v1.4.12 塞班安全SIS版下载 - ${site.name}`;
      snippet = `塞班S60V3经典神级软件：本款极其小巧实用的${safeQuery}完美汉化工具能有效节省内存，完美适配诺基亚5230、N95、E71和小米M2。绿色纯净无计费短信，支持离线离线完整版极速激活...`;
      url = `http://wap.${site.domain}/download/sisx/app_${articleId}.sis`;
      break;
    case 14: // Error / Crash repair thread
      title = `【实用教学】解决运行电脑游戏时提示“缺少${safeQuery}DLL库组件”的办法 - ${site.name}`;
      snippet = `360安全卫士特邀撰写：近期大批吧友和游戏玩家在游民星空下载游戏时，会出现提示‘${safeQuery}丢失’的严重闪退。其实原委是因为Dx9或者C++重配库没有被正确注入，请下载一键修复包...`;
      url = `http://bbs.${site.domain}/help/it_error_${articleId}.html`;
      break;
    case 15: // Tech / Hardware Review PC
      title = `【中关村评测】深度拆卸比对：千元神器小米M2和搭载${safeQuery}的新竞品对比 - ${site.name}`;
      snippet = `编辑部独家：小米手机2首轮5万台遭秒杀，雷军发烧四核1999风度翩翩。而本次送测的新旗舰则搭载了前沿${safeQuery}硬核技术。通过在散热功耗、大型3D赛车和屏幕发落等全维对比...`;
      url = `http://it.${site.domain}/review/hardware/${articleId}.shtml`;
      break;
    case 16: // Tarot/Horoscope Constellation fortune
      title = `星座大吐槽：算一算在玛雅2012世界末日前，你与${safeQuery}的孽缘深度指数 - ${site.name}`;
      snippet = `星座趣味塔罗牌：想必大家都听说过‘你幸福吗’、‘我姓曾’等2012街头采访。赶紧输入自己的周岁和属相，看你在末世降临之时光环会发生怎样的奇妙变化，对天蝎座/处女座超准...`;
      url = `http://astro.${site.domain}/test/luck/${articleId}.htm`;
      break;
    case 17: // Academic Journal
      title = `【CNIK论文】论在特殊系统搭建中${safeQuery}安全防护架构的设计及应用价值 - ${site.name}`;
      snippet = `本刊学术论文摘要: 本书立足于当下工业通信领域中，利用${safeQuery}策略搭建的容灾防护网关的研发实践。通过在长效容灾及高并发请求拦截指标上进行严格统计学分析，本技术对各界多有贡献...`;
      url = `http://www.cqvip.com/QK/889/${articleId}.html`;
      break;
    case 18: // Desktop Wallpapers Collection
      title = `【超清精选】1920x1080 意境风景概念《${safeQuery}》无水印精美电脑壁纸 - ${site.name}`;
      snippet = `壁纸大秀专栏：精选二十多款超强视觉冲击力、治愈护眼色系的《${safeQuery}》多比例打包。完全针对高分Retina视网膜屏及宽屏电脑精心裁剪，一键点击安全无木马下载覆盖...`;
      url = `http://pic.${site.domain}/wallpaper/album_${articleId}.html`;
      break;
    case 19: // English/SEO Crawler spam
      title = `Buy [${safeQuery}] best pricing catalog reviews - ${site.name}`;
      snippet = `Looking for the most reliable [${safeQuery}] guide? ${site.name} provides first-class [${safeQuery}] reviews, user discussions and discount vouchers. Check our latest ranking reports and buy [${safeQuery}] safely online...`;
      url = `http://en.${site.domain}/products/sale_${articleId}.html`;
      break;
    case 20: // Baidu Baike
      title = `${safeQuery}_百度百科`;
      snippet = `<strong>${safeQuery}</strong>是一个具有深远社会和网络含义的流行词条。百科为您提供最新、最权威的释义：${safeQuery}最初起源于网民自发探讨。在2012年随着互联网社交的迅猛扩张，该词汇被赋予了更多具有时代特征的内容...`;
      url = `http://baike.baidu.com/view/${articleId}.htm`;
      break;
    case 21: // Hudong Baike
      title = `${safeQuery} - 互动百科 - 发现科学，分享知识`;
      snippet = `互动百科为您提供<strong>${safeQuery}</strong>的完备百科图谱：在这里您可以深度了解${safeQuery}的起源特征、科学背景、经典案例以及主流人群讨论。截止2012年底，该条目已积累超过5万次资深网民协作编辑...`;
      url = `http://www.hudong.com/wiki/${articleId}.html`;
      break;
    case 22: // Baidu Tieba (Di Ba)
      title = `【高亮】吐槽那个最近闹得沸沸扬扬的“${safeQuery}”，纯科普贴，非喜勿喷！ - 百度贴吧`;
      snippet = `李毅吧（帝吧）精选热帖：最近经常在别的吧听人聊到‘${safeQuery}’这个概念，本吊丝实在看不下去了。特意写篇实锤分析，扒一扒${safeQuery}背后的黑幕！1楼给度娘，2楼放详细干货，别插楼...`;
      url = `http://tieba.baidu.com/p/${articleId}`;
      break;
    case 23: // Baidu Tieba (Wow Ba)
      title = `【爆笑】刚打魔兽副本碰见个奶爸，网名居然叫“${safeQuery}”！全公会当场惊呆 - 百度贴吧`;
      snippet = `魔兽世界吧（窝吧）热门灌水：今天跟野团打大螺丝（拉格纳罗斯），结果治疗主力武僧的ID居然叫‘${safeQuery}’，全程各种划水不加血。我们问他是不是2012买不起诺亚方舟门票，那货还强词夺理...`;
      url = `http://tieba.baidu.com/p/${articleId}`;
      break;
    case 24: // Sina Weibo
      title = `【新浪微博】@数码狂人：今日全网热搜话题“${safeQuery}”到底神马意思？已有20万转发 - 新浪微博`;
      snippet = `新浪微博热门精选：@极客大叔：原来${safeQuery}居然是这个意思啊，看来我真是out（落伍）了。转发微博：‘强烈求教，如果在2012末世降临前还没搞明白${safeQuery}，那会怎么样？求科普！’...`;
      url = `http://weibo.com/${articleId}/profile`;
      break;
    case 25: // Renren
      title = `【人人网】那些年，我们一起追过的“${safeQuery}”。读完直接泪奔了，转疯了！`;
      snippet = `人人网（真实白领交友日志）：还记得刚上高中的时候我们一起坐在操场角落讨论${safeQuery}的日子吗？那时候没有iOS，只有闪退的塞班。转眼间2012都要过去了，强烈致静我们终将逝去的青春...`;
      url = `http://blog.renren.com/blog/${articleId}`;
      break;
    case 26: // Kaixin001
      title = `【开心网】偷菜抓奴隶抢车位：今天你和身边的白领好友一起“${safeQuery}”了吗？`;
      snippet = `开心网（kaixin001）休闲小游戏专区：最新的争车位拉风道具‘${safeQuery}纪念限定版’正式超值开售！用户通过开心农场偷菜或邀请微博好友，即可免费兑换限量体验。快叫上闺蜜一起来玩吧...`;
      url = `http://www.kaixin001.com/app/${articleId}.html`;
      break;
    case 27: // Douban
      title = `【豆瓣评分 8.7】关于经典好作《${safeQuery}》的深度影评、文艺短评及讨论区`;
      snippet = `豆瓣电影推荐：‘《${safeQuery}》是一部直击灵魂、充满对2012当代社会荒诞写照的独立文艺电影。’ 众多资深豆友给出了极高赞扬：‘这片子配乐和画面很赞，让我想起那些未解的特区怪谈...’`;
      url = `http://movie.douban.com/subject/${articleId}/`;
      break;
    case 28: // 39健康问答网 (SEO junk question crawler)
      title = `请问大夫：最近老听人提起“${safeQuery}”，这会不会导致焦虑？有身体危害吗？`;
      snippet = `健康咨询网专家答疑：您好！在2012快节奏生活中，网络热传的‘${safeQuery}’极易诱发部分亚健康中产的防御性焦虑情绪。临床表明，这属于心理过度投射。只要保持作息规律，少上网即可缓解...`;
      url = `http://ask.39.net/question/${articleId}.html`;
      break;
    case 29: // A5站长网 (SEO junk crawler advice)
      title = `【急求！】近期由于采集了“${safeQuery}”的垃圾网页，造成网站全站降权K站该怎么办？`;
      snippet = `A5站长网SEO专区：众多同行发帖称，近期由于大量内容农场和垃圾机器人疯狂爬取‘${safeQuery}’相关的无意义页面，触发了搜索引擎封杀。这里教大家如何使用robots及一键屏蔽规则自我修复...`;
      url = `http://www.admin5.com/article/2012-${(seed % 11) + 1}/${articleId}.shtml`;
      break;
    case 30: // 落伍者 (Luo5zhe SEO talk)
      title = `【落伍论坛】听说百度最近正在强力封杀采集“${safeQuery}”等泛站群 内容农场？ - 落伍者`;
      snippet = `落伍者站长社区热议：大家注意了！百度官方日前再次悄悄发布算法修正，大批量强行过滤泛站内页中‘${safeQuery}${word3}’这类依靠爬虫智能匹配的垃圾数据站点。各位站长抓紧修改，防止被封杀...`;
      url = `http://www.im286.com/thread-${articleId}-1-1.html`;
      break;
    case 31: // 非凡软件站 (Downloads)
      title = `【绿色安全】全新 ${safeQuery} 一键深度系统清理助手 V2012 官方纯净安装版`;
      snippet = `非凡软件提供：您还在为电脑死机卡顿烦恼吗？本款专业的${safeQuery}绿盟检测辅助软件专为Win7和XP系统优化打造。完美去除所有垃圾插件捆绑，一键提速，绿色无毒，支持秒下安装...`;
      url = `http://www.crsky.com/soft/${articleId}.html`;
      break;
    case 32: // 游民星空 (PC downloads)
      title = `【游民星空】《${safeQuery}》3D最新版PC版中文免安装绿色硬盘版下载及高能全攻略`;
      snippet = `游民星空重磅推荐：本作是今年最好玩的热门游戏之一！本站为您提供一键解压绿色硬盘版免费下载，含完美解锁闪退补丁。另外由3DM游侠大神联合撰写的全成就、隐藏关卡全图文通关教程已同步上线...`;
      url = `http://www.gamersky.com/pc/2012-${(seed % 11) + 1}/${articleId}.shtml`;
      break;
    case 33: // 17173 (Game MMORPG内测)
      title = `【17173首发】经典2012巅峰武侠巨作《${safeQuery}传说》激活码领取专区及论坛`;
      snippet = `17173游戏频道：备受千万玩家追捧的大型多人网络MMORPG动作巨作《${safeQuery}传说》今日火热开启不删档删档测试。全新技能系统带您领略不置信的江湖风雨。首发抢激活码活动正同步上线...`;
      url = `http://newgame.17173.com/game-${articleId}.html`;
      break;
    case 34: // 新浪爱问知识人 (Junk/Crawler SEO Q&A)
      title = `爱问知识人：求靠谱高人指点关于 “${safeQuery}” 的起源及七种日常用法？`;
      snippet = `新浪爱问精品共享：很多人提问关于‘${safeQuery}’的相关疑惑。简而言之，在2012年的社交媒体语境下，它多用于表达各种出人意料的无厘头场景。如果您也喜欢玩微博，赶快了解一下吧...`;
      url = `http://iask.sina.com.cn/b/${articleId}.html`;
      break;
    case 35: // 太平洋女性网 (Fashion SEO content farm)
      title = `【太平洋美妆】2012秋季名媛风潮：探讨如何利用“${safeQuery}”凸显高雅都市气质`;
      snippet = `PClady生活美学：随着后宫甄嬛体、极品屌丝男士等网络戏剧大热，针对极具知性腔调的‘${safeQuery}’现代艺术风格的搭配已成社交圈探讨热点。今天特约巴黎设计师为您奉献美白和护肤方案...`;
      url = `http://beauty.pclady.com.cn/fashion/${articleId}.html`;
      break;
    case 36: // 东方财富网 (SEO finance concept)
      title = `【股市大涨】“${safeQuery}核心上市公司概念股”今日突发逆势飘红，游资疯狂扫货`;
      snippet = `东方财富网快讯：今日早盘，受2012年诺亚方舟生存安全计划和${safeQuery}政策拉动，板块个股爆发涨停。国泰君安证券首席分析师警示广大中小散户，由于炒作水分颇高，买入需格外谨慎...`;
      url = `http://guba.eastmoney.com/news,${articleId}.html`;
      break;
    case 37: // 汽车之家 (Auto tech SUV SEO keyword matching)
      title = `【新车速递】首款搭载“${safeQuery}”智能双联行车雷达系统的全能SUV无伪装下线`;
      snippet = `汽车之家独家报道：今天我们在一些封闭测试路段拍摄到了一组全新改款跨界SUV的路试高清谍照。该车型最大的硬件特色在于突破性集成‘${safeQuery}技术’。不仅极具高科技质感，性价比拉满...`;
      url = `http://www.autohome.com.cn/news/201209/${articleId}.html`;
      break;
    case 38: // 驱动之家 (Hardware driver SEO matching)
      title = `【万能硬件驱动】驱动之家推荐：关于【${safeQuery}】显卡/网卡全新万能稳定版驱动`;
      snippet = `驱动之家极速分发入口：该款万能驱动包完美兼容Windows XP/Win7 32位 and 64位系统。彻底解决在装机中由于未正确映射而导致的无声音、缺DLL报错和分辨率异常。支持${safeQuery}一键安装...`;
      url = `http://news.mydrivers.com/1/${articleId / 100}.htm`;
      break;
    case 39: // 世纪佳缘 (Online dating matching)
      title = `【世纪佳缘】在2012末日来临前真诚寻开心：偶遇喜欢“${safeQuery}”的文静女孩`;
      snippet = `世纪佳缘白领相亲版块：来自上海徐汇的33岁外企主管张先生正在这里真诚征婚。希望结交一位性格温柔开朗、也喜欢莫言小说《蛙》和探寻${safeQuery}历史底蕴的白领女生。有房有车，非诚勿扰...`;
      url = `http://love.jiayuan.com/${articleId}`;
      break;
    case 40: // 天涯社区 (Tianya story nostalgic)
      title = `【天涯杂谈】当年在五道口地铁站旁，依稀见过有人推车大甩卖“${safeQuery}”，泪流满面`;
      snippet = `本帖最后由‘往事如烟2012’于2012-09-03修改：每次看到全网微博和贴吧都在疯传${safeQuery}的各种段子，整个人都陷入了长久的忧伤之中。还记得上大学时候冬天，为了追寻这个梦想最终人财两空...`;
      url = `http://bbs.tianya.cn/post-develop-${articleId}-1.shtml`;
      break;
    case 41: // QQ空间 (Qzone 火星文 layout matching)
      title = `【火爆Qzone日志】如果真有2012世界末日，请允许我用最后的心跳去爱一次“${safeQuery}”`;
      snippet = `90后非主流经典空间日志：‘洅這嗰2012朂后ö暧昧柦柡，涐們所能捉住ö${safeQuery}，呮剩嗰孤單ö芛芉...’ 欢迎各位帅哥美眉踩一下Qzone赞哦，留言必回，赠送七彩炫酷闪图皮肤！`;
      url = `http://user.qzone.qq.com/${articleId}/blog/134444`;
      break;
    case 42: // 搜搜问问 (Junk/SEO auto-generated Q&A)
      title = `搜搜问问提问：求解 “${safeQuery}” 的正确物理常识和最佳保养注意事项？`;
      snippet = `腾讯Soso回答精选：网友求助‘听说长期使用${safeQuery}会引发静电，是真的吗？’。高赞五星答案：一般情况下只要科学配合${word1}合理清理，在2012这个多雨秋季里绝对不会有任何损害，大家放心...`;
      url = `http://wenwen.soso.com/z/q${articleId}.htm`;
      break;
    case 43: // 房天下 (SEO Real Estate search matching)
      title = `【新开盘特惠】博雅学府雅苑正式开放！倾力打造“${safeQuery}”美学景观水系林苑`;
      snippet = `房天下深圳大区：靠近蛇口商圈的核心高端楼盘今日首度认筹。项目将${safeQuery}美学构思完美融入中央园林景观，奢华大气。首批客户尊享团购特惠。抢购电话点此查看...`;
      url = `http://newhouse.fang.com/house/${articleId}.htm`;
      break;
    case 44: // 游侠网 (Cheat / Trainer SEO)
      title = `【游侠网】最新神级修改器发布：《${safeQuery}》多大内置修改功能 v2012.12 生存免安装版`;
      snippet = `游侠论坛友情制作：专为单机大作《${safeQuery}》开发的多功能辅助极速工具，包含一键解锁神级技能、修改血量、秒破闪退崩溃、极速跳关等。绿色无插件捆绑，极力推荐各位硬核玩家测试下载...`;
      url = `http://patch.ali213.net/showpatch/${articleId}.html`;
      break;
    case 45: // 万方数据 (Academic thesis indexing search matching)
      title = `【万方数据库期刊】多源并行计算环境下针对“${safeQuery}”安全漏洞的主动阻断模型设计`;
      snippet = `万方硕士学位学术索引：本文充分立足于2012年高度复杂的异构通信环境，剖析了以‘${safeQuery}’作为指令哈希过滤中遭遇的恶意拦截现象。通过构建容灾主动防御机制，实现丢包率降低60%以上...`;
      url = `http://d.wanfangdata.com.cn/Thesis_${articleId}.aspx`;
      break;
    case 46: // 百度经验 (DIY Listicle SEO)
      title = `【百度经验】两分钟速成课：教你在家自己动手制作高品质的“${safeQuery}”详细流程`;
      snippet = `百度经验（精品生活窍门）：大家好！今天为您带来一招简单好玩的自制技巧。我们只需要按顺序备好日常辅料，一键应用${safeQuery}精选配方即可。点击阅读完整步骤，图文并茂，手残党也能学会...`;
      url = `http://jingyan.baidu.com/article/${articleId}.html`;
      break;
    case 47: // Tencent Tech channel style
      title = `【腾讯科技】中国互联网激荡十年变局：回忆 those 年由于“${safeQuery}”诞生的神级产品`;
      snippet = `腾讯网大型专题：2001-2012年是中国移动互联网波澜壮阔的开端。在激昂的洗牌与颠覆中，多少曾经呼风唤雨的塞班巨头、诺基亚和${safeQuery}早已成为网民唏嘘不止的斑驳往昔。我们共同探索其原因...`;
      url = `http://tech.qq.com/a/2012-${(seed % 11) + 1}/${articleId}.htm`;
      break;
    case 48: // 360电脑专家 (DLL missing/error crawler matching)
      title = `【360安全卫士】完美扫除电脑顽疾：打开游戏提示“缺少 ${safeQuery}.dll 核心组件”解决法`;
      snippet = `360电脑专家权威科普：许多吧友经常在猫扑、17173下载后出现由于缺失特定‘${safeQuery}动态链接库’导致的卡死、弹窗。这大多数是DirectX损坏或VC运行库没有更新所致。推荐一键自动安装修复...`;
      url = `http://bangbang.360.cn/qa/${articleId}.html`;
      break;
    case 49: // 蚂蜂窝 (Travel bike nostalgic matching)
      title = `【蚂蜂窝穷游拉萨】2012骑行川藏线圣地纪录：在雪山脚下听闻“${safeQuery}”的故事`;
      snippet = `蚂蜂窝精品游记专区：在平均海拔4000米以上的通天公路上，我怀抱着老旧木吉他，为路边的流浪狗狗高歌一曲《我的歌声里》。不知道为什么，突然想起全网微博都在八卦热聊的${safeQuery}...`;
      url = `http://www.mafengwo.cn/i/${articleId}.html`;
      break;
    case 50: // 妈妈圈 (Baby/Radiation forum matching)
      title = `【妈妈圈热帖】求救！在怀孕备孕期间，身边有“${safeQuery}”类电子设备会有辐射吗？`;
      snippet = `摇篮健康育儿论坛：近期论坛许多备孕期的新手妈妈们都非常焦虑，担心天天拿智能机看甄嬛传、讨论${safeQuery}是否会对胎儿造成脑部辐射。妇幼保健专家日前正式答复：这个其实是没有任何物理辐射危害的...`;
      url = `http://www.yaolan.com/zhidao/${articleId}.shtml`;
      break;
    case 51: // 豆丁网 (School exam paper SEO crawler matching)
      title = `【Docin精品】2012-2013学年度高三上学期模拟月考试卷试题（附“${safeQuery}”深度解析）`;
      snippet = `豆丁网资料共享精选：本试卷由江苏十校联合编篡。其中在语文阅读理解及政治热点版块，精选了时下引起大众猎奇围观的‘${safeQuery}’、‘切糕天价高额赔偿’等作为考题。非常适合考前冲刺复习...`;
      url = `http://www.docin.com/p-${articleId}.html`;
      break;
    case 52: // 电玩巴士 (BBS ROM download SEO matching)
      title = `【电玩巴士】PSP/NDS神级汉化版《${safeQuery}：末日机甲战记》完美初始全收集存档`;
      snippet = `电玩巴士热辣速递：日本知名厂商重磅推出的全新冒险ACT大作《${safeQuery}》日版免引导ISO下载。包内已集成多玩盒子金手指和塞班/安卓端模拟器神级完美闪退补丁，全神装极速起手体验...`;
      url = `http://psp.tgbus.com/down/${articleId}.shtml`;
      break;
    case 53: // 土豆网 (Video nostalgic post matching)
      title = `【土豆视频】笑出腹肌！2012神级鬼畜短频：《当‘贱人就是矫情’配上‘${safeQuery}’》`;
      snippet = `土豆网娱乐播客：本视频全网点击已破百万！up主脑洞大开，把鸟叔魔性神曲江南style、央视‘我姓曾’和《${safeQuery}》名场面神剪辑，搞笑音轨令人大笑不止。赶快在玛雅末日前进来给这颗马铃薯点个赞...`;
      url = `http://www.tudou.com/programs/view/${articleId}/`;
      break;
    case 54: // hao123 (Navigation portal keyword indexing matching)
      title = `【网址之家】2012权威绿色推荐专区：关于 “${safeQuery}官方专题网” 一键安全导航入口`;
      snippet = `Hao123/114啦极速网址之家：全网网民绿色推荐！我们帮您重磅收录了最新的关于${safeQuery}的安全访问指引、相关天涯盖楼高热话题及新浪博主讨论。经过系统安全筛查无欺诈和毒害，请大家放心设为首页...`;
      url = `http://www.hao123.com/special/${articleId}.html`;
      break;
    case 55: // 前程无忧招聘 (Junk recruitment crawler matching)
      title = `【51job急聘】华北某大型路桥集团诚聘：【${safeQuery}运行高级工程师/开发助理】`;
      snippet = `前程无忧重磅职位速递：在美丽的办公园区不远处，某知名投资建工股份集团急招多名核心干将，专司${safeQuery}方案的设计与开发。待遇十分诱人，五险一金交满、提拔空间巨大、提供丰厚年终奖和补贴...`;
      url = `http://jobs.51job.com/beijing/${articleId}.html`;
      break;
    case 56: // 天涯莲蓬鬼话 (Ghost story nostalgic matching)
      title = `【莲蓬鬼话】亲身爆料：说说我在十几年前经历的一起关于“${safeQuery}”的离奇山野传闻`;
      snippet = `本帖最后由‘深山隐士2012’于2012-04-12修改：楼主曾在上世纪90年代某山区中转站工作。那一晚在旧仓库里翻到一本印有‘${safeQuery}专用’的牛皮纸记录册，屋外竟然隐隐约约传来了怪象与风声...`;
      url = `http://bbs.tianya.cn/post-active-${articleId}-1.shtml`;
      break;
    case 57: // Content Farm - Law/Legal consultation (法律快车 style)
      title = `【名律公益咨询】我们在日常签订合同中，如果涉及到“${safeQuery}”侵权纠纷该怎么起诉索赔？`;
      snippet = `法律快车网专业大律师为您支招：若您和对方在合作中因关于‘${safeQuery}’的细节模糊而产生大额债权，首先需注重保留切莫损毁原始书面签字。建议第一时间搜集有力人证并及时向当地基层法院起诉维权...`;
      url = `http://www.lawtime.cn/ask/${articleId}.html`;
      break;
    case 58: // SEO search term junk matching engine
      title = `${safeQuery}最新参考价格表_${safeQuery}各品牌质量比对评测 - 华军测评`;
      snippet = `华军智能决策系统：为您提供最新的关于${safeQuery}的深度综合汇总分析。想必大家常发问${safeQuery}性价比高不高？${safeQuery}到底好不好用？您可以在此一键获知千万大江南北买家和吧友的千字评贴...`;
      url = `http://it.onlinedown.net/compare/${articleId}.html`;
      break;
    case 59: // Content Farm - Food & Recipe (下厨房 style)
      title = `【吃货必备】省钱大妙招：教您在家利用普通辅料烘烤出不逊天价切糕的“${safeQuery}”甜点`;
      snippet = `下厨房精品私房菜：一车核桃糖切糕赔16万，咱们小老百姓买不起，能在家里自己做健康的${safeQuery}！步骤极其简单好上手：把买来的燕麦和干果洗净，倒入微波炉慢火焙烤即可，超级美味又充满情怀...`;
      url = `http://www.xiachufang.com/recipe/${articleId}/`;
      break;
    default:
      title = `关于${safeQuery}在2012年度的全新深度解读以及热点问答 - ${site.name}`;
      snippet = `聚合百科指南：在这里您可以找到最权威的关于${safeQuery}的问题解析。包含网友在天涯社区及百度贴吧对‘${safeQuery}${word3}’等疑问的深度分享，带您深度客观了解背后的真实起源...`;
      url = `http://${site.domain}/wiki/${articleId}.html`;
  }

  return { title, snippet, url, dateStr };
};

// Orchestrates and gathers exactly 10 deterministic results for any search
export const generateDeterministicMockResults = (query: string): SearchResultItem[] => {
  const isLongSentence = query.trim().length > 15;
  let baseResults: SearchResultItem[] = [];

  // 1. Check curated overrides first
  const curated = getCuratedResults(query);
  if (curated && curated.length > 0) {
    baseResults = [...curated];
  } else if (isLongSentence) {
    // 2. Specialized long sentence answers
    baseResults = getLongSentenceResults(query);
  }

  // 3. Fill details with dynamic high-fidelity results until length is exactly 10
  const hash = getDeterministicHash(query);
  const targetLength = 10;
  
  while (baseResults.length < targetLength) {
    const idx = baseResults.length;
    // Generate distinct seed for each position
    const seed = hash + idx * 377;
    const dynamicItem = generateDynamicMockResult(query, seed, idx);
    baseResults.push(dynamicItem);
  }

  // 4. Highlight occurrences of keywords in all results (except the special preset Baike items)
  const highlightedResults = baseResults.map(item => {
    if (item.isSpecial) return item; // Skip modifying Baike pre-formatted HTML
    return {
      ...item,
      title: highlightKeywords(item.title, query),
      snippet: highlightKeywords(item.snippet, query)
    };
  });

  return highlightedResults;
};
