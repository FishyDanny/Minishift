/* Settings. Owners and managers set how the business runs: hours, the rules
   every roster is checked against, positions, approvals and new starters.
   Everyone, staff included, sets how they hear about things. A section list on
   the left; on phones the list is its own page and each section opens on its
   own. Route: settings.<section> */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var F = MS.fmt;
  var Q = MS.q;
  var ui = MS.ui;
  var esc = MS.esc;

  MS.css(
    'settings',
    [
      '.app[data-page="settings"] [hidden]{display:none !important}',
      '.st-layout{display:grid;grid-template-columns:210px minmax(0,1fr);gap:40px;align-items:start}',
      '.st-nav{position:sticky;top:0;display:flex;flex-direction:column;gap:18px}',
      '.st-grp{display:flex;flex-direction:column;gap:1px}',
      '.st-grp-h{font-size:var(--t-sm);font-weight:650;color:var(--ink-3);padding:0 10px 4px}',
      '.st-nav a{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-radius:var(--r-2);text-decoration:none;color:var(--ink-2);font-weight:550;font-size:15px}',
      '.st-nav a:hover{background:var(--sheet-3);color:var(--ink)}',
      '.st-nav a[aria-current="page"]{color:var(--ink)}',
      '.st-nav a[aria-current="page"] .st-l{background:var(--hi);color:var(--hi-ink);border-radius:2px;padding:1px 4px;margin:-1px -4px}',
      '.st-desc,.st-chev,.st-back{display:none}',
      '.st-pane{max-width:780px;min-width:0}',
      '.st-head{margin-bottom:20px}',
      '.st-head h2{font-size:var(--t-xl)}',
      '.st-head p{margin-top:6px;color:var(--ink-2);max-width:64ch}',
      '.st-fs{border:0;padding:0;margin:0;min-width:0}',
      '.st-save{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-top:22px;padding-top:16px;border-top:1px solid var(--rule)}',
      '.st-block{margin-top:30px}',
      '.st-block:first-child{margin-top:0}',
      '.st-block > h3{margin-bottom:10px}',
      '.st-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 16px}',
      '.f-error{color:var(--pen);font-size:var(--t-sm);font-weight:600}',
      '.f-error:empty{display:none}',
      '.input[aria-invalid="true"]{border-color:var(--pen);outline-color:var(--pen)}',
      '.input[readonly]{background:var(--sheet-2);color:var(--ink-2)}',
      '.tg-row{display:flex;gap:14px;align-items:flex-start;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--rule);cursor:pointer}',
      '.tg-row:last-child{border-bottom:0}',
      '.tg-row .tg-t{font-weight:600;display:block}',
      '.tg-row .tg-s{font-size:var(--t-sm);color:var(--ink-2);display:block;max-width:58ch}',
      '.tg-row .toggle{margin-top:2px}',
      /* rules */
      '.rule-row{display:grid;grid-template-columns:minmax(0,1fr) 170px;gap:6px 28px;align-items:center;padding:16px 0;border-bottom:1px solid var(--rule)}',
      '.rule-row:first-child{padding-top:4px}',
      '.rule-row .r-name{font-weight:650;font-size:var(--t-md);display:block}',
      '.rule-row .r-why{color:var(--ink-2);font-size:var(--t-sm);display:block;max-width:56ch}',
      '.num-in{display:flex;align-items:center;gap:8px}',
      '.num-in .input{width:86px;text-align:right;font-size:var(--t-lg);font-weight:750;font-stretch:80%;font-variant-numeric:tabular-nums;height:44px}',
      '.num-in .unit{color:var(--ink-2);font-size:var(--t-sm)}',
      '.rule-row .f-error{grid-column:1 / -1}',
      '.impact ul{margin-top:6px;display:flex;flex-direction:column;gap:2px}',
      '.impact li{font-size:var(--t-sm)}',
      /* hours */
      '.oh-row{display:grid;grid-template-columns:96px 44px minmax(0,1fr) minmax(0,1fr);gap:8px 14px;align-items:center;padding:10px 0;border-bottom:1px solid var(--rule)}',
      '.oh-row:last-child{border-bottom:0}',
      '.oh-day{font-weight:650}',
      '.oh-times{display:flex;gap:8px;align-items:center}',
      '.oh-times .input{width:142px}',
      '.oh-row.closed .oh-times{opacity:.45}',
      /* positions */
      '.pos{padding:16px 0;border-bottom:1px solid var(--rule)}',
      '.pos:first-child{padding-top:4px}',
      '.pos:last-child{border-bottom:0}',
      '.pos-h{display:flex;gap:10px;align-items:baseline;justify-content:space-between;flex-wrap:wrap}',
      '.pos-name{font-weight:700;font-size:var(--t-md)}',
      '.req{display:flex;gap:8px;align-items:center;font-size:var(--t-sm);padding:4px 0}',
      '.req .icon-btn{width:30px;height:30px}',
      '.pos-add{display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;margin-top:16px}',
      '.pos-add .field{flex:1;min-width:200px;max-width:320px}',
      /* new starters */
      '.welcome-prev{border:1px solid var(--rule);border-radius:var(--r-3);background:var(--sheet-2);padding:14px 16px;font-size:var(--t-sm);color:var(--ink)}',
      '.buddy{display:grid;grid-template-columns:110px minmax(0,1fr);gap:10px;align-items:center;padding:6px 0}',
      /* permissions */
      '.pm{table-layout:fixed}',
      '.pm th.c,.pm td.c{width:100px;text-align:center}',
      '.pm td.c svg.i{color:var(--ink)}',
      '.pm td.c .no{color:var(--ink-3);font-weight:600}',
      '.pm tr.grp td{background:var(--sheet-2);font-weight:700;font-size:var(--t-sm);color:var(--ink-2);padding-top:8px;padding-bottom:8px}',
      '.pm .p-sub,.pm-row .p-sub{display:block;font-size:var(--t-xs);color:var(--ink-3)}',
      '.pm-grp{font-weight:700;font-size:var(--t-sm);color:var(--ink-2);margin:18px 0 2px}',
      '.pm-grp:first-child{margin-top:0}',
      '.pm-row{padding:10px 0;border-bottom:1px solid var(--rule)}',
      '.pm th.c.you{color:var(--ink)}',
      '.pm td.c.you{background:var(--hi-soft)}',
      '.pm tbody tr:hover td.c.you{background:var(--hi-soft)}',
      /* notifications */
      '.nt th.c,.nt td.c{width:76px;text-align:center;padding:0}',
      '.nt td.ev{padding:10px 14px}',
      '.nt .ev-t{font-weight:600;display:block}',
      '.nt .ev-s{font-size:var(--t-xs);color:var(--ink-3);display:block}',
      '.nt-cell{display:flex;align-items:center;justify-content:center;min-height:52px;min-width:48px;cursor:pointer}',
      '.nt .select{height:34px;width:100%;max-width:230px;margin-top:6px;font-size:var(--t-sm)}',
      '.nt tr.off .nt-cell{opacity:.4}',
      '.quiet-times{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:6px}',
      '.quiet-times .input{width:142px}',
      '.qt{display:flex;gap:8px;align-items:center}',
      /* calendar */
      '.cal-box{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 16px;border:1.5px solid var(--ink);border-radius:var(--r-3);background:var(--sheet)}',
      '.cal-url{flex:1;min-width:0;font-weight:650;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all}',
      '.cal-steps li{display:grid;grid-template-columns:140px minmax(0,1fr);gap:4px 18px;padding:14px 0;border-bottom:1px solid var(--rule)}',
      '.cal-steps li:last-child{border-bottom:0}',
      '.cal-steps .cs-app{font-weight:700}',
      /* account and data */
      '.acc-facts{display:grid;grid-template-columns:120px minmax(0,1fr);gap:8px 16px;margin:0}',
      '.acc-facts dt{color:var(--ink-3);font-size:var(--t-sm)}',
      '.acc-facts dd{margin:0;overflow-wrap:anywhere}',
      '.danger-zone{border:1px solid var(--rule-2);border-radius:var(--r-3);padding:18px 20px;background:var(--sheet)}',
      '@container app (max-width:760px){' +
        '.st-layout{grid-template-columns:minmax(0,1fr);gap:0}' +
        '.st-layout.has-section .st-nav{display:none}' +
        '.st-layout.no-section .st-pane{display:none}' +
        '.ph.st-ph.st-open{display:none}' +
        '.st-nav{position:static;gap:22px}' +
        '.st-grp-h{padding:0 0 4px}' +
        '.st-nav a{padding:10px 0;border-radius:0;border-bottom:1px solid var(--rule);min-height:58px;font-size:var(--t-md)}' +
        '.st-nav a:hover{background:transparent}' +
        '.st-nav a[aria-current="page"] .st-l{background:transparent;color:inherit;padding:0;margin:0}' +
        '.st-desc{display:block;font-size:var(--t-sm);color:var(--ink-3);font-weight:400}' +
        '.st-chev{display:inline-flex;color:var(--ink-3)}' +
        '.st-back{display:inline-flex;align-items:center;gap:4px;font-size:var(--t-sm);font-weight:600;color:var(--ink-2);text-decoration:none;margin-bottom:10px;min-height:44px}' +
        '.st-head h2{font-size:26px}' +
        '.st-grid{grid-template-columns:minmax(0,1fr)}' +
        '.rule-row{grid-template-columns:minmax(0,1fr)}' +
        '.oh-row{grid-template-columns:minmax(0,1fr) auto}.oh-times,.oh-note{grid-column:1 / -1}.oh-times .input{width:auto;flex:1}' +
        '.qt{flex:1 1 100%}.qt label{width:40px}.quiet-times .input{width:auto;flex:1;min-width:0}' +
        '.nt th.c,.nt td.c{width:52px}.nt td.ev{padding:10px 8px 10px 12px}.nt th.c{font-size:var(--t-xs)}' +
        '.cal-steps li{grid-template-columns:minmax(0,1fr)}' +
        '.acc-facts{grid-template-columns:minmax(0,1fr);gap:2px}.acc-facts dd{margin-bottom:8px}' +
        '.buddy{grid-template-columns:minmax(0,1fr)}' +
        '}',
    ].join('\n'),
  );

  /* ------------------------------------------------------------ sections */
  var SECTIONS = [
    {
      key: 'business',
      label: 'Business',
      group: 'biz',
      who: 'manager',
      desc: 'Name, ABN, address and time zone',
    },
    {
      key: 'hours',
      label: 'Opening hours',
      group: 'biz',
      who: 'manager',
      desc: 'Each day, and public holidays',
    },
    {
      key: 'rules',
      label: 'Rules and limits',
      group: 'biz',
      who: 'manager',
      desc: 'Hours a day and a month, rest between shifts',
    },
    {
      key: 'positions',
      label: 'Positions',
      group: 'biz',
      who: 'manager',
      desc: 'Barista, Kitchen, Floor and what each needs',
    },
    {
      key: 'swaps',
      label: 'Swaps and approvals',
      group: 'work',
      who: 'manager',
      desc: 'Who approves swaps and who gets open shifts',
    },
    {
      key: 'starters',
      label: 'New starters',
      group: 'work',
      who: 'manager',
      desc: 'What has to be done before someone is rostered',
    },
    {
      key: 'training',
      label: 'Training',
      group: 'work',
      who: 'manager',
      desc: 'Staff videos and when required ones are due',
    },
    {
      key: 'permissions',
      label: 'Permissions',
      group: 'work',
      who: 'manager',
      desc: 'What each access level can do',
    },
    {
      key: 'notifications',
      label: 'Notifications',
      group: 'you',
      who: 'all',
      desc: 'What reaches you, and how',
    },
    {
      key: 'calendar',
      label: 'Calendar',
      group: 'you',
      who: 'all',
      desc: 'Your shifts in Google, Apple or Outlook',
    },
    {
      key: 'account',
      label: 'Your account',
      group: 'you',
      who: 'all',
      desc: 'Name, password and how you sign in',
    },
    {
      key: 'data',
      label: 'Data and account',
      group: 'owner',
      who: 'admin',
      desc: 'Export everything, or close the account',
    },
  ];
  var GROUP_LABEL = {
    biz: 'Your business',
    work: 'How things work',
    you: 'Just you',
    owner: 'Account',
  };
  var NOW = D.now.date + 'T' + D.now.time;

  /* ------------------------------------------------------------ fixtures this page adds */
  D.positionSettings = D.positionSettings || [
    { name: 'Barista', reqs: [] },
    {
      name: 'Kitchen',
      reqs: [
        'Each day needs someone with a Food Safety Supervisor certificate on shift',
      ],
    },
    { name: 'Floor', reqs: ['Bar shifts need an RSA card'] },
  ];
  D.starterSettings = D.starterSettings || {
    welcome:
      'Hi {first name}, welcome to Brew & Co. {buddy} will be with you on your first two shifts. Wear black and closed-toe shoes, and come in through the lane door. Tess',
    buddies: { Barista: 'sara', Kitchen: 'leo', Floor: 'sam' },
  };
  D.businessSettings = D.businessSettings || {
    publicHolidays: true,
    holidayTemplate: true,
  };
  D.trainingSettings = D.trainingSettings || {
    checker: 'manager',
    due: '14',
    remind: true,
  };
  D.notifyPrefs = D.notifyPrefs || {};
  D.calTokens = D.calTokens || {
    mia: '8f2k3q9z',
    tess: 'b71m4x2c',
    jordan: 'q9d2r6tw',
    sam: 'h3v8p1ka',
  };

  function visible(ctx) {
    return SECTIONS.filter(function (s) {
      if (s.who === 'all') return true;
      if (s.who === 'manager') return ctx.manager;
      return ctx.role === 'admin';
    });
  }
  function section(key) {
    for (var i = 0; i < SECTIONS.length; i++)
      if (SECTIONS[i].key === key) return SECTIONS[i];
    return null;
  }
  function plural(n, one, many) {
    return n + ' ' + (n === 1 ? one : many || one + 's');
  }
  function joinAnd(list) {
    if (list.length < 2) return list.join('');
    return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
  }
  function ro() {
    return MS.readOnly();
  }
  function roNote(ctx) {
    if (!ro()) return '';
    var admin = ctx.role === 'admin';
    return (
      '<div style="margin-bottom:18px">' +
      ui.callout(
        '',
        'lock',
        'Read-only while the subscription is stopped',
        admin
          ? 'Restart it to change settings again. Everything you set up is still here.'
          : esc(MS.name('tess')) +
              ' can restart it. Until then nothing here can be changed.',
        admin
          ? '<a class="btn sm" href="' +
              MS.link('billing') +
              '">Restart subscription</a>'
          : '',
      ) +
      '</div>'
    );
  }
  function head(title, sub) {
    return (
      '<header class="st-head"><h2 id="st-h">' +
      title +
      '</h2>' +
      (sub ? '<p>' + sub + '</p>' : '') +
      '</header>'
    );
  }
  function saveBar(label, note, extra) {
    return (
      '<div class="st-save"' +
      (extra || '') +
      '><button class="btn primary" type="submit">' +
      label +
      '</button>' +
      (note ? '<span class="small faint">' + note + '</span>' : '') +
      '</div>'
    );
  }
  function toggle(id, checked, act, extra) {
    return (
      '<span class="toggle"><input type="checkbox" id="' +
      id +
      '"' +
      (checked ? ' checked' : '') +
      (act ? ' data-change="' + act + '"' : '') +
      (extra || '') +
      '></span>'
    );
  }
  function tgRow(id, title, sub, checked, act) {
    return (
      '<label class="tg-row" for="' +
      id +
      '"><span><span class="tg-t">' +
      title +
      '</span>' +
      (sub ? '<span class="tg-s">' + sub + '</span>' : '') +
      '</span>' +
      toggle(id, checked, act) +
      '</label>'
    );
  }
  function radios(name, current, list) {
    return (
      '<div class="stack">' +
      list
        .map(function (o) {
          return (
            '<label class="option"><input type="radio" name="' +
            name +
            '" value="' +
            o[0] +
            '"' +
            (o[0] === current ? ' checked' : '') +
            '><span><span class="o-title" style="display:block">' +
            o[1] +
            '</span>' +
            (o[2] ? '<span class="o-sub">' + o[2] + '</span>' : '') +
            '</span></label>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function val(id) {
    var el = document.getElementById(id);
    return el ? el.value : '';
  }
  function checked(id) {
    var el = document.getElementById(id);
    return !!(el && el.checked);
  }
  function radioVal(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }
  function setErr(id, msg) {
    var input = document.getElementById(id);
    var err = document.getElementById(id + '-err');
    if (err) err.textContent = msg || '';
    if (input) {
      if (msg) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
  }
  function copyText(text, what) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      ta.remove();
      MS.toast(
        ok
          ? what + ' copied'
          : 'Couldn’t copy. Select the link and copy it yourself.',
      );
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        MS.toast(what + ' copied');
      }, fallback);
    } else {
      fallback();
    }
  }

  /* ------------------------------------------------------------ business */
  var ZONES = [
    [
      'Australia/Sydney',
      'Sydney, Canberra and Melbourne (AEST, daylight saving)',
    ],
    ['Australia/Brisbane', 'Brisbane (AEST, no daylight saving)'],
    ['Australia/Adelaide', 'Adelaide (ACST, daylight saving)'],
    ['Australia/Darwin', 'Darwin (ACST, no daylight saving)'],
    ['Australia/Perth', 'Perth (AWST)'],
    ['Australia/Hobart', 'Hobart (AEST, daylight saving)'],
  ];
  function business(ctx) {
    var owner = ctx.role === 'admin';
    var c = D.company;
    var lock = !owner || ro();
    return (
      head(
        'Business',
        'The details on your invoices, and the time zone every shift time is worked out from.',
      ) +
      roNote(ctx) +
      (!owner
        ? '<div style="margin-bottom:18px" data-note="biz-ro">' +
          ui.callout(
            '',
            'lock',
            'Only ' + esc(MS.name('tess')) + ' can change these',
            'They’re on every invoice, so the owner looks after them. If something’s wrong, ask ' +
              esc(MS.first('tess')) +
              ' on ' +
              esc(MS.person('tess').phone) +
              '.',
          ) +
          '</div>'
        : '') +
      '<form data-submit="save-business" novalidate><fieldset class="st-fs"' +
      (lock ? ' disabled' : '') +
      '>' +
      '<div class="st-grid" data-note="biz">' +
      '<div class="field"><label for="b-name">Business name</label><input class="input" id="b-name" value="' +
      esc(c.name) +
      '"' +
      (lock ? ' readonly' : '') +
      ' aria-describedby="b-name-err"><span class="f-error" id="b-name-err" role="alert"></span></div>' +
      '<div class="field"><label for="b-abn">ABN</label><input class="input num" id="b-abn" inputmode="numeric" value="' +
      esc(c.abn) +
      '"' +
      (lock ? ' readonly' : '') +
      ' aria-describedby="b-abn-hint b-abn-err"><span class="f-hint" id="b-abn-hint">11 digits. Shown on invoices from Minishift.</span><span class="f-error" id="b-abn-err" role="alert"></span></div>' +
      '<div class="field" style="grid-column:1 / -1"><label for="b-addr">Address</label><input class="input" id="b-addr" value="' +
      esc(c.address) +
      '"' +
      (lock ? ' readonly' : '') +
      '></div>' +
      '<div class="field" style="grid-column:1 / -1"><label for="b-tz">Time zone</label><select class="select" id="b-tz">' +
      ZONES.map(function (z) {
        return (
          '<option value="' +
          z[0] +
          '"' +
          (z[0] === c.timezone ? ' selected' : '') +
          '>' +
          z[1] +
          '</option>'
        );
      }).join('') +
      '</select><span class="f-hint">Daylight saving starts Sun 4 Oct. Shift times stay as written; rest between shifts is counted in real hours.</span></div>' +
      '</div>' +
      (owner
        ? saveBar('Save business details', '', ' data-note="biz-save"')
        : '') +
      '</fieldset></form>'
    );
  }

  /* ------------------------------------------------------------ opening hours */
  var DAY_LONG = {
    Mon: 'Monday',
    Tue: 'Tuesday',
    Wed: 'Wednesday',
    Thu: 'Thursday',
    Fri: 'Friday',
    Sat: 'Saturday',
    Sun: 'Sunday',
  };
  function hours(ctx) {
    var B = D.businessSettings;
    var rows = D.company.hours
      .map(function (h, i) {
        var open = !h.closed;
        return (
          '<div class="oh-row' +
          (open ? '' : ' closed') +
          '" data-i="' +
          i +
          '"><span class="oh-day">' +
          DAY_LONG[h.day] +
          '</span>' +
          '<label class="toggle" title="Open on ' +
          DAY_LONG[h.day] +
          '"><input type="checkbox" id="oh-open-' +
          i +
          '"' +
          (open ? ' checked' : '') +
          ' data-change="oh-open" data-i="' +
          i +
          '" aria-label="Open on ' +
          DAY_LONG[h.day] +
          '"></label>' +
          '<span class="oh-times"><label class="sr" for="oh-from-' +
          i +
          '">' +
          DAY_LONG[h.day] +
          ' opens</label><input class="input" type="time" id="oh-from-' +
          i +
          '" value="' +
          h.open +
          '"' +
          (open ? '' : ' disabled') +
          ' aria-describedby="oh-from-' +
          i +
          '-err"><span class="faint">to</span><label class="sr" for="oh-to-' +
          i +
          '">' +
          DAY_LONG[h.day] +
          ' closes</label><input class="input" type="time" id="oh-to-' +
          i +
          '" value="' +
          h.close +
          '"' +
          (open ? '' : ' disabled') +
          '></span>' +
          '<span class="oh-note small muted">' +
          (open ? esc(h.note || '') : 'Closed') +
          '<span class="f-error" id="oh-from-' +
          i +
          '-err" role="alert" style="display:block"></span></span></div>'
        );
      })
      .join('');
    return (
      head(
        'Opening hours',
        'Shifts outside these hours are flagged before you publish, and Fill open shifts won’t suggest them.',
      ) +
      roNote(ctx) +
      '<form data-submit="save-hours" novalidate><fieldset class="st-fs"' +
      (ro() ? ' disabled' : '') +
      '>' +
      '<div class="sheet" style="padding:6px 18px" data-note="hours">' +
      rows +
      '</div>' +
      '<div class="st-block" style="margin-top:26px" data-note="holiday"><h3>Public holidays</h3>' +
      ui.callout(
        'wait',
        'calendar',
        'Mon 5 Oct is Labour Day',
        'You’re open 7am to 2pm that day, using holiday hours. Next week’s draft already uses them.',
        '<a class="btn sm" href="' +
          MS.link('roster', 'next') +
          '">See next week</a>',
      ) +
      '<div style="margin-top:8px">' +
      tgRow(
        'oh-ph',
        'Show NSW public holidays on the roster',
        'Labour Day, Christmas Day, Boxing Day and the rest, from the NSW list. Pay rates on public holidays depend on your award; Minishift doesn’t calculate pay.',
        B.publicHolidays,
      ) +
      tgRow(
        'oh-tpl',
        'Use the Public holiday template on those days',
        'Shorter shifts, 7am to 2pm. You can still change any day by hand.',
        B.holidayTemplate,
      ) +
      '</div></div>' +
      saveBar('Save opening hours') +
      '</fieldset></form>'
    );
  }

  /* ------------------------------------------------------------ rules */
  var RULES = [
    {
      key: 'maxDay',
      id: 'r-day',
      name: 'Most hours in a day',
      why: 'All of one person’s shifts on the same day, added together. Split shifts count as one day.',
      unit: 'hours',
      min: 1,
      max: 24,
    },
    {
      key: 'maxMonth',
      id: 'r-month',
      name: 'Most hours in a month',
      why: 'Every shift in the calendar month, published or pencilled in. A pickup that would go over is refused.',
      unit: 'hours',
      min: 1,
      max: 744,
    },
    {
      key: 'minRest',
      id: 'r-rest',
      name: 'Least rest between shifts',
      why: 'From the end of one shift to the start of the same person’s next one, in real hours.',
      unit: 'hours',
      min: 0,
      max: 24,
    },
    {
      key: 'minShift',
      id: 'r-short',
      name: 'Shortest shift',
      why: 'Nothing is rostered shorter than this. Check your award for minimum engagement, especially for casuals and juniors.',
      unit: 'hours',
      min: 0.5,
      max: 24,
    },
  ];
  var DST_START = '2026-10-04T02:00';
  function wall(date, time) {
    var d = date.split('-');
    var t = time.split(':');
    return Date.UTC(+d[0], +d[1] - 1, +d[2], +t[0], +t[1]);
  }
  function gapsFor(pid) {
    var list = Q.shiftsFor(pid);
    var out = [];
    for (var i = 1; i < list.length; i++) {
      var a = list[i - 1];
      var b = list[i];
      var end = wall(a.date, a.end);
      if (a.end <= a.start) end += 86400000;
      var gap = (wall(b.date, b.start) - end) / 3600000;
      if (
        a.date + 'T' + a.end < DST_START &&
        b.date + 'T' + b.start > DST_START
      )
        gap -= 1;
      out.push({ gap: gap, a: a, b: b });
    }
    return out;
  }
  function readRules() {
    var v = {};
    RULES.forEach(function (r) {
      var raw = val(r.id).trim();
      v[r.key] = raw === '' ? NaN : Number(raw);
    });
    return v;
  }
  function ruleErrors(v) {
    var field = {};
    RULES.forEach(function (r) {
      var n = v[r.key];
      if (isNaN(n)) field[r.id] = 'Enter a number of hours.';
      else if (n < r.min || n > r.max)
        field[r.id] =
          r.key === 'maxDay' || r.key === 'minRest'
            ? 'Enter between ' + r.min + ' and 24. A day only has 24 hours.'
            : 'Enter between ' + r.min + ' and ' + r.max + '.';
    });
    var clash = [];
    if (!Object.keys(field).length) {
      if (v.minShift > v.maxDay)
        clash.push(
          'the shortest shift (' +
            v.minShift +
            ' hours) is longer than the most hours in a day (' +
            v.maxDay +
            '), so no shift could be rostered at all',
        );
      if (v.maxMonth < v.maxDay)
        clash.push(
          v.maxMonth +
            ' hours a month is less than a single ' +
            v.maxDay +
            '-hour day',
        );
    }
    return { field: field, clash: clash };
  }
  function ruleImpact(v) {
    var out = [];
    var byDay = {};
    D.shifts.forEach(function (s) {
      if (!s.person) return;
      var k = s.person + '|' + s.date;
      byDay[k] = (byDay[k] || 0) + F.hours(s);
    });
    Object.keys(byDay).forEach(function (k) {
      if (byDay[k] > v.maxDay) {
        var p = k.split('|');
        out.push(
          MS.name(p[0]) +
            ', ' +
            F.day(p[1]) +
            ': ' +
            F.h(byDay[k]) +
            ' in one day',
        );
      }
    });
    D.people.forEach(function (p) {
      var h = Q.hours(p.id, { month: '2026-10' });
      if (h > v.maxMonth)
        out.push(MS.name(p.id) + ': ' + F.h(h) + ' rostered in October');
      gapsFor(p.id).forEach(function (g) {
        if (g.gap < v.minRest)
          out.push(
            MS.name(p.id) +
              ', ' +
              F.day(g.b.date) +
              ': ' +
              F.h(g.gap) +
              ' rest after ' +
              F.day(g.a.date),
          );
      });
    });
    D.shifts.forEach(function (s) {
      if (F.hours(s) < v.minShift)
        out.push(
          (s.person ? MS.name(s.person) : 'Open shift') +
            ', ' +
            F.day(s.date) +
            ': ' +
            F.h(F.hours(s)) +
            ' ' +
            s.label.toLowerCase(),
        );
    });
    return out;
  }
  function impactHtml(v) {
    var list = ruleImpact(v);
    var changed = RULES.some(function (r) {
      return v[r.key] !== D.rules[r.key];
    });
    if (!list.length)
      return ui.callout(
        'go',
        'check',
        'This week and next week both fit these limits',
        'Every shift on the roster, published or pencilled in, passes.',
      );
    var shown = list.slice(0, 4);
    return ui.callout(
      'pen',
      'alert',
      (changed
        ? 'These numbers would give the roster '
        : 'With these limits the roster has ') +
        plural(list.length, 'rule breach', 'rule breaches'),
      '<ul>' +
        shown
          .map(function (t) {
            return '<li>' + esc(t) + '</li>';
          })
          .join('') +
        (list.length > 4 ? '<li>and ' + (list.length - 4) + ' more</li>' : '') +
        '</ul><div class="small" style="margin-top:6px">' +
        (changed
          ? 'If you save, each one is marked in red pen on the roster, and next week can’t be published until they’re fixed.'
          : 'Each one is marked in red pen on the roster, and next week can’t be published until it’s fixed.') +
        '</div>',
      '<a class="btn sm" href="' +
        MS.link('roster', 'next') +
        '">Open the roster</a>',
    );
  }
  function rulesCheck() {
    var v = readRules();
    var e = ruleErrors(v);
    RULES.forEach(function (r) {
      setErr(r.id, e.field[r.id] || '');
    });
    var clash = document.getElementById('rules-clash');
    if (clash)
      clash.innerHTML = e.clash.length
        ? ui.callout(
            'pen',
            'alert',
            'These can’t all hold',
            'Right now ' +
              joinAnd(e.clash) +
              '. Change one of the numbers to save.',
          )
        : '';
    var imp = document.getElementById('rules-impact');
    if (imp)
      imp.innerHTML =
        !Object.keys(e.field).length && !e.clash.length
          ? impactHtml(v)
          : '<p class="small faint">Fix the numbers above to see what they would mean for the roster.</p>';
    var btn = document.getElementById('rules-save');
    if (btn)
      btn.disabled =
        ro() || Object.keys(e.field).length > 0 || e.clash.length > 0;
    return e;
  }
  function rules(ctx) {
    var R = D.rules;
    return (
      head(
        'Rules and limits',
        'The limits every roster, swap and pickup is checked against. Anything that breaks one is marked in red pen, can’t be published and can’t be approved.',
      ) +
      roNote(ctx) +
      '<form data-submit="save-rules" data-tour="rules" novalidate><fieldset class="st-fs"' +
      (ro() ? ' disabled' : '') +
      '>' +
      '<div data-note="rules">' +
      RULES.map(function (r) {
        return (
          '<div class="rule-row"><label for="' +
          r.id +
          '"><span class="r-name">' +
          r.name +
          '</span><span class="r-why">' +
          r.why +
          '</span></label>' +
          '<span class="num-in"><input class="input" id="' +
          r.id +
          '" type="number" inputmode="decimal" step="0.5" min="' +
          r.min +
          '" max="' +
          r.max +
          '" value="' +
          R[r.key] +
          '" data-input="rules-check" aria-describedby="' +
          r.id +
          '-err"><span class="unit">' +
          r.unit +
          '</span></span>' +
          '<span class="f-error" id="' +
          r.id +
          '-err" role="alert"></span></div>'
        );
      }).join('') +
      '</div>' +
      '<div id="rules-clash" aria-live="polite" style="margin-top:16px"></div>' +
      '<div style="margin-top:16px" data-note="rules-impact"><div class="small muted" style="margin-bottom:6px">Checked against this week and next week’s roster as you type</div><div id="rules-impact" class="impact">' +
      impactHtml(R) +
      '</div></div>' +
      '<div class="st-save" data-note="rules-save"><button class="btn primary" type="submit" id="rules-save">Save rules</button><span class="small faint">Applies to every roster, swap and pickup from now on. Published shifts aren’t changed.</span></div>' +
      '</fieldset></form>'
    );
  }

  /* ------------------------------------------------------------ positions */
  function positions(ctx) {
    var list = D.positionSettings;
    return (
      head(
        'Positions',
        'Where people work. Each position is a group of rows on the roster, and its requirements are checked like the rules.',
      ) +
      roNote(ctx) +
      '<div class="sheet" style="padding:6px 18px" data-note="positions">' +
      list
        .map(function (p, i) {
          var n = D.people.filter(function (x) {
            return x.position === p.name;
          }).length;
          return (
            '<div class="pos"><div class="pos-h"><span class="pos-name">' +
            esc(p.name) +
            '</span><span class="small faint">' +
            (n ? plural(n, 'person', 'people') : 'Nobody yet') +
            '</span></div>' +
            (p.reqs.length
              ? p.reqs
                  .map(function (r, j) {
                    return (
                      '<div class="req">' +
                      MS.icon('check', 'sm') +
                      '<span class="grow">' +
                      esc(r) +
                      '</span>' +
                      (ro()
                        ? ''
                        : '<button class="icon-btn" type="button" data-act="req-remove" data-i="' +
                          i +
                          '" data-j="' +
                          j +
                          '" aria-label="Remove: ' +
                          esc(r) +
                          '">' +
                          MS.icon('x', 'sm') +
                          '</button>') +
                      '</div>'
                    );
                  })
                  .join('')
              : '<div class="req faint">No requirements. Anyone in this position can work any of its shifts.</div>') +
            (ro()
              ? ''
              : '<div class="row" style="margin-top:6px"><button class="btn sm quiet" type="button" data-act="req-add" data-i="' +
                i +
                '">' +
                MS.icon('plus', 'sm') +
                'Add a requirement</button>' +
                (!n && i > 2
                  ? '<button class="btn sm quiet danger" type="button" data-act="pos-remove" data-i="' +
                    i +
                    '">Remove position</button>'
                  : '') +
                '</div>') +
            '</div>'
          );
        })
        .join('') +
      '</div>' +
      (ro()
        ? ''
        : '<form class="pos-add" data-submit="pos-add" data-note="pos-add" novalidate><div class="field"><label for="pos-new">Add a position</label><input class="input" id="pos-new" placeholder="e.g. Dishwasher" autocomplete="off" aria-describedby="pos-new-err"><span class="f-error" id="pos-new-err" role="alert"></span></div><button class="btn" type="submit" style="margin-top:25px">Add position</button></form>') +
      '<p class="small faint" style="margin-top:14px">Positions aren’t colour-coded anywhere. Colour on the roster only ever means a rule breach, something waiting, or something done.</p>'
    );
  }

  /* ------------------------------------------------------------ swaps */
  function swaps(ctx) {
    var R = D.rules;
    var cur = R.autoApprove ? 'auto' : R.swapApprover || 'manager-or-lead';
    var pick = R.pickupWinner || 'manager';
    return (
      head(
        'Swaps and approvals',
        'Staff swap and pick up shifts themselves. These decide who has to say yes before it’s final.',
      ) +
      roNote(ctx) +
      '<form data-submit="save-swaps" novalidate><fieldset class="st-fs"' +
      (ro() ? ' disabled' : '') +
      '>' +
      '<div class="st-block" data-note="swaps"><h3>Who approves a swap</h3>' +
      radios('sw-who', cur, [
        [
          'manager',
          'Managers only',
          'Every swap waits for ' +
            esc(MS.first('tess')) +
            ' or ' +
            esc(MS.first('jordan')) +
            ' in Requests.',
        ],
        [
          'manager-or-lead',
          'Team leaders approve swaps in their own team',
          esc(MS.first('sam')) +
            ' decides floor swaps that need a decision. Anything else goes to a manager.',
        ],
        [
          'auto',
          'Approve automatically when every check passes',
          'Rest, hours in a day and a month, position and availability. A swap that fails any check still comes to a manager.',
        ],
      ]) +
      '<label class="check" style="margin-top:12px" data-note="team-auto"><input type="checkbox" id="sw-team-auto"' +
      (R.autoApproveTeam ? ' checked' : '') +
      '> <span>In a team leader’s own team, swaps that pass every check approve themselves<span class="c-sub">The team leader is told and can reverse one until the shift starts. A swap they’re part of always goes to a manager.</span></span></label>' +
      '</div>' +
      '<div class="st-block" data-note="pickups"><h3>Who gets an open shift when several people ask</h3>' +
      radios('sw-pick', pick, [
        [
          'manager',
          'A manager chooses',
          'You see everyone who asked, with their hours that week.',
        ],
        [
          'first',
          'The first person to ask, if every check passes',
          'Quickest for last-minute gaps.',
        ],
        [
          'fewest',
          'Whoever has the fewest hours that week',
          'Spreads hours across casuals. Ties go to whoever asked first.',
        ],
      ]) +
      '</div>' +
      '<div class="st-block"><h3>Limits</h3>' +
      tgRow(
        'sw-cross',
        'Let staff swap with someone in another position',
        'Off means a barista can only swap with another barista.',
        !!R.crossSwap,
      ) +
      '</div>' +
      saveBar(
        'Save approvals',
        'Swaps already waiting keep their current approver.',
      ) +
      '</fieldset></form>'
    );
  }

  /* ------------------------------------------------------------ new starters */
  var GATE = [
    {
      key: 'rights',
      title: 'Right to work checked',
      sub: 'A manager records what they sighted. No copies of passports are kept.',
    },
    { key: 'emergency', title: 'Emergency contact added' },
    { key: 'policies', title: 'Required policies signed', sub: '' },
    { key: 'training', title: 'Required videos watched', sub: '' },
    { key: 'rsa-bar', title: 'RSA card, for anyone who might work the bar' },
  ];
  function requiredTitles(kind) {
    var seen = {};
    Object.keys(D.onboarding).forEach(function (pid) {
      D.onboarding[pid].tasks.forEach(function (t) {
        if (t.kind === kind && t.required) seen[t.title] = 1;
      });
    });
    return Object.keys(seen);
  }
  function gateKey(t) {
    if (t.id === 'rsa') return 'rsa-bar';
    if (t.id === 'rights') return 'rights';
    if (t.id === 'emergency') return 'emergency';
    if (t.kind === 'Read and sign' && t.required) return 'policies';
    if (t.kind === 'Watch' && t.required) return 'training';
    return null;
  }
  function gatePreview(gate) {
    var parts = Object.keys(D.onboarding).map(function (pid) {
      var n = D.onboarding[pid].tasks.filter(function (t) {
        var k = gateKey(t);
        return k && gate.indexOf(k) !== -1 && !t.done;
      }).length;
      return (
        esc(MS.first(pid)) +
        (n
          ? ' would need ' + plural(n, 'more thing')
          : ' could be rostered straight away')
      );
    });
    return parts.length ? 'With these ticked, ' + joinAnd(parts) + '.' : '';
  }
  function welcomeFor(text, pid) {
    var p = MS.person(pid);
    var buddy = D.starterSettings.buddies[p.position];
    return text
      .replace(/\{first name\}/g, p.first)
      .replace(/\{buddy\}/g, buddy ? MS.first(buddy) : 'Someone from the team');
  }
  function starters(ctx) {
    var S = D.starterSettings;
    var gate = D.rules.newStarterGate;
    var pol = requiredTitles('Read and sign');
    var vid = requiredTitles('Watch');
    var sample = Object.keys(D.onboarding)[0] || 'ellie';
    return (
      head(
        'New starters',
        'What a new starter has to finish before they can be rostered, and what they see first.',
      ) +
      roNote(ctx) +
      '<form data-submit="save-starters" novalidate><fieldset class="st-fs"' +
      (ro() ? ' disabled' : '') +
      '>' +
      '<div class="st-block" data-note="starters"><h3>Before they can be rostered</h3>' +
      '<div class="sheet" style="padding:2px 18px">' +
      GATE.map(function (g) {
        var sub = g.sub;
        if (g.key === 'policies')
          sub = pol.length
            ? joinAnd(pol.map(esc)) + '. Set per policy when you publish it.'
            : 'Choose which ones when you publish a policy.';
        if (g.key === 'training')
          sub = vid.length
            ? joinAnd(vid.map(esc)) + '. Set per video in Training.'
            : 'Choose which ones in Training.';
        return (
          '<label class="tg-row" for="gate-' +
          g.key +
          '"><span><span class="tg-t">' +
          g.title +
          '</span>' +
          (sub ? '<span class="tg-s">' + sub + '</span>' : '') +
          '</span>' +
          toggle(
            'gate-' + g.key,
            gate.indexOf(g.key) !== -1,
            'gate',
            ' data-k="' + g.key + '"',
          ) +
          '</label>'
        );
      }).join('') +
      '</div>' +
      '<p class="small muted" style="margin-top:10px" id="gate-preview" aria-live="polite">' +
      gatePreview(gate) +
      '</p>' +
      '<p class="small faint">Also on their checklist, but never in the way of rostering: contact details, availability, and any optional policies or videos.</p>' +
      '</div>' +
      '<div class="st-block" data-note="welcome"><h3>Welcome message</h3>' +
      '<div class="field"><label for="st-welcome">The first thing they read when they open the invite</label><textarea class="textarea" id="st-welcome" data-input="welcome">' +
      esc(S.welcome) +
      '</textarea><span class="f-hint">{first name} and {buddy} are filled in for each person.</span></div>' +
      '<div class="small muted" style="margin:12px 0 6px">' +
      esc(MS.first(sample)) +
      ' sees</div><div class="welcome-prev" id="welcome-prev">' +
      esc(welcomeFor(S.welcome, sample)) +
      '</div>' +
      '</div>' +
      '<div class="st-block"><h3>Buddy for their first two shifts</h3>' +
      D.company.positions
        .map(function (pos) {
          var opts = D.people.filter(function (p) {
            return p.position === pos && p.status === 'active';
          });
          return (
            '<div class="buddy"><label for="buddy-' +
            pos +
            '" class="strong">' +
            esc(pos) +
            '</label><select class="select" id="buddy-' +
            pos +
            '" data-change="welcome"><option value="">No buddy</option>' +
            opts
              .map(function (p) {
                return (
                  '<option value="' +
                  p.id +
                  '"' +
                  (S.buddies[pos] === p.id ? ' selected' : '') +
                  '>' +
                  esc(MS.name(p.id)) +
                  ', ' +
                  esc(p.title.toLowerCase()) +
                  '</option>'
                );
              })
              .join('') +
            '</select></div>'
          );
        })
        .join('') +
      '</div>' +
      saveBar(
        'Save new starter settings',
        'Applies to ' +
          joinAnd(Object.keys(D.onboarding).map(MS.first)) +
          ' straight away.',
      ) +
      '</fieldset></form>'
    );
  }

  /* ------------------------------------------------------------ training */
  function training(ctx) {
    var T = D.trainingSettings;
    var R = D.rules;
    var checker = R.reviewStaffVideos ? T.checker : 'none';
    return (
      head(
        'Training',
        'Videos staff watch on their phones. Anyone can film the thing they explain every week.',
      ) +
      roNote(ctx) +
      '<form data-submit="save-training" novalidate><fieldset class="st-fs"' +
      (ro() ? ' disabled' : '') +
      '>' +
      '<div class="st-block" data-note="tr-upload"><div class="sheet" style="padding:2px 18px">' +
      tgRow(
        'tr-upload',
        'Staff can upload videos',
        'From the Training page on their phone. ' +
          D.training.filter(function (v) {
            return !v.official;
          }).length +
          ' of the ' +
          D.training.length +
          ' videos so far were made by staff.',
        R.allowStaffVideos,
      ) +
      tgRow(
        'tr-remind',
        'Remind people before a required video is due',
        '2 days before, by notification. An email if it’s still not watched on the day.',
        T.remind,
      ) +
      '</div></div>' +
      '<div class="st-block" data-note="tr-review"><h3>Who checks a staff video before everyone sees it</h3>' +
      radios('tr-check', checker, [
        [
          'manager',
          'A manager',
          'It waits in Training, marked for review. ' +
            D.training.filter(function (v) {
              return v.status === 'review';
            }).length +
            ' are waiting now.',
        ],
        [
          'lead',
          'A manager, or the team leader for that position',
          esc(MS.first('sam')) + ' could check floor videos.',
        ],
        [
          'none',
          'Nobody, publish straight away',
          'Everyone on the team can see it the moment it’s uploaded.',
        ],
      ]) +
      '<label class="check" style="margin-top:12px" data-note="tr-trust"><input type="checkbox" id="tr-trust"' +
      (R.trustedAfter ? ' checked' : '') +
      '> <span>Skip checking once someone has had two videos approved<span class="c-sub">' +
      esc(MS.first('sara')) +
      '’s uploads already go live straight away.</span></span></label>' +
      '</div>' +
      '<div class="st-block"><h3>When a video is made required</h3><div class="field" style="max-width:320px"><label for="tr-due">It’s due</label><select class="select" id="tr-due">' +
      [
        ['7', 'Within 7 days'],
        ['14', 'Within 14 days'],
        ['30', 'Within 30 days'],
        ['first', 'In their first week, for new starters only'],
      ]
        .map(function (o) {
          return (
            '<option value="' +
            o[0] +
            '"' +
            (T.due === o[0] ? ' selected' : '') +
            '>' +
            o[1] +
            '</option>'
          );
        })
        .join('') +
      '</select><span class="f-hint">You can still set a different date on any one video.</span></div></div>' +
      saveBar('Save training settings') +
      '</fieldset></form>'
    );
  }

  /* ------------------------------------------------------------ permissions */
  var PERMS = [
    ['Shifts'],
    ['See their own shifts and the whole team’s roster', 1, 1, 1, 1],
    ['Swap shifts, pick up open shifts and set availability', 1, 1, 1, 1],
    ['Edit next week’s draft roster', 1, 1, 1, 0],
    ['Publish the roster and send changes to staff', 1, 1, 0, 0],
    [
      'Approve swaps in their own team',
      1,
      1,
      1,
      0,
      'Team leaders only when swaps are set that way',
    ],
    ['Approve any swap and choose who gets an open shift', 1, 1, 0, 0],
    ['People and records'],
    ['Read and sign policies, watch training', 1, 1, 1, 1],
    [
      'Upload training videos',
      1,
      1,
      1,
      1,
      'When staff uploads are switched on',
    ],
    [
      'Invite people and change access levels',
      1,
      1,
      0,
      0,
      'Only an owner can add another owner',
    ],
    ['See staff records: documents, checks and history', 1, 1, 0, 0],
    ['Write policies and check staff videos', 1, 1, 0, 0],
    ['The business'],
    ['Change rules, opening hours, positions and approvals', 1, 1, 0, 0],
    ['Change business details', 1, 0, 0, 0],
    ['See billing, the plan and invoices', 1, 0, 0, 0],
    ['Export all data or close the account', 1, 0, 0, 0],
  ];
  var COLS = ['admin', 'manager', 'tl', 'employee'];
  function permissions(ctx) {
    var you = COLS.indexOf(ctx.role);
    return (
      head(
        'Permissions',
        'What each access level can do. Each level has a fixed set, so there are no custom roles to design or keep track of. To let someone do more, change their access level in <a href="' +
          MS.link('people') +
          '">People</a>.',
      ) +
      '<div data-note="perms">' +
      /* desktop: the matrix */
      '<div class="sheet table-wrap hide-phone"><table class="table pm"><caption class="sr">What each access level can do</caption><thead><tr><th class="lbl">What they can do</th>' +
      COLS.map(function (c, i) {
        return (
          '<th class="c' +
          (i === you ? ' you' : '') +
          '" scope="col">' +
          (i === you
            ? '<span class="hl">' + MS.ROLE_LABEL[c] + '</span>'
            : MS.ROLE_LABEL[c]) +
          '</th>'
        );
      }).join('') +
      '</tr></thead><tbody>' +
      PERMS.map(function (r) {
        if (r.length === 1)
          return '<tr class="grp"><td colspan="5">' + r[0] + '</td></tr>';
        return (
          '<tr><td class="lbl">' +
          r[0] +
          (r[5] ? '<span class="p-sub">' + r[5] + '</span>' : '') +
          '</td>' +
          [1, 2, 3, 4]
            .map(function (k, i) {
              return (
                '<td class="c' +
                (i === you ? ' you' : '') +
                '">' +
                (r[k]
                  ? MS.icon('check') + '<span class="sr">Yes</span>'
                  : '<span class="no" aria-hidden="true">–</span><span class="sr">No</span>') +
                '</td>'
              );
            })
            .join('') +
          '</tr>'
        );
      }).join('') +
      '</tbody></table></div>' +
      /* phone: the same facts as a list, since five columns don't fit */
      '<div class="show-phone">' +
      PERMS.map(function (r) {
        if (r.length === 1) return '<div class="pm-grp">' + r[0] + '</div>';
        var who = COLS.filter(function (c, i) {
          return r[i + 1];
        }).map(function (c) {
          return c === ctx.role
            ? '<span class="hl">' + MS.ROLE_LABEL[c] + '</span>'
            : MS.ROLE_LABEL[c];
        });
        return (
          '<div class="pm-row"><span class="strong" style="display:block">' +
          r[0] +
          '</span><span class="small muted">' +
          (who.length === 4 ? 'Everyone' : joinAnd(who)) +
          '</span>' +
          (r[5] ? '<span class="p-sub">' + r[5] + '</span>' : '') +
          '</div>'
        );
      }).join('') +
      '</div></div>' +
      '<p class="small faint" style="margin-top:10px" data-note="perm-you">You’re ' +
      (ctx.role === 'admin' ? 'an ' : 'a ') +
      MS.ROLE_LABEL[ctx.role].toLowerCase() +
      ', so your level is highlighted. This is for reference; nothing here can be edited.</p>'
    );
  }

  /* ------------------------------------------------------------ notifications */
  var EVENTS = [
    {
      key: 'published',
      label: 'New roster published',
      sub: 'When next week goes out',
      d: [1, 1, 1],
    },
    {
      key: 'changes',
      label: 'My shifts change',
      sub: 'New times, an approved swap, a shift removed',
      d: [1, 0, 1],
    },
    { key: 'swaps', label: 'Swap offers and answers', d: [1, 0, 1] },
    {
      key: 'open',
      label: 'Open shifts I can take',
      sub: 'Only ones that fit your availability and the rules',
      d: [0, 0, 1],
    },
    { key: 'policies', label: 'Policies to read or sign', d: [0, 1, 1] },
    { key: 'training', label: 'Training due', d: [0, 1, 1] },
    {
      key: 'reminder',
      label: 'Reminder before my shift',
      d: [1, 0, 1],
      when: true,
    },
  ];
  var LEAD_EVENTS = [
    {
      key: 'requests',
      label: 'Floor swaps to approve',
      sub: 'Swaps within your team',
      d: [1, 0, 1],
    },
  ];
  var MANAGER_EVENTS = [
    {
      key: 'requests',
      label: 'Requests waiting for me',
      sub: 'Swaps and open-shift requests to approve',
      d: [1, 1, 1],
    },
    {
      key: 'issues',
      label: 'New issues',
      sub: 'Rule breaches, blocked swaps, expiring certificates',
      d: [0, 1, 1],
    },
    { key: 'videos', label: 'Staff videos to check', d: [0, 1, 1] },
  ];
  /* no SMS: notifications arrive in the app and by email. Preference arrays keep
     their [text, email, app] slots so saved settings still line up. */
  var CHANNELS = ['Email', 'App'];
  var CH_INDEX = { Email: 1, App: 2 };
  function eventsFor(ctx) {
    if (ctx.manager) return MANAGER_EVENTS.concat(EVENTS);
    if (ctx.role === 'tl') return LEAD_EVENTS.concat(EVENTS);
    return EVENTS;
  }
  function prefsFor(ctx) {
    var pid = ctx.me.id;
    if (!D.notifyPrefs[pid]) {
      var p = { ch: {}, when: '2h', quiet: true, from: '22:00', to: '07:00' };
      eventsFor(ctx).forEach(function (e) {
        p.ch[e.key] = e.d.slice();
      });
      D.notifyPrefs[pid] = p;
    }
    return D.notifyPrefs[pid];
  }
  function notifications(ctx) {
    var P = prefsFor(ctx);
    var me = ctx.me;
    var evs = eventsFor(ctx);
    var rows = evs
      .map(function (e) {
        var ch = P.ch[e.key] || e.d;
        var off = e.when && P.when === 'off';
        var label = e.label;
        return (
          '<tr' +
          (off ? ' class="off"' : '') +
          ' data-ev="' +
          e.key +
          '"><td class="ev"><span class="ev-t">' +
          label +
          '</span>' +
          (e.sub ? '<span class="ev-s">' + e.sub + '</span>' : '') +
          (e.when
            ? '<label class="sr" for="nt-when">When to remind you</label><select class="select" id="nt-when" data-change="nt-when"><option value="2h"' +
              (P.when === '2h' ? ' selected' : '') +
              '>2 hours before</option><option value="night"' +
              (P.when === 'night' ? ' selected' : '') +
              '>The night before, at 7pm</option><option value="off"' +
              (P.when === 'off' ? ' selected' : '') +
              '>Off</option></select>'
            : '') +
          '</td>' +
          CHANNELS.map(function (c, i) {
            var id = 'nt-' + e.key + '-' + CH_INDEX[c];
            return (
              '<td class="c"><label class="nt-cell" for="' +
              id +
              '">' +
              toggle(
                id,
                ch[CH_INDEX[c]],
                null,
                (off ? ' disabled' : '') +
                  ' data-ev="' +
                  e.key +
                  '" data-ch="' +
                  CH_INDEX[c] +
                  '"',
              ) +
              '<span class="sr">' +
              label +
              ' by ' +
              c.toLowerCase() +
              '</span></label></td>'
            );
          }).join('') +
          '</tr>'
        );
      })
      .join('');
    return (
      head(
        'Notifications',
        'What reaches you, and how. App notifications show on your phone once you allow them, and emails go to ' +
          esc(me.email) +
          '. Change those in <a href="' +
          MS.link('me') +
          '">My profile</a>.',
      ) +
      roNote(ctx) +
      '<form data-submit="save-notify" novalidate><fieldset class="st-fs"' +
      (ro() ? ' disabled' : '') +
      '>' +
      '<div class="sheet table-wrap" data-tour="notify" data-note="notify"><table class="table nt"><caption class="sr">Notifications by event and channel</caption><thead><tr><th>When</th>' +
      CHANNELS.map(function (c) {
        return '<th class="c" scope="col">' + c + '</th>';
      }).join('') +
      '</tr></thead><tbody>' +
      rows +
      '</tbody></table></div>' +
      '<div class="st-block" style="margin-top:26px" data-note="quiet"><h3>Quiet hours</h3><div class="sheet" style="padding:2px 18px">' +
      tgRow(
        'nt-quiet',
        'No texts or app alerts overnight',
        'They wait until quiet hours end. Emails still arrive. A change to a shift that starts before 9am still comes straight through.',
        P.quiet,
        'nt-quiet',
      ) +
      '<div class="quiet-times" id="quiet-times" style="padding:4px 0 14px"' +
      (P.quiet ? '' : ' hidden') +
      '><span class="qt"><label for="nt-from" class="small">From</label><input class="input" type="time" id="nt-from" value="' +
      P.from +
      '"></span><span class="qt"><label for="nt-to" class="small">to</label><input class="input" type="time" id="nt-to" value="' +
      P.to +
      '"></span></div>' +
      '</div></div>' +
      saveBar('Save notifications') +
      '</fieldset></form>'
    );
  }

  /* ------------------------------------------------------------ calendar */
  function token(pid) {
    if (D.calTokens[pid]) return D.calTokens[pid];
    var h = 7;
    for (var i = 0; i < pid.length; i++)
      h = (h * 33 + pid.charCodeAt(i)) % 2176782336;
    D.calTokens[pid] = ('00000000' + h.toString(36)).slice(-8);
    return D.calTokens[pid];
  }
  function calUrl(pid) {
    return 'webcal://minishift.app/cal/' + pid + '-' + token(pid);
  }
  function calendar(ctx) {
    var url = calUrl(ctx.me.id);
    var steps = [
      [
        'Google Calendar',
        'On a computer, open Google Calendar. Next to Other calendars choose the plus, then From URL, and paste the link. It then shows on your phone too.',
      ],
      [
        'Apple Calendar',
        'On your iPhone, open this page and tap Subscribe below. On a Mac, choose File, then New Calendar Subscription, and paste the link.',
      ],
      [
        'Outlook',
        'In Outlook on the web, choose Add calendar, then Subscribe from web, and paste the link.',
      ],
    ];
    return (
      head(
        'Calendar',
        'See your shifts in the calendar you already use. Subscribe once and it keeps itself up to date.',
      ) +
      (ro()
        ? '<div style="margin-bottom:18px">' +
          ui.callout(
            '',
            'lock',
            'The link still works while the subscription is stopped',
            'It shows shifts that were already published. Making a new link is switched off until ' +
              (ctx.role === 'admin'
                ? 'you restart the subscription.'
                : esc(MS.name('tess')) + ' restarts the subscription.'),
          ) +
          '</div>'
        : '') +
      '<div data-note="calendar"><div class="cal-box"><span class="cal-url" id="cal-url">' +
      esc(url) +
      '</span><button class="btn" type="button" data-act="copy" data-text="' +
      esc(url) +
      '" data-what="Link">' +
      MS.icon('copy', 'sm') +
      'Copy link</button><a class="btn quiet" href="' +
      esc(url) +
      '">Subscribe</a></div>' +
      '<p class="small muted" style="margin-top:10px">Your published shifts only, with the position and who you’re working with. Drafts aren’t included. When a swap is approved or a shift changes, it updates in your calendar on its own.</p></div>' +
      '<div class="st-block" data-note="cal-steps"><h3>How to add it</h3><ul class="cal-steps">' +
      steps
        .map(function (s) {
          return (
            '<li><span class="cs-app">' +
            s[0] +
            '</span><span class="muted">' +
            s[1] +
            '</span></li>'
          );
        })
        .join('') +
      '</ul><p class="small faint">Calendar apps check for changes on their own timetable. Google can take several hours; Apple and Outlook are usually quicker. Minishift’s own app and texts are always up to date.</p></div>' +
      '<div class="st-block"><h3>Keep it private</h3><p class="small muted" style="margin-bottom:10px">Anyone with the link can see your shifts. If you shared it by mistake, make a new one and the old link stops working.</p><button class="btn sm danger quiet" type="button" data-act="cal-reset"' +
      (ro() ? ' disabled' : '') +
      '>Make a new link</button></div>'
    );
  }

  /* ------------------------------------------------------------ account */
  function account(ctx) {
    var me = ctx.me;
    return (
      head(
        'Your account',
        'Your own details. They’re the same whichever business you work for in Minishift.',
      ) +
      '<div class="sheet pad" data-note="account"><div class="row" style="gap:14px;margin-bottom:16px">' +
      ui.av(me.id, 'lg') +
      '<div><div class="strong">' +
      esc(MS.name(me.id)) +
      '</div><div class="small muted">' +
      esc(me.title) +
      ', ' +
      esc(D.company.name) +
      '</div></div></div>' +
      '<dl class="acc-facts"><dt>Mobile</dt><dd class="num">' +
      esc(me.phone) +
      '</dd><dt>Email</dt><dd>' +
      esc(me.email) +
      '</dd><dt>Access level</dt><dd data-note="acc-level">' +
      esc(MS.ROLE_LABEL[ctx.role]) +
      (ctx.role === 'admin'
        ? ''
        : '<span class="small faint" style="display:block">Only ' +
          (ctx.manager ? 'an owner' : 'a manager') +
          ' can change this.</span>') +
      '</dd></dl>' +
      '<div class="row" style="margin-top:18px"><a class="btn" href="' +
      MS.link('me') +
      '">' +
      MS.icon('user', 'sm') +
      'Open My profile</a></div>' +
      '<p class="small faint" style="margin-top:12px">Change your name, photo, password, mobile and email in My profile. You can sign out of other devices there too.</p></div>'
    );
  }

  /* ------------------------------------------------------------ data and account (owner) */
  function data(ctx) {
    return (
      head(
        'Data and account',
        'Your data belongs to ' +
          esc(D.company.name) +
          '. Take a copy whenever you like.',
      ) +
      '<div class="st-block" data-note="export"><h3>Export all data</h3><p class="muted" style="margin-bottom:12px;max-width:62ch">One ZIP of CSV files: people and their details, every shift and swap, policies with every signature, training records, onboarding and issues. It opens in Excel or Google Sheets.</p>' +
      '<div class="row"><button class="btn" type="button" data-act="export">' +
      MS.icon('download', 'sm') +
      'Export all data</button><span class="small faint">' +
      (ro()
        ? 'Still available while the account is read-only.'
        : 'Takes a few minutes. We email you a link.') +
      '</span></div></div>' +
      '<div class="st-block" data-note="close"><h3>Close the account</h3><div class="danger-zone stack">' +
      (ro()
        ? '<p><strong>Your subscription has already ended,</strong> so nothing is being charged and everything is read-only. Close the account only if you want ' +
          esc(D.company.name) +
          '’s data deleted. You can still <a href="' +
          MS.link('billing') +
          '">restart the subscription</a> instead.</p>'
        : '<p><strong>Only want to stop paying?</strong> Cancel your subscription in <a href="' +
          MS.link('billing') +
          '">Billing</a> instead. Everything becomes read-only, and you can restart any time with nothing lost.</p>') +
      '<p class="muted">Closing removes ' +
      esc(D.company.name) +
      ' from Minishift. Your team loses access straight away. We keep the data for 30 days in case you change your mind, then delete it for good. Export first if you might need any of it, for example signed policies.</p>' +
      '<div class="row"><button class="btn danger" type="button" data-act="close-account">Close the account</button></div></div></div>'
    );
  }

  /* ------------------------------------------------------------ layout */
  function nav(ctx, cur) {
    var vis = visible(ctx);
    var groups = [];
    vis.forEach(function (s) {
      var g = groups.filter(function (x) {
        return x.key === s.group;
      })[0];
      if (!g) {
        g = { key: s.group, items: [] };
        groups.push(g);
      }
      g.items.push(s);
    });
    return (
      '<nav class="st-nav" aria-label="Settings sections" data-note="st-nav">' +
      groups
        .map(function (g) {
          return (
            '<div class="st-grp" data-note="st-grp-' +
            g.key +
            '">' +
            (groups.length > 1
              ? '<div class="st-grp-h">' + GROUP_LABEL[g.key] + '</div>'
              : '') +
            g.items
              .map(function (s) {
                return (
                  '<a href="' +
                  MS.link('settings', s.key) +
                  '"' +
                  (s.key === cur ? ' aria-current="page"' : '') +
                  ' data-note="st-link-' +
                  s.key +
                  '"><span><span class="st-l">' +
                  s.label +
                  '</span><span class="st-desc">' +
                  (s.key === 'rules'
                    ? D.rules.maxDay +
                      ' hours a day, ' +
                      D.rules.maxMonth +
                      ' a month, ' +
                      D.rules.minRest +
                      ' hours rest'
                    : s.desc) +
                  '</span></span><span class="st-chev">' +
                  MS.icon('chev-right', 'sm') +
                  '</span></a>'
                );
              })
              .join('') +
            '</div>'
          );
        })
        .join('') +
      '</nav>'
    );
  }
  var RENDER = {
    business: business,
    hours: hours,
    rules: rules,
    positions: positions,
    swaps: swaps,
    starters: starters,
    training: training,
    permissions: permissions,
    notifications: notifications,
    calendar: calendar,
    account: account,
    data: data,
  };

  function route(ctx) {
    var keys = visible(ctx).map(function (s) {
      return s.key;
    });
    var chosen = ctx.p1 && keys.indexOf(ctx.p1) !== -1 ? ctx.p1 : null;
    var denied = ctx.p1 && !chosen && section(ctx.p1) ? section(ctx.p1) : null;
    return { chosen: chosen, shown: chosen || keys[0], denied: denied };
  }

  MS.page('settings', {
    roles: ['admin', 'manager', 'tl', 'employee'],
    title: function (ctx) {
      var r = route(ctx);
      return r.chosen ? section(r.chosen).label : 'Settings';
    },
    render: function (ctx) {
      var r = route(ctx);
      var notice = '';
      if (r.denied) {
        var who =
          r.denied.who === 'admin' ? 'the owner' : 'owners and managers';
        notice =
          '<div style="margin-bottom:18px">' +
          ui.callout(
            '',
            'lock',
            r.denied.label + ' is for ' + who,
            'These are the settings you can change in the ' +
              MS.ROLE_LABEL[ctx.role].toLowerCase() +
              ' view.',
          ) +
          '</div>';
      }
      var sub = ctx.manager
        ? 'How ' + esc(D.company.name) + ' runs, and how you hear about it.'
        : 'How you hear about shifts and changes, and your calendar.';
      return (
        '<div class="page">' +
        ui.ph({
          title: 'Settings',
          sub: sub,
          cls: r.chosen ? 'st-ph st-open' : 'st-ph',
        }) +
        notice +
        '<div class="st-layout ' +
        (r.chosen ? 'has-section' : 'no-section') +
        '">' +
        nav(ctx, r.shown) +
        '<div class="st-pane"><a class="st-back" href="' +
        MS.link('settings') +
        '">' +
        MS.icon('chev-left', 'sm') +
        'Settings</a><section aria-labelledby="st-h" data-sec="' +
        r.shown +
        '">' +
        RENDER[r.shown](ctx) +
        '</section></div>' +
        '</div></div>'
      );
    },
    mount: function (ctx, view) {
      var r = route(ctx);
      if (r.shown === 'rules') rulesCheck();
    },
    actions: {
      copy: function (ctx, el) {
        copyText(
          el.getAttribute('data-text'),
          el.getAttribute('data-what') || 'Text',
        );
      },

      'save-business': function (ctx) {
        if (ctx.role !== 'admin' || ro()) return;
        var name = val('b-name').trim();
        var abn = val('b-abn').replace(/\s/g, '');
        var ok = true;
        setErr('b-name', '');
        setErr('b-abn', '');
        if (!name) {
          setErr('b-name', 'Add the business name. It’s on every invoice.');
          ok = false;
        }
        if (!/^\d{11}$/.test(abn)) {
          setErr(
            'b-abn',
            'An ABN has 11 digits. This one has ' +
              abn.replace(/\D/g, '').length +
              '.',
          );
          ok = false;
        }
        if (!ok) {
          var bad = document.querySelector('[aria-invalid="true"]');
          if (bad) bad.focus();
          return;
        }
        D.company.name = name;
        D.company.abn = abn.replace(
          /^(\d{2})(\d{3})(\d{3})(\d{3})$/,
          '$1 $2 $3 $4',
        );
        D.company.address = val('b-addr').trim();
        D.company.timezone = val('b-tz');
        MS.render();
        MS.toast('Business details saved');
      },

      'oh-open': function (ctx, el) {
        var i = el.getAttribute('data-i');
        var row = el.closest('.oh-row');
        if (row) row.classList.toggle('closed', !el.checked);
        ['oh-from-', 'oh-to-'].forEach(function (p) {
          var inp = document.getElementById(p + i);
          if (inp) inp.disabled = !el.checked;
        });
      },
      'save-hours': function (ctx) {
        if (ro()) return;
        var ok = true;
        D.company.hours.forEach(function (h, i) {
          setErr('oh-from-' + i, '');
          if (!checked('oh-open-' + i)) return;
          if (val('oh-to-' + i) <= val('oh-from-' + i)) {
            setErr('oh-from-' + i, 'Closes before it opens. Check the times.');
            ok = false;
          }
        });
        if (!ok) {
          var bad = document.querySelector('[aria-invalid="true"]');
          if (bad) bad.focus();
          return;
        }
        D.company.hours.forEach(function (h, i) {
          h.closed = !checked('oh-open-' + i);
          if (!h.closed) {
            h.open = val('oh-from-' + i);
            h.close = val('oh-to-' + i);
          }
        });
        D.businessSettings.publicHolidays = checked('oh-ph');
        D.businessSettings.holidayTemplate = checked('oh-tpl');
        MS.render();
        MS.toast('Opening hours saved. New shifts are checked against them.');
      },

      'rules-check': function () {
        rulesCheck();
      },
      'save-rules': function (ctx) {
        if (ro()) return;
        var e = rulesCheck();
        if (Object.keys(e.field).length || e.clash.length) {
          var bad =
            document.querySelector('[aria-invalid="true"]') ||
            document.getElementById('r-day');
          if (bad) bad.focus();
          return;
        }
        var v = readRules();
        var before = {};
        RULES.forEach(function (r) {
          before[r.key] = D.rules[r.key];
          D.rules[r.key] = v[r.key];
        });
        var changed = RULES.filter(function (r) {
          return before[r.key] !== v[r.key];
        });
        MS.render();
        MS.toast(
          changed.length
            ? 'Rules saved. Rosters, swaps and pickups are checked against the new limits from now on.'
            : 'Rules saved. Rosters, swaps and pickups are checked against them.',
          changed.length
            ? function () {
                RULES.forEach(function (r) {
                  D.rules[r.key] = before[r.key];
                });
                MS.render();
              }
            : null,
        );
        if (MS.tour) MS.tour.mark('rules-saved');
      },

      'req-add': function (ctx, el) {
        var i = +el.getAttribute('data-i');
        var pos = D.positionSettings[i];
        MS.modal({
          title: 'Add a requirement',
          sub:
            'For ' +
            esc(pos.name) +
            '. Checked on every roster, swap and pickup, like the rules.',
          body:
            '<div class="field"><label for="rq-what">What’s needed</label><select class="select" id="rq-what"><option>an RSA card</option><option>a Food Safety Supervisor certificate</option><option>a first aid certificate</option><option>to be 18 or over</option></select></div>' +
            '<div class="field"><label for="rq-when">For</label><select class="select" id="rq-when"><option value="all">Every ' +
            esc(pos.name.toLowerCase()) +
            ' shift</option><option value="bar">Shifts with “bar” in the name</option><option value="day">At least one person on each day</option></select></div>',
          foot:
            '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="req-go" data-i="' +
            i +
            '">Add requirement</button>',
        });
      },
      'req-go': function (ctx, el) {
        var pos = D.positionSettings[+el.getAttribute('data-i')];
        var what = val('rq-what');
        var when = val('rq-when');
        var text =
          when === 'bar'
            ? 'Bar shifts need ' + what
            : when === 'day'
              ? 'Each day needs someone with ' + what + ' on shift'
              : 'Every shift needs ' + what;
        pos.reqs.push(text);
        MS.closeLayer();
        MS.render();
        MS.toast(
          'Added to ' +
            pos.name +
            ': ' +
            text.charAt(0).toLowerCase() +
            text.slice(1),
        );
      },
      'req-remove': function (ctx, el) {
        var pos = D.positionSettings[+el.getAttribute('data-i')];
        var j = +el.getAttribute('data-j');
        var removed = pos.reqs.splice(j, 1)[0];
        MS.render();
        MS.toast('Removed from ' + pos.name, function () {
          pos.reqs.splice(j, 0, removed);
          MS.render();
        });
      },
      'pos-add': function () {
        var name = val('pos-new').trim();
        if (!name) {
          setErr(
            'pos-new',
            'Give the position a name, like Dishwasher or Host.',
          );
          return;
        }
        var clash = D.positionSettings.some(function (p) {
          return p.name.toLowerCase() === name.toLowerCase();
        });
        if (clash) {
          setErr('pos-new', 'There’s already a position called ' + name + '.');
          return;
        }
        name = name.charAt(0).toUpperCase() + name.slice(1);
        D.positionSettings.push({ name: name, reqs: [] });
        MS.render();
        MS.toast(name + ' added. You can choose it when you invite someone.');
      },
      'pos-remove': function (ctx, el) {
        var i = +el.getAttribute('data-i');
        var removed = D.positionSettings.splice(i, 1)[0];
        MS.render();
        MS.toast(removed.name + ' removed', function () {
          D.positionSettings.splice(i, 0, removed);
          MS.render();
        });
      },

      'save-swaps': function () {
        if (ro()) return;
        var who = radioVal('sw-who');
        D.rules.autoApprove = who === 'auto';
        if (who !== 'auto') D.rules.swapApprover = who;
        D.rules.pickupWinner = radioVal('sw-pick');
        D.rules.autoApproveTeam = checked('sw-team-auto');
        D.rules.crossSwap = checked('sw-cross');
        MS.render();
        MS.toast(
          who === 'auto'
            ? 'Saved. Swaps that pass every check are approved straight away.'
            : who === 'manager'
              ? 'Saved. Every swap now comes to a manager.'
              : 'Saved. ' +
                MS.first('sam') +
                ' approves floor swaps; the rest come to a manager.',
        );
      },

      gate: function () {
        var on = GATE.filter(function (g) {
          return checked('gate-' + g.key);
        }).map(function (g) {
          return g.key;
        });
        var p = document.getElementById('gate-preview');
        if (p) p.innerHTML = gatePreview(on);
      },
      welcome: function () {
        var text = val('st-welcome');
        var prevBuddies = D.starterSettings.buddies;
        var buddies = {};
        D.company.positions.forEach(function (pos) {
          buddies[pos] = val('buddy-' + pos);
        });
        D.starterSettings.buddies = buddies;
        var out = document.getElementById('welcome-prev');
        var sample = Object.keys(D.onboarding)[0] || 'ellie';
        if (out) out.textContent = welcomeFor(text, sample);
        D.starterSettings.buddies = prevBuddies;
      },
      'save-starters': function () {
        if (ro()) return;
        var on = GATE.filter(function (g) {
          return checked('gate-' + g.key);
        }).map(function (g) {
          return g.key;
        });
        D.rules.newStarterGate = on;
        D.starterSettings.welcome = val('st-welcome');
        D.company.positions.forEach(function (pos) {
          D.starterSettings.buddies[pos] = val('buddy-' + pos);
        });
        MS.render();
        MS.toast(
          'Saved. ' +
            joinAnd(Object.keys(D.onboarding).map(MS.first)) +
            '’s checklists follow these now.',
        );
      },

      'save-training': function () {
        if (ro()) return;
        var check = radioVal('tr-check');
        D.rules.allowStaffVideos = checked('tr-upload');
        D.rules.reviewStaffVideos = check !== 'none';
        D.rules.trustedAfter = checked('tr-trust') ? 2 : 0;
        if (check !== 'none') D.trainingSettings.checker = check;
        D.trainingSettings.due = val('tr-due');
        D.trainingSettings.remind = checked('tr-remind');
        MS.render();
        MS.toast('Training settings saved');
      },

      'nt-when': function (ctx, el) {
        var off = el.value === 'off';
        var row = el.closest('tr');
        if (!row) return;
        row.classList.toggle('off', off);
        Array.prototype.forEach.call(
          row.querySelectorAll('input[type="checkbox"]'),
          function (c) {
            c.disabled = off;
          },
        );
      },
      'nt-quiet': function (ctx, el) {
        var box = document.getElementById('quiet-times');
        if (box) box.hidden = !el.checked;
      },
      'save-notify': function (ctx) {
        if (ro()) return;
        var P = prefsFor(ctx);
        eventsFor(ctx).forEach(function (e) {
          P.ch[e.key] = [0, 1, 2].map(function (i) {
            return checked('nt-' + e.key + '-' + i) ? 1 : 0;
          });
        });
        P.when = val('nt-when') || P.when;
        P.quiet = checked('nt-quiet');
        P.from = val('nt-from') || P.from;
        P.to = val('nt-to') || P.to;
        var ways = CHANNELS.filter(function (c, i) {
          return P.ch.changes[CH_INDEX[c]];
        }).map(function (c) {
          return c === 'App' ? 'in the app' : 'by email';
        });
        MS.render();
        MS.toast(
          ways.length
            ? 'Saved. Changes to your shifts reach you ' + joinAnd(ways) + '.'
            : 'Saved. You won’t hear about changes to your shifts, so check the roster yourself.',
        );
        if (MS.tour) MS.tour.mark('notify-saved');
      },

      'cal-reset': function (ctx) {
        var pid = ctx.me.id;
        var old = D.calTokens[pid];
        var chars = 'abcdefghijkmnpqrstuvwxyz23456789';
        var t = '';
        for (var i = 0; i < 8; i++)
          t += chars.charAt(Math.floor(Math.random() * chars.length));
        D.calTokens[pid] = t;
        MS.render();
        MS.toast(
          'New link made. The old one has stopped working, so subscribe again with this one.',
          function () {
            D.calTokens[pid] = old;
            MS.render();
          },
        );
      },

      export: function (ctx) {
        MS.toast(
          'Preparing your export. A download link goes to ' +
            ctx.me.email +
            ' in a few minutes.',
        );
      },
      'close-account': function (ctx) {
        MS.modal({
          title: 'Close ' + esc(D.company.name) + '?',
          sub: 'Your team loses access straight away. The data is kept for 30 days, then deleted for good.',
          body:
            '<p class="muted">If you only want to stop paying, <a href="' +
            MS.link('billing') +
            '">cancel the subscription</a> instead and keep everything read-only.</p>' +
            '<div class="field"><label for="close-name">Type the business name to confirm</label><input class="input" id="close-name" autocomplete="off" placeholder="' +
            esc(D.company.name) +
            '" data-input="close-type"></div>' +
            '<p class="small faint">We then email ' +
            esc(ctx.me.email) +
            ' a link to confirm. Nothing is closed until you click it.</p>',
          foot: '<button class="btn" type="button" data-act="close">Keep the account</button><button class="btn danger" type="button" data-act="close-go" id="close-go" disabled>Close the account</button>',
        });
      },
      'close-type': function (ctx, el) {
        var b = document.getElementById('close-go');
        if (b)
          b.disabled =
            el.value.trim().toLowerCase() !== D.company.name.toLowerCase();
      },
      'close-go': function (ctx) {
        MS.closeLayer();
        MS.toast(
          'Check your email. The account only closes once you confirm from ' +
            ctx.me.email +
            '.',
        );
      },
    },
    notes: function (ctx) {
      var r = route(ctx);
      var staff = ctx.staff;
      /* with a section open on a phone the list is hidden, so anchor to the layout instead */
      var navAt = r.chosen ? '.st-layout' : '[data-note="st-nav"]';
      var navNote = staff
        ? {
            at: navAt,
            title: 'Staff settings are only about how they hear about things',
            body: 'Employees and team leaders don’t run the business, so they get three sections: notifications, their calendar and their account. Nothing they see here can change a roster or a rule.',
          }
        : {
            at: navAt,
            title: 'Grouped by who it affects',
            body: 'Your business, how things work, and just you. Owners get one more group for data and closing the account. On a phone this list is a page of its own, and each section opens by itself.',
          };
      if (!r.chosen) {
        if (staff) {
          return [
            navNote,
            {
              at: '[data-note="st-link-notifications"]',
              title: 'Notifications first',
              body: 'It’s the one setting staff actually change: what reaches their phone, and when. So it comes first and opens first on a computer.',
            },
            {
              at: '[data-note="st-link-calendar"]',
              title: 'A calendar instead of screenshots',
              body: 'Staff used to photograph the printed roster. Subscribing puts their shifts in the calendar they already use, and swaps follow automatically.',
            },
          ];
        }
        return [
          navNote,
          {
            at: '[data-note="st-grp-work"]',
            title: 'The rules live in one place',
            body: 'Approvals, new starter requirements, training and permissions used to be scattered across the roster, swaps and HR screens. They’re all here, each explained in plain words.',
          },
          {
            at: '[data-note="st-grp-you"]',
            title: 'Your own settings sit apart',
            body: 'Notifications, calendar and your account affect only you, even for an owner. They’re the same three sections staff see.',
          },
        ];
      }
      var k = r.chosen;
      if (k === 'business') {
        if (ctx.role !== 'admin') {
          return [
            {
              at: '[data-note="biz-ro"]',
              title: 'Read-only, with who to ask',
              body: 'Managers can see the business details, but only the owner changes them because they appear on invoices. Rather than greyed-out fields with no reason, it says who to ask and how to reach them.',
            },
            {
              at: '[data-note="biz"]',
              title: 'Only what Minishift uses',
              body: 'Name, ABN, address and time zone. The time zone matters most: every shift time, reminder and the daylight saving change is worked out from it.',
            },
            navNote,
          ];
        }
        return [
          {
            at: '[data-note="biz"]',
            title: 'Only what Minishift uses',
            body: 'Name, ABN, address and time zone. The time zone matters most: every shift time, reminder and the daylight saving change is worked out from it.',
          },
          {
            at: '[data-note="biz-save"]',
            title: 'Each section saves on its own',
            body: 'The button says what it saves. There’s no global “Save settings” that quietly commits something you changed three sections ago.',
          },
          navNote,
        ];
      }
      if (k === 'hours') {
        return [
          {
            at: '[data-note="hours"]',
            title: 'Opening hours bound the roster',
            body: 'A shift outside these hours is flagged before publishing, and Fill open shifts won’t suggest one. A toggle per day makes a closed day obvious instead of blank times.',
          },
          {
            at: '[data-note="holiday"]',
            title: 'Holidays where they matter',
            body: 'Labour Day is called out here and on the roster. Public holiday pay depends on the award, and the page says Minishift doesn’t calculate pay rather than implying it does.',
          },
          navNote,
        ];
      }
      if (k === 'rules') {
        return [
          {
            at: '[data-note="rules"]',
            title: 'Each rule in one plain line',
            body: 'A bare “152” doesn’t say what’s counted. Each limit says what it adds up and when it applies, so an owner can check it against their award without a help article.',
          },
          {
            at: '[data-note="rules-impact"]',
            title: 'See what a change would do',
            body: 'As you type, the numbers are checked against this week and next week’s roster. Tightening the rest rule shows exactly whose shifts would break it, in red pen, before you save.',
          },
          {
            at: '[data-note="rules-save"]',
            title: 'Impossible combinations are caught',
            body: 'A shortest shift longer than the longest day, or a monthly limit smaller than one day, can’t be saved. The red-pen message names the numbers that clash instead of a generic error.',
          },
          navNote,
        ];
      }
      if (k === 'positions') {
        return [
          {
            at: '[data-note="positions"]',
            title: 'Requirements belong to positions',
            body: '“Bar shifts need an RSA card” is set once on Floor and checked on every roster, swap and pickup. Nobody has to remember who can work the bar on a Saturday.',
          },
          {
            at: '[data-note="pos-add"]',
            title: 'No colours to pick',
            body: 'Adding a position asks only for a name. Positions are never colour-coded, so colour stays free to mean breach, waiting and done.',
          },
          navNote,
        ];
      }
      if (k === 'swaps') {
        return [
          {
            at: '[data-note="swaps"]',
            title: 'Choose how much you approve',
            body: 'Some owners want to see every swap; some never want to. Automatic approval only applies when every check passes, so a swap that breaks a rule can never slip through.',
          },
          {
            at: '[data-note="pickups"]',
            title: 'Pickups are a separate decision',
            body: 'Who gets an open shift is about fairness, not safety. Each option says what it does in practice, like spreading hours across casuals.',
          },
          navNote,
        ];
      }
      if (k === 'starters') {
        return [
          {
            at: '[data-note="starters"]',
            title: 'One list decides “ready to roster”',
            body: 'These switches are what People uses to say yes or not yet for each starter. The line underneath shows the effect on Ellie and Omar before you save.',
          },
          {
            at: '[data-note="welcome"]',
            title: 'A welcome in your words',
            body: 'The first thing a new starter reads is from the owner, with their buddy’s name and where to go, not a system email. The preview shows it filled in.',
          },
          navNote,
        ];
      }
      if (k === 'training') {
        return [
          {
            at: '[data-note="tr-upload"]',
            title: 'Staff teach staff',
            body: 'The best training video is usually the barista who explains milk every week. Uploads are on by default, and the count shows how much of the library staff made.',
          },
          {
            at: '[data-note="tr-review"]',
            title: 'A check before everyone sees it',
            body: 'A manager, or a team leader for their own team, looks at a video before it goes to everyone. Publishing straight away is possible, and its description says plainly what that means.',
          },
          navNote,
        ];
      }
      if (k === 'permissions') {
        return [
          {
            at: '[data-note="perms"]',
            title: 'A fixed matrix, not custom roles',
            body: 'Small teams don’t want to design roles, and custom roles make “who can approve this?” hard to answer. Four levels with fixed permissions cover café life, and this table is the whole story.',
          },
          {
            at: '[data-note="perm-you"]',
            title: 'The highlighter marks your column',
            body: 'The one bright colour means “you are here”, so it shows which column applies to the person reading.',
          },
          navNote,
        ];
      }
      if (k === 'notifications') {
        return [
          staff
            ? navNote
            : {
                at: '[data-note="notify"]',
                title: 'Managers get their own rows',
                body: 'Requests to approve, new issues and staff videos to check sit above the rows everyone gets. A manager is also someone who works shifts.',
              },
          {
            at: '[data-note="notify"]',
            title: 'One row per event, one column per channel',
            body: 'Email and app as columns make it obvious what reaches the phone in your pocket. Text is on by default only for things that change when you work.',
          },
          {
            at: '[data-note="quiet"]',
            title: 'Quiet hours, with one exception',
            body: 'Overnight alerts wait until morning, except a change to a shift that starts before 9am. Being told at 7am that your 6am shift moved is too late.',
          },
        ];
      }
      if (k === 'calendar') {
        return [
          {
            at: '[data-note="calendar"]',
            title: 'Subscribe once, not export',
            body: 'A subscription keeps up with swaps and changes. A downloaded file goes out of date the moment a swap is approved. The link is plain selectable text with a copy button.',
          },
          {
            at: '[data-note="cal-steps"]',
            title: 'Honest about refresh times',
            body: 'Google can take hours to pick up a change. Saying so stops people trusting a stale calendar over the app.',
          },
          navNote,
        ];
      }
      if (k === 'account') {
        return [
          {
            at: '[data-note="account"]',
            title: 'Personal details live in My profile',
            body: 'Settings is about how things work. Your name, photo and password are about you, so they live in one place and this section points there.',
          },
          {
            at: '[data-note="acc-level"]',
            title: 'Say who can change it',
            body: 'Staff often don’t know their access level, or who sets it. It’s shown here with who to ask.',
          },
          navNote,
        ];
      }
      return [
        {
          at: '[data-note="export"]',
          title: 'Your data is yours',
          body: 'Everything exports as plain CSV files an owner can open in a spreadsheet, including every signature on every policy version. It still works while the account is read-only.',
        },
        {
          at: '[data-note="close"]',
          title: 'Closing is calm, and points to cancelling first',
          body: 'Most owners who look for “close account” only want to stop paying. That option comes first. Closing needs the business name typed and an email confirmation, and there’s a 30-day grace period.',
        },
        navNote,
      ];
    },
  });
})();
