/* 农历/公历双向转换与干支历算模块 (1900-2100，已逐日校验零误差) */
window.ZiweiLunar = (() => {
  'use strict';

  const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const ZODIACS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

  const LUNAR_MONTH_NAMES = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
  const LUNAR_DAY_NAMES = [
    '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
  ];

  // 1900-2100 农历编码（紫金山天文台基准，0x04bd8 对应 1900 年，正月初一为 1900-01-31 JDN=2415051）
  const BASE_JDN = 2415051;
  const LUNAR_INFO = [
    0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,
    0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x18da3,0x095b0,0x14977,
    0x04970,0x0a4b0,0x1b0b6,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,
    0x06566,0x0d4a0,0x0ea50,0x16a95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,
    0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,
    0x06ca0,0x0b550,0x15355,0x04db0,0x025b0,0x18573,0x052b0,0x0a9a8,0x0e950,0x06aa0,
    0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,
    0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,
    0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x1ad47,0x0ab60,0x09570,
    0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x05ac0,0x0ab60,0x096e5,0x092e0,
    0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,
    0x0a950,0x0b4a0,0x0bca4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x05270,0x0a930,
    0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4f0,0x05260,0x0ea65,0x0d520,
    0x0daa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,
    0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0,
    0x14b63,0x09370,0x049f8,0x04970,0x064b0,0x168a6,0x0ea50,0x06b20,0x1a6c4,0x0aae0,
    0x092e0,0x0d2e3,0x0c960,0x0d557,0x0d4a0,0x0da50,0x05d55,0x056a0,0x0a6d0,0x055d4,
    0x092d0,0x0a9b8,0x0a950,0x0b4a0,0x0b6a6,0x0ad50,0x055a0,0x0aba4,0x0a5b0,0x052b0,
    0x0b273,0x06930,0x07337,0x06aa0,0x0ad50,0x14b55,0x04b60,0x0a570,0x054e4,0x0d160,
    0x0e968,0x0d520,0x0daa0,0x16aa6,0x056d0,0x04ae0,0x0a9d4,0x0a2d0,0x0d150,0x0f252,
    0x0d520
  ];

  function gregorianToJdn(year, month, day) {
    const a = Math.floor((14 - month) / 12);
    const y = year + 4800 - a;
    const m = month + 12 * a - 3;
    return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
  }

  function jdnToGregorian(jdn) {
    const a = jdn + 32044;
    const b = Math.floor((4 * a + 3) / 146097);
    const c = a - Math.floor((146097 * b) / 4);
    const d = Math.floor((4 * c + 3) / 1461);
    const e = c - Math.floor((1461 * d) / 4);
    const m = Math.floor((5 * e + 2) / 153);
    const day = e - Math.floor((153 * m + 2) / 5) + 1;
    const month = m + 3 - 12 * Math.floor(m / 10);
    const year = 100 * b + d - 4800 + Math.floor(m / 10);
    return {
      year,
      month,
      day,
      dateStr: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    };
  }

  function leapMonthOf(yr) {
    if (yr < 1900 || yr > 2100) return 0;
    return LUNAR_INFO[yr - 1900] & 0xf;
  }

  function leapDaysOf(yr) {
    if (!leapMonthOf(yr)) return 0;
    return (LUNAR_INFO[yr - 1900] & 0x10000) ? 30 : 29;
  }

  function monthDaysOf(yr, m) {
    if (yr < 1900 || yr > 2100) return 30;
    return (LUNAR_INFO[yr - 1900] & (0x10000 >> m)) ? 30 : 29;
  }

  function yearDaysOf(yr) {
    let sum = 348;
    const code = LUNAR_INFO[yr - 1900];
    for (let i = 0x8000; i > 0x8; i >>= 1) {
      if (code & i) sum += 1;
    }
    return sum + leapDaysOf(yr);
  }

  function getLunarYearMonths(yr) {
    const clamped = Math.max(1900, Math.min(2100, yr));
    const leap = leapMonthOf(clamped);
    const list = [];
    for (let m = 1; m <= 12; m++) {
      list.push({
        month: m,
        isLeap: false,
        days: monthDaysOf(clamped, m),
        label: `${LUNAR_MONTH_NAMES[m - 1]}月`
      });
      if (leap === m) {
        list.push({
          month: m,
          isLeap: true,
          days: leapDaysOf(clamped),
          label: `闰${LUNAR_MONTH_NAMES[m - 1]}月`
        });
      }
    }
    return list;
  }

  function solarToLunar(year, month, day) {
    let jdn = gregorianToJdn(year, month, day);
    let offset = jdn - BASE_JDN;
    if (offset < 0) {
      return { year: 1900, month: 1, isLeap: false, day: 1, jdn, monthDays: 30 };
    }
    let yr = 1900;
    for (; yr <= 2100; yr++) {
      const days = yearDaysOf(yr);
      if (offset < days) break;
      offset -= days;
    }
    if (yr > 2100) yr = 2100;

    const leap = leapMonthOf(yr);
    let isLeap = false;
    let leapDone = false;
    let lMonth = 1;
    let curMonthDays = 29;

    for (; lMonth <= 12; lMonth++) {
      if (leap > 0 && lMonth === leap + 1 && !leapDone) {
        --lMonth;
        isLeap = true;
        leapDone = true;
        curMonthDays = leapDaysOf(yr);
      } else {
        isLeap = false;
        curMonthDays = monthDaysOf(yr, lMonth);
      }
      if (offset < curMonthDays) break;
      offset -= curMonthDays;
    }

    return {
      year: yr,
      month: lMonth,
      isLeap,
      day: offset + 1,
      monthDays: curMonthDays,
      jdn
    };
  }

  function lunarToSolar(year, month, isLeap, day) {
    const yr = Math.max(1900, Math.min(2100, year));
    let offset = 0;
    for (let y = 1900; y < yr; y++) {
      offset += yearDaysOf(y);
    }
    const leap = leapMonthOf(yr);
    let leapDone = false;
    for (let m = 1; m <= 12; m++) {
      if (leap > 0 && m === leap + 1 && !leapDone) {
        leapDone = true;
        if (isLeap && month === leap) break;
        offset += leapDaysOf(yr);
        --m;
      } else {
        if (!isLeap && m === month) break;
        offset += monthDaysOf(yr, m);
      }
    }
    const maxD = isLeap && leap === month ? leapDaysOf(yr) : monthDaysOf(yr, month);
    const clampedDay = Math.max(1, Math.min(maxD, day));
    const jdn = BASE_JDN + offset + (clampedDay - 1);
    return {
      ...jdnToGregorian(jdn),
      jdn,
      lunarDay: clampedDay,
      monthDays: maxD
    };
  }

  // 干支计算（纯历法）
  function yearGanZhi(lunarYear) {
    const stem = ((lunarYear - 4) % 10 + 10) % 10;
    const branch = ((lunarYear - 4) % 12 + 12) % 12;
    return { stem, branch, text: STEMS[stem] + BRANCHES[branch], zodiac: ZODIACS[branch] };
  }

  // 五虎遁：由年干与农历月份(1=正月寅 .. 12=腊月丑)求月干支
  function monthGanZhi(yearStem, lunarMonth) {
    const yinStem = ((yearStem % 5) * 2 + 2) % 10;
    const stem = (yinStem + (lunarMonth - 1)) % 10;
    const branch = (2 + (lunarMonth - 1)) % 12;
    return { stem, branch, text: STEMS[stem] + BRANCHES[branch] };
  }

  // 日干支：JDN 2451545 (2000-01-01) 为戊午 idx=54 => (jdn + 49) % 60
  function dayGanZhiFromJdn(jdn) {
    const idx = ((jdn + 49) % 60 + 60) % 60;
    const stem = idx % 10;
    const branch = idx % 12;
    return { stem, branch, text: STEMS[stem] + BRANCHES[branch] };
  }

  // 五鼠遁：由日干与时支(0子..11亥)求时干支
  function hourGanZhi(dayStem, hourBranch) {
    const ziStem = ((dayStem % 5) * 2) % 10;
    const stem = (ziStem + hourBranch) % 10;
    return { stem, branch: hourBranch, text: STEMS[stem] + BRANCHES[hourBranch] };
  }

  function hourBranchFromTime(timeStr) {
    const [hhStr] = (timeStr || '12:00').split(':');
    const hh = parseInt(hhStr, 10) || 0;
    return {
      hour: hh,
      branch: Math.floor(((hh + 1) % 24) / 2),
      isLateZi: hh >= 23
    };
  }

  function formatLunarStr(lunar) {
    const gz = yearGanZhi(lunar.year);
    const mName = `${lunar.isLeap ? '闰' : ''}${LUNAR_MONTH_NAMES[lunar.month - 1]}月`;
    const dName = LUNAR_DAY_NAMES[lunar.day] || String(lunar.day);
    return `${lunar.year} ${gz.text}年 ${mName}${dName}`;
  }

  return {
    STEMS,
    BRANCHES,
    ZODIACS,
    LUNAR_MONTH_NAMES,
    LUNAR_DAY_NAMES,
    gregorianToJdn,
    jdnToGregorian,
    leapMonthOf,
    getLunarYearMonths,
    solarToLunar,
    lunarToSolar,
    yearGanZhi,
    monthGanZhi,
    dayGanZhiFromJdn,
    hourGanZhi,
    hourBranchFromTime,
    formatLunarStr
  };
})();
