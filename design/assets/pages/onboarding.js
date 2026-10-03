/* Onboarding differs by person. The owner sets up the business in five steps
   with a live preview of the week. A new starter works through a checklist
   that decides when they can be rostered. Managers and team leaders confirm a
   couple of details and read what their access level can do. Everyone ends up
   on Today with their own "Getting around" checklist. */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var F = MS.fmt;
  var Q = MS.q;
  var ui = MS.ui;
  var esc = MS.esc;

  MS.css(
    'onboarding',
    [
      '.app[data-page="welcome"] .table-wrap,.app[data-page="setup"] .table-wrap{position:relative}',
      '.page.ob{max-width:1240px;margin:0 auto;padding-top:16px}',
      '.ob-top{display:flex;align-items:center;gap:10px 18px;flex-wrap:wrap;padding-bottom:14px;border-bottom:1px solid var(--rule);margin-bottom:24px}',
      '.ob-top .ob-biz{font-weight:650}',
      '.ob-top .grow{flex:1}',
      '.f-err{font-size:var(--t-sm);color:var(--pen);font-weight:600}',
      '.ob .input[aria-invalid="true"],.ob .textarea[aria-invalid="true"]{border-color:var(--pen)}',
      '.ob-proto{border:1px dashed var(--rule-2);border-radius:var(--r-2);padding:8px 10px;font-size:var(--t-sm);color:var(--ink-3);margin-bottom:18px}',
      /* setup: numbered steps */
      '.su-steps{display:flex;gap:4px 18px;flex-wrap:wrap;margin-bottom:22px}',
      '.su-steps a{display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:var(--ink-3);font-weight:600;font-size:var(--t-sm);padding:4px 0}',
      '.su-steps .su-n{width:24px;height:24px;border-radius:50%;border:1.5px solid var(--rule-2);display:inline-grid;place-items:center;font-size:var(--t-xs);font-weight:750;font-variant-numeric:tabular-nums;flex:none}',
      '.su-steps a.su-done{color:var(--ink-2)}',
      '.su-steps a.su-done .su-n{background:var(--ink-2);border-color:var(--ink-2);color:var(--sheet)}',
      '.su-steps a.su-done .su-n svg{width:12px;height:12px;stroke-width:3}',
      '.su-steps a[aria-current="step"]{color:var(--ink)}',
      '.su-steps a[aria-current="step"] .su-n{background:var(--ink);border-color:var(--ink);color:var(--sheet)}',
      '.su-phone-step{display:none}',
      '.su-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,520px);grid-template-areas:"form prev" "nav prev";gap:22px 44px;align-items:start}',
      '.su-form{grid-area:form;display:flex;flex-direction:column;gap:18px;min-width:0}',
      '.su-form h1{font-size:var(--t-2xl)}',
      '.su-nav{grid-area:nav;display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding-top:6px;border-top:1px solid var(--rule)}',
      '.su-nav .grow{flex:1}',
      '.su-prev{grid-area:prev;position:sticky;top:0;min-width:0}',
      '.su-day{display:grid;grid-template-columns:96px minmax(0,1fr) minmax(0,1fr) 92px;gap:8px 10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--rule)}',
      '.su-day:last-child{border-bottom:0}',
      '.su-day .sd-name{display:flex;align-items:center;gap:10px;font-weight:650}',
      '.su-day .input{height:38px;padding:0 8px}',
      '.su-day .sd-closed{grid-column:2 / -1;color:var(--ink-3);font-size:var(--t-sm)}',
      '.su-pos{display:flex;flex-wrap:wrap;gap:8px}',
      '.su-pos button{border:1px solid var(--rule-2);background:var(--sheet);border-radius:999px;padding:6px 14px;font-weight:600;font-size:var(--t-sm);color:var(--ink-2);display:inline-flex;gap:6px;align-items:center;min-height:36px}',
      '.su-pos button[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:var(--sheet)}',
      '.su-pos-list > li{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap}',
      '.su-team-row{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) 40px;gap:8px;align-items:start}',
      '.su-team-row .input,.su-team-row .select{height:38px}',
      '.su-team-head{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) 40px;gap:8px;font-size:var(--t-sm);font-weight:600;color:var(--ink-2)}',
      /* setup: the live week */
      '.sp-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap;padding:12px 14px;border-bottom:1px solid var(--rule)}',
      '.sp-head strong{font-size:var(--t-md)}',
      '.sp-grid{display:grid;grid-template-columns:86px repeat(7,minmax(0,1fr))}',
      '.sp-grid > div{border-bottom:1px solid var(--rule);border-right:1px solid var(--rule);min-width:0}',
      '.sp-grid > div:nth-child(8n){border-right:0}',
      '.sp-day{padding:6px 4px;font-size:var(--t-xs);color:var(--ink-2);font-weight:600;background:var(--sheet-2);line-height:1.25}',
      '.sp-day b{display:block;font-size:var(--t-sm);color:var(--ink)}',
      '.sp-day span{display:block;font-weight:500;color:var(--ink-3);white-space:nowrap}',
      /* on a phone the opening times use Archivo's narrowest width so they fit the day columns */
      '@container app (max-width:760px){.sp-day span{font-stretch:62%;font-size:11px;letter-spacing:-0.01em}}',
      '.sp-corner{background:var(--sheet-2)}',
      '.sp-pos{padding:6px 8px;font-size:var(--t-sm);font-weight:600;display:flex;flex-direction:column;justify-content:center;gap:2px}',
      '.sp-pos .tag{font-weight:600}',
      '.sp-cell{position:relative;height:78px;background-image:linear-gradient(var(--rule) 1px,transparent 1px);background-size:100% calc(100% / 3)}',
      '.sp-cell .sp-closed{position:absolute;inset:0;display:grid;place-items:center;font-size:var(--t-xs);color:var(--ink-3);background:var(--sheet-2)}',
      '.sp-block{position:absolute;left:4px;right:4px;border-radius:var(--r-1);border:1px dashed var(--ink-3);background-color:var(--sheet);background-image:repeating-linear-gradient(135deg,var(--hatch) 0 1.5px,transparent 1.5px 7px)}',
      '.sp-block.sp-pencil{background-image:none;background-color:var(--sheet-2)}',
      '.sp-block.sp-band{border:0;background-image:none;background-color:var(--sheet-3)}',
      '.sp-foot{padding:10px 14px;font-size:var(--t-sm);color:var(--ink-2);display:flex;flex-direction:column;gap:4px}',
      /* welcome */
      '.page.wl{max-width:640px;margin:0 auto;padding-top:16px}',
      '.wl h1{font-size:var(--t-2xl)}',
      '.wl-start{display:flex;gap:14px;align-items:center;margin:14px 0 20px}',
      '.wl-start .ws-date{display:flex;flex-direction:column;align-items:center;line-height:1;border:1.5px solid var(--ink);border-radius:var(--r-2);padding:6px 10px;min-width:58px}',
      '.wl-start .ws-date b{font-size:28px;font-stretch:72%;font-weight:800}',
      '.wl-start .ws-date span{font-size:var(--t-xs);font-weight:700}',
      '.wl-msg{display:grid;grid-template-columns:44px minmax(0,1fr);gap:12px;padding:16px;background:var(--sheet);border:1px solid var(--rule);border-radius:var(--r-3);margin-bottom:22px}',
      '.wl-msg p{font-size:var(--t-md)}',
      '.wl-status{padding:16px 18px;border:1.5px solid var(--ink);border-radius:var(--r-3);background:var(--sheet);display:flex;flex-direction:column;gap:6px;margin-bottom:26px}',
      '.wl-status .wst{font-size:var(--t-lg);font-weight:700;font-stretch:84%}',
      '.wl-status.wl-ready{border-color:var(--go);background:var(--go-soft)}',
      '.wl-status.wl-ready .wst{color:var(--go)}',
      '.wl-group + .wl-group{margin-top:22px}',
      '.wl-group h2{font-size:var(--t-md);margin-bottom:4px;display:flex;justify-content:space-between;gap:10px}',
      '.wl-group h2 span{font-size:var(--t-sm);color:var(--ink-3);font-weight:600}',
      '.wl-item{border-bottom:1px solid var(--rule)}',
      '.wl-item:last-child{border-bottom:0}',
      '.wl-row{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:10px;align-items:center;padding:12px 0}',
      '.wl-box{width:22px;height:22px;border-radius:50%;border:1.5px solid var(--rule-2);display:grid;place-items:center}',
      '.wl-item.wl-done .wl-box{background:var(--go);border-color:var(--go);color:var(--sheet)}',
      '.wl-item.wl-done .wl-box svg{width:13px;height:13px;stroke-width:3}',
      '.wl-item.wl-gate .wl-box{border-color:var(--wait);border-width:2px}',
      '.wl-item.wl-done .wl-t{color:var(--ink-2)}',
      '.wl-t{font-weight:600}',
      '.wl-sub{font-size:var(--t-sm);color:var(--ink-2)}',
      '.wl-step{padding:4px 0 16px 34px;display:flex;flex-direction:column;gap:12px}',
      '.wl-read{max-height:300px;overflow:auto;border:1px solid var(--rule);border-radius:var(--r-2);background:var(--sheet);padding:16px 18px;font-family:var(--f-doc);font-size:16px;line-height:1.55}',
      '.wl-read h1{font-family:var(--f-doc);font-size:22px;font-stretch:normal;margin:0 0 8px}',
      '.wl-read h2{font-family:var(--f-doc);font-size:18px;font-stretch:normal;margin:16px 0 6px}',
      '.wl-read h3{font-family:var(--f-doc);font-size:16px;font-stretch:normal;margin:12px 0 4px}',
      '.wl-read p,.wl-read ul,.wl-read ol{margin:0 0 10px}',
      '.wl-read ul{list-style:disc;padding-left:1.3em}',
      '.wl-read ol{list-style:decimal;padding-left:1.3em}',
      '.wl-read .important{border:1.5px solid var(--ink);border-radius:var(--r-2);padding:10px 12px;margin:0 0 12px;font-family:var(--f-ui);font-size:14.5px}',
      '.wl-read .wl-pg{height:150px;border:1px solid var(--rule-2);border-radius:2px;margin:10px 0;padding:14px;display:flex;flex-direction:column;gap:7px;position:relative;background:var(--sheet)}',
      '.wl-read .wl-pg i{display:block;height:4px;background:var(--rule);border-radius:2px}',
      '.wl-read .wl-pg i.wl-h{height:7px;width:50%;background:var(--ink-3)}',
      '.wl-read .wl-pg span{position:absolute;right:8px;bottom:6px;font-size:11px;color:var(--ink-3);font-family:var(--f-ui)}',
      '.wl-sign{display:flex;flex-direction:column;gap:10px;padding:14px;border:1.5px solid var(--ink);border-radius:var(--r-3);background:var(--sheet)}',
      '.wl-sign.wl-locked{border-style:dashed;border-color:var(--rule-2)}',
      '.wl-sign .wl-sig{font-family:var(--f-doc);font-style:italic;font-size:20px;height:46px}',
      '.wl-vid{position:relative;aspect-ratio:16/9;max-height:220px;border-radius:var(--r-2);background:var(--ink);color:var(--sheet);display:flex;flex-direction:column;justify-content:flex-end;padding:12px 14px;overflow:hidden}',
      '.wl-vid .wv-t{font-weight:700;font-stretch:85%;font-size:var(--t-md)}',
      '.wl-vid .wv-bar{height:4px;background:var(--ink-3);border-radius:2px;margin-top:8px;overflow:hidden}',
      '.wl-vid .wv-bar span{display:block;height:100%;background:var(--sheet)}',
      '.wl-vid .wv-play{position:absolute;top:50%;left:50%;transform:translate(-50%,-60%);width:56px;height:56px;border-radius:50%;border:0;background:var(--sheet);color:var(--ink);display:grid;place-items:center}',
      '.wl-vid .wv-play svg{width:22px;height:22px;margin-left:3px}',
      '.wl-drop{border:1.5px dashed var(--rule-2);border-radius:var(--r-3);padding:16px;display:flex;flex-direction:column;gap:8px;align-items:flex-start;background:var(--sheet)}',
      '.wl-end{margin-top:30px;padding-top:18px;border-top:1px solid var(--rule);display:flex;gap:10px 16px;align-items:center;flex-wrap:wrap}',
      '.wl-can li,.wl-cant li{display:grid;grid-template-columns:18px minmax(0,1fr);gap:8px;padding:5px 0}',
      '.wl-can li svg,.wl-cant li svg{margin-top:2px}',
      '.wl-cant li{color:var(--ink-2)}',
      '.wl-noti td:not(:first-child),.wl-noti th:not(:first-child){text-align:center;width:72px}',
      '.wl-noti input{width:18px;height:18px;accent-color:var(--ink);margin:0}',
      '.wl-noti td:not(:first-child){padding:0}',
      '.wl-noti .wl-tap{display:grid;place-items:center;min-height:44px;cursor:pointer}',
      '@container app (max-width:760px){.su-steps{display:none}.su-phone-step{display:flex;flex-direction:column;gap:6px;margin-bottom:16px}.su-wrap{grid-template-columns:minmax(0,1fr);grid-template-areas:"form" "prev" "nav";gap:22px}.su-prev{position:static}.su-day{grid-template-columns:minmax(0,1fr) minmax(0,1fr);}.su-day .sd-name{grid-column:1 / -1}.su-day .sd-closed{grid-column:1 / -1}.su-day .sd-dinner{grid-column:1 / -1}.su-team-row,.su-team-head{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 40px}.su-team-row .st-pos,.su-team-head .st-pos{display:none}.sp-grid{grid-template-columns:62px repeat(7,minmax(0,1fr))}.sp-pos{padding:4px;font-size:var(--t-xs)}.sp-day span{font-size:10px}.sp-cell{height:64px}.wl-step{padding-left:0}.ob-top .ob-hide{display:none}}',
    ].join('\n'),
  );

  var NOW = D.now.date + 'T' + D.now.time;
  var DAYS_LONG = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];
  var STEPS = [
    ['business', 'Your business'],
    ['hours', 'Opening hours'],
    ['positions', 'Positions'],
    ['team', 'Your team'],
    ['roster', 'First roster'],
  ];
  var PRESETS = [
    'Barista',
    'Kitchen',
    'Floor',
    'Bar',
    'Kitchen hand',
    'Front of house',
  ];
  var ZONES = [
    'Australia/Sydney',
    'Australia/Melbourne',
    'Australia/Brisbane',
    'Australia/Adelaide',
    'Australia/Darwin',
    'Australia/Perth',
    'Australia/Hobart',
  ];

  function mins(t) {
    var p = String(t || '0:0').split(':');
    return +p[0] * 60 + +p[1];
  }
  function hoursText(from, to) {
    return (
      F.time(from).replace(':00', '') + '–' + F.time(to).replace(':00', '')
    );
  }
  function abnValid(digits) {
    var w = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
    var sum = 0;
    for (var i = 0; i < 11; i++)
      sum += (+digits.charAt(i) - (i === 0 ? 1 : 0)) * w[i];
    return sum % 89 === 0;
  }
  function mobileOk(v) {
    return /^(\+?61|0)4\d{8}$/.test(String(v).replace(/[\s()-]/g, ''));
  }
  function refocus(id) {
    if (!id) return;
    var el = document.getElementById(id);
    if (el) el.focus({ preventScroll: true });
  }
  function rerender(focusId) {
    MS.render();
    refocus(focusId);
  }
  function errText(msg, id) {
    return msg
      ? '<span class="f-err" id="' + id + '-err">' + msg + '</span>'
      : '';
  }
  function invalid(msg, id) {
    return msg ? ' aria-invalid="true" aria-describedby="' + id + '-err"' : '';
  }

  /* ================================================================ owner setup */
  function initSetup(S) {
    if (S.ready) return;
    S.ready = true;
    var from = S.fromSignup;
    S.biz = {
      name: from ? from.biz : D.company.name,
      address: from ? '' : D.company.address,
      abn: '',
      tz: 'Australia/Sydney',
    };
    S.dinnerOn = true;
    S.dinner = { from: '17:00', to: '22:30' };
    S.hours = D.company.hours.map(function (h) {
      return {
        day: h.day,
        open: true,
        from: h.open,
        to: h.day === 'Fri' || h.day === 'Sat' ? '15:30' : h.close,
        dinner: !!h.note,
      };
    });
    S.positions = PRESETS.map(function (p) {
      return {
        name: p,
        on: D.company.positions.indexOf(p) !== -1,
        rsa: p === 'Bar',
      };
    });
    S.team = from
      ? [
          { name: '', mobile: '', position: 'Barista' },
          { name: '', mobile: '', position: 'Barista' },
        ]
      : [
          { name: 'Sara Haddad', mobile: '0402 551 093', position: 'Barista' },
          { name: 'Leo Tanaka', mobile: '0421 663 905', position: 'Kitchen' },
          { name: 'Priya Raman', mobile: '0414 270 659', position: 'Floor' },
          { name: '', mobile: '', position: 'Floor' },
        ];
    S.teamMode = 'rows';
    S.paste = '';
    S.roster = 'template';
    S.rosterPaste = '';
    S.err = {};
  }

  function stepIndex(ctx) {
    var n = parseInt(ctx.p1, 10);
    return n >= 1 && n <= 5 ? n : 1;
  }

  function onPositions(S) {
    return S.positions.filter(function (p) {
      return p.on;
    });
  }
  function teamPeople(S) {
    if (S.teamMode === 'skip') return [];
    if (S.teamMode === 'paste') return parsePaste(S.paste).people;
    return S.team.filter(function (r) {
      return r.name.trim();
    });
  }
  function parsePaste(text) {
    var people = [];
    var problems = [];
    String(text || '')
      .split(/\r?\n/)
      .forEach(function (line, i) {
        var t = line.trim();
        if (!t) return;
        var parts = t.split(/\t|,/).map(function (s) {
          return s.trim();
        });
        var name = parts[0];
        var mobile = parts[1] || '';
        if (!name || !mobileOk(mobile))
          problems.push(
            'Line ' + (i + 1) + ' needs a name and an Australian mobile',
          );
        else
          people.push({ name: name, mobile: mobile, position: parts[2] || '' });
      });
    return { people: people, problems: problems };
  }

  /* the live week: positions down the side, days across, blocks sized to opening hours */
  var AX_FROM = 300;
  var AX_SPAN = 1080;
  function blockStyle(from, to) {
    var top = ((mins(from) - AX_FROM) / AX_SPAN) * 100;
    var h = ((mins(to) - mins(from)) / AX_SPAN) * 100;
    top = Math.max(0, Math.min(100, top));
    h = Math.max(2, Math.min(100 - top, h));
    return 'top:' + top.toFixed(1) + '%;height:' + h.toFixed(1) + '%';
  }
  function previewInner(S, step) {
    var pos = onPositions(S);
    var kind = step === 5 ? S.roster : 'template';
    var cls =
      kind === 'blank' ? 'sp-band' : kind === 'paste' ? 'sp-pencil' : '';
    var head =
      '<div class="sp-corner"></div>' +
      S.hours
        .map(function (h) {
          var txt = h.open
            ? '<span>' +
              F.time(h.from) +
              '</span><span>' +
              F.time(h.to) +
              '</span>' +
              (S.dinnerOn && h.dinner ? '<span>Dinner</span>' : '')
            : '<span>Closed</span>';
          return '<div class="sp-day"><b>' + h.day + '</b>' + txt + '</div>';
        })
        .join('');
    var rows = pos.length
      ? pos
          .map(function (p) {
            return (
              '<div class="sp-pos"><span>' +
              esc(p.name) +
              '</span>' +
              (p.rsa ? '<span class="tag">Needs RSA</span>' : '') +
              '</div>' +
              S.hours
                .map(function (h) {
                  if (!h.open)
                    return '<div class="sp-cell"><span class="sp-closed">Closed</span></div>';
                  var blocks =
                    '<span class="sp-block ' +
                    cls +
                    '" style="' +
                    blockStyle(h.from, h.to) +
                    '"></span>';
                  if (S.dinnerOn && h.dinner)
                    blocks +=
                      '<span class="sp-block ' +
                      cls +
                      '" style="' +
                      blockStyle(S.dinner.from, S.dinner.to) +
                      '"></span>';
                  return '<div class="sp-cell">' + blocks + '</div>';
                })
                .join('')
            );
          })
          .join('')
      : '<div style="grid-column:1 / -1;border-right:0">' +
        ui.empty(
          'No positions yet',
          'Pick at least one position to see the week.',
        ) +
        '</div>';
    var open = S.hours.filter(function (h) {
      return h.open;
    });
    var weekHours = open.reduce(function (a, h) {
      var m = Math.max(0, mins(h.to) - mins(h.from));
      if (S.dinnerOn && h.dinner)
        m += Math.max(0, mins(S.dinner.to) - mins(S.dinner.from));
      return a + m / 60;
    }, 0);
    var services = open.reduce(function (a, h) {
      return a + 1 + (S.dinnerOn && h.dinner ? 1 : 0);
    }, 0);
    var people = teamPeople(S);
    var foot =
      '<span><strong>' +
      open.length +
      ' days open, ' +
      F.h(weekHours) +
      ' a week.</strong> ' +
      (pos.length
        ? pos.length +
          ' position' +
          (pos.length === 1 ? '' : 's') +
          ', so at least ' +
          services * pos.length +
          ' shifts to fill each week.'
        : '') +
      '</span>' +
      '<span>' +
      (people.length
        ? people.length +
          ' ' +
          (people.length === 1 ? 'person gets' : 'people get') +
          ' an invite link by email when you finish.'
        : 'No one invited yet. Open shifts wait until people join.') +
      '</span>' +
      (step === 5
        ? '<span class="faint">' +
          (kind === 'template'
            ? 'Hatched blocks are open shifts from the Standard café week template.'
            : kind === 'blank'
              ? 'Blank: only your opening hours are shaded.'
              : 'Pasted shifts arrive in pencil, ready to check.') +
          '</span>'
        : '<span class="faint">Hatched blocks are open shifts sized to your hours.</span>');
    return (
      '<div class="sp-head"><div><strong style="display:block">Your week</strong><span class="small muted">' +
      esc(S.biz.name || 'Your business') +
      ', ' +
      esc(S.biz.tz) +
      '</span></div><span class="xsmall faint">Each box runs from 5am at the top to 11pm</span></div>' +
      '<div class="sp-grid" role="img" aria-label="Preview of your week: ' +
      open.length +
      ' days open, ' +
      pos.length +
      ' positions">' +
      head +
      rows +
      '</div>' +
      '<div class="sp-foot">' +
      foot +
      '</div>'
    );
  }
  function drawPreview(S, step) {
    var box = document.getElementById('sp-preview');
    if (box) box.innerHTML = previewInner(S, step);
  }

  function stepBusiness(S) {
    var e = S.err;
    var b = S.biz;
    return (
      '<h1>Your business</h1><p class="muted">This is what your team sees when they join.</p>' +
      '<div class="field"><label for="su-name">Business name</label><input class="input" id="su-name" value="' +
      esc(b.name) +
      '" autocomplete="organization" data-input="biz" data-k="name"' +
      invalid(e.name, 'su-name') +
      '>' +
      errText(e.name, 'su-name') +
      '</div>' +
      '<div class="field"><label for="su-addr">Address</label><input class="input" id="su-addr" value="' +
      esc(b.address) +
      '" autocomplete="street-address" placeholder="212 Crown Street, Surry Hills NSW 2010" data-input="biz" data-k="address" aria-describedby="su-addr-hint"><span class="f-hint" id="su-addr-hint">The state decides which public holidays show on the roster, like Labour Day on Mon 5 Oct in NSW.</span></div>' +
      '<div class="field"><label for="su-abn">ABN (optional)</label><input class="input" id="su-abn" value="' +
      esc(b.abn) +
      '" inputmode="numeric" placeholder="51 824 753 556" data-input="biz" data-k="abn"' +
      (e.abn ? invalid(e.abn, 'su-abn') : ' aria-describedby="su-abn-hint"') +
      '>' +
      (e.abn
        ? errText(e.abn, 'su-abn')
        : '<span class="f-hint" id="su-abn-hint">Only used on your invoices. You can add it later.</span>') +
      '</div>' +
      '<div class="field" data-note="tz"><label for="su-tz">Timezone</label><select class="select" id="su-tz" data-change="tz">' +
      ZONES.map(function (z) {
        return (
          '<option' + (z === b.tz ? ' selected' : '') + '>' + z + '</option>'
        );
      }).join('') +
      '</select><span class="f-hint">Detected from your browser. It sets when shifts start and when daylight saving moves them; in NSW that’s Sun 4 Oct.</span></div>'
    );
  }

  function stepHours(S) {
    var rows = S.hours
      .map(function (h, i) {
        var id = 'su-h' + i;
        var name =
          '<span class="sd-name"><span class="toggle"><input type="checkbox" role="switch" id="' +
          id +
          '-open" data-change="day-open" data-i="' +
          i +
          '"' +
          (h.open ? ' checked' : '') +
          ' aria-label="Open on ' +
          DAYS_LONG[i] +
          '"></span>' +
          h.day +
          '</span>';
        if (!h.open)
          return (
            '<div class="su-day">' +
            name +
            '<span class="sd-closed">Closed</span></div>'
          );
        return (
          '<div class="su-day">' +
          name +
          '<label class="sr" for="' +
          id +
          '-from">' +
          h.day +
          ' opens</label><input class="input" type="time" id="' +
          id +
          '-from" value="' +
          h.from +
          '" data-input="hour" data-i="' +
          i +
          '" data-k="from">' +
          '<label class="sr" for="' +
          id +
          '-to">' +
          h.day +
          ' closes</label><input class="input" type="time" id="' +
          id +
          '-to" value="' +
          h.to +
          '" data-input="hour" data-i="' +
          i +
          '" data-k="to"' +
          invalid(S.err['h' + i], id + '-to') +
          '>' +
          (S.dinnerOn
            ? '<label class="check sd-dinner"><input type="checkbox" id="' +
              id +
              '-dinner" data-change="day-dinner" data-i="' +
              i +
              '"' +
              (h.dinner ? ' checked' : '') +
              '> <span>Dinner</span></label>'
            : '<span class="sd-dinner"></span>') +
          (S.err['h' + i]
            ? '<span style="grid-column:1 / -1">' +
              errText(S.err['h' + i], id + '-to') +
              '</span>'
            : '') +
          '</div>'
        );
      })
      .join('');
    return (
      '<h1>Opening hours</h1><p class="muted">When you’re open to customers. Shifts can start before you open and finish after you close.</p>' +
      (S.err.hours ? ui.callout('pen', 'alert', S.err.hours, '') : '') +
      '<div class="row between" data-note="copy"><span class="small muted">Times are ' +
      esc(S.biz.tz) +
      '.</span><button class="btn sm" type="button" data-act="copy-mon" id="su-copy">' +
      MS.icon('copy', 'sm') +
      'Copy Monday to weekdays</button></div>' +
      '<div class="sheet" style="padding:4px 14px">' +
      rows +
      '</div>' +
      '<div class="sheet pad stack"><label class="row" style="gap:12px;justify-content:space-between" for="su-dinner"><span><span class="strong" style="display:block">Dinner service</span><span class="small muted">A second service in the evening. Tick the days above.</span></span><span class="toggle"><input type="checkbox" role="switch" id="su-dinner" data-change="dinner-on"' +
      (S.dinnerOn ? ' checked' : '') +
      '></span></label>' +
      (S.dinnerOn
        ? '<div class="row" style="gap:12px"><div class="field grow"><label for="su-dfrom">Dinner from</label><input class="input" type="time" id="su-dfrom" value="' +
          S.dinner.from +
          '" data-input="dinner-time" data-k="from"></div><div class="field grow"><label for="su-dto">Until</label><input class="input" type="time" id="su-dto" value="' +
          S.dinner.to +
          '" data-input="dinner-time" data-k="to"></div></div>'
        : '') +
      '</div>'
    );
  }

  function stepPositions(S) {
    var on = onPositions(S);
    return (
      '<h1>Positions</h1><p class="muted">Where people work. Each shift belongs to one position, and only people in that position are suggested for it.</p>' +
      (S.err.positions ? ui.callout('pen', 'alert', S.err.positions, '') : '') +
      '<div class="stack" data-note="positions"><span class="strong small">Common in cafés and restaurants</span><div class="su-pos" role="group" aria-label="Positions">' +
      S.positions
        .map(function (p, i) {
          return (
            '<button type="button" id="su-p' +
            i +
            '" data-act="pos-toggle" data-i="' +
            i +
            '" aria-pressed="' +
            p.on +
            '">' +
            (p.on ? MS.icon('check', 'sm') : MS.icon('plus', 'sm')) +
            esc(p.name) +
            '</button>'
          );
        })
        .join('') +
      '</div></div>' +
      (on.length
        ? '<ul class="list sheet in-sheet su-pos-list">' +
          S.positions
            .map(function (p, i) {
              if (!p.on) return '';
              return (
                '<li><span class="strong">' +
                esc(p.name) +
                '</span><label class="check"><input type="checkbox" id="su-rsa' +
                i +
                '" data-change="pos-rsa" data-i="' +
                i +
                '"' +
                (p.rsa ? ' checked' : '') +
                '> <span>Needs an RSA card<span class="c-sub">Only people with a current RSA can be rostered here</span></span></label></li>'
              );
            })
            .join('') +
          '</ul>'
        : '') +
      '<form class="row" data-submit="pos-add" novalidate style="align-items:flex-end"><div class="field grow" style="max-width:320px"><label for="su-newpos">Add another position</label><input class="input" id="su-newpos" placeholder="e.g. Pastry, Dishwasher"' +
      invalid(S.err.newpos, 'su-newpos') +
      '>' +
      errText(S.err.newpos, 'su-newpos') +
      '</div><button class="btn" type="submit">Add</button></form>'
    );
  }

  function stepTeam(S) {
    var mode = S.teamMode;
    var seg =
      '<span class="seg" role="group" aria-label="How to add people"><button type="button" data-act="team-mode" data-v="rows" id="su-tm-rows" aria-pressed="' +
      (mode === 'rows') +
      '">Add people</button><button type="button" data-act="team-mode" data-v="paste" id="su-tm-paste" aria-pressed="' +
      (mode === 'paste') +
      '">Paste a list</button><button type="button" data-act="team-mode" data-v="skip" id="su-tm-skip" aria-pressed="' +
      (mode === 'skip') +
      '">Skip for now</button></span>';
    var body;
    var on = onPositions(S);
    if (mode === 'skip') {
      body =
        '<div class="sheet pad stack"><strong>You can invite people later</strong><span class="muted">From People, one at a time or as a list. Until then the roster is all open shifts, which is a fine place to start.</span></div>';
    } else if (mode === 'paste') {
      var parsed = parsePaste(S.paste);
      body =
        '<div class="field"><label for="su-paste">One person per line: name, mobile, and position if you like</label><textarea class="textarea" id="su-paste" data-input="paste" style="min-height:150px" placeholder="Sara Haddad, 0402 551 093, Barista&#10;Leo Tanaka, 0421 663 905, Kitchen">' +
        esc(S.paste) +
        '</textarea>' +
        '<span class="f-hint" id="su-paste-count">' +
        pasteSummary(parsed) +
        '</span></div>';
    } else {
      body =
        '<div class="stack"><div class="su-team-head" aria-hidden="true"><span>Name</span><span>Mobile</span><span class="st-pos">Position</span><span></span></div>' +
        S.team
          .map(function (r, i) {
            var e = S.err['t' + i];
            return (
              '<div class="su-team-row"><div><label class="sr" for="su-tn' +
              i +
              '">Name, person ' +
              (i + 1) +
              '</label><input class="input" id="su-tn' +
              i +
              '" value="' +
              esc(r.name) +
              '" placeholder="Full name" autocomplete="off" data-input="team" data-i="' +
              i +
              '" data-k="name"></div>' +
              '<div><label class="sr" for="su-tm' +
              i +
              '">Mobile, person ' +
              (i + 1) +
              '</label><input class="input" id="su-tm' +
              i +
              '" type="tel" inputmode="tel" value="' +
              esc(r.mobile) +
              '" placeholder="04xx xxx xxx" autocomplete="off" data-input="team" data-i="' +
              i +
              '" data-k="mobile"' +
              invalid(e, 'su-tm' + i) +
              '>' +
              errText(e, 'su-tm' + i) +
              '</div>' +
              '<div class="st-pos"><label class="sr" for="su-tp' +
              i +
              '">Position, person ' +
              (i + 1) +
              '</label><select class="select" id="su-tp' +
              i +
              '" data-change="team-pos" data-i="' +
              i +
              '">' +
              on
                .map(function (p) {
                  return (
                    '<option' +
                    (p.name === r.position ? ' selected' : '') +
                    '>' +
                    esc(p.name) +
                    '</option>'
                  );
                })
                .join('') +
              '</select></div>' +
              '<button class="icon-btn" type="button" data-act="team-remove" data-i="' +
              i +
              '" aria-label="Remove person ' +
              (i + 1) +
              '">' +
              MS.icon('x') +
              '</button></div>'
            );
          })
          .join('') +
        '<div><button class="btn sm" type="button" data-act="team-add" id="su-team-add">' +
        MS.icon('plus', 'sm') +
        'Add another person</button></div></div>';
    }
    return (
      '<h1>Your team</h1><p class="muted">Each person gets an email with a link to join. No email? Copy their link and send it however you usually message them. Codes last 24 hours, and you can send a new one any time.</p>' +
      '<div data-note="team">' +
      seg +
      '</div>' +
      body
    );
  }
  function pasteSummary(parsed) {
    if (!parsed.people.length && !parsed.problems.length)
      return 'Copy the names and mobiles from your old roster or a spreadsheet.';
    return (
      parsed.people.length +
      ' ' +
      (parsed.people.length === 1 ? 'person' : 'people') +
      ' found.' +
      (parsed.problems.length
        ? ' ' +
          parsed.problems[0] +
          (parsed.problems.length > 1
            ? ', and ' + (parsed.problems.length - 1) + ' more.'
            : '.')
        : '')
    );
  }

  function stepRoster(S) {
    var opts = [
      [
        'template',
        'Start from the Standard café week',
        'Open shifts for every position across your opening hours. You fill them, or let Fill open shifts suggest people.',
      ],
      [
        'blank',
        'Start blank',
        'An empty week with your opening hours shaded. Add shifts one at a time.',
      ],
      [
        'paste',
        'Paste from a spreadsheet',
        'Copy last week’s roster from Excel or Google Sheets. Shifts arrive in pencil so you can check them before publishing.',
      ],
    ];
    return (
      '<h1>First roster</h1><p class="muted">Your first roster is for the week starting Mon 5 Oct. That Monday is Labour Day in NSW, so check its hours once you’re in.</p>' +
      '<div class="stack" data-note="start" role="radiogroup" aria-label="How to start">' +
      opts
        .map(function (o) {
          return (
            '<label class="option"><input type="radio" name="su-start" id="su-start-' +
            o[0] +
            '" value="' +
            o[0] +
            '" data-change="roster-start"' +
            (S.roster === o[0] ? ' checked' : '') +
            '><span><span class="o-title" style="display:block">' +
            o[1] +
            '</span><span class="o-sub">' +
            o[2] +
            '</span></span></label>'
          );
        })
        .join('') +
      '</div>' +
      (S.roster === 'paste'
        ? '<div class="field"><label for="su-rpaste">Paste the rows here</label><textarea class="textarea" id="su-rpaste" data-input="roster-paste" placeholder="Sara Haddad&#9;Mon&#9;6:00&#9;14:00" style="min-height:120px">' +
          esc(S.rosterPaste) +
          '</textarea><span class="f-hint" id="su-rpaste-count">' +
          rosterPasteSummary(S.rosterPaste) +
          '</span></div>'
        : '') +
      (MS.readOnly()
        ? ui.callout(
            'pen',
            'lock',
            'Setup can’t be finished while the subscription is cancelled',
            'Your answers are kept. Restart the subscription in Billing to finish.',
          )
        : '')
    );
  }
  function rosterPasteSummary(text) {
    var n = String(text || '')
      .split(/\r?\n/)
      .filter(function (l) {
        return l.trim();
      }).length;
    return n
      ? n +
          ' shift' +
          (n === 1 ? '' : 's') +
          ' found. You’ll check them on the roster before anything is published.'
      : 'Columns: name, day, start, end. Anything we can’t read is left for you to fix.';
  }

  function validateStep(S, step) {
    S.err = {};
    if (step === 1) {
      if (!S.biz.name.trim())
        S.err.name = 'Enter the business name your team will see.';
      var d = S.biz.abn.replace(/\s+/g, '');
      if (d && !/^\d{11}$/.test(d))
        S.err.abn =
          'An ABN has 11 digits. You’ve entered ' +
          d.replace(/\D/g, '').length +
          '. Leave it blank to add it later.';
      else if (d && !abnValid(d))
        S.err.abn =
          'That isn’t a valid ABN. Check it on ABN Lookup, or leave it blank for now.';
    } else if (step === 2) {
      if (
        !S.hours.some(function (h) {
          return h.open;
        })
      )
        S.err.hours = 'Open at least one day a week.';
      S.hours.forEach(function (h, i) {
        if (h.open && mins(h.to) <= mins(h.from))
          S.err['h' + i] = h.day + ' closes before it opens. Check the times.';
      });
    } else if (step === 3) {
      if (!onPositions(S).length)
        S.err.positions = 'Pick at least one position.';
    } else if (step === 4 && S.teamMode === 'rows') {
      S.team.forEach(function (r, i) {
        if (r.name.trim() && !mobileOk(r.mobile))
          S.err['t' + i] = 'Enter an Australian mobile, like 0412 345 678.';
      });
    }
    return !Object.keys(S.err).length;
  }

  function setup(ctx) {
    var S = ctx.local;
    initSetup(S);
    var step = stepIndex(ctx);
    var body = [stepBusiness, stepHours, stepPositions, stepTeam, stepRoster][
      step - 1
    ](S);
    var steps =
      '<div data-note="steps"><nav class="su-steps" aria-label="Setup steps"><ol class="row" style="gap:4px 18px">' +
      STEPS.map(function (s, i) {
        var n = i + 1;
        var cls = n < step ? 'su-done' : '';
        return (
          '<li><a href="' +
          MS.linkAs('admin', 'setup', n) +
          '" class="' +
          cls +
          '"' +
          (n === step ? ' aria-current="step"' : '') +
          '><span class="su-n">' +
          (n < step ? MS.icon('check') : n) +
          '</span>' +
          s[1] +
          '</a></li>'
        );
      }).join('') +
      '</ol></nav>' +
      '<div class="su-phone-step"><span class="small strong">Step ' +
      step +
      ' of 5: ' +
      STEPS[step - 1][1] +
      '</span><div class="meter"><span style="width:' +
      step * 20 +
      '%;background:var(--ink)"></span></div></div></div>';
    var back =
      step > 1
        ? '<a class="btn quiet" href="' +
          MS.linkAs('admin', 'setup', step - 1) +
          '">' +
          MS.icon('chev-left', 'sm') +
          'Back</a>'
        : '';
    var next =
      step < 5
        ? '<button class="btn primary lg" type="button" data-act="next" data-step="' +
          step +
          '">Continue to ' +
          STEPS[step][1].toLowerCase() +
          '</button>'
        : '<button class="btn primary lg" type="button" data-act="finish" data-note="finish"' +
          (MS.readOnly() ? ' disabled' : '') +
          '>Finish setup</button>';
    return (
      '<div class="page wide ob">' +
      '<header class="ob-top"><a class="wordmark" href="#home" aria-label="Minishift home">mini<b>shift</b></a><span class="ob-biz ob-hide">Setting up ' +
      esc(S.biz.name || 'your business') +
      '</span><span class="grow"></span><a class="btn quiet" href="' +
      MS.linkAs('admin', 'today') +
      '" data-note="later">Finish later</a></header>' +
      steps +
      '<div class="su-wrap">' +
      '<div class="su-form">' +
      body +
      '</div>' +
      '<aside class="su-prev" aria-label="Preview of your week"><div class="sheet" id="sp-preview" data-note="preview">' +
      previewInner(S, step) +
      '</div></aside>' +
      '<div class="su-nav">' +
      back +
      '<span class="grow"></span>' +
      (step < 5
        ? '<span class="small faint hide-phone">Your answers are kept if you leave</span>'
        : '') +
      next +
      '</div>' +
      '</div></div>'
    );
  }

  function setupNotes(ctx) {
    var step = stepIndex(ctx);
    var n = [
      {
        at: '[data-note="preview"]',
        title: 'Your week, drawn as you answer',
        body: 'Opening hours size the blocks, positions add rows and dinner adds a second block. Owners see why each question matters instead of filling in a form for its own sake.',
      },
      {
        at: '[data-note="steps"]',
        title: 'Numbered, because it’s a real sequence',
        body: 'Five steps in order, each one a link back. The numbers tell an owner how far through they are. On a phone it collapses to “Step 2 of 5”.',
      },
    ];
    if (step === 1)
      n.push({
        at: '[data-note="tz"]',
        title: 'Detected, then shown',
        body: 'The timezone comes from the browser and is shown so it can be corrected. It decides when shifts start and when daylight saving moves them, which matters this Sunday.',
      });
    if (step === 2)
      n.push({
        at: '[data-note="copy"]',
        title: 'One button for the usual case',
        body: 'Most cafés keep the same weekday hours. Copy Monday to weekdays fills Tuesday to Friday, and dinner is one switch plus a tick per day rather than a second set of hours.',
      });
    if (step === 3)
      n.push({
        at: '[data-note="positions"]',
        title: 'Hospitality presets, and the RSA flag',
        body: 'Pick from the positions cafés actually use, or add your own. Marking Bar as needing an RSA card means nobody without one can be rostered or swapped onto it.',
      });
    if (step === 4)
      n.push({
        at: '[data-note="team"]',
        title: 'Three ways in, including not now',
        body: 'Type names and mobiles, paste a list from the old roster, or skip. The owner’s name-and-mobile becomes the new starter’s prefilled account, so nobody types it twice.',
      });
    if (step === 5) {
      n.push({
        at: '[data-note="start"]',
        title: 'Start from something',
        body: 'The Standard café week template turns your hours and positions into open shifts, so the first roster is filling gaps rather than drawing a grid.',
      });
      n.push({
        at: '[data-note="finish"]',
        title: 'The checklist takes over',
        body: 'Finishing lands on Today with the owner’s Getting around checklist open. Setup doesn’t try to teach the whole product.',
      });
    }
    n.push({
      at: '[data-note="later"]',
      title: 'Finish later, without losing anything',
      body: 'Owners set up between services. Leaving keeps every answer, and the roster works with whatever is done so far.',
    });
    return n;
  }

  /* ================================================================ new starter (Ellie) */
  var ELLIE = 'ellie';
  var GROUPS = [
    'Your details',
    'Documents',
    'Read and sign',
    'Watch',
    'Availability',
  ];
  var playTimer = null;

  function ellieTasks() {
    var list = D.onboarding.ellie.tasks;
    if (MS.planHas('hr')) return list;
    return list.filter(function (t) {
      return t.kind === 'Your details' || t.kind === 'Availability';
    });
  }
  /* the RSA card only gates bar shifts, so it doesn't stop a barista being rostered */
  function gates(t) {
    return !!t.required && t.id !== 'rsa';
  }
  function left() {
    return ellieTasks().filter(function (t) {
      return gates(t) && !t.done;
    });
  }
  function minutesLeft() {
    var m = 0;
    left().forEach(function (t) {
      if (t.kind === 'Read and sign')
        m += (Q.policy(t.link) || {}).readMins || 3;
      if (t.kind === 'Watch') {
        var v = Q.video(t.link);
        if (v) m += Math.ceil(mins(v.mins) / 60);
      }
    });
    return m;
  }

  function itemAction(t) {
    if (t.kind === 'Read and sign')
      return t.done
        ? 'Read again'
        : (Q.policy(t.link) || {}).require === 'read'
          ? 'Read'
          : 'Read and sign';
    if (t.kind === 'Watch') return t.done ? 'Watch again' : 'Watch';
    if (t.id === 'rsa') return t.done ? 'Replace' : 'Upload';
    if (t.id === 'rights') return 'See details';
    return t.done ? 'Check' : 'Add';
  }

  function inlineStep(ctx, t) {
    var W = ctx.local.ellie;
    var me = MS.person(ELLIE);
    var ro = MS.readOnly();
    var dis = ro ? ' disabled' : '';
    if (t.id === 'details') {
      return (
        '<form class="wl-step" data-submit="save-step" data-id="details" novalidate>' +
        '<div class="field"><label for="wl-pref">Preferred name</label><input class="input" id="wl-pref" value="' +
        esc(W.pref) +
        '" autocomplete="given-name"' +
        dis +
        '></div>' +
        '<div class="field"><label for="wl-pron">Pronouns (optional)</label><input class="input" id="wl-pron" value="' +
        esc(W.pronouns) +
        '" placeholder="e.g. she/her"' +
        dis +
        '></div>' +
        '<div class="field"><label for="wl-mob">Mobile</label><input class="input" id="wl-mob" type="tel" value="' +
        esc(me.phone) +
        '" autocomplete="tel"' +
        dis +
        '></div>' +
        '<div class="field"><label for="wl-email">Email</label><input class="input" id="wl-email" type="email" value="' +
        esc(me.email) +
        '" autocomplete="email"' +
        dis +
        '></div>' +
        '<div class="row"><button class="btn primary" type="submit"' +
        dis +
        '>Save details</button><button class="btn quiet" type="button" data-act="step-close">Close</button></div></form>'
      );
    }
    if (t.id === 'emergency') {
      return (
        '<form class="wl-step" data-submit="save-step" data-id="emergency" novalidate>' +
        '<p class="small muted">Only Tess and Jordan can see this, and only if something happens on shift.</p>' +
        '<div class="field"><label for="wl-ec-name">Name</label><input class="input" id="wl-ec-name" value="Kate Moore"' +
        dis +
        '></div>' +
        '<div class="field"><label for="wl-ec-rel">How you know them</label><input class="input" id="wl-ec-rel" value="Mum"' +
        dis +
        '></div>' +
        '<div class="field"><label for="wl-ec-mob">Their mobile</label><input class="input" id="wl-ec-mob" type="tel" value="0412 776 230"' +
        dis +
        '></div>' +
        '<div class="row"><button class="btn primary" type="submit"' +
        dis +
        '>Save contact</button><button class="btn quiet" type="button" data-act="step-close">Close</button></div></form>'
      );
    }
    if (t.id === 'rights') {
      return '<div class="wl-step"><p class="small">Australian citizen. Tess saw your passport on Mon 28 Sep, so there’s nothing for you to upload.</p><div class="row"><button class="btn quiet sm" type="button" data-act="step-close">Close</button></div></div>';
    }
    if (t.id === 'rsa') {
      var f = W.file;
      return (
        '<form class="wl-step" data-submit="save-rsa" novalidate data-note="upload">' +
        '<p class="small muted">A photo of the front of your NSW RSA competency card, or the PDF. It’s only needed for bar shifts on Friday and Saturday nights.</p>' +
        (f
          ? '<div class="row" style="gap:10px">' +
            MS.icon('doc', 'lg') +
            '<div class="grow"><div class="strong">' +
            esc(f.name) +
            '</div><div class="small faint">' +
            esc(f.size) +
            '</div></div><button class="btn sm quiet" type="button" data-act="rsa-clear">Choose another</button></div>'
          : '<label class="wl-drop" for="wl-rsa-file"><span class="row">' +
            MS.icon('camera') +
            '<strong>Take a photo or choose a file</strong></span><span class="small muted">JPG, PNG or PDF, up to 10 MB</span>' +
            '<input type="file" id="wl-rsa-file" class="sr" accept="image/*,application/pdf" capture="environment" data-change="rsa-file"' +
            dis +
            '><span class="btn sm">Choose</span></label>' +
            '<p class="small muted">No card to hand? <button class="link-btn" type="button" data-act="rsa-sample"' +
            dis +
            '>Use a sample photo</button></p>') +
        '<div class="field" style="max-width:220px"><label for="wl-rsa-exp">Expiry date</label><input class="input" type="date" id="wl-rsa-exp" value="' +
        esc(W.rsaExp || '') +
        '"' +
        (W.rsaErr ? invalid(W.rsaErr, 'wl-rsa-exp') : '') +
        dis +
        '>' +
        errText(W.rsaErr, 'wl-rsa-exp') +
        '</div>' +
        '<div class="row"><button class="btn primary" type="submit"' +
        (f && !ro ? '' : ' disabled') +
        '>Save RSA card</button><button class="btn quiet" type="button" data-act="step-close">Close</button></div></form>'
      );
    }
    if (t.kind === 'Read and sign') {
      var p = Q.policy(t.link);
      if (!p) return '';
      var sign = p.require === 'sign';
      var body =
        p.kind === 'pdf'
          ? '<h1>' +
            esc(p.title) +
            '</h1><p>' +
            esc(p.summary) +
            '</p>' +
            pages(p)
          : p.body;
      var unlocked = W.readEnd === t.id;
      return (
        '<div class="wl-step" data-note="read">' +
        '<p class="small muted">Version ' +
        p.version +
        ', about ' +
        p.readMins +
        ' min. Read to the end, then ' +
        (sign ? 'sign' : 'mark it as read') +
        '.</p>' +
        '<div class="wl-read" id="wl-read" data-id="' +
        t.id +
        '" tabindex="0" aria-label="' +
        esc(p.title) +
        '">' +
        body +
        '</div>' +
        '<form class="wl-sign' +
        (unlocked ? '' : ' wl-locked') +
        '" id="wl-sign" data-submit="sign" data-id="' +
        t.id +
        '" novalidate>' +
        '<span class="small muted" id="wl-sign-hint">' +
        (unlocked
          ? 'You’ve reached the end.'
          : 'Scroll to the end of the policy to ' +
            (sign ? 'sign' : 'finish') +
            '.') +
        '</span>' +
        (sign
          ? '<label class="check"><input type="checkbox" id="wl-ok"' +
            (unlocked && !ro ? '' : ' disabled') +
            '> <span>I’ve read and understood ' +
            esc(p.title) +
            ', version ' +
            p.version +
            ', and I’ll follow it.</span></label>' +
            '<div class="field"><label for="wl-name">Type your full name</label><input class="input wl-sig" id="wl-name" autocomplete="name" placeholder="' +
            esc(MS.name(ELLIE)) +
            '"' +
            (W.signErr ? invalid(W.signErr, 'wl-name') : '') +
            (unlocked && !ro ? '' : ' disabled') +
            '>' +
            errText(W.signErr, 'wl-name') +
            '</div>'
          : '') +
        '<div class="row"><button class="btn primary" type="submit"' +
        (unlocked && !ro ? '' : ' disabled') +
        '>' +
        (sign ? 'Sign' : 'Mark as read') +
        '</button><button class="btn quiet" type="button" data-act="step-close">Close</button></div></form>' +
        '</div>'
      );
    }
    if (t.kind === 'Watch') {
      var v = Q.video(t.link);
      if (!v) return '';
      var pct =
        W.playing === t.id ? W.pct || 0 : t.done ? 100 : Q.watched(ELLIE, v.id);
      return (
        '<div class="wl-step">' +
        '<div class="wl-vid" data-note="watch"><button class="wv-play" type="button" data-act="play" data-id="' +
        t.id +
        '" aria-label="Play ' +
        esc(v.title) +
        '"' +
        (ro ? ' disabled' : '') +
        '>' +
        MS.icon('play-solid') +
        '</button>' +
        '<span class="wv-t">' +
        esc(v.title) +
        '</span><span class="small" style="opacity:.8">' +
        esc(v.mins) +
        ', ' +
        esc(MS.name(v.by)) +
        '</span>' +
        '<div class="wv-bar" role="progressbar" aria-label="Watched" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
        Math.round(pct) +
        '"><span id="wl-vid-fill" style="width:' +
        pct +
        '%"></span></div></div>' +
        '<p class="small muted">' +
        esc(v.desc) +
        ' It’s marked as watched when you reach the end.</p>' +
        '<div class="row"><button class="btn quiet sm" type="button" data-act="step-close">Close</button></div></div>'
      );
    }
    if (t.id === 'avail') {
      return (
        '<div class="wl-step"><p class="small">You said Monday and Wednesday evenings, Tuesday and Thursday until 3pm, and Friday to Sunday most of the day. Jordan only suggests shifts inside those hours.</p><div class="row"><a class="btn sm" href="' +
        MS.linkAs('employee', 'availability') +
        '">Change your availability</a><button class="btn quiet sm" type="button" data-act="step-close">Close</button></div></div>'
      );
    }
    return '';
  }
  function pages(p) {
    var out = '';
    for (var i = 1; i <= Math.min(3, p.pages || 2); i++)
      out +=
        '<div class="wl-pg" aria-hidden="true"><i class="wl-h"></i><i></i><i style="width:90%"></i><i></i><i style="width:70%"></i><i></i><i style="width:80%"></i><span>Page ' +
        i +
        ' of ' +
        p.pages +
        '</span></div>';
    return (
      out +
      (p.pages > 3 ? '<p><em>' + (p.pages - 3) + ' more pages.</em></p>' : '')
    );
  }

  function taskRow(ctx, t) {
    var W = ctx.local.ellie;
    var open = W.open === t.id;
    var cls = 'wl-item' + (t.done ? ' wl-done' : gates(t) ? ' wl-gate' : '');
    var chip = '';
    if (t.done) chip = '';
    else if (t.id === 'rsa') chip = ui.chip('Needed for bar shifts', 'line');
    else if (gates(t)) chip = ui.chip('Needed before your first shift', 'wait');
    var sub = t.done
      ? t.note
        ? esc(t.note)
        : 'Done'
      : t.id === 'rsa'
        ? 'A photo of the card, or the PDF'
        : t.note
          ? esc(t.note)
          : t.kind === 'Watch'
            ? esc((Q.video(t.link) || {}).mins || '') + ' video'
            : t.kind === 'Read and sign'
              ? 'About ' + ((Q.policy(t.link) || {}).readMins || 3) + ' min'
              : 'Optional';
    return (
      '<li class="' +
      cls +
      '"' +
      (t.id === 'rsa' ? ' data-note="rsa"' : '') +
      '><div class="wl-row"><span class="wl-box" aria-hidden="true">' +
      (t.done ? MS.icon('check') : '') +
      '</span>' +
      '<div style="min-width:0"><div class="wl-t">' +
      esc(t.title) +
      '<span class="sr">' +
      (t.done ? ', done' : gates(t) ? ', needed before your first shift' : '') +
      '</span></div><div class="wl-sub">' +
      sub +
      '</div>' +
      (chip ? '<div style="margin-top:4px">' + chip + '</div>' : '') +
      '</div>' +
      '<button class="btn sm' +
      (!t.done && gates(t) ? ' primary' : '') +
      '" type="button" data-act="step-open" data-id="' +
      t.id +
      '" aria-expanded="' +
      open +
      '" aria-controls="wl-step-' +
      t.id +
      '" id="wl-btn-' +
      t.id +
      '">' +
      itemAction(t) +
      '</button></div>' +
      '<div id="wl-step-' +
      t.id +
      '">' +
      (open ? inlineStep(ctx, t) : '') +
      '</div></li>'
    );
  }

  function welcomeEmployee(ctx) {
    var L = ctx.local;
    L.ellie = L.ellie || { open: null, pref: 'Ellie', pronouns: '' };
    var W = L.ellie;
    var me = MS.person(ELLIE);
    var ob = D.onboarding.ellie;
    var tasks = ellieTasks();
    var todo = left();
    var hr = MS.planHas('hr');
    var ready = !todo.length;
    var rsa = tasks.filter(function (t) {
      return t.id === 'rsa' && !t.done;
    })[0];
    var status;
    if (!hr) {
      status =
        '<div class="wl-status wl-ready" data-note="status"><span class="wst">You can be put on the roster now.</span><span class="small">Jordan will text you when your first shifts are published. Check your details and availability below so the times suit you.</span></div>';
    } else if (ready) {
      status =
        '<div class="wl-status wl-ready" data-note="status" role="status"><span class="wst">You’re ready. Jordan can now put you on the roster.</span><span class="small">He’s been told. You’ll get a notification when your first shifts are published.' +
        (rsa ? ' Upload your RSA card too if you’d like bar shifts.' : '') +
        '</span></div>';
    } else {
      status =
        '<div class="wl-status" data-note="status"><span class="wst">You can’t be put on the roster yet. ' +
        todo.length +
        ' thing' +
        (todo.length === 1 ? '' : 's') +
        ' left.</span>' +
        '<span class="small muted">Jordan can only give you shifts once everything marked “Needed before your first shift” is done. Everyone does these before they start. About ' +
        minutesLeft() +
        ' minutes in total.</span></div>';
    }
    var groups = GROUPS.map(function (g) {
      var items = tasks.filter(function (t) {
        return t.kind === g;
      });
      if (!items.length) return '';
      var done = items.filter(function (t) {
        return t.done;
      }).length;
      return (
        '<section class="wl-group"' +
        (g === 'Read and sign' ? ' data-note="groups"' : '') +
        '><h2>' +
        g +
        '<span>' +
        done +
        ' of ' +
        items.length +
        ' done</span></h2><ul>' +
        items
          .map(function (t) {
            return taskRow(ctx, t);
          })
          .join('') +
        '</ul></section>'
      );
    }).join('');
    return (
      '<div class="page wide wl">' +
      '<header class="ob-top"><a class="wordmark" href="#home" aria-label="Minishift home">mini<b>shift</b></a><span class="grow"></span><span class="small muted">' +
      esc(D.company.name) +
      '</span></header>' +
      '<p class="ob-proto">Prototype: shown as Ellie Moore, a new barista, because Mia finished her onboarding in March 2025.</p>' +
      (MS.readOnly()
        ? ui.callout(
            'pen',
            'lock',
            'Minishift is paused for ' + esc(D.company.name),
            'You can look through your checklist, but nothing can be saved until ' +
              esc(MS.first('tess')) +
              ' restarts it.',
          ) + '<div style="height:16px"></div>'
        : '') +
      '<h1>Hi ' +
      esc(W.pref || me.first) +
      '</h1>' +
      '<div class="wl-start"><span class="ws-date" aria-hidden="true"><span>' +
      F.dow(ob.startDate) +
      '</span><b>' +
      F.dnum(ob.startDate) +
      '</b><span>Oct</span></span><div><div class="strong">You start on ' +
      F.dayLong(ob.startDate) +
      '</div><div class="small muted">Barista, casual. Come in through the lane door.</div></div></div>' +
      '<div class="wl-msg" data-note="message">' +
      ui.av('tess', 'lg') +
      '<div><p>' +
      esc(ob.welcome) +
      '</p><div class="small faint" style="margin-top:6px">' +
      esc(MS.name('tess')) +
      ', owner. Sent ' +
      F.day(ob.invited) +
      '</div></div></div>' +
      status +
      '<h2 style="font-size:var(--t-xl);margin-bottom:10px">Before your first shift</h2>' +
      groups +
      '<div class="wl-end"><button class="btn primary lg" type="button" data-act="go-today" data-role="employee">Go to Today</button><span class="small muted">' +
      (ready || !hr
        ? 'Your checklist stays in your profile.'
        : 'You can come back to this list from your profile.') +
      '</span></div>' +
      '</div>'
    );
  }

  /* ================================================================ manager and team leader */
  var ACCESS = {
    manager: {
      title: 'venue manager',
      can: function (hr) {
        var c = [
          'Build the roster and publish it to the team',
          'Approve or decline swaps and pickups',
          'Invite people and change their positions',
        ];
        if (hr)
          c.push(
            'Publish policies and see who has signed',
            'Review training videos staff upload, and make them required',
          );
        return c;
      },
      cant: [
        'Change the plan, the card or invoices. That’s Tess.',
        'Make someone an owner, or close the business account',
      ],
      topics: [
        ['swaps', 'Swap and pickup requests'],
        ['changes', 'Changes to the published roster'],
        ['hr', 'Policy signatures and training'],
        ['daily', 'A summary each morning at 7am'],
      ],
    },
    tl: {
      title: 'floor lead',
      can: function () {
        return [
          'Edit the roster, including next week’s draft',
          'See floor-team swaps that approved themselves, and reverse one before the shift',
          'Swap and pick up your own shifts',
          'Upload training videos for the team',
        ];
      },
      cant: [
        'Publish the roster. Jordan or Tess publishes it.',
        'Approve swaps for baristas or the kitchen. They go to a manager.',
        'See staff records, or anything in Billing',
      ],
      topics: [
        ['swaps', 'Floor-team swap requests'],
        ['changes', 'Changes to your shifts'],
        ['team', 'Changes to the floor team’s shifts'],
      ],
    },
  };

  function welcomeLeader(ctx) {
    var role = ctx.role;
    var A = ACCESS[role];
    var key = role === 'manager' ? 'mgr' : 'tl';
    var L = ctx.local;
    L[key] = L[key] || { mobile: ctx.me.phone, noti: {} };
    var W = L[key];
    var hr = MS.planHas('hr');
    var ro = MS.readOnly();
    var topics = A.topics.filter(function (t) {
      return hr || t[0] !== 'hr';
    });
    var defaults = {
      text: {
        swaps: true,
        changes: true,
        team: false,
        hr: false,
        daily: false,
      },
      email: {
        swaps: false,
        changes: false,
        team: false,
        hr: true,
        daily: true,
      },
      app: { swaps: true, changes: true, team: true, hr: true, daily: false },
    };
    var noti =
      '<div class="sheet table-wrap" data-note="noti"><table class="table wl-noti"><thead><tr><th>Tell me about</th><th>Email</th><th>App</th></tr></thead><tbody>' +
      topics
        .map(function (t) {
          return (
            '<tr><td>' +
            esc(t[1]) +
            '</td>' +
            ['email', 'app']
              .map(function (ch) {
                var on =
                  W.noti[t[0] + ch] != null
                    ? W.noti[t[0] + ch]
                    : defaults[ch][t[0]];
                return (
                  '<td><label class="wl-tap"><input type="checkbox" data-change="noti" data-k="' +
                  t[0] +
                  ch +
                  '" aria-label="' +
                  esc(t[1]) +
                  ' by ' +
                  (ch === 'app' ? 'app notification' : ch) +
                  '"' +
                  (on ? ' checked' : '') +
                  (ro ? ' disabled' : '') +
                  '></label></td>'
                );
              })
              .join('') +
            '</tr>'
          );
        })
        .join('') +
      '</tbody></table></div>';
    function list(items, icon, cls) {
      return (
        '<ul class="' +
        cls +
        '">' +
        items
          .map(function (t) {
            return (
              '<li>' + MS.icon(icon, 'sm') + '<span>' + esc(t) + '</span></li>'
            );
          })
          .join('') +
        '</ul>'
      );
    }
    return (
      '<div class="page wide wl">' +
      '<header class="ob-top"><a class="wordmark" href="#home" aria-label="Minishift home">mini<b>shift</b></a><span class="grow"></span><span class="small muted">' +
      esc(D.company.name) +
      '</span></header>' +
      (ro
        ? ui.callout(
            'pen',
            'lock',
            'Minishift is paused for ' + esc(D.company.name),
            'You can read this, but nothing can be saved until ' +
              esc(MS.first('tess')) +
              ' restarts the subscription.',
          ) + '<div style="height:16px"></div>'
        : '') +
      '<div class="row" style="gap:14px;margin-bottom:6px">' +
      ui.av('tess', 'lg') +
      '<h1 style="flex:1;min-width:0">Tess added you as ' +
      A.title +
      '</h1></div>' +
      '<p class="muted" style="margin-bottom:26px">' +
      esc(MS.name(ctx.me.id)) +
      ', ' +
      esc(D.company.name) +
      '. Check two things, then take a quick look around.</p>' +
      '<div class="stack xl">' +
      '<section class="stack"><h2>Your mobile</h2><div class="field" style="max-width:300px"><label for="wl-lmob">Mobile number</label><input class="input" id="wl-lmob" type="tel" autocomplete="tel" value="' +
      esc(W.mobile) +
      '"' +
      (W.mobErr
        ? invalid(W.mobErr, 'wl-lmob')
        : ' aria-describedby="wl-lmob-hint"') +
      (ro ? ' disabled' : '') +
      '>' +
      (W.mobErr
        ? errText(W.mobErr, 'wl-lmob')
        : '<span class="f-hint" id="wl-lmob-hint">Tess entered this. Urgent requests and roster changes come here.</span>') +
      '</div></section>' +
      '<section class="stack"><h2>How you hear about things</h2>' +
      noti +
      '<p class="small faint">You can change this any time in Settings.</p></section>' +
      '<section class="stack" data-note="access"><h2>What you can do as ' +
      (role === 'manager' ? 'a manager' : 'a team leader') +
      '</h2>' +
      '<div class="cols even" style="gap:24px"><div>' +
      list(A.can(hr), 'check', 'wl-can') +
      '</div><div><h3 style="font-size:var(--t-sm);margin-bottom:4px">' +
      (role === 'manager' ? 'Only Tess can' : 'A manager does this') +
      '</h3>' +
      list(A.cant, 'lock', 'wl-cant') +
      '</div></div>' +
      (!hr
        ? '<p class="small muted">Policies, training and staff records are part of Pro. ' +
          esc(D.company.name) +
          ' is on ' +
          (MS.state.plan === 'trial' ? 'the free trial' : 'Small') +
          ', so they’re switched off.</p>'
        : '') +
      '</section>' +
      '</div>' +
      '<div class="wl-end"><button class="btn primary lg" type="button" data-act="leader-go" data-note="tour">Show me around</button><a class="btn quiet" href="' +
      MS.link('today') +
      '">Skip to Today</a></div>' +
      '</div>'
    );
  }

  /* ================================================================ registration */
  MS.page('setup', {
    roles: ['admin'],
    bare: true,
    title: 'Set up your business',
    whyHidden:
      'Setup runs once, for the owner, straight after creating the business.',
    render: setup,
    actions: {
      biz: function (ctx, el) {
        ctx.local.biz[el.getAttribute('data-k')] = el.value;
        drawPreview(ctx.local, stepIndex(ctx));
      },
      tz: function (ctx, el) {
        ctx.local.biz.tz = el.value;
        drawPreview(ctx.local, stepIndex(ctx));
      },
      hour: function (ctx, el) {
        var h = ctx.local.hours[+el.getAttribute('data-i')];
        h[el.getAttribute('data-k')] = el.value || h[el.getAttribute('data-k')];
        drawPreview(ctx.local, stepIndex(ctx));
      },
      'day-open': function (ctx, el) {
        ctx.local.hours[+el.getAttribute('data-i')].open = el.checked;
        rerender(el.id);
      },
      'day-dinner': function (ctx, el) {
        ctx.local.hours[+el.getAttribute('data-i')].dinner = el.checked;
        drawPreview(ctx.local, stepIndex(ctx));
      },
      'dinner-on': function (ctx, el) {
        ctx.local.dinnerOn = el.checked;
        rerender(el.id);
      },
      'dinner-time': function (ctx, el) {
        ctx.local.dinner[el.getAttribute('data-k')] =
          el.value || ctx.local.dinner[el.getAttribute('data-k')];
        drawPreview(ctx.local, stepIndex(ctx));
      },
      'copy-mon': function (ctx) {
        var hrs = ctx.local.hours;
        var mon = hrs[0];
        for (var i = 1; i <= 4; i++) {
          hrs[i].open = mon.open;
          hrs[i].from = mon.from;
          hrs[i].to = mon.to;
        }
        rerender('su-copy');
        MS.toast(
          'Tuesday to Friday now match Monday, ' +
            (mon.open ? hoursText(mon.from, mon.to) : 'closed') +
            '. Dinner ticks are unchanged.',
        );
      },
      'pos-toggle': function (ctx, el) {
        var i = +el.getAttribute('data-i');
        var p = ctx.local.positions[i];
        p.on = !p.on;
        rerender('su-p' + i);
      },
      'pos-rsa': function (ctx, el) {
        ctx.local.positions[+el.getAttribute('data-i')].rsa = el.checked;
        drawPreview(ctx.local, stepIndex(ctx));
      },
      'pos-add': function (ctx) {
        var S = ctx.local;
        var v = (document.getElementById('su-newpos') || {}).value || '';
        v = v.trim();
        S.err = {};
        if (!v) S.err.newpos = 'Type a position name first.';
        else if (
          S.positions.some(function (p) {
            return p.name.toLowerCase() === v.toLowerCase();
          })
        )
          S.err.newpos =
            v + ' is already in the list. Tap it above to turn it on.';
        if (S.err.newpos) {
          rerender('su-newpos');
          return;
        }
        S.positions.push({
          name: v.charAt(0).toUpperCase() + v.slice(1),
          on: true,
          rsa: false,
        });
        rerender('su-newpos');
        MS.toast(v + ' added');
      },
      'team-mode': function (ctx, el) {
        ctx.local.teamMode = el.getAttribute('data-v');
        ctx.local.err = {};
        rerender(el.id);
      },
      team: function (ctx, el) {
        ctx.local.team[+el.getAttribute('data-i')][el.getAttribute('data-k')] =
          el.value;
        drawPreview(ctx.local, stepIndex(ctx));
      },
      'team-pos': function (ctx, el) {
        ctx.local.team[+el.getAttribute('data-i')].position = el.value;
      },
      'team-add': function (ctx) {
        var on = onPositions(ctx.local);
        ctx.local.team.push({
          name: '',
          mobile: '',
          position: on.length ? on[0].name : '',
        });
        rerender('su-tn' + (ctx.local.team.length - 1));
      },
      'team-remove': function (ctx, el) {
        var S = ctx.local;
        S.team.splice(+el.getAttribute('data-i'), 1);
        if (!S.team.length) S.team.push({ name: '', mobile: '', position: '' });
        S.err = {};
        rerender('su-team-add');
      },
      paste: function (ctx, el) {
        ctx.local.paste = el.value;
        var c = document.getElementById('su-paste-count');
        if (c) c.textContent = pasteSummary(parsePaste(el.value));
        drawPreview(ctx.local, stepIndex(ctx));
      },
      'roster-start': function (ctx, el) {
        ctx.local.roster = el.value;
        rerender(el.id);
      },
      'roster-paste': function (ctx, el) {
        ctx.local.rosterPaste = el.value;
        var c = document.getElementById('su-rpaste-count');
        if (c) c.textContent = rosterPasteSummary(el.value);
      },
      next: function (ctx, el) {
        var step = +el.getAttribute('data-step');
        if (!validateStep(ctx.local, step)) {
          MS.render();
          var bad =
            document.querySelector('.su-form [aria-invalid="true"]') ||
            document.querySelector('.su-form .callout');
          if (bad) {
            if (bad.focus) bad.focus();
            bad.scrollIntoView({ block: 'center' });
          }
          return;
        }
        location.hash = MS.linkAs('admin', 'setup', step + 1);
      },
      finish: function (ctx) {
        var S = ctx.local;
        if (MS.readOnly()) return;
        var n = teamPeople(S).length;
        location.hash = MS.linkAs('admin', 'today');
        if (MS.tour) MS.tour.restart();
        MS.toast(
          S.biz.name +
            ' is set up.' +
            (n
              ? ' ' + n + ' invite' + (n === 1 ? '' : 's') + ' sent by email.'
              : '') +
            ' Your checklist is on the right.',
        );
      },
    },
    notes: setupNotes,
  });

  MS.page('welcome', {
    roles: ['admin', 'manager', 'tl', 'employee'],
    bare: true,
    title: 'Welcome',
    render: function (ctx) {
      if (ctx.role === 'admin') {
        return (
          '<div class="page narrow">' +
          ui.ph({
            title: 'Taking you to setup',
            sub: 'Owners start with setting up the business.',
          }) +
          '<a class="btn primary" href="' +
          MS.linkAs('admin', 'setup') +
          '">Go to setup</a></div>'
        );
      }
      if (ctx.role === 'employee') return welcomeEmployee(ctx);
      return welcomeLeader(ctx);
    },
    mount: function (ctx, view) {
      if (ctx.role === 'admin') {
        setTimeout(function () {
          if (MS.ctx.page === 'welcome' && MS.ctx.role === 'admin')
            location.replace('#admin.setup');
        }, 0);
        return;
      }
      var box = view.querySelector('#wl-read');
      if (box) trackBox(ctx, box);
    },
    actions: {
      'step-open': function (ctx, el) {
        var W = ctx.local.ellie;
        var id = el.getAttribute('data-id');
        W.open = W.open === id ? null : id;
        W.signErr = null;
        W.rsaErr = null;
        rerender('wl-btn-' + id);
      },
      'step-close': function (ctx) {
        var W = ctx.local.ellie;
        var id = W.open;
        W.open = null;
        rerender('wl-btn-' + id);
      },
      'save-step': function (ctx, el) {
        var W = ctx.local.ellie;
        var id = el.getAttribute('data-id');
        if (MS.readOnly()) return;
        if (id === 'details') {
          W.pref =
            ((document.getElementById('wl-pref') || {}).value || '').trim() ||
            'Ellie';
          W.pronouns = (
            (document.getElementById('wl-pron') || {}).value || ''
          ).trim();
        }
        markDone(id);
        W.open = null;
        rerender('wl-btn-' + id);
        MS.toast(
          id === 'details'
            ? 'Details saved'
            : 'Emergency contact saved. Only Tess and Jordan can see it.',
        );
      },
      'rsa-file': function (ctx, el) {
        var f = el.files && el.files[0];
        if (!f) return;
        if (!/^image\//.test(f.type) && f.type !== 'application/pdf') {
          MS.toast(
            'That file isn’t a photo or a PDF. Try again with a photo of the card.',
          );
          return;
        }
        var kb = f.size / 1024;
        ctx.local.ellie.file = {
          name: f.name,
          size:
            kb > 1024 ? (kb / 1024).toFixed(1) + ' MB' : Math.round(kb) + ' KB',
        };
        rerender('wl-rsa-exp');
      },
      'rsa-sample': function (ctx) {
        ctx.local.ellie.file = { name: 'RSA-card-front.jpg', size: '1.2 MB' };
        rerender('wl-rsa-exp');
      },
      'rsa-clear': function (ctx) {
        ctx.local.ellie.file = null;
        rerender('wl-rsa-file');
      },
      'save-rsa': function (ctx) {
        var W = ctx.local.ellie;
        var exp = (document.getElementById('wl-rsa-exp') || {}).value || '';
        W.rsaExp = exp;
        if (!exp) W.rsaErr = 'Enter the expiry date printed on the card.';
        else if (exp <= D.now.date)
          W.rsaErr =
            'That date has passed. An expired card can’t be used for bar shifts; renew it with Liquor and Gaming NSW first.';
        else W.rsaErr = null;
        if (W.rsaErr) {
          rerender('wl-rsa-exp');
          return;
        }
        var t = task('rsa');
        t.note =
          'Uploaded ' +
          F.day(D.now.date) +
          ', expires ' +
          F.date(exp) +
          '. Tess checks it before your first bar shift.';
        markDone('rsa');
        W.open = null;
        rerender('wl-btn-rsa');
        MS.toast('RSA card saved. Tess will check it.');
      },
      sign: function (ctx, el) {
        var W = ctx.local.ellie;
        var id = el.getAttribute('data-id');
        var t = task(id);
        var p = Q.policy(t.link);
        if (MS.readOnly() || !p) return;
        if (p.require === 'sign') {
          var ok = document.getElementById('wl-ok');
          var typed = ((document.getElementById('wl-name') || {}).value || '')
            .trim()
            .toLowerCase();
          if (ok && !ok.checked) {
            W.signErr = null;
            MS.toast('Tick the box to say you’ve read and understood it');
            ok.focus();
            return;
          }
          if (typed !== MS.name(ELLIE).toLowerCase()) {
            W.signErr =
              'Type your full name as it is on your profile: ' +
              MS.name(ELLIE) +
              '.';
            rerender('wl-name');
            var okBox = document.getElementById('wl-ok');
            if (okBox) okBox.checked = true;
            return;
          }
        }
        W.signErr = null;
        p.receipts = p.receipts || {};
        p.receipts[ELLIE] = {
          s: 's',
          v: p.version,
          at: NOW,
          opened: NOW,
          secs: p.readMins * 60,
          device: 'Phone',
        };
        markDone(id);
        W.open = null;
        W.readEnd = null;
        rerender('wl-btn-' + id);
        toastLeft(p.require === 'sign' ? 'Signed' : 'Marked as read');
      },
      play: function (ctx, el) {
        var W = ctx.local.ellie;
        var id = el.getAttribute('data-id');
        if (MS.readOnly() || playTimer) return;
        var t = task(id);
        W.playing = id;
        W.pct = 0;
        el.setAttribute('aria-label', 'Playing');
        el.innerHTML = MS.icon('pause');
        playTimer = setInterval(function () {
          var fill = document.getElementById('wl-vid-fill');
          if (!fill || MS.ctx.page !== 'welcome') {
            clearInterval(playTimer);
            playTimer = null;
            W.playing = null;
            return;
          }
          W.pct = Math.min(100, W.pct + 5);
          fill.style.width = W.pct + '%';
          fill.parentNode.setAttribute('aria-valuenow', String(W.pct));
          if (W.pct >= 100) {
            clearInterval(playTimer);
            playTimer = null;
            W.playing = null;
            D.watched[ELLIE] = D.watched[ELLIE] || {};
            D.watched[ELLIE][t.link] = 100;
            markDone(id);
            W.open = null;
            rerender('wl-btn-' + id);
            toastLeft('Watched');
          }
        }, 110);
      },
      'go-today': function () {
        location.hash = MS.linkAs('employee', 'today');
        if (MS.tour) MS.tour.restart();
        MS.toast('Your Getting around checklist is open on Today');
      },
      noti: function (ctx, el) {
        var key = ctx.role === 'manager' ? 'mgr' : 'tl';
        ctx.local[key].noti[el.getAttribute('data-k')] = el.checked;
      },
      'leader-go': function (ctx) {
        var key = ctx.role === 'manager' ? 'mgr' : 'tl';
        var W = ctx.local[key];
        var mob = (document.getElementById('wl-lmob') || {}).value || '';
        if (!MS.readOnly()) {
          if (!mobileOk(mob)) {
            W.mobile = mob;
            W.mobErr = 'Enter an Australian mobile, like 0412 345 678.';
            rerender('wl-lmob');
            return;
          }
          W.mobile = mob;
          W.mobErr = null;
        }
        var role = ctx.role;
        location.hash = MS.linkAs(role, 'today');
        if (MS.tour) MS.tour.restart();
        MS.toast(
          MS.readOnly()
            ? 'Nothing was saved while Minishift is paused. Here’s Today.'
            : 'Saved. Your Getting around checklist is open on Today.',
        );
      },
    },
    notes: function (ctx) {
      if (ctx.role === 'admin')
        return [
          {
            at: '.ph',
            title: 'Owners go straight to setup',
            body: 'An owner’s welcome is setting up the business, so this address forwards there.',
          },
        ];
      if (ctx.role === 'employee') {
        var n = [
          {
            at: '[data-note="status"]',
            title: 'One honest status line',
            body: 'Instead of a percentage, it says what the list means: you can’t be rostered yet, how many things are left and roughly how long they take. That’s the question a new starter actually has.',
          },
          {
            at: '[data-note="message"]',
            title: 'A welcome from a person',
            body: 'The owner’s own words come first, with her face. It’s the one part of onboarding that isn’t admin, and it carries the practical stuff: who you’re with, what to wear, which door.',
          },
        ];
        if (MS.planHas('hr')) {
          n.push({
            at: '[data-note="groups"]',
            title: 'Grouped by the kind of effort',
            body: 'Details, documents, reading, watching and availability need different things: a wallet, ten quiet minutes, headphones. Grouping lets someone do all the reading in one sitting on the bus.',
          });
          n.push({
            at: '[data-note="rsa"]',
            title: 'Needed for what, exactly',
            body: 'The RSA card only matters for bar shifts, so it doesn’t stop a barista being rostered. The chip says so, and the status line doesn’t count it.',
          });
          n.push({
            at: '.wl-row .btn',
            title: 'Every step opens in place',
            body: 'Uploading, reading, signing and watching happen inside the list, so a new starter never loses their place. The camera opens straight away on a phone, because the RSA card is in a wallet, not a folder.',
          });
        } else {
          n.push({
            at: '.wl-group',
            title: 'Small plan: no onboarding gate',
            body: 'Documents, policies and training checklists are part of Pro. On Small a new starter only checks their details and availability, and can be rostered straight away.',
          });
        }
        n.push({
          at: '.ob-proto',
          title: 'Why Ellie, not Mia',
          body: 'The employee persona finished onboarding long ago, so this screen borrows Ellie, who starts next Thursday, to show the real state of a new starter.',
        });
        return n;
      }
      var tl = ctx.role === 'tl';
      return [
        {
          at: 'h1',
          title: tl
            ? 'Floor lead, said plainly'
            : 'Venue manager, said plainly',
          body: tl
            ? 'Team leaders get a different screen from managers, because the line between them is the thing people get wrong: a team leader edits, a manager publishes.'
            : 'The heading names the role and who gave it. A manager joining an existing café wants to know what Tess has trusted them with.',
        },
        {
          at: '[data-note="access"]',
          title: 'What you can and can’t do',
          body:
            'New ' +
            (tl ? 'team leaders' : 'managers') +
            ' worry about breaking something. A plain list of what the role can do, and what goes to someone else, answers that before they start clicking.',
        },
        {
          at: '#wl-lmob',
          title: 'Confirm, don’t collect',
          body: 'Tess already typed the mobile number. This only asks for a check, because a wrong number means missed swap requests.',
        },
        {
          at: '[data-note="noti"]',
          title: 'Choose the noise up front',
          body: 'Summaries by email, everything else in the app. The defaults are sensible and the table makes the choice visible once, instead of burying it in settings.',
        },
        {
          at: '[data-note="tour"]',
          title: 'Learn by doing',
          body: 'Show me around opens the role’s own Getting around checklist on Today. Each step ticks off when they do the real thing.',
        },
      ];
    },
  });

  function task(id) {
    var list = D.onboarding.ellie.tasks;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function markDone(id) {
    var t = task(id);
    if (t) t.done = true;
    if (MS.planHas('hr') && !left().length) {
      var p = MS.person(ELLIE);
      if (p) p.status = 'active';
    }
  }
  function toastLeft(verb) {
    var n = left().length;
    MS.toast(
      verb +
        '. ' +
        (n
          ? n +
            ' thing' +
            (n === 1 ? '' : 's') +
            ' left before you can be rostered.'
          : 'That’s everything. Jordan can put you on the roster now.'),
    );
  }
  /* reading to the end of the box unlocks signing, the same rule as the full policy page */
  function trackBox(ctx, box) {
    var W = ctx.local.ellie;
    var id = box.getAttribute('data-id');
    function check() {
      if (W.readEnd === id) return;
      if (box.scrollTop + box.clientHeight >= box.scrollHeight - 8) {
        W.readEnd = id;
        var form = document.getElementById('wl-sign');
        if (!form) return;
        form.classList.remove('wl-locked');
        if (!MS.readOnly()) {
          Array.prototype.forEach.call(
            form.querySelectorAll('input, button'),
            function (el) {
              el.disabled = false;
            },
          );
        }
        var h = document.getElementById('wl-sign-hint');
        if (h) h.textContent = 'You’ve reached the end.';
      }
    }
    box.addEventListener('scroll', check, { passive: true });
    setTimeout(check, 30);
  }
})();
