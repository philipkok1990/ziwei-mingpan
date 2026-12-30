/* 紫微斗数交互式命盘控制器 (js/app.js) */
(() => {
  'use strict';

  const L = window.ZiweiLunar;
  const E = window.ZiweiEngine;
  const Store = window.PersonStore;

  // 标准紫微方盘 12 地支固定网格位置 (1-based CSS Grid row/col) & 内外方向向量
  // outVec: 离心(外相)方向；inVec: 向心(内向)方向
  const GRID_LAYOUT = {
    5:  { row: 1, col: 1, outSym: '↖', inSym: '↘', outVec: [-1, -1], inVec: [1, 1],   edgeOut: 'top',    edgeIn: 'bottom' }, // 巳
    6:  { row: 1, col: 2, outSym: '↑', inSym: '↓', outVec: [0, -1],  inVec: [0, 1],   edgeOut: 'top',    edgeIn: 'bottom' }, // 午
    7:  { row: 1, col: 3, outSym: '↑', inSym: '↓', outVec: [0, -1],  inVec: [0, 1],   edgeOut: 'top',    edgeIn: 'bottom' }, // 未
    8:  { row: 1, col: 4, outSym: '↗', inSym: '↙', outVec: [1, -1],  inVec: [-1, 1],  edgeOut: 'top',    edgeIn: 'bottom' }, // 申
    4:  { row: 2, col: 1, outSym: '←', inSym: '→', outVec: [-1, 0],  inVec: [1, 0],   edgeOut: 'left',   edgeIn: 'right'  }, // 辰
    9:  { row: 2, col: 4, outSym: '→', inSym: '←', outVec: [1, 0],   inVec: [-1, 0],  edgeOut: 'right',  edgeIn: 'left'   }, // 酉
    3:  { row: 3, col: 1, outSym: '←', inSym: '→', outVec: [-1, 0],  inVec: [1, 0],   edgeOut: 'left',   edgeIn: 'right'  }, // 卯
    10: { row: 3, col: 4, outSym: '→', inSym: '←', outVec: [1, 0],   inVec: [-1, 0],  edgeOut: 'right',  edgeIn: 'left'   }, // 戌
    2:  { row: 4, col: 1, outSym: '↙', inSym: '↗', outVec: [-1, 1],  inVec: [1, -1],  edgeOut: 'bottom', edgeIn: 'top'    }, // 寅
    1:  { row: 4, col: 2, outSym: '↓', inSym: '↑', outVec: [0, 1],   inVec: [0, -1],  edgeOut: 'bottom', edgeIn: 'top'    }, // 丑
    0:  { row: 4, col: 3, outSym: '↓', inSym: '↑', outVec: [0, 1],   inVec: [0, -1],  edgeOut: 'bottom', edgeIn: 'top'    }, // 子
    11: { row: 4, col: 4, outSym: '↘', inSym: '↖', outVec: [1, 1],   inVec: [-1, -1], edgeOut: 'bottom', edgeIn: 'top'    }  // 亥
  };

  // 渲染顺序（按网格从上到下、从左到右）
  const RENDER_BRANCH_ORDER = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11];

  const HOUR_LABELS = [
    '子时 (23-01)', '丑时 (01-03)', '寅时 (03-05)', '卯时 (05-07)',
    '辰时 (07-09)', '巳时 (09-11)', '午时 (11-13)', '未时 (13-15)',
    '申时 (15-17)', '酉时 (17-19)', '戌时 (19-21)', '亥时 (21-23)'
  ];

  const SIHUA_CSS = {
    lu: { color: 'var(--lu)', label: '禄' },
    quan: { color: 'var(--quan)', label: '权' },
    ke: { color: 'var(--ke)', label: '科' },
    ji: { color: 'var(--ji)', label: '忌' }
  };

  const state = {
    selectedPersonId: '',
    chart: null,
    transit: null,
    selectedPalaceBranch: null, // 点击的宫位地支 (0..11)
    sihuaSchool: 'common',
    transitStemMode: 'ganzhi',
    selfHuaFilter: 'all', // all | in | out | none
    lateZiNextDay: true,
    filter: {
      enableDayun: true,
      enableYear: true,
      enableMonth: true,
      enableDay: false,
      enableHour: false,
      dayunIdx: 0,
      year: 2026,
      month: 1,
      isLeapMonth: false,
      day: 1,
      hourBranch: 6
    }
  };

  const els = {};
  const $ = (id) => document.getElementById(id);

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function refreshPeopleSelect(selectId) {
    const people = Store.all();
    const fullOpts =
      `<option value="">选择人物或新增...</option>` +
      people
        .map(
          (p) =>
            `<option value="${esc(p.id)}">${esc(p.name)}（${p.gender === 'male' ? '男' : '女'} · ${esc(p.solarDate)} ${esc(p.time)}）</option>`
        )
        .join('');
    els.personSelect.innerHTML = fullOpts;
    if (els.personSelectMobile) {
      els.personSelectMobile.innerHTML = people
        .map((p) => `<option value="${esc(p.id)}">${esc(p.name)} (${p.gender === 'male' ? '男' : '女'})</option>`)
        .join('');
    }
    if (selectId && people.some((p) => p.id === selectId)) {
      els.personSelect.value = selectId;
      if (els.personSelectMobile) els.personSelectMobile.value = selectId;
      state.selectedPersonId = selectId;
    }
    updateDeleteBtn();
  }

  function updateDeleteBtn() {
    const cur = Store.all().find((p) => p.id === state.selectedPersonId);
    els.deletePerson.hidden = !cur || cur.isPreset;
  }

  function loadPersonIntoForm(person) {
    if (!person) return;
    state.selectedPersonId = person.id;
    els.personSelect.value = person.id;
    if (els.personSelectMobile) els.personSelectMobile.value = person.id;
    els.personName.value = person.name || '';
    els.personGender.value = person.gender || 'male';
    els.birthDate.value = person.solarDate || '1990-04-24';
    els.birthTime.value = person.time || '12:00';
    updateDeleteBtn();
  }

  function readFormInput() {
    return {
      name: els.personName.value.trim() || '命主',
      gender: els.personGender.value,
      solarDate: els.birthDate.value,
      time: els.birthTime.value || '12:00'
    };
  }

  function findDayunIndexForYear(chart, lunarYear) {
    if (!chart || !chart.dayunList) return 0;
    const idx = chart.dayunList.findIndex((d) => lunarYear >= d.startYear && lunarYear <= d.endYear);
    if (idx >= 0) return idx;
    if (lunarYear < chart.dayunList[0].startYear) return 0;
    return chart.dayunList.length - 1;
  }

  function setTransitFromDate(dateObj) {
    let y = dateObj.getFullYear();
    let m = dateObj.getMonth() + 1;
    let d = dateObj.getDate();
    const hh = dateObj.getHours();
    if (hh >= 23 && state.lateZiNextDay) {
      const next = L.jdnToGregorian(L.gregorianToJdn(y, m, d) + 1);
      y = next.year;
      m = next.month;
      d = next.day;
    }
    const lunar = L.solarToLunar(y, m, d);
    state.filter.year = lunar.year;
    state.filter.month = lunar.month;
    state.filter.isLeapMonth = lunar.isLeap;
    state.filter.day = lunar.day;
    state.filter.hourBranch = Math.floor(((hh + 1) % 24) / 2);
    if (state.chart) {
      state.filter.dayunIdx = findDayunIndexForYear(state.chart, lunar.year);
    }
  }

  function recalculateChart(keepTransit = true) {
    const input = readFormInput();
    if (!input.solarDate) return;

    state.chart = E.calcChart(input, {
      sihuaSchool: state.sihuaSchool,
      lateZiNextDay: state.lateZiNextDay,
      leapRule: 'split15'
    });

    if (!keepTransit) {
      setTransitFromDate(new Date());
    } else {
      state.filter.dayunIdx = findDayunIndexForYear(state.chart, state.filter.year);
    }

    syncTransitSelectors();
    renderAll();
  }

  function syncTransitSelectors() {
    if (!state.chart) return;
    const f = state.filter;

    // 大运下拉
    els.selDayun.innerHTML = state.chart.dayunList
      .map(
        (d, idx) =>
          `<option value="${idx}">第${idx + 1}限 ${d.startAge}-${d.endAge}岁 ${d.ganZhi} (${d.startYear}-${d.endYear})</option>`
      )
      .join('');
    els.selDayun.value = String(f.dayunIdx);

    // 年运下拉：当前大运的 10 年（若年份在童限期则包含该年）
    const dy = state.chart.dayunList[f.dayunIdx] || state.chart.dayunList[0];
    const years = [];
    for (let y = dy.startYear; y <= dy.endYear; y++) {
      years.push(y);
    }
    if (!years.includes(f.year)) {
      years.unshift(f.year);
    }
    els.selYear.innerHTML = years
      .map((y) => {
        const gz = L.yearGanZhi(y);
        const age = y - state.chart.lunar.year + 1;
        return `<option value="${y}">${y} ${gz.text} (${age}岁)</option>`;
      })
      .join('');
    els.selYear.value = String(f.year);

    // 月运下拉（按流年农历月，含闰月）
    const months = L.getLunarYearMonths(f.year);
    const hasCurMonth = months.some((m) => m.month === f.month && m.isLeap === f.isLeapMonth);
    if (!hasCurMonth) {
      f.isLeapMonth = false;
    }
    els.selMonth.innerHTML = months
      .map((m) => {
        const mgz = L.monthGanZhi(L.yearGanZhi(f.year).stem, m.month);
        const val = `${m.month}:${m.isLeap ? 1 : 0}`;
        return `<option value="${val}">${m.label} ${mgz.text}</option>`;
      })
      .join('');
    els.selMonth.value = `${f.month}:${f.isLeapMonth ? 1 : 0}`;

    // 日运下拉（当月 29/30 天 + 对应阳历与日干）
    const activeMonthObj = months.find((m) => m.month === f.month && m.isLeap === f.isLeapMonth) || months[0];
    const maxDays = activeMonthObj.days;
    if (f.day > maxDays) f.day = maxDays;
    const dayOpts = [];
    for (let d = 1; d <= maxDays; d++) {
      const sInfo = L.lunarToSolar(f.year, f.month, f.isLeapMonth, d);
      const dGz = L.dayGanZhiFromJdn(sInfo.jdn);
      const shortSolar = sInfo.dateStr.slice(5);
      dayOpts.push(`<option value="${d}">${L.LUNAR_DAY_NAMES[d]} ${dGz.text} (${shortSolar})</option>`);
    }
    els.selDay.innerHTML = dayOpts.join('');
    els.selDay.value = String(f.day);

    // 时运下拉（12 时辰）
    const curSolar = L.lunarToSolar(f.year, f.month, f.isLeapMonth, f.day);
    const curDayGz = L.dayGanZhiFromJdn(curSolar.jdn);
    els.selHour.innerHTML = HOUR_LABELS.map((lbl, idx) => {
      const hGz = L.hourGanZhi(curDayGz.stem, idx);
      return `<option value="${idx}">${hGz.text} · ${lbl}</option>`;
    }).join('');
    els.selHour.value = String(f.hourBranch);

    // 同步跳至阳历输入框
    els.jumpSolarDate.value = curSolar.dateStr;

    // 同步层开关样式
    const mapEnable = {
      dayun: f.enableDayun,
      year: f.enableYear,
      month: f.enableMonth,
      day: f.enableDay,
      hour: f.enableHour
    };
    document.querySelectorAll('.layer-pill[data-layer]').forEach((btn) => {
      const layer = btn.dataset.layer;
      if (layer === 'natal') return;
      btn.classList.toggle('active', Boolean(mapEnable[layer]));
    });
    Object.entries(mapEnable).forEach(([k, on]) => {
      const ctl = $(`ctl-${k}`);
      if (ctl) {
        ctl.classList.toggle('is-on', Boolean(on));
        ctl.classList.toggle('is-off', !on);
      }
    });
  }

  function applyMobileScale() {
    if (!els.zwScaler || !els.chartWrap || !els.appRoot) return;
    const isMobile = typeof window.innerWidth === 'number' && window.innerWidth <= 760;
    const isDetail = els.appRoot.classList.contains('mobile-detail-grid');
    if (isMobile && !isDetail) {
      const rectW = els.chartWrap.getBoundingClientRect ? els.chartWrap.getBoundingClientRect().width : 0;
      const w = rectW || els.chartWrap.clientWidth || (window.innerWidth - 10);
      const scale = Math.min(1, Math.max(0.25, w / 830));
      els.zwScaler.style.transform = `scale(${scale})`;
      els.chartWrap.style.height = `${(830 * scale).toFixed(2)}px`;
    } else {
      els.zwScaler.style.transform = '';
      els.chartWrap.style.height = '';
    }
  }

  const LAYER_PANEL_TITLE = {
    natal: '原本宫位',
    dayun: '大运宫位',
    year: '年运宫位',
    month: '月运宫位',
    day: '日运宫位',
    hour: '时运宫位'
  };

  const LAYER_SHORT_TAG = {
    natal: '原本',
    dayun: '大运',
    year: '年运',
    month: '月运',
    day: '日运',
    hour: '时运'
  };

  const LAYER_VALUE_PREFIX = {
    natal: '',
    dayun: '大运',
    year: '流年',
    month: '流月',
    day: '流日',
    hour: '流时'
  };

  const LAYER_MING_SHORT = {
    natal: '本命',
    dayun: '大命',
    year: '年命',
    month: '月命',
    day: '日命',
    hour: '时命'
  };

  function getPalaceLayerEntries(branch) {
    const ch = state.chart;
    const tr = state.transit;
    const p = ch.palaces[branch];
    return tr.layers.map((layer) => {
      const baseName = layer.key === 'natal' ? p.palaceName : layer.palaceFullNames[branch];
      return {
        key: layer.key,
        title: LAYER_PANEL_TITLE[layer.key],
        shortTag: LAYER_SHORT_TAG[layer.key],
        palaceName: baseName,
        fullTitleName:
          layer.key === 'natal'
            ? `${baseName}${p.isShen ? ' (身宫)' : ''}`
            : `${LAYER_VALUE_PREFIX[layer.key]}${baseName}`,
        ganZhi: layer.ganZhi.split(' ')[0]
      };
    });
  }

  function renderPalaceRelChips(branch) {
    return getPalaceLayerEntries(branch)
      .map((entry) => `<span class="dp-rel-chip">${esc(entry.shortTag)}:${esc(entry.palaceName)}</span>`)
      .join('');
  }

  function renderAll() {
    if (!state.chart) return;
    state.transit = E.calcTransit(state.chart, {
      ...state.filter,
      transitStemMode: state.transitStemMode
    });
    const flying = state.selectedPalaceBranch !== null ? E.getPalaceFlying(state.chart, state.selectedPalaceBranch) : null;

    els.chartBrief.textContent = `${state.chart.input.name} · ${state.chart.genderText} · ${state.chart.bureauName} · ${state.chart.lunarText}`;
    els.btnClearPalace.hidden = !flying;
    if (els.btnMobileClear) els.btnMobileClear.hidden = !flying;
    if (els.mobileTransitSummary) {
      const activeTags = state.transit.layers
        .filter((l) => l.key !== 'natal')
        .map((l) => `${l.label}:${l.ganZhi.split(' ')[0]}`);
      els.mobileTransitSummary.textContent = activeTags.length > 0 ? activeTags.join(' · ') : '仅看本命盘';
    }

    renderGrid(flying);
    renderDetailPanel(flying);
    applyMobileScale();
    requestAnimationFrame(() => drawOverlaySvg(flying));
  }

  function renderDetailPanel(flying) {
    if (!els.detailPanel || !state.chart || !state.transit) return;
    const ch = state.chart;
    const tr = state.transit;
    const activeLayer = tr.layers[tr.layers.length - 1];
    const focusBranch = flying ? flying.sourceBranch : activeLayer.mingBranch;
    const p = ch.palaces[focusBranch];
    const pos = GRID_LAYOUT[focusBranch];
    const flyingForPanel = flying || E.getPalaceFlying(ch, focusBranch);
    const incomingList = E.getPalaceIncoming(ch, focusBranch);
    const layerEntries = getPalaceLayerEntries(focusBranch);

    const shortcutHtml = tr.layers
      .map((l) => {
        const isActive = l.mingBranch === focusBranch;
        const bName = ch.palaces[l.mingBranch].branchName;
        return `<button type="button" class="dp-shortcut${isActive ? ' active' : ''}" data-branch="${l.mingBranch}">${esc(LAYER_MING_SHORT[l.key])}(${esc(bName)})</button>`;
      })
      .join('');

    const layerGridHtml = layerEntries
      .map(
        (entry) =>
          `<div class="dp-layer-box"><span class="dp-layer-k">${esc(entry.title)} · ${esc(entry.ganZhi)}</span><span class="dp-layer-v">${esc(entry.fullTitleName)}</span></div>`
      )
      .join('');

    const sanfangBranches = [
      [(focusBranch + 6) % 12, '对宫'],
      [(focusBranch + 4) % 12, '三合'],
      [(focusBranch + 8) % 12, '三合']
    ];
    const sanfangHtml = sanfangBranches
      .map(([rb, relLabel]) => {
        const rp = ch.palaces[rb];
        return `<button type="button" class="dp-rel-btn" data-branch="${rb}"><div class="dp-rel-btn-top"><span>${esc(relLabel)} · ${esc(rp.palaceName)}</span><span>[${esc(rp.ganZhi)}]</span></div><div class="dp-flow-palaces">${renderPalaceRelChips(rb)}</div></button>`;
      })
      .join('');

    const starsHtml = p.stars
      .map((star) => {
        const flyHit = flying ? flying.targets[star.id] : null;
        const tList = tr.starTransformMap[star.id] || [];
        const rowCls = ['dp-star-row'];
        if (flyHit) rowCls.push(`fly-${flyHit.type}`);
        else if (tList.length > 0) rowCls.push(`sihua-bg-${tList[tList.length - 1].type}`);
        else if (star.selfHua.length > 0) rowCls.push(`sihua-bg-${star.selfHua[0].type}`);

        const badges = [];
        tList.forEach((t) => badges.push(`<span class="hua-badge hua-${t.type}">${esc(t.label)}</span>`));
        if (flyHit) badges.push(`<span class="hua-badge hua-${flyHit.type}">飞${esc(flyHit.typeShort)}</span>`);
        star.selfHua.forEach((sh) => {
          const arrow = sh.dir === 'out' ? pos.outSym : pos.inSym;
          const dirTag = sh.dir === 'out' ? `离心${sh.typeShort}(外)` : `向心${sh.typeShort}(内)`;
          badges.push(`<span class="self-badge is-${sh.dir} self-${sh.type}">${esc(dirTag)}${arrow}</span>`);
        });

        const brHtml = star.brightness ? `<span class="dp-star-bright">${esc(star.brightness)}</span>` : '';
        const nameCls = star.group !== 'major' ? 'dp-star-name is-aux' : 'dp-star-name';
        return `<div class="${rowCls.join(' ')}"><div class="dp-star-left"><span class="${nameCls}">${esc(star.name)}</span>${brHtml}</div><div class="dp-star-badges">${badges.join('')}</div></div>`;
      })
      .join('');

    const transitStars = tr.transitStarsByBranch[focusBranch];
    const minorText = p.minorStars.map((m) => esc(m.name)).join(' · ');

    const flyOutHtml = flyingForPanel.items
      .map((item) => {
        const isStrong = item.isSelfOut || item.isSelfIn;
        const flowTag = item.isSelfOut
          ? '离心自化(离)'
          : item.isSelfIn
            ? '向心入对宫(内)'
            : `飞入 [${item.targetGanZhi}]`;
        const brText = item.brightness ? ` (${item.brightness})` : '';
        return `<button type="button" class="dp-flow-card ${item.type}${isStrong ? ' is-strong' : ''}" data-branch="${item.targetBranch}"><div class="dp-flow-main"><span>${esc(item.typeName)} → ${esc(item.starName)}${esc(brText)}</span><span class="dp-flow-tag">${esc(flowTag)}</span></div><div class="dp-flow-palaces">${renderPalaceRelChips(item.targetBranch)}</div></button>`;
      })
      .join('');

    const flyInHtml = incomingList
      .map((inc) => {
        const isStrong = inc.isSelfOut || inc.isSelfIn;
        const inTag = inc.isSelfOut
          ? '本宫离心自化(离)'
          : inc.isSelfIn
            ? '对宫向心飞来(内)'
            : '他宫飞入';
        const brText = inc.brightness ? ` (${inc.brightness})` : '';
        return `<button type="button" class="dp-flow-card ${inc.type}${isStrong ? ' is-strong' : ''}" data-branch="${inc.fromBranch}"><div class="dp-flow-main"><span>${esc(inc.fromPalaceName)}[${esc(inc.fromGanZhi)}] ${esc(inc.typeShort)} → ${esc(inc.starName)}${esc(brText)}</span><span class="dp-flow-tag">${esc(inTag)}</span></div><div class="dp-flow-palaces">${renderPalaceRelChips(inc.fromBranch)}</div></button>`;
      })
      .join('');

    const stemIncomingCards = [];
    tr.layers.forEach((layer) => {
      E.SIHUA_TYPES.forEach((t) => {
        const starId = layer.sihua[t.key];
        if (ch.starLocation[starId] !== focusBranch) return;
        const starObj = p.stars.find((s) => s.id === starId);
        const brText = starObj && starObj.brightness ? ` (${starObj.brightness})` : '';
        const stemLabel = layer.key === 'natal' ? '生年干' : `${LAYER_SHORT_TAG[layer.key]}干`;
        const mingLabel = layer.key === 'natal' ? '生年命宫' : LAYER_MING_SHORT[layer.key];
        stemIncomingCards.push(
          `<button type="button" class="dp-flow-card ${t.key}" data-branch="${layer.mingBranch}"><div class="dp-flow-main"><span>${esc(stemLabel)}[${esc(layer.ganZhi.split(' ')[0])}] ${esc(t.name)} → ${esc(E.STAR_META[starId].name)}${esc(brText)}</span><span class="dp-flow-tag">${esc(mingLabel)}[${esc(ch.palaces[layer.mingBranch].ganZhi)}]</span></div><div class="dp-flow-palaces">${renderPalaceRelChips(layer.mingBranch)}</div></button>`
        );
      });
    });

    const modeBadge = flying
      ? `<button type="button" class="btn btn-outline btn-sm" id="btn-panel-clear">取消选宫</button>`
      : `<span class="dp-flow-tag">跟随:${esc(LAYER_MING_SHORT[activeLayer.key])}</span>`;

    els.detailPanel.innerHTML = `
      <div class="dp-head">
        <div class="dp-head-top">
          <div>
            <h2 class="dp-title">${esc(p.palaceName)} [${esc(p.ganZhi)}]${p.isShen ? ' · 身宫' : ''}</h2>
            <div class="dp-sub">${esc(p.dayunRange)}岁 · ${esc(p.changsheng)} · ${esc(p.boshi)} · ${esc(tr.suiqianByBranch[focusBranch])} · ${esc(tr.jiangqianByBranch[focusBranch])}</div>
          </div>
          ${modeBadge}
        </div>
        <div class="dp-shortcuts">${shortcutHtml}</div>
      </div>

      <section class="dp-sec">
        <div class="dp-sec-title">相关宫位（原本宫 / 运限叠宫）<span>点击三方四正可切换</span></div>
        <div class="dp-layer-grid">${layerGridHtml}</div>
        <div class="dp-sanfang-list">${sanfangHtml}</div>
      </section>

      <section class="dp-sec">
        <div class="dp-sec-title">星曜 · 庙旺 · 4化星（含自化内/离）<span>${p.stars.length}主辅 + ${p.minorStars.length}杂曜</span></div>
        <div class="dp-stars-list">${starsHtml || '<div class="dp-empty">本宫无主辅星</div>'}</div>
        <div class="dp-minor-box"><strong>杂曜：</strong>${minorText || '无'}</div>
        ${transitStars.length > 0 ? `<div class="dp-minor-box"><strong>流曜：</strong>${transitStars.map(esc).join(' · ')}</div>` : ''}
      </section>

      <section class="dp-sec">
        <div class="dp-sec-title">4化星去哪里（${esc(p.stemName)}干飞出）<span>点击可跳至落宫</span></div>
        <div class="dp-flow-list">${flyOutHtml}</div>
      </section>

      <section class="dp-sec">
        <div class="dp-sec-title">哪里飞过来（飞入${esc(p.palaceShort)}）<span>点击可跳至来源宫</span></div>
        <div class="dp-subhead">十二宫干飞入</div>
        <div class="dp-flow-list">${flyInHtml || '<div class="dp-empty">十二宫干暂无化星落入本宫</div>'}</div>
        <div class="dp-subhead">生年 / 运限干落入本宫</div>
        <div class="dp-flow-list">${stemIncomingCards.join('') || '<div class="dp-empty">生年及当前运限干暂无化星落入本宫</div>'}</div>
      </section>
    `;
  }

  function renderGrid(flying) {
    const ch = state.chart;
    const tr = state.transit;
    const hasFlying = Boolean(flying);

    els.zwGrid.classList.toggle('has-flying', hasFlying);

    const palaceHtmlList = RENDER_BRANCH_ORDER.map((b) => {
      const p = ch.palaces[b];
      const pos = GRID_LAYOUT[b];
      const isSelected = flying && flying.sourceBranch === b;
      const isSanfang = flying && !isSelected && flying.sanfangBranches.includes(b);
      const isOpposite = flying && b === (flying.sourceBranch + 6) % 12;

      const classes = ['palace'];
      if (p.isMing) classes.push('is-ming');
      if (isSelected) classes.push('is-selected');
      else if (isSanfang) classes.push('is-sanfang');

      // 分组星曜
      const majors = p.stars.filter((s) => s.group === 'major');
      const auxes = p.stars.filter((s) => s.group !== 'major');

      const renderStar = (star) => {
        const flyHit = flying ? flying.targets[star.id] : null;
        const tList = tr.starTransformMap[star.id] || [];
        const itemCls = ['star-item'];
        if (star.group === 'major') itemCls.push('star-major');
        else if (star.group === 'malefic') itemCls.push('star-malefic');
        else itemCls.push('star-aux');

        if (flyHit) {
          itemCls.push(`fly-${flyHit.type}`);
        } else if (!hasFlying && tList.length > 0) {
          itemCls.push(`sihua-bg-${tList[tList.length - 1].type}`);
        }

        // 四化标签（本命 + 运限 + 点击飞星）
        const badges = [];
        tList.forEach((t) => {
          badges.push(`<span class="hua-badge hua-${t.type}">${esc(t.label)}</span>`);
        });

        if (flyHit) {
          badges.push(`<span class="hua-badge is-fly hua-${flyHit.type}">飞${esc(flyHit.typeShort)}</span>`);
        }

        // 自化（外相 / 内向）
        star.selfHua.forEach((sh) => {
          if (state.selfHuaFilter === 'none') return;
          if (state.selfHuaFilter === 'in' && sh.dir !== 'in') return;
          if (state.selfHuaFilter === 'out' && sh.dir !== 'out') return;
          const arrow = sh.dir === 'out' ? pos.outSym : pos.inSym;
          badges.push(
            `<span class="self-badge is-${sh.dir} self-${sh.type}">${esc(sh.shortDir)}${esc(sh.typeShort)}${arrow}</span>`
          );
        });

        const brightHtml = star.brightness ? `<span class="star-bright">${esc(star.brightness)}</span>` : '';
        const badgesHtml = badges.length > 0 ? `<span class="hua-tags">${badges.join('')}</span>` : '';

        return `<span class="${itemCls.join(' ')}" data-star="${esc(star.id)}">${esc(star.name)}${brightHtml}${badgesHtml}</span>`;
      };

      const minorHtml = `<div class="star-group-minor">${p.minorStars
        .map((m) => `<span class="minor-chip">${esc(m.name)}</span>`)
        .join('')}</div>`;

      // 博士十二神 + 岁前十二神 + 将前十二神（完整涵盖 108 颗星）
      const shenshaLine = `<div class="shensha-line">${esc(p.boshi)} · ${esc(tr.suiqianByBranch[b])} · ${esc(tr.jiangqianByBranch[b])}</div>`;

      // 叠宫徽章（大运 / 流年 / 流月 / 流日 / 流时）
      const overlayChips = [];
      tr.layers.forEach((layer) => {
        if (!layer.palaceNames) return;
        const label = layer.palaceNames[b];
        const isLayerMing = b === layer.mingBranch;
        overlayChips.push(`<span class="t-chip${isLayerMing ? ' is-ming-overlay' : ''}">${esc(label)}</span>`);
      });

      // 流曜（运禄/年禄/月禄/日禄/时禄 及羊陀魁钺马昌曲鸾喜）
      const transitStars = tr.transitStarsByBranch[b];
      const transitStarLine =
        transitStars.length > 0
          ? `<div class="transit-stars-line">${transitStars.map(esc).join(' · ')}</div>`
          : '';

      const shenTag = p.isShen ? `<span class="shen-tag">身</span>` : '';
      const flyOriginTag = isSelected ? `<span class="fly-origin-tag">飞星</span>` : '';
      const sanfangTag = isOpposite ? `<span class="sanfang-tag">对宫</span>` : isSanfang ? `<span class="sanfang-tag">三合</span>` : '';

      return `
        <article class="${classes.join(' ')}" data-branch="${b}" style="grid-row:${pos.row};grid-column:${pos.col};">
          <div class="palace-stars">
            <div class="star-group-major">${majors.map(renderStar).join('')}</div>
            <div class="star-group-aux">${auxes.map(renderStar).join('')}</div>
            ${minorHtml}
          </div>
          <div class="palace-meta-rows">
            ${shenshaLine}
            ${overlayChips.length > 0 ? `<div class="transit-chips">${overlayChips.join('')}</div>` : ''}
            ${transitStarLine}
            <footer class="palace-footer">
              <div class="palace-title-group">
                <span class="palace-name">${esc(p.palaceName)}</span>
                ${shenTag}${flyOriginTag}${sanfangTag}
              </div>
              <div class="palace-right-meta">
                <span class="palace-gz">${esc(p.ganZhi)}</span>
                <span class="palace-sub-meta">${esc(p.dayunRange)}岁 · ${esc(p.changsheng)}</span>
              </div>
            </footer>
          </div>
        </article>
      `;
    });

    const centerHtml = buildCenterHtml(ch, tr, flying);
    els.zwGrid.innerHTML = palaceHtmlList.join('') + centerHtml;
  }

  function buildCenterHtml(ch, tr, flying) {
    const matrixRows = [];
    const mobileRows = [];

    tr.layers.forEach((layer) => {
      const cells = E.SIHUA_TYPES.map((t) => {
        const starId = layer.sihua[t.key];
        const starName = E.STAR_META[starId].name;
        const b = ch.starLocation[starId];
        const pName = ch.palaces[b].palaceShort;
        return `<td class="matrix-cell ${t.key}">${esc(starName)}<span class="m-palace">${esc(pName)}</span></td>`;
      }).join('');
      matrixRows.push(`
        <tr>
          <td class="row-label">${esc(layer.label)}<small>${esc(layer.ganZhi)}</small></td>
          ${cells}
        </tr>
      `);

      const mPills = E.SIHUA_TYPES.map((t) => {
        const starId = layer.sihua[t.key];
        const starName = E.STAR_META[starId].name;
        const pName = ch.palaces[ch.starLocation[starId]].palaceShort;
        return `<span class="m-sh-pill ${t.key}">${esc(t.short)}·${esc(starName)}(${esc(pName)})</span>`;
      }).join('');
      mobileRows.push(`
        <div class="m-sh-row">
          <div class="m-sh-head">${esc(layer.label)} ${esc(layer.ganZhi)}</div>
          <div class="m-sh-pills">${mPills}</div>
        </div>
      `);
    });

    if (flying) {
      const flyCells = flying.items
        .map((item) => {
          const selfTag = item.isSelfOut ? '·外相' : item.isSelfIn ? '·内向' : '';
          return `<td class="matrix-cell ${item.type}">${esc(item.starName)}<span class="m-palace">${esc(ch.palaces[item.targetBranch].palaceShort)}${selfTag}</span></td>`;
        })
        .join('');
      matrixRows.push(`
        <tr class="is-fly-row">
          <td class="row-label">点击飞星<small>${esc(flying.sourcePalaceName)} [${esc(flying.sourceGanZhi)}]</small></td>
          ${flyCells}
        </tr>
      `);

      const flyPills = flying.items
        .map((item) => `<span class="m-sh-pill ${item.type}">${esc(item.typeShort)}·${esc(item.starName)}(${esc(ch.palaces[item.targetBranch].palaceShort)})</span>`)
        .join('');
      mobileRows.push(`
        <div class="m-sh-row is-fly">
          <div class="m-sh-head">飞星：${esc(flying.sourcePalaceName)} [${esc(flying.sourceGanZhi)}]</div>
          <div class="m-sh-pills">${flyPills}</div>
        </div>
      `);
    }

    return `
      <section class="zw-center" aria-label="命盘中心总览">
        <div class="center-head">
          <div class="center-identity">
            <h2>${esc(ch.input.name)} · ${esc(ch.genderText)} · ${esc(ch.bureauName)}</h2>
            <div class="center-tags">
              <span class="c-pill">命主 ${esc(ch.mingzhu)}</span>
              <span class="c-pill">身主 ${esc(ch.shenzhu)}</span>
              <span class="c-pill">${ch.isForward ? '顺行大限' : '逆行大限'}</span>
              <span class="c-pill">斗君 ${esc(L.BRANCHES[tr.douJunBranch])}</span>
            </div>
          </div>

          <div class="center-pillars">
            <div class="pillar-box"><span class="pk">年柱</span><span class="pv">${esc(ch.pillars.year.text)}</span></div>
            <div class="pillar-box"><span class="pk">月柱</span><span class="pv">${esc(ch.pillars.month.text)}</span></div>
            <div class="pillar-box"><span class="pk">日柱</span><span class="pv">${esc(ch.pillars.day.text)}</span></div>
            <div class="pillar-box"><span class="pk">时柱</span><span class="pv">${esc(ch.pillars.hour.text)}</span></div>
          </div>
        </div>

        <div class="center-dates">
          <span>阳历：${esc(ch.input.solarDate)} ${esc(ch.input.time)}</span>
          <span>农历：${esc(ch.lunarText)}</span>
          <span>属${esc(ch.pillars.year.zodiac)}</span>
        </div>

        <div class="sihua-matrix-wrap">
          <table class="sihua-matrix">
            <thead>
              <tr>
                <th>层级</th>
                <th class="col-lu">化禄</th>
                <th class="col-quan">化权</th>
                <th class="col-ke">化科</th>
                <th class="col-ji">化忌</th>
              </tr>
            </thead>
            <tbody>
              ${matrixRows.join('')}
            </tbody>
          </table>
        </div>

        <div class="center-mobile-sihua">
          ${mobileRows.join('')}
        </div>

        <div class="center-foot">
          <div class="legend-group">
            <span class="leg-dot leg-lu">禄</span>
            <span class="leg-dot leg-ke">科</span>
            <span class="leg-dot leg-quan">权</span>
            <span class="leg-dot leg-ji">忌</span>
            <span>· 外：离心 · 内：向心</span>
          </div>
          <span>${flying ? `选中：${esc(flying.sourcePalaceName)}[${esc(flying.stemName)}]` : '点宫位看飞星'}</span>
        </div>
      </section>
    `;
  }

  // 在 SVG 层绘制宫位边缘自化箭头（外相/内向）与点击宫位飞星连线
  function drawOverlaySvg(flyingArg) {
    const svg = els.flyingSvg;
    if (!svg || !state.chart) return;

    const flying = flyingArg !== undefined
      ? flyingArg
      : state.selectedPalaceBranch !== null
        ? E.getPalaceFlying(state.chart, state.selectedPalaceBranch)
        : null;

    const scalerEl = els.zwScaler || els.chartWrap;
    const wrapRect = scalerEl.getBoundingClientRect();
    if (wrapRect.width === 0 || wrapRect.height === 0) {
      svg.innerHTML = '';
      return;
    }
    const baseW = scalerEl.offsetWidth || wrapRect.width;
    const baseH = scalerEl.offsetHeight || wrapRect.height;
    const scale = baseW ? wrapRect.width / baseW : 1;

    svg.setAttribute('viewBox', `0 0 ${baseW} ${baseH}`);
    const cs = getComputedStyle(document.documentElement);
    const colors = {
      lu: cs.getPropertyValue('--lu').trim(),
      quan: cs.getPropertyValue('--quan').trim(),
      ke: cs.getPropertyValue('--ke').trim(),
      ji: cs.getPropertyValue('--ji').trim()
    };

    const defs = Object.entries(colors)
      .map(
        ([k, c]) => `
        <marker id="arr-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="${c}" />
        </marker>
      `
      )
      .join('');

    const parts = [`<defs>${defs}</defs>`];

    // 1. 绘制自化（外相/内向）边缘指示箭头：外相由外边界射向盘外，内向由内边界射向中宫
    if (state.selfHuaFilter !== 'none') {
      state.chart.palaces.forEach((p) => {
        const el = els.zwGrid.querySelector(`.palace[data-branch="${p.branch}"]`);
        if (!el) return;
        const r = el.getBoundingClientRect();
        const x0 = (r.left - wrapRect.left) / scale;
        const y0 = (r.top - wrapRect.top) / scale;
        const w = r.width / scale;
        const h = r.height / scale;
        const pos = GRID_LAYOUT[p.branch];
        const isCorner = pos.outVec[0] !== 0 && pos.outVec[1] !== 0;

        const drawEdgeArrows = (items, dir) => {
          if (items.length === 0) return;
          const vec = dir === 'out' ? pos.outVec : pos.inVec;
          const len = 12;
          const norm = Math.hypot(vec[0], vec[1]) || 1;
          const dx = (vec[0] / norm) * len;
          const dy = (vec[1] / norm) * len;
          const px = -vec[1] / norm;
          const py = vec[0] / norm;

          items.forEach((item, idx) => {
            const spread = (idx - (items.length - 1) / 2) * 11;
            let sx = x0 + w / 2;
            let sy = y0 + h / 2;

            if (isCorner) {
              // 四角宫位从对应角点射出/射入中宫
              sx = vec[0] > 0 ? (dir === 'out' ? x0 + w : x0) : (dir === 'out' ? x0 : x0 + w);
              sy = vec[1] > 0 ? (dir === 'out' ? y0 + h : y0) : (dir === 'out' ? y0 : y0 + h);
              if (dir === 'in') {
                // 内向角点恰好是朝向中宫的角（对角）
                sx = pos.inVec[0] > 0 ? x0 + w : x0;
                sy = pos.inVec[1] > 0 ? y0 + h : y0;
              }
              sx += px * spread;
              sy += py * spread;
            } else {
              const edge = dir === 'out' ? pos.edgeOut : pos.edgeIn;
              if (edge === 'top') {
                sx += spread;
                sy = y0;
              } else if (edge === 'bottom') {
                sx += spread;
                sy = y0 + h;
              } else if (edge === 'left') {
                sx = x0;
                sy += spread;
              } else if (edge === 'right') {
                sx = x0 + w;
                sy += spread;
              }
            }

            const ex = sx + dx;
            const ey = sy + dy;
            const dash = dir === 'in' ? ' stroke-dasharray="3.5 2"' : '';
            parts.push(
              `<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${colors[item.type]}" stroke-width="2.4"${dash} marker-end="url(#arr-${item.type})" opacity="0.98" />`
            );
          });
        };

        if (state.selfHuaFilter === 'all' || state.selfHuaFilter === 'out') {
          drawEdgeArrows(p.selfOut, 'out');
        }
        if (state.selfHuaFilter === 'all' || state.selfHuaFilter === 'in') {
          drawEdgeArrows(p.selfIn, 'in');
        }
      });
    }

    // 2. 绘制点击宫位的飞星连线
    if (flying) {
      const srcEl = els.zwGrid.querySelector(`.palace[data-branch="${flying.sourceBranch}"]`);
      if (srcEl) {
        const sr = srcEl.getBoundingClientRect();
        const cx1 = (sr.left - wrapRect.left + sr.width / 2) / scale;
        const cy1 = (sr.top - wrapRect.top + sr.height / 2) / scale;

        // 按目标宫位分组避免同一目标宫多条线完全重合
        const byTarget = new Map();
        flying.items.forEach((item) => {
          if (!byTarget.has(item.targetBranch)) byTarget.set(item.targetBranch, []);
          byTarget.get(item.targetBranch).push(item);
        });

        byTarget.forEach((items, targetBranch) => {
          if (targetBranch === flying.sourceBranch) return; // 自化已有自化箭头
          const tgtEl = els.zwGrid.querySelector(`.palace[data-branch="${targetBranch}"]`);
          if (!tgtEl) return;
          const trRect = tgtEl.getBoundingClientRect();
          const cx2 = (trRect.left - wrapRect.left + trRect.width / 2) / scale;
          const cy2 = (trRect.top - wrapRect.top + trRect.height / 2) / scale;

          const vx = cx2 - cx1;
          const vy = cy2 - cy1;
          const dist = Math.hypot(vx, vy) || 1;
          const ux = vx / dist;
          const uy = vy / dist;
          const px = -uy;
          const py = ux;

          items.forEach((item, idx) => {
            const offset = (idx - (items.length - 1) / 2) * 14;
            const curve = offset === 0 ? 18 : offset * 2.2;
            const x1 = cx1 + ux * 26 + px * offset;
            const y1 = cy1 + uy * 26 + py * offset;
            const x2 = cx2 - ux * 28 + px * offset;
            const y2 = cy2 - uy * 28 + py * offset;
            const mx = (x1 + x2) / 2 + px * curve;
            const my = (y1 + y2) / 2 + py * curve;
            const c = colors[item.type];
            parts.push(
              `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${c}" stroke-width="2" stroke-opacity="0.82" marker-end="url(#arr-${item.type})" />`
            );
          });
        });
      }
    }

    svg.innerHTML = parts.join('');
  }

  function stepTransit(kind, delta) {
    if (!state.chart) return;
    const f = state.filter;
    if (kind === 'dayun') {
      f.enableDayun = true;
      f.dayunIdx = Math.max(0, Math.min(11, f.dayunIdx + delta));
      const dy = state.chart.dayunList[f.dayunIdx];
      if (f.year < dy.startYear || f.year > dy.endYear) {
        f.year = dy.startYear;
      }
    } else if (kind === 'year') {
      f.enableDayun = true;
      f.enableYear = true;
      f.year = Math.max(1900, Math.min(2100, f.year + delta));
      f.dayunIdx = findDayunIndexForYear(state.chart, f.year);
    } else if (kind === 'month') {
      f.enableDayun = true;
      f.enableYear = true;
      f.enableMonth = true;
      const months = L.getLunarYearMonths(f.year);
      let idx = months.findIndex((m) => m.month === f.month && m.isLeap === f.isLeapMonth);
      if (idx < 0) idx = 0;
      idx += delta;
      if (idx < 0) {
        f.year = Math.max(1900, f.year - 1);
        const prevMonths = L.getLunarYearMonths(f.year);
        const last = prevMonths[prevMonths.length - 1];
        f.month = last.month;
        f.isLeapMonth = last.isLeap;
        f.dayunIdx = findDayunIndexForYear(state.chart, f.year);
      } else if (idx >= months.length) {
        f.year = Math.min(2100, f.year + 1);
        const nextMonths = L.getLunarYearMonths(f.year);
        f.month = nextMonths[0].month;
        f.isLeapMonth = nextMonths[0].isLeap;
        f.dayunIdx = findDayunIndexForYear(state.chart, f.year);
      } else {
        f.month = months[idx].month;
        f.isLeapMonth = months[idx].isLeap;
      }
    } else if (kind === 'day') {
      f.enableDayun = true;
      f.enableYear = true;
      f.enableMonth = true;
      f.enableDay = true;
      const curSolar = L.lunarToSolar(f.year, f.month, f.isLeapMonth, f.day);
      const nextGreg = L.jdnToGregorian(curSolar.jdn + delta);
      const nextLunar = L.solarToLunar(nextGreg.year, nextGreg.month, nextGreg.day);
      f.year = nextLunar.year;
      f.month = nextLunar.month;
      f.isLeapMonth = nextLunar.isLeap;
      f.day = nextLunar.day;
      f.dayunIdx = findDayunIndexForYear(state.chart, f.year);
    } else if (kind === 'hour') {
      f.enableDayun = true;
      f.enableYear = true;
      f.enableMonth = true;
      f.enableDay = true;
      f.enableHour = true;
      let nh = f.hourBranch + delta;
      if (nh < 0) {
        nh = 11;
        stepTransit('day', -1);
        f.hourBranch = nh;
        syncTransitSelectors();
        renderAll();
        return;
      } else if (nh > 11) {
        nh = 0;
        stepTransit('day', 1);
        f.hourBranch = nh;
        syncTransitSelectors();
        renderAll();
        return;
      }
      f.hourBranch = nh;
    }
    syncTransitSelectors();
    renderAll();
  }

  function bindEvents() {
    els.personSelect.addEventListener('change', () => {
      const id = els.personSelect.value;
      const person = Store.all().find((p) => p.id === id);
      if (person) {
        loadPersonIntoForm(person);
        recalculateChart(true);
      } else {
        state.selectedPersonId = '';
        updateDeleteBtn();
      }
    });

    if (els.personSelectMobile) {
      els.personSelectMobile.addEventListener('change', () => {
        const id = els.personSelectMobile.value;
        const person = Store.all().find((p) => p.id === id);
        if (person) {
          loadPersonIntoForm(person);
          recalculateChart(true);
        }
      });
    }

    if (els.btnToggleDrawer) {
      els.btnToggleDrawer.addEventListener('click', () => {
        if (!els.appRoot) return;
        const isOpen = els.appRoot.classList.toggle('drawer-open');
        els.btnToggleDrawer.textContent = isOpen ? '收起 ▲' : '档案 ▾';
      });
    }

    if (els.btnToggleTransit) {
      els.btnToggleTransit.addEventListener('click', () => {
        if (!els.appRoot) return;
        const isOpen = els.appRoot.classList.toggle('transit-open');
        els.btnToggleTransit.textContent = isOpen ? '收起 ▲' : '运限 ▾';
      });
    }

    if (els.btnMobileView) {
      els.btnMobileView.addEventListener('click', () => {
        if (!els.appRoot) return;
        const isDetail = els.appRoot.classList.toggle('mobile-detail-grid');
        els.btnMobileView.textContent = isDetail ? '正方' : '详盘';
        applyMobileScale();
        requestAnimationFrame(() => drawOverlaySvg());
      });
    }

    if (els.btnMobileStars) {
      els.btnMobileStars.addEventListener('click', () => {
        if (!els.appRoot) return;
        const isCore = els.appRoot.classList.toggle('hide-minor-stars');
        els.btnMobileStars.textContent = isCore ? '核心星' : '108星';
      });
    }

    if (els.btnMobileToday) {
      els.btnMobileToday.addEventListener('click', () => {
        els.btnToday.click ? els.btnToday.click() : els.btnToday.dispatch('click');
      });
    }

    if (els.btnMobileClear) {
      els.btnMobileClear.addEventListener('click', () => {
        state.selectedPalaceBranch = null;
        renderAll();
      });
    }

    if (els.btnCollapseSidebar) {
      els.btnCollapseSidebar.addEventListener('click', () => {
        if (!els.appRoot) return;
        els.appRoot.classList.add('sidebar-collapsed');
        els.btnExpandSidebar.hidden = false;
        requestAnimationFrame(() => drawOverlaySvg());
      });
    }

    if (els.btnExpandSidebar) {
      els.btnExpandSidebar.addEventListener('click', () => {
        if (!els.appRoot) return;
        els.appRoot.classList.remove('sidebar-collapsed');
        els.btnExpandSidebar.hidden = true;
        requestAnimationFrame(() => drawOverlaySvg());
      });
    }

    els.profileForm.addEventListener('submit', (e) => {
      e.preventDefault();
      recalculateChart(true);
    });

    els.savePerson.addEventListener('click', () => {
      const input = readFormInput();
      if (!input.solarDate) return;
      const existing = Store.all().find((p) => p.id === state.selectedPersonId);
      const saved = Store.save({
        id: existing && !existing.isPreset ? existing.id : undefined,
        ...input
      });
      refreshPeopleSelect(saved.id);
      recalculateChart(true);
    });

    els.deletePerson.addEventListener('click', () => {
      if (!state.selectedPersonId) return;
      Store.remove(state.selectedPersonId);
      state.selectedPersonId = '';
      refreshPeopleSelect();
    });

    els.exportPeople.addEventListener('click', () => {
      const blob = new Blob([Store.exportJson()], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ziwei-people-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    els.importPeople.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        Store.importJson(text);
        refreshPeopleSelect();
      } catch {
        // ignore invalid json
      } finally {
        e.target.value = '';
      }
    });

    // 顶部显示/流派设置
    els.sihuaSchool.addEventListener('change', () => {
      state.sihuaSchool = els.sihuaSchool.value;
      recalculateChart(true);
    });

    els.transitStemMode.addEventListener('change', () => {
      state.transitStemMode = els.transitStemMode.value;
      renderAll();
    });

    els.selfHuaFilter.addEventListener('change', () => {
      state.selfHuaFilter = els.selfHuaFilter.value;
      renderAll();
    });

    els.toggleLateZi.addEventListener('change', () => {
      state.lateZiNextDay = els.toggleLateZi.checked;
      recalculateChart(true);
    });

    // 运限层开关
    document.querySelectorAll('.layer-pill[data-layer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const layer = btn.dataset.layer;
        if (layer === 'natal') return;
        const f = state.filter;
        if (layer === 'dayun') f.enableDayun = !f.enableDayun;
        if (layer === 'year') f.enableYear = !f.enableYear;
        if (layer === 'month') f.enableMonth = !f.enableMonth;
        if (layer === 'day') f.enableDay = !f.enableDay;
        if (layer === 'hour') f.enableHour = !f.enableHour;
        syncTransitSelectors();
        renderAll();
      });
    });

    // 运限下拉选择
    els.selDayun.addEventListener('change', () => {
      const f = state.filter;
      f.enableDayun = true;
      f.dayunIdx = parseInt(els.selDayun.value, 10) || 0;
      const dy = state.chart.dayunList[f.dayunIdx];
      if (f.year < dy.startYear || f.year > dy.endYear) {
        f.year = dy.startYear;
      }
      syncTransitSelectors();
      renderAll();
    });

    els.selYear.addEventListener('change', () => {
      const f = state.filter;
      f.enableDayun = true;
      f.enableYear = true;
      f.year = parseInt(els.selYear.value, 10) || f.year;
      f.dayunIdx = findDayunIndexForYear(state.chart, f.year);
      syncTransitSelectors();
      renderAll();
    });

    els.selMonth.addEventListener('change', () => {
      const f = state.filter;
      f.enableDayun = true;
      f.enableYear = true;
      f.enableMonth = true;
      const [mStr, leapStr] = els.selMonth.value.split(':');
      f.month = parseInt(mStr, 10) || 1;
      f.isLeapMonth = leapStr === '1';
      syncTransitSelectors();
      renderAll();
    });

    els.selDay.addEventListener('change', () => {
      const f = state.filter;
      f.enableDayun = true;
      f.enableYear = true;
      f.enableMonth = true;
      f.enableDay = true;
      f.day = parseInt(els.selDay.value, 10) || 1;
      syncTransitSelectors();
      renderAll();
    });

    els.selHour.addEventListener('change', () => {
      const f = state.filter;
      f.enableDayun = true;
      f.enableYear = true;
      f.enableMonth = true;
      f.enableDay = true;
      f.enableHour = true;
      f.hourBranch = parseInt(els.selHour.value, 10) || 0;
      syncTransitSelectors();
      renderAll();
    });

    // ◀ ▶ 步进按钮
    document.querySelectorAll('.step-btn[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stepTransit(btn.dataset.step, parseInt(btn.dataset.dir, 10));
      });
    });

    // 跳至阳历 / 今日此时
    els.jumpSolarDate.addEventListener('change', () => {
      const val = els.jumpSolarDate.value;
      if (!val) return;
      const [y, m, d] = val.split('-').map((n) => parseInt(n, 10));
      const lunar = L.solarToLunar(y, m, d);
      const f = state.filter;
      f.enableDayun = true;
      f.enableYear = true;
      f.enableMonth = true;
      f.enableDay = true;
      f.year = lunar.year;
      f.month = lunar.month;
      f.isLeapMonth = lunar.isLeap;
      f.day = lunar.day;
      f.dayunIdx = findDayunIndexForYear(state.chart, lunar.year);
      syncTransitSelectors();
      renderAll();
    });

    els.btnToday.addEventListener('click', () => {
      setTransitFromDate(new Date());
      state.filter.enableDayun = true;
      state.filter.enableYear = true;
      state.filter.enableMonth = true;
      state.filter.enableDay = true;
      state.filter.enableHour = true;
      syncTransitSelectors();
      renderAll();
    });

    // 点击任意宫位触发飞星四化（再次点击取消）
    els.zwGrid.addEventListener('click', (e) => {
      const palaceEl = e.target.closest('.palace[data-branch]');
      if (!palaceEl) return;
      const b = parseInt(palaceEl.dataset.branch, 10);
      state.selectedPalaceBranch = state.selectedPalaceBranch === b ? null : b;
      renderAll();
    });

    if (els.detailPanel) {
      els.detailPanel.addEventListener('click', (e) => {
        if (e.target.closest && e.target.closest('#btn-panel-clear')) {
          state.selectedPalaceBranch = null;
          renderAll();
          return;
        }
        const jumpEl = e.target.closest ? e.target.closest('[data-branch]') : null;
        if (!jumpEl) return;
        const b = parseInt(jumpEl.dataset.branch, 10);
        if (!Number.isNaN(b)) {
          state.selectedPalaceBranch = b;
          renderAll();
        }
      });
    }

    els.btnClearPalace.addEventListener('click', () => {
      state.selectedPalaceBranch = null;
      renderAll();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.selectedPalaceBranch !== null) {
        state.selectedPalaceBranch = null;
        renderAll();
      }
    });

    window.addEventListener('resize', () => {
      applyMobileScale();
      drawOverlaySvg();
    });
  }

  function bootstrap() {
    els.appRoot = $('app-root');
    els.chartBrief = $('chart-brief');
    els.btnCollapseSidebar = $('btn-collapse-sidebar');
    els.btnExpandSidebar = $('btn-expand-sidebar');
    els.sihuaSchool = $('sihua-school');
    els.transitStemMode = $('transit-stem-mode');
    els.selfHuaFilter = $('selfhua-filter');
    els.toggleLateZi = $('toggle-late-zi');
    els.exportPeople = $('export-people');
    els.importPeople = $('import-people');

    els.profileForm = $('profile-form');
    els.personSelect = $('person-select');
    els.personSelectMobile = $('person-select-mobile');
    els.btnToggleDrawer = $('btn-toggle-drawer');
    els.btnToggleTransit = $('btn-toggle-transit');
    els.btnMobileView = $('btn-mobile-view');
    els.btnMobileStars = $('btn-mobile-stars');
    els.btnMobileToday = $('btn-mobile-today');
    els.btnMobileClear = $('btn-mobile-clear');
    els.mobileTransitSummary = $('mobile-transit-summary');
    els.detailPanel = $('detail-panel');
    els.personName = $('person-name');
    els.personGender = $('person-gender');
    els.birthDate = $('birth-date');
    els.birthTime = $('birth-time');
    els.savePerson = $('save-person');
    els.deletePerson = $('delete-person');

    els.jumpSolarDate = $('jump-solar-date');
    els.btnToday = $('btn-today');
    els.btnClearPalace = $('btn-clear-palace');
    els.selDayun = $('sel-dayun');
    els.selYear = $('sel-year');
    els.selMonth = $('sel-month');
    els.selDay = $('sel-day');
    els.selHour = $('sel-hour');

    els.chartWrap = $('chart-wrap');
    els.zwScaler = $('zw-scaler');
    els.zwGrid = $('zw-grid');
    els.flyingSvg = $('flying-svg');

    refreshPeopleSelect();
    setTransitFromDate(new Date());
    bindEvents();

    const people = Store.all();
    const initialPerson = people.find((p) => p.id === 'guofulong') || people[0];
    if (initialPerson) {
      loadPersonIntoForm(initialPerson);
      recalculateChart(true);
    }
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
