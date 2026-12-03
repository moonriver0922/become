export type NodeDebateHook = {
  nodeId: string;
  popularClaim: string;
  hiddenPremise: string;
  counterQuestions: [string, string];
};

export const DEFAULT_COUNTER_QUESTIONS: [string, string] = [
  "这个机制在什么极端边界条件下会反向失效？",
  "如果换成现实中更常见的产品或账本，最容易忽略哪一项成本？",
];

export const NODE_DEBATE_HOOKS: Record<string, NodeDebateHook> = {
  "FIN-LEVERAGE": {
    nodeId: "FIN-LEVERAGE",
    popularClaim:
      "「只要看准半导体或纳指的大方向拿住两三年，买单日 2 倍做多 ETF 收益自然翻倍。」",
    hiddenPremise:
      "悄悄假设了中间路径是平稳单边上涨，忽略了【单日复位】在剧烈震荡里造成的【波动率损耗】与融资费率拖累。",
    counterQuestions: [
      "如果是连续单边牛市，2 倍杠杆是不是反而会赚超过 2 倍？",
      "既然长期拿有损耗，为什么市场上仍有大量资金交易 TQQQ 或 7709？",
    ],
  },
  "FIN-INFLATION": {
    nodeId: "FIN-INFLATION",
    popularClaim:
      "「把钱存银行定期 2%，本金绝对安全且利息永远是正的，放十年稳妥增值。」",
    hiddenPremise:
      "悄悄用「账面名义金额不变」替代了「真实消费能力不变」，省略了同期【通货膨胀】对【实际利率】的复利侵蚀。",
    counterQuestions: [
      "如果未来进入低通胀甚至通缩环境，2% 固定定存是不是反而变划算？",
      "为什么同样是高通胀，背负低息固定房贷的人和纯存现金的人处境相反？",
    ],
  },
  "FIN-BOND-RATE": {
    nodeId: "FIN-BOND-RATE",
    popularClaim:
      "「纯国债基金背后是国家信用、零违约风险，买进去放着不动就不可能出现明显回撤。」",
    hiddenPremise:
      "把「无信用违约」等同于「无市价波动」，忽略了市场新发利率上行时，【久期】越长的存量旧债按市价估值折价越深。",
    counterQuestions: [
      "如果一直持有单只国债到期不卖，中间市价跌了还会真的亏本金吗？",
      "那在央行降息周期里，长久期国债基金是不是反而比短债涨得更快？",
    ],
  },
  "FIN-OWNERSHIP": {
    nodeId: "FIN-OWNERSHIP",
    popularClaim:
      "「银行股才 6 块钱、另一只科技股 120 块，买 6 块钱的肯定便宜得多，拆股后股价砍半更是捡便宜。」",
    hiddenPremise:
      "把「单股标价」误当成「整家公司的标价」，省略了乘数【总股本】，而决定公司体量的是股价乘以股本得到的【市值】。",
    counterQuestions: [
      "既然拆股不改变公司总市值，为什么苹果和英伟达还要反复拆股？",
      "两家总市值相同的公司，是不是就能直接说它们一样便宜？",
    ],
  },
  "FIN-PROFIT": {
    nodeId: "FIN-PROFIT",
    popularClaim:
      "「这家公司今年财报净利润大涨 40%，主营业务蒸蒸日上，资金链肯定宽裕。」",
    hiddenPremise:
      "默认利润表上按【权责发生制】确认的利润已经变成真金白银入账，忽略了【应收账款】膨胀导致【经营现金流】持续为负的风险。",
    counterQuestions: [
      "有没有可能一家好公司连续几年净利润不高，但经营现金流非常充沛？",
      "除了应收账款，还有哪些常见项目会让利润表和现金流量表出现巨大背离？",
    ],
  },
  "FIN-APR-IRR": {
    nodeId: "FIN-APR-IRR",
    popularClaim:
      "「信用卡账单分期每月手续费才 0.5%，乘以 12 年化也就 6%，比很多消费贷划算。」",
    hiddenPremise:
      "默认你全年 12 个月都在占用全部本金，实际每月归还本金后平均只占用约 54% 本金，真实资金成本【IRR】接近名义年费率的两倍。",
    counterQuestions: [
      "那电商平台的「12 期真免息」是不是就一定划算，背后谁在买单？",
      "如果我中途手头宽裕想提前还清分期，剩下的手续费银行会退吗？",
    ],
  },
  "FIN-FX-CARRY": {
    nodeId: "FIN-FX-CARRY",
    popularClaim:
      "「美元定期存款利率有 4.5%，国内定存不到 2%，换汇存美元一年稳赚近 3% 的利差。」",
    hiddenPremise:
      "只算了外币端利息，省略了最终换回本币消费时必须承担的双向【换汇点差】与【汇率风险】，汇率回调 4% 就足以抹平全年利差。",
    counterQuestions: [
      "如果我未来几年本来就有海外学费或美元支出，换美元定存还算赌汇率吗？",
      "为什么 2024 年 8 月日本央行仅仅小幅加息，就引发了全球日元套息交易平仓？",
    ],
  },
  "FIN-DIVIDEND-TRAP": {
    nodeId: "FIN-DIVIDEND-TRAP",
    popularClaim:
      "「软件上显示这只股票股息率高达 8%，就算股价不涨，每年躺拿 8% 分红也稳超理财。」",
    hiddenPremise:
      "把过去一年的历史分红当成未来确定现金流，忽略了高【股息率】常由股价腰斩被动推高，且【除息】日股价会同步扣减分红金额。",
    counterQuestions: [
      "既然除息日股价会自动扣掉分红，那公司分红对股东到底有什么实际意义？",
      "怎么快速分辨一只 7% 股息率的公司，是健康奶牛还是衰退陷阱？",
    ],
  },
  "FIN-INDEX-FEE": {
    nodeId: "FIN-INDEX-FEE",
    popularClaim:
      "「主动基金一年管理费也就 1.5%，跟宽基指数 0.15% 差不了 1 个多点，只要业绩好一点就能赚回来。」",
    hiddenPremise:
      "低估了确定性费用在 20 年复利下的几何蚕食——收益是不确定的，但每年 1.35% 的【费率损耗】无论牛熊都按净值基数持续扣除。",
    counterQuestions: [
      "同一只指数基金的 A 类和 C 类份额，分别持有几个月和几年选哪个更划算？",
      "在哪些细分市场里，主动管理基金相对更有可能跑赢纯指数基金？",
    ],
  },
  "FIN-EPS": {
    nodeId: "FIN-EPS",
    popularClaim:
      "「公司并购扩产后合并净利润涨了 30%，老股东手里的股票内在盈利能力肯定同步增长 30%。」",
    hiddenPremise:
      "忽略了分母【加权平均普通股】是否因定增、可转债或股权激励同步扩张——若股本扩张快于利润增速，老股东分到的【每股收益】反而被【股权稀释】。",
    counterQuestions: [
      "如果公司借钱回购并注销自己的股票，利润没涨为什么 EPS 反而会上涨？",
      "科技公司给员工发大量期权和限制性股票，会怎么在财报里影响老股东？",
    ],
  },
  "FIN-PE": {
    nodeId: "FIN-PE",
    popularClaim:
      "「这只航运股现在市盈率才 3 倍，全市场最便宜，安全边际极高，闭眼抄底不会错。」",
    hiddenPremise:
      "默认当前处于历史顶峰的周期盈利能够长期维持，忽略了强周期行业盈利回归常态后，分母暴跌会让低【市盈率】瞬间变成高估值陷阱。",
    counterQuestions: [
      "那强周期行业在亏损或市盈率高达 50 倍时，反而可能是更好的观察窗口吗？",
      "看周期股除了静态 P/E，机构通常还会搭配哪两个指标来定位周期位置？",
    ],
  },
  "FIN-DIVERSIFY": {
    nodeId: "FIN-DIVERSIFY",
    popularClaim:
      "「我把资金平均分散买了 5 只不同基金公司的芯片、AI、算力和科技 ETF，风险已经分散得很充分了。」",
    hiddenPremise:
      "把「代码数量多」等同于「风险来源独立」，忽略了底层重仓股高度重叠带来的高【相关性】——真正起缓冲作用的是低相关的大类风险因子。",
    counterQuestions: [
      "为什么 2022 年传统的「60% 股票 + 40% 债券」组合也会同时大跌？",
      "对于普通个人投资者，买多少只基金才算真分散而不是过度折腾？",
    ],
  },
};

export function getNodeDebateHook(nodeId?: string | null): NodeDebateHook | null {
  if (!nodeId) return null;
  return NODE_DEBATE_HOOKS[nodeId] || null;
}
