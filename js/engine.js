/* 紫微斗数排盘与飞星自化核心引擎 (window.ZiweiEngine) */
window.ZiweiEngine = (() => {
  'use strict';

  const L = window.ZiweiLunar;
  const STEMS = L.STEMS;
  const BRANCHES = L.BRANCHES;

  const PALACE_NAMES = [
    '命宫', '兄弟', '夫妻', '子女', '财帛', '疾厄',
    '迁移', '交友', '官禄', '田宅', '福德', '父母'
  ];
  const PALACE_SHORTS = ['命', '兄', '夫', '子', '财', '疾', '迁', '友', '官', '田', '福', '父'];

  const TWELVE_STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
  const BOSHI_STARS = ['博士', '力士', '青龙', '小耗', '将军', '奏书', '蜚廉', '喜神', '病符', '大耗', '伏兵', '官府'];
  const SUIQIAN_STARS = ['岁建', '晦气', '丧门', '贯索', '官符', '小耗', '岁破', '龙德', '白虎', '天德', '吊客', '病符'];
  const JIANGQIAN_STARS = ['将星', '攀鞍', '岁驿', '息神', '华盖', '劫煞', '灾煞', '天煞', '指背', '咸池', '月煞', '亡神'];

  // 五行局（2水 3木 4金 5土 6火）
  const BUREAU_INFO = {
    2: { num: 2, name: '水二局', changshengStart: 8 },  // 申
    3: { num: 3, name: '木三局', changshengStart: 11 }, // 亥
    4: { num: 4, name: '金四局', changshengStart: 5 },  // 巳
    5: { num: 5, name: '土五局', changshengStart: 8 },  // 申
    6: { num: 6, name: '火六局', changshengStart: 2 }   // 寅
  };

  // 星曜基础定义
  const STAR_META = {
    ziwei: { name: '紫微', group: 'major' },
    tianji: { name: '天机', group: 'major' },
    taiyang: { name: '太阳', group: 'major' },
    wuqu: { name: '武曲', group: 'major' },
    tiantong: { name: '天同', group: 'major' },
    lianzhen: { name: '廉贞', group: 'major' },
    tianfu: { name: '天府', group: 'major' },
    taiyin: { name: '太阴', group: 'major' },
    tanlang: { name: '贪狼', group: 'major' },
    jumen: { name: '巨门', group: 'major' },
    tianxiang: { name: '天相', group: 'major' },
    tianliang: { name: '天梁', group: 'major' },
    qisha: { name: '七杀', group: 'major' },
    pojun: { name: '破军', group: 'major' },

    zuofu: { name: '左辅', group: 'auspicious' },
    youbi: { name: '右弼', group: 'auspicious' },
    wenchang: { name: '文昌', group: 'auspicious' },
    wenqu: { name: '文曲', group: 'auspicious' },
    tiankui: { name: '天魁', group: 'auspicious' },
    tianyue: { name: '天钺', group: 'auspicious' },
    lucun: { name: '禄存', group: 'auspicious' },
    tianma: { name: '天马', group: 'auspicious' },

    qingyang: { name: '擎羊', group: 'malefic' },
    tuoluo: { name: '陀罗', group: 'malefic' },
    huoxing: { name: '火星', group: 'malefic' },
    lingxing: { name: '铃星', group: 'malefic' },
    dikong: { name: '地空', group: 'malefic' },
    dijie: { name: '地劫', group: 'malefic' }
  };

  // 星曜在十二地支（子0..亥11）的庙旺利陷表（依《全书》及通用排盘标准）
  const BRIGHTNESS = {
    ziwei:    ['平', '庙', '旺', '旺', '得', '旺', '庙', '庙', '旺', '平', '得', '旺'],
    tianji:   ['庙', '陷', '得', '旺', '利', '平', '庙', '陷', '得', '旺', '利', '平'],
    taiyang:  ['陷', '陷', '旺', '庙', '旺', '旺', '旺', '得', '得', '平', '陷', '陷'],
    wuqu:     ['旺', '庙', '得', '利', '庙', '平', '旺', '庙', '得', '利', '庙', '平'],
    tiantong: ['旺', '不', '利', '平', '平', '庙', '陷', '不', '旺', '平', '平', '庙'],
    lianzhen: ['平', '利', '庙', '平', '利', '陷', '平', '利', '庙', '平', '利', '陷'],
    tianfu:   ['庙', '庙', '庙', '得', '庙', '得', '旺', '庙', '得', '旺', '庙', '得'],
    taiyin:   ['庙', '庙', '旺', '陷', '陷', '陷', '陷', '平', '利', '庙', '庙', '庙'],
    tanlang:  ['旺', '庙', '平', '利', '庙', '陷', '旺', '庙', '平', '利', '庙', '陷'],
    jumen:    ['旺', '不', '庙', '庙', '平', '旺', '旺', '不', '庙', '庙', '平', '旺'],
    tianxiang:['庙', '庙', '庙', '陷', '得', '得', '庙', '得', '庙', '陷', '得', '得'],
    tianliang:['庙', '庙', '庙', '庙', '庙', '陷', '庙', '庙', '陷', '得', '庙', '陷'],
    qisha:    ['旺', '庙', '庙', '旺', '庙', '平', '旺', '庙', '庙', '旺', '庙', '平'],
    pojun:    ['庙', '旺', '得', '陷', '旺', '平', '庙', '旺', '得', '陷', '旺', '平'],

    wenchang: ['陷', '得', '陷', '平', '庙', '旺', '陷', '得', '陷', '平', '庙', '旺'],
    wenqu:    ['庙', '庙', '平', '旺', '陷', '旺', '庙', '平', '旺', '陷', '旺', '陷'],
    qingyang: ['陷', '庙', '平', '陷', '庙', '平', '陷', '庙', '平', '陷', '庙', '平'],
    tuoluo:   ['陷', '庙', '陷', '平', '庙', '陷', '平', '庙', '陷', '平', '庙', '陷'],
    huoxing:  ['陷', '得', '庙', '利', '陷', '得', '庙', '利', '陷', '得', '庙', '利'],
    lingxing: ['陷', '得', '庙', '利', '陷', '得', '庙', '利', '陷', '得', '庙', '利']
  };

  // 十天干四化表（按甲0..癸9，{ lu, quan, ke, ji }）
  const SIHUA_SCHOOLS = {
    common: {
      name: '通行/飞星',
      table: [
        { lu: 'lianzhen', quan: 'pojun', ke: 'wuqu', ji: 'taiyang' },      // 甲: 廉破武阳
        { lu: 'tianji', quan: 'tianliang', ke: 'ziwei', ji: 'taiyin' },    // 乙: 机梁紫阴
        { lu: 'tiantong', quan: 'tianji', ke: 'wenchang', ji: 'lianzhen' },// 丙: 同机昌廉
        { lu: 'taiyin', quan: 'tiantong', ke: 'tianji', ji: 'jumen' },     // 丁: 阴同机巨
        { lu: 'tanlang', quan: 'taiyin', ke: 'youbi', ji: 'tianji' },      // 戊: 贪阴弼机
        { lu: 'wuqu', quan: 'tanlang', ke: 'tianliang', ji: 'wenqu' },     // 己: 武贪梁曲
        { lu: 'taiyang', quan: 'wuqu', ke: 'taiyin', ji: 'tiantong' },     // 庚: 阳武阴同
        { lu: 'jumen', quan: 'taiyang', ke: 'wenqu', ji: 'wenchang' },     // 辛: 巨阳曲昌
        { lu: 'tianliang', quan: 'ziwei', ke: 'zuofu', ji: 'wuqu' },       // 壬: 梁紫辅武
        { lu: 'pojun', quan: 'jumen', ke: 'taiyin', ji: 'tanlang' }        // 癸: 破巨阴贪
      ]
    },
    quanshu: {
      name: '《全书》古本',
      table: [
        { lu: 'lianzhen', quan: 'pojun', ke: 'wuqu', ji: 'taiyang' },
        { lu: 'tianji', quan: 'tianliang', ke: 'ziwei', ji: 'taiyin' },
        { lu: 'tiantong', quan: 'tianji', ke: 'wenchang', ji: 'lianzhen' },
        { lu: 'taiyin', quan: 'tiantong', ke: 'tianji', ji: 'jumen' },
        { lu: 'tanlang', quan: 'taiyin', ke: 'youbi', ji: 'tianji' },
        { lu: 'wuqu', quan: 'tanlang', ke: 'tianliang', ji: 'wenqu' },
        { lu: 'taiyang', quan: 'wuqu', ke: 'taiyin', ji: 'tiantong' },
        { lu: 'jumen', quan: 'taiyang', ke: 'wenqu', ji: 'wenchang' },
        { lu: 'tianliang', quan: 'ziwei', ke: 'tianfu', ji: 'wuqu' },      // 壬: 梁紫府武
        { lu: 'pojun', quan: 'jumen', ke: 'taiyin', ji: 'tanlang' }
      ]
    },
    zhongzhou: {
      name: '中州派',
      table: [
        { lu: 'lianzhen', quan: 'pojun', ke: 'wuqu', ji: 'taiyang' },
        { lu: 'tianji', quan: 'tianliang', ke: 'ziwei', ji: 'taiyin' },
        { lu: 'tiantong', quan: 'tianji', ke: 'wenchang', ji: 'lianzhen' },
        { lu: 'taiyin', quan: 'tiantong', ke: 'tianji', ji: 'jumen' },
        { lu: 'tanlang', quan: 'taiyin', ke: 'taiyang', ji: 'tianji' },    // 戊: 贪阴阳机
        { lu: 'wuqu', quan: 'tanlang', ke: 'tianliang', ji: 'wenqu' },
        { lu: 'taiyang', quan: 'wuqu', ke: 'tianfu', ji: 'tiantong' },     // 庚: 阳武府同
        { lu: 'jumen', quan: 'taiyang', ke: 'wenqu', ji: 'wenchang' },
        { lu: 'tianliang', quan: 'ziwei', ke: 'tianfu', ji: 'wuqu' },      // 壬: 梁紫府武
        { lu: 'pojun', quan: 'jumen', ke: 'taiyin', ji: 'tanlang' }
      ]
    },
    south: {
      name: '南派(庚同阴)',
      table: [
        { lu: 'lianzhen', quan: 'pojun', ke: 'wuqu', ji: 'taiyang' },
        { lu: 'tianji', quan: 'tianliang', ke: 'ziwei', ji: 'taiyin' },
        { lu: 'tiantong', quan: 'tianji', ke: 'wenchang', ji: 'lianzhen' },
        { lu: 'taiyin', quan: 'tiantong', ke: 'tianji', ji: 'jumen' },
        { lu: 'tanlang', quan: 'taiyin', ke: 'youbi', ji: 'tianji' },
        { lu: 'wuqu', quan: 'tanlang', ke: 'tianliang', ji: 'wenqu' },
        { lu: 'taiyang', quan: 'wuqu', ke: 'tiantong', ji: 'taiyin' },     // 庚: 阳武同阴
        { lu: 'jumen', quan: 'taiyang', ke: 'wenqu', ji: 'wenchang' },
        { lu: 'tianliang', quan: 'ziwei', ke: 'zuofu', ji: 'wuqu' },
        { lu: 'pojun', quan: 'jumen', ke: 'taiyin', ji: 'tanlang' }
      ]
    }
  };

  const SIHUA_TYPES = [
    { key: 'lu', name: '化禄', short: '禄' },
    { key: 'quan', name: '化权', short: '权' },
    { key: 'ke', name: '化科', short: '科' },
    { key: 'ji', name: '化忌', short: '忌' }
  ];

  // 计算五行局（命宫天干 s、地支 b -> 2,3,4,5,6）
  function calcBureau(stem, branch) {
    const sVal = Math.floor(stem / 2) + 1;
    const bVal = (Math.floor(branch / 2) % 3) + 1;
    let sum = sVal + bVal;
    if (sum > 5) sum -= 5;
    const map = [0, 3, 4, 2, 6, 5]; // 1木3 2金4 3水2 4火6 5土5
    return map[sum];
  }

  // 求紫微星地支索引 (0..11)
  function calcZiweiBranch(bureau, lunarDay) {
    const rem = lunarDay % bureau;
    const x = rem === 0 ? 0 : bureau - rem;
    const q = (lunarDay + x) / bureau;
    if (x % 2 === 0) {
      return (2 + (q - 1) + x) % 12;
    }
    return ((2 + (q - 1) - x) % 12 + 12) % 12;
  }

  // 依年/运/年/月/日/时干支求禄存、天魁、天钺、天马、流昌、流曲
  const LUCUN_BY_STEM = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
  const KUI_BY_STEM = [1, 0, 11, 11, 1, 0, 1, 6, 3, 3];
  const YUE_BY_STEM = [7, 8, 9, 9, 7, 8, 7, 2, 5, 5];
  const TIANMA_BY_BRANCH = [2, 11, 8, 5, 2, 11, 8, 5, 2, 11, 8, 5];
  // 流昌起巳甲乙顺不用四墓，流曲起酉甲乙逆不用四墓
  const LIUCHANG_BY_STEM = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
  const LIUQU_BY_STEM = [9, 8, 6, 5, 6, 5, 3, 2, 0, 11];

  function calcHuoLing(yearBranch, hourBranch) {
    // 申子辰(8,0,4): 火寅(2)铃戌(10); 寅午戌(2,6,10): 火丑(1)铃卯(3);
    // 巳酉丑(5,9,1): 火卯(3)铃戌(10); 亥卯未(11,3,7): 火酉(9)铃戌(10)
    const mod = yearBranch % 4;
    let huoBase = 2;
    let lingBase = 10;
    if (mod === 0) { huoBase = 2; lingBase = 10; }      // 子辰申
    else if (mod === 2) { huoBase = 1; lingBase = 3; }  // 寅午戌
    else if (mod === 1) { huoBase = 3; lingBase = 10; } // 丑巳酉
    else { huoBase = 9; lingBase = 10; }                // 卯未亥
    return {
      huoxing: (huoBase + hourBranch) % 12,
      lingxing: (lingBase + hourBranch) % 12
    };
  }

  function getSiHuaByStem(stem, schoolKey = 'common') {
    const school = SIHUA_SCHOOLS[schoolKey] || SIHUA_SCHOOLS.common;
    return school.table[stem];
  }

  // 安杂曜与神煞（按宫位收集）
  function placeMinorStars(params) {
    const { yearStem, yearBranch, month, day, hourBranch, mingIdx, shenIdx, zuofu, youbi, wenchang, wenqu, lucun, isForward } = params;
    const byBranch = Array.from({ length: 12 }, () => []);
    const add = (b, name, kind = 'minor') => {
      byBranch[((b % 12) + 12) % 12].push({ name, kind });
    };

    // 月系
    add(9 + (month - 1), '天刑');
    add(1 + (month - 1), '天姚');
    add([8, 8, 10, 10, 0, 0, 2, 2, 4, 4, 6, 6][month - 1], '解神');
    // 天巫：正五九在巳，二六十在申，三七十一在寅，四八十二在亥
    add([5, 8, 2, 11, 5, 8, 2, 11, 5, 8, 2, 11][month - 1], '天巫');
    add([10, 5, 4, 2, 7, 3, 11, 7, 2, 6, 10, 2][month - 1], '天月');
    add([2, 0, 10, 8, 6, 4, 2, 0, 10, 8, 6, 4][month - 1], '阴煞');

    // 时系
    add(6 + hourBranch, '台辅');
    add(2 + hourBranch, '封诰');

    // 日系
    add(zuofu + (day - 1), '三台');
    add(youbi - (day - 1), '八座');
    add(wenchang + (day - 2), '恩光');
    add(wenqu + (day - 2), '天贵');

    // 年支系
    const hongluan = ((3 - yearBranch) % 12 + 12) % 12;
    add(hongluan, '红鸾');
    add((hongluan + 6) % 12, '天喜');
    add(4 + yearBranch, '龙池');
    add(10 - yearBranch, '凤阁');
    add(6 - yearBranch, '天哭');
    add(6 + yearBranch, '天虚');

    // 孤辰 寡宿
    const guByMod = [[2, 10], [2, 10], [5, 1], [5, 1], [5, 1], [8, 4], [8, 4], [8, 4], [11, 7], [11, 7], [11, 7], [2, 10]];
    add(guByMod[yearBranch][0], '孤辰');
    add(guByMod[yearBranch][1], '寡宿');

    // 蜚廉（子丑寅在申酉戌，卯辰巳在巳午未，午未申在寅卯辰，酉戌亥在亥子丑）
    const feiMap = [8, 9, 10, 5, 6, 7, 2, 3, 4, 11, 0, 1];
    add(feiMap[yearBranch], '蜚廉');
    // 破碎（子午卯酉巳，辰戌丑未丑，寅申巳亥酉）
    const posuiMap = [5, 1, 9, 5, 1, 9, 5, 1, 9, 5, 1, 9];
    add(posuiMap[yearBranch], '破碎');
    // 华盖 & 咸池
    const huagaiMap = [4, 1, 10, 7, 4, 1, 10, 7, 4, 1, 10, 7];
    const xianchiMap = [9, 6, 3, 0, 9, 6, 3, 0, 9, 6, 3, 0];
    add(huagaiMap[yearBranch], '华盖');
    add(xianchiMap[yearBranch], '咸池');
    // 天德 月德 阴德 天空 年解 劫杀
    add(9 + yearBranch, '天德');
    add(5 + yearBranch, '月德');
    add(0 + yearBranch, '阴德');
    add(yearBranch + 1, '天空');
    add(10 - yearBranch, '年解');
    // 劫杀（申子辰巳, 寅午戌亥, 巳酉丑寅, 亥卯未申）
    add([5, 2, 11, 8][yearBranch % 4], '劫杀');

    // 命/身与年支：天才 天寿 天伤 天使 斗君
    add(mingIdx + yearBranch, '天才');
    add(shenIdx + yearBranch, '天寿');
    add((mingIdx - 7 + 12) % 12, '天伤'); // 交友宫
    add((mingIdx - 5 + 12) % 12, '天使'); // 疾厄宫
    add(yearBranch - (month - 1) + hourBranch, '斗君'); // 生年斗君

    // 天罗 地网（固定辰/戌）
    add(4, '天罗');
    add(10, '地网');

    // 年干系：天官 天福 天厨 截空 旬空
    const tianguanMap = [7, 4, 5, 2, 3, 9, 11, 9, 10, 6];
    const tianfuMap = [9, 8, 0, 11, 3, 2, 6, 5, 6, 5];
    const tianchuMap = [5, 6, 0, 5, 6, 8, 2, 6, 9, 11];
    add(tianguanMap[yearStem], '天官');
    add(tianfuMap[yearStem], '天福');
    add(tianchuMap[yearStem], '天厨');

    const jiekongPairs = [[8, 9], [6, 7], [4, 5], [2, 3], [0, 1]];
    const jkPair = jiekongPairs[yearStem % 5];
    add(yearStem % 2 === 0 ? jkPair[0] : jkPair[1], '截空');
    add(yearStem % 2 === 0 ? jkPair[1] : jkPair[0], '副截');

    const xunStart = ((yearBranch - yearStem) % 12 + 12) % 12;
    const xk1 = (xunStart + 10) % 12;
    const xk2 = (xunStart + 11) % 12;
    add(yearStem % 2 === 0 ? xk1 : xk2, '旬空');
    add(yearStem % 2 === 0 ? xk2 : xk1, '副旬');

    // 博士十二神（从禄存起，阳男阴女顺行，阴男阳女逆行）
    const boshi = Array(12).fill('');
    for (let i = 0; i < 12; i++) {
      const b = ((lucun + (isForward ? i : -i)) % 12 + 12) % 12;
      boshi[b] = BOSHI_STARS[i];
    }

    return { byBranch, boshi };
  }

  // 计算主命盘
  function calcChart(input, options = {}) {
    const {
      name = '命主',
      gender = 'male',
      solarDate = '1990-04-24',
      time = '12:25'
    } = input;

    const {
      sihuaSchool = 'common',
      lateZiNextDay = true,
      leapRule = 'split15' // 'split15' | 'prev' | 'next'
    } = options;

    const [yStr, mStr, dStr] = solarDate.split('-');
    const year = parseInt(yStr, 10) || 1990;
    const month = parseInt(mStr, 10) || 1;
    const day = parseInt(dStr, 10) || 1;

    const timeInfo = L.hourBranchFromTime(time);
    const hourBranch = timeInfo.branch;

    // 农历换算（23:00-23:59 若勾选晚子时换日则进次日）
    let jdn = L.gregorianToJdn(year, month, day);
    if (timeInfo.isLateZi && lateZiNextDay) {
      jdn += 1;
    }
    const effGreg = L.jdnToGregorian(jdn);
    const lunar = L.solarToLunar(effGreg.year, effGreg.month, effGreg.day);

    // 闰月安宫月数
    let effLunarMonth = lunar.month;
    if (lunar.isLeap) {
      if (leapRule === 'next') {
        effLunarMonth = (lunar.month % 12) + 1;
      } else if (leapRule === 'split15' && lunar.day > 15) {
        effLunarMonth = (lunar.month % 12) + 1;
      }
    }

    // 生年干支（农历年）
    const yearGz = L.yearGanZhi(lunar.year);
    const yearStem = yearGz.stem;
    const yearBranch = yearGz.branch;
    const monthGz = L.monthGanZhi(yearStem, lunar.month);
    const dayGz = L.dayGanZhiFromJdn(jdn);
    const hourGz = L.hourGanZhi(dayGz.stem, hourBranch);

    const isYangYear = yearStem % 2 === 0;
    const isForward = gender === 'male' ? isYangYear : !isYangYear;

    // 1. 命宫 & 身宫
    const monthPos = (2 + effLunarMonth - 1) % 12;
    const mingIdx = ((monthPos - hourBranch) % 12 + 12) % 12;
    const shenIdx = (monthPos + hourBranch) % 12;

    // 2. 十二宫干（五虎遁）
    const yinStem = ((yearStem % 5) * 2 + 2) % 10;
    const palaceStems = [];
    for (let b = 0; b < 12; b++) {
      palaceStems[b] = (yinStem + ((b - 2 + 12) % 12)) % 10;
    }

    // 3. 五行局 & 大限
    const bureau = calcBureau(palaceStems[mingIdx], mingIdx);
    const bureauInfo = BUREAU_INFO[bureau];

    // 4. 安十四主星
    const ziweiIdx = calcZiweiBranch(bureau, lunar.day);
    const tianfuIdx = ((4 - ziweiIdx) % 12 + 12) % 12;

    const starPositions = {
      ziwei: ziweiIdx,
      tianji: (ziweiIdx + 11) % 12,
      taiyang: (ziweiIdx + 9) % 12,
      wuqu: (ziweiIdx + 8) % 12,
      tiantong: (ziweiIdx + 7) % 12,
      lianzhen: (ziweiIdx + 4) % 12,

      tianfu: tianfuIdx,
      taiyin: (tianfuIdx + 1) % 12,
      tanlang: (tianfuIdx + 2) % 12,
      jumen: (tianfuIdx + 3) % 12,
      tianxiang: (tianfuIdx + 4) % 12,
      tianliang: (tianfuIdx + 5) % 12,
      qisha: (tianfuIdx + 6) % 12,
      pojun: (tianfuIdx + 10) % 12,

      zuofu: (4 + effLunarMonth - 1) % 12,
      youbi: ((10 - (effLunarMonth - 1)) % 12 + 12) % 12,
      wenchang: ((10 - hourBranch) % 12 + 12) % 12,
      wenqu: (4 + hourBranch) % 12,
      tiankui: KUI_BY_STEM[yearStem],
      tianyue: YUE_BY_STEM[yearStem],
      lucun: LUCUN_BY_STEM[yearStem],
      tianma: TIANMA_BY_BRANCH[yearBranch],
      qingyang: (LUCUN_BY_STEM[yearStem] + 1) % 12,
      tuoluo: (LUCUN_BY_STEM[yearStem] + 11) % 12,
      dikong: ((11 - hourBranch) % 12 + 12) % 12,
      dijie: (11 + hourBranch) % 12
    };
    const hl = calcHuoLing(yearBranch, hourBranch);
    starPositions.huoxing = hl.huoxing;
    starPositions.lingxing = hl.lingxing;

    // 命主与身主
    const MINGZHU_BY_BRANCH = ['贪狼', '巨门', '禄存', '文曲', '廉贞', '武曲', '破军', '武曲', '廉贞', '文曲', '禄存', '巨门'];
    const SHENZHU_BY_BRANCH = ['火星', '天相', '天梁', '天同', '文昌', '天机', '火星', '天相', '天梁', '天同', '文昌', '天机'];
    const mingzhu = MINGZHU_BY_BRANCH[mingIdx];
    const shenzhu = SHENZHU_BY_BRANCH[yearBranch];

    // 原局十二宫归属
    const natalPalaceIndexByBranch = Array(12).fill(0);
    for (let k = 0; k < 12; k++) {
      const b = ((mingIdx - k) % 12 + 12) % 12;
      natalPalaceIndexByBranch[b] = k;
    }

    // 生年四化
    const natalSiHua = getSiHuaByStem(yearStem, sihuaSchool);

    // 杂曜 & 博士十二神 & 长生十二神
    const minor = placeMinorStars({
      yearStem,
      yearBranch,
      month: effLunarMonth,
      day: lunar.day,
      hourBranch,
      mingIdx,
      shenIdx,
      zuofu: starPositions.zuofu,
      youbi: starPositions.youbi,
      wenchang: starPositions.wenchang,
      wenqu: starPositions.wenqu,
      lucun: starPositions.lucun,
      isForward
    });

    const changsheng = Array(12).fill('');
    for (let i = 0; i < 12; i++) {
      const b = ((bureauInfo.changshengStart + (isForward ? i : -i)) % 12 + 12) % 12;
      changsheng[b] = TWELVE_STAGES[i];
    }

    // 十二大限
    const dayunList = [];
    for (let i = 0; i < 12; i++) {
      const b = ((mingIdx + (isForward ? i : -i)) % 12 + 12) % 12;
      const startAge = bureau + i * 10;
      const endAge = startAge + 9;
      const startYear = lunar.year + startAge - 1;
      const endYear = lunar.year + endAge - 1;
      const pIdx = natalPalaceIndexByBranch[b];
      dayunList.push({
        index: i,
        branch: b,
        stem: palaceStems[b],
        ganZhi: STEMS[palaceStems[b]] + BRANCHES[b],
        natalPalaceName: PALACE_NAMES[pIdx],
        startAge,
        endAge,
        startYear,
        endYear
      });
    }

    // 组装十二宫星曜 + 自化（外相/内向）
    const palaces = [];
    const starLocation = {}; // starId -> branch

    Object.entries(starPositions).forEach(([starId, b]) => {
      starLocation[starId] = b;
    });

    for (let b = 0; b < 12; b++) {
      const pStem = palaceStems[b];
      const oppB = (b + 6) % 12;
      const oppStem = palaceStems[oppB];
      const ownSihua = getSiHuaByStem(pStem, sihuaSchool);
      const oppSihua = getSiHuaByStem(oppStem, sihuaSchool);

      const starsInPalace = [];
      Object.entries(STAR_META).forEach(([starId, meta]) => {
        if (starPositions[starId] !== b) return;
        const bright = BRIGHTNESS[starId] ? BRIGHTNESS[starId][b] : '';

        // 计算自化：离心（外相）与 向心（内向）
        const selfHua = [];
        SIHUA_TYPES.forEach((t) => {
          if (ownSihua[t.key] === starId) {
            selfHua.push({ dir: 'out', label: '外相', shortDir: '外', type: t.key, typeShort: t.short, fromBranch: b });
          }
          if (oppSihua[t.key] === starId) {
            selfHua.push({ dir: 'in', label: '内向', shortDir: '内', type: t.key, typeShort: t.short, fromBranch: oppB });
          }
        });

        starsInPalace.push({
          id: starId,
          name: meta.name,
          group: meta.group,
          brightness: bright,
          selfHua
        });
      });

      const dy = dayunList.find((d) => d.branch === b);
      const pIdx = natalPalaceIndexByBranch[b];
      const palaceSelfOut = [];
      const palaceSelfIn = [];
      starsInPalace.forEach((s) => {
        s.selfHua.forEach((sh) => {
          const item = { starId: s.id, starName: s.name, ...sh };
          if (sh.dir === 'out') palaceSelfOut.push(item);
          else palaceSelfIn.push(item);
        });
      });

      palaces.push({
        branch: b,
        branchName: BRANCHES[b],
        stem: pStem,
        stemName: STEMS[pStem],
        ganZhi: STEMS[pStem] + BRANCHES[b],
        palaceIdx: pIdx,
        palaceName: PALACE_NAMES[pIdx],
        palaceShort: PALACE_SHORTS[pIdx],
        isMing: b === mingIdx,
        isShen: b === shenIdx,
        dayunRange: dy ? `${dy.startAge}-${dy.endAge}` : '',
        dayunIndex: dy ? dy.index : 0,
        changsheng: changsheng[b],
        boshi: minor.boshi[b],
        stars: starsInPalace,
        minorStars: minor.byBranch[b],
        selfOut: palaceSelfOut,
        selfIn: palaceSelfIn,
        ownSihua
      });
    }

    return {
      input: { name, gender, solarDate, time },
      options: { sihuaSchool, lateZiNextDay, leapRule },
      lunar,
      lunarText: L.formatLunarStr(lunar),
      effLunarMonth,
      hourBranch,
      pillars: {
        year: yearGz,
        month: monthGz,
        day: dayGz,
        hour: hourGz
      },
      genderText: gender === 'male' ? (isYangYear ? '阳男' : '阴男') : (isYangYear ? '阳女' : '阴女'),
      isForward,
      bureau,
      bureauName: bureauInfo.name,
      mingIdx,
      shenIdx,
      mingzhu,
      shenzhu,
      palaceStems,
      natalSiHua,
      starLocation,
      dayunList,
      palaces
    };
  }

  // 计算任意被点击宫位的飞星四化（去哪里）
  function getPalaceFlying(chart, sourceBranch) {
    if (sourceBranch === null || sourceBranch === undefined) return null;
    const p = chart.palaces[sourceBranch];
    if (!p) return null;
    const sh = getSiHuaByStem(p.stem, chart.options.sihuaSchool);
    const targets = {};
    const items = [];
    SIHUA_TYPES.forEach((t) => {
      const starId = sh[t.key];
      const targetBranch = chart.starLocation[starId];
      const targetPalace = chart.palaces[targetBranch];
      const targetStar = targetPalace.stars.find((s) => s.id === starId);
      const isSelfOut = targetBranch === sourceBranch;
      const isSelfIn = targetBranch === (sourceBranch + 6) % 12;
      targets[starId] = {
        type: t.key,
        typeName: t.name,
        typeShort: t.short,
        starId,
        starName: STAR_META[starId].name,
        brightness: targetStar ? targetStar.brightness : '',
        targetBranch,
        targetPalaceName: targetPalace.palaceName,
        targetGanZhi: targetPalace.ganZhi,
        isSelfOut,
        isSelfIn
      };
      items.push(targets[starId]);
    });
    return {
      sourceBranch,
      sourcePalaceName: p.palaceName,
      sourceGanZhi: p.ganZhi,
      stemName: p.stemName,
      sanfangBranches: [
        sourceBranch,
        (sourceBranch + 4) % 12,
        (sourceBranch + 6) % 12,
        (sourceBranch + 8) % 12
      ],
      targets,
      items
    };
  }

  // 计算飞入目标宫位的各宫宫干四化（哪里飞过来，包含本宫离心与对宫向心）
  function getPalaceIncoming(chart, targetBranch) {
    if (targetBranch === null || targetBranch === undefined) return [];
    const targetPalace = chart.palaces[targetBranch];
    if (!targetPalace) return [];
    const incoming = [];

    for (let srcBranch = 0; srcBranch < 12; srcBranch++) {
      const srcPalace = chart.palaces[srcBranch];
      const sh = getSiHuaByStem(srcPalace.stem, chart.options.sihuaSchool);
      SIHUA_TYPES.forEach((t) => {
        const starId = sh[t.key];
        if (chart.starLocation[starId] !== targetBranch) return;
        const starObj = targetPalace.stars.find((s) => s.id === starId);
        const isSelfOut = srcBranch === targetBranch;
        const isSelfIn = srcBranch === (targetBranch + 6) % 12;
        incoming.push({
          type: t.key,
          typeName: t.name,
          typeShort: t.short,
          starId,
          starName: STAR_META[starId].name,
          brightness: starObj ? starObj.brightness : '',
          fromBranch: srcBranch,
          fromGanZhi: srcPalace.ganZhi,
          fromStemName: srcPalace.stemName,
          fromPalaceName: srcPalace.palaceName,
          isSelfOut,
          isSelfIn
        });
      });
    }
    return incoming;
  }

  // 根据 12 命宫起始支生成 12 宫短标签与完整宫名映射
  function buildOverlayNames(mingBranch, prefix) {
    const shortMap = {};
    const fullMap = {};
    for (let k = 0; k < 12; k++) {
      const b = ((mingBranch - k) % 12 + 12) % 12;
      shortMap[b] = `${prefix}${PALACE_SHORTS[k]}`;
      fullMap[b] = PALACE_NAMES[k];
    }
    return { shortMap, fullMap };
  }

  // 计算五层运限叠盘（大运、年运、月运、日运、时运）
  function calcTransit(chart, filter) {
    const school = chart.options.sihuaSchool;
    const stemMode = filter.transitStemMode || 'ganzhi'; // 'ganzhi' | 'palace'

    const layers = [];
    // 层 0: 本命生年
    layers.push({
      key: 'natal',
      label: '生年',
      prefix: '生',
      ganZhi: chart.pillars.year.text,
      stem: chart.pillars.year.stem,
      mingBranch: chart.mingIdx,
      sihua: chart.natalSiHua,
      enabled: true,
      palaceNames: null
    });

    // 层 1: 大运
    const dyIdx = Math.max(0, Math.min(11, filter.dayunIdx ?? 0));
    const dy = chart.dayunList[dyIdx];
    const dyActive = Boolean(filter.enableDayun);
    if (dyActive) {
      const dyOv = buildOverlayNames(dy.branch, '运');
      layers.push({
        key: 'dayun',
        label: '大运',
        prefix: '运',
        ganZhi: `${dy.ganZhi} (${dy.startAge}-${dy.endAge}岁)`,
        stem: dy.stem,
        mingBranch: dy.branch,
        sihua: getSiHuaByStem(dy.stem, school),
        enabled: true,
        palaceNames: dyOv.shortMap,
        palaceFullNames: dyOv.fullMap
      });
    }

    // 层 2: 流年
    const targetYear = filter.year || new Date().getFullYear();
    const yearGz = L.yearGanZhi(targetYear);
    const yearMingBranch = yearGz.branch;
    const yearStemForSihua = stemMode === 'palace' ? chart.palaceStems[yearMingBranch] : yearGz.stem;
    if (filter.enableYear) {
      const age = targetYear - chart.lunar.year + 1;
      const yrOv = buildOverlayNames(yearMingBranch, '年');
      layers.push({
        key: 'year',
        label: '流年',
        prefix: '年',
        ganZhi: `${targetYear} ${yearGz.text} (${age}岁)`,
        stem: yearStemForSihua,
        mingBranch: yearMingBranch,
        sihua: getSiHuaByStem(yearStemForSihua, school),
        enabled: true,
        palaceNames: yrOv.shortMap,
        palaceFullNames: yrOv.fullMap
      });
    }

    // 流年斗君 (正月所在宫)
    const douJunBranch = ((yearMingBranch - (chart.effLunarMonth - 1) + chart.hourBranch) % 12 + 12) % 12;

    // 层 3: 流月
    const tMonth = Math.max(1, Math.min(12, filter.month || 1));
    const tIsLeap = Boolean(filter.isLeapMonth) && L.leapMonthOf(targetYear) === tMonth;
    let effTransitMonth = tMonth;
    const tDay = Math.max(1, filter.day || 1);
    if (tIsLeap && chart.options.leapRule === 'next') {
      effTransitMonth = (tMonth % 12) + 1;
    } else if (tIsLeap && chart.options.leapRule === 'split15' && tDay > 15) {
      effTransitMonth = (tMonth % 12) + 1;
    }
    const monthMingBranch = (douJunBranch + (effTransitMonth - 1)) % 12;
    const monthGz = L.monthGanZhi(yearGz.stem, tMonth);
    const monthStemForSihua = stemMode === 'palace' ? chart.palaceStems[monthMingBranch] : monthGz.stem;
    if (filter.enableMonth) {
      const mLabel = `${tIsLeap ? '闰' : ''}${L.LUNAR_MONTH_NAMES[tMonth - 1]}月`;
      const moOv = buildOverlayNames(monthMingBranch, '月');
      layers.push({
        key: 'month',
        label: '流月',
        prefix: '月',
        ganZhi: `${mLabel} ${monthGz.text}`,
        stem: monthStemForSihua,
        mingBranch: monthMingBranch,
        sihua: getSiHuaByStem(monthStemForSihua, school),
        enabled: true,
        palaceNames: moOv.shortMap,
        palaceFullNames: moOv.fullMap
      });
    }

    // 层 4: 流日
    const solarInfo = L.lunarToSolar(targetYear, tMonth, tIsLeap, tDay);
    const tHour = Math.max(0, Math.min(11, filter.hourBranch ?? 0));
    let effDayJdn = solarInfo.jdn;
    // 子时若用户按 23:00 换日可在时运中直接选次日；此处流日以所选农历日为准
    const dayGz = L.dayGanZhiFromJdn(effDayJdn);
    const dayMingBranch = (monthMingBranch + (solarInfo.lunarDay - 1)) % 12;
    const dayStemForSihua = stemMode === 'palace' ? chart.palaceStems[dayMingBranch] : dayGz.stem;
    if (filter.enableDay) {
      const dLabel = L.LUNAR_DAY_NAMES[solarInfo.lunarDay] || String(solarInfo.lunarDay);
      const dyOv = buildOverlayNames(dayMingBranch, '日');
      layers.push({
        key: 'day',
        label: '流日',
        prefix: '日',
        ganZhi: `${dLabel} ${dayGz.text} (${solarInfo.dateStr})`,
        stem: dayStemForSihua,
        mingBranch: dayMingBranch,
        sihua: getSiHuaByStem(dayStemForSihua, school),
        enabled: true,
        palaceNames: dyOv.shortMap,
        palaceFullNames: dyOv.fullMap
      });
    }

    // 层 5: 流时
    const hourGz = L.hourGanZhi(dayGz.stem, tHour);
    const hourMingBranch = (dayMingBranch + tHour) % 12;
    const hourStemForSihua = stemMode === 'palace' ? chart.palaceStems[hourMingBranch] : hourGz.stem;
    if (filter.enableHour) {
      const hrOv = buildOverlayNames(hourMingBranch, '时');
      layers.push({
        key: 'hour',
        label: '流时',
        prefix: '时',
        ganZhi: `${hourGz.text}时`,
        stem: hourStemForSihua,
        mingBranch: hourMingBranch,
        sihua: getSiHuaByStem(hourStemForSihua, school),
        enabled: true,
        palaceNames: hrOv.shortMap,
        palaceFullNames: hrOv.fullMap
      });
    }

    // 汇总每颗星当前激活的所有四化标签
    const starTransformMap = {}; // starId -> [{ layerKey, prefix, type, typeShort }]
    layers.forEach((layer) => {
      SIHUA_TYPES.forEach((t) => {
        const starId = layer.sihua[t.key];
        if (!starTransformMap[starId]) starTransformMap[starId] = [];
        starTransformMap[starId].push({
          layerKey: layer.key,
          prefix: layer.prefix,
          type: t.key,
          typeShort: t.short,
          label: `${layer.prefix}${t.short}`
        });
      });
    });

    // 流曜（大运、流年、流月、流日、流时的禄羊陀魁钺马昌曲鸾喜）
    const transitStarsByBranch = Array.from({ length: 12 }, () => []);
    const addTransitStars = (stem, branch, prefix) => {
      const lc = LUCUN_BY_STEM[stem];
      transitStarsByBranch[lc].push(`${prefix}禄`);
      transitStarsByBranch[(lc + 1) % 12].push(`${prefix}羊`);
      transitStarsByBranch[(lc + 11) % 12].push(`${prefix}陀`);
      transitStarsByBranch[KUI_BY_STEM[stem]].push(`${prefix}魁`);
      transitStarsByBranch[YUE_BY_STEM[stem]].push(`${prefix}钺`);
      transitStarsByBranch[TIANMA_BY_BRANCH[branch]].push(`${prefix}马`);
      transitStarsByBranch[LIUCHANG_BY_STEM[stem]].push(`${prefix}昌`);
      transitStarsByBranch[LIUQU_BY_STEM[stem]].push(`${prefix}曲`);
      const luan = ((3 - branch) % 12 + 12) % 12;
      transitStarsByBranch[luan].push(`${prefix}鸾`);
      transitStarsByBranch[(luan + 6) % 12].push(`${prefix}喜`);
    };
    if (dyActive) addTransitStars(dy.stem, dy.branch, '运');
    if (filter.enableYear) {
      const yBr = stemMode === 'palace' ? yearMingBranch : yearGz.branch;
      addTransitStars(yearStemForSihua, yBr, '年');
    }
    if (filter.enableMonth) {
      const mBr = stemMode === 'palace' ? monthMingBranch : monthGz.branch;
      addTransitStars(monthStemForSihua, mBr, '月');
    }
    if (filter.enableDay) {
      const dBr = stemMode === 'palace' ? dayMingBranch : dayGz.branch;
      addTransitStars(dayStemForSihua, dBr, '日');
    }
    if (filter.enableHour) {
      const hBr = stemMode === 'palace' ? hourMingBranch : hourGz.branch;
      addTransitStars(hourStemForSihua, hBr, '时');
    }

    // 岁前十二神（按流年地支，若未开启流年则按生年地支）
    const refYearBranch = filter.enableYear ? yearGz.branch : chart.pillars.year.branch;
    const suiqianByBranch = Array(12).fill('');
    const jqStarts = [0, 9, 6, 3]; // 申子辰->子(0), 巳酉丑->酉(9), 寅午戌->午(6), 亥卯未->卯(3)
    const jqStart = jqStarts[refYearBranch % 4];
    const jiangqianByBranch = Array(12).fill('');
    for (let i = 0; i < 12; i++) {
      suiqianByBranch[(refYearBranch + i) % 12] = SUIQIAN_STARS[i];
      jiangqianByBranch[(jqStart + i) % 12] = JIANGQIAN_STARS[i];
    }

    return {
      layers,
      douJunBranch,
      yearGz,
      monthGz,
      dayGz,
      hourGz,
      solarInfo,
      starTransformMap,
      transitStarsByBranch,
      suiqianByBranch,
      jiangqianByBranch
    };
  }

  return {
    PALACE_NAMES,
    PALACE_SHORTS,
    STAR_META,
    SIHUA_SCHOOLS,
    SIHUA_TYPES,
    calcChart,
    getPalaceFlying,
    getPalaceIncoming,
    calcTransit
  };
})();
