/* Availability. Staff paint their usual week on a grid (drag across the
   hours, or tap a day) and list one-off dates separately. Managers see who
   can work on each day of next week, on the same 6am to 11pm scale as the
   roster, while they build it. States are told apart by fill, not colour:
   available is solid, prefer not is hatched, can't is empty. */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var F = MS.fmt;
  var Q = MS.q;
  var ui = MS.ui;
  var esc = MS.esc;

  MS.css(
    'availability',
    [
      '.avl-layout{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:32px;align-items:start}',
      '.avl-main{display:flex;flex-direction:column;gap:14px;min-width:0;max-width:640px}',
      '.avl-side{display:flex;flex-direction:column;gap:22px;min-width:0}',
      '.avl-bar{display:flex;gap:10px 16px;align-items:center;flex-wrap:wrap}',
      '.avl-bar .seg button{gap:7px}',
      '.avl-sw{width:14px;height:14px;border-radius:2px;border:1px solid var(--ink-3);display:inline-block;flex:none}',
      '.avl-sw.s2{background:var(--ink-2);border-color:var(--ink-2)}',
      '.avl-sw.s1{background-color:var(--sheet);background-image:repeating-linear-gradient(135deg,var(--ink-3) 0 1.5px,transparent 1.5px 4.5px)}',
      '.avl-sw.s0{background:var(--sheet)}',
      '.seg [aria-pressed="true"] .avl-sw{border-color:var(--sheet);background-color:transparent}',
      '.seg [aria-pressed="true"] .avl-sw.s2{background:var(--sheet)}',
      '.seg [aria-pressed="true"] .avl-sw.s1{background-image:repeating-linear-gradient(135deg,var(--sheet) 0 1.5px,transparent 1.5px 4.5px)}',
      '.avl-grid{display:grid;grid-template-columns:46px repeat(7,minmax(0,1fr));border:1px solid var(--rule-2);border-radius:var(--r-3);background:var(--sheet);overflow:hidden;user-select:none;-webkit-user-select:none}',
      '.avl-corner{border-bottom:1px solid var(--rule-2);background:var(--sheet-2)}',
      '.avl-day{border:0;border-bottom:1px solid var(--rule-2);border-left:1px solid var(--rule);background:var(--sheet-2);height:34px;font-size:var(--t-sm);font-weight:650;color:var(--ink);padding:0}',
      '.avl-day:hover{background:var(--sheet-3)}',
      '.avl-hr{font-size:11px;color:var(--ink-3);text-align:right;padding:0 6px 0 0;height:22px;line-height:22px;font-variant-numeric:tabular-nums;white-space:nowrap;border-top:1px solid var(--rule)}',
      '.avl-hr.first{border-top:0}',
      '.avl-c{display:block;height:22px;border:0;border-left:1px solid var(--rule);border-top:1px solid var(--rule);padding:0;margin:0;background:var(--sheet);touch-action:none;cursor:crosshair;min-width:0}',
      '.avl-c.first{border-top:0}',
      '.avl-c.s2{background:var(--ink-2);border-top-color:var(--ink-2)}',
      '.avl-c.s1{background-color:var(--sheet);background-image:repeating-linear-gradient(135deg,var(--ink-3) 0 1.5px,transparent 1.5px 6px)}',
      '.avl-c:focus-visible{outline:2px solid var(--hi);outline-offset:-2px;box-shadow:inset 0 0 0 3px var(--ink);position:relative;z-index:1}',
      '.avl-c[disabled]{cursor:not-allowed}',
      '.avl-sum{font-size:var(--t-md);font-weight:600}',
      '.avl-how{font-size:var(--t-sm);color:var(--ink-3)}',
      '.avl-save{display:flex;flex-direction:column;gap:10px}',
      '.avl-status{font-size:var(--t-sm);color:var(--ink-2)}',
      '.avl-status.dirty{color:var(--wait);font-weight:650}',
      '.avl-ex .li-title{font-variant-numeric:tabular-nums}',
      '.avl-err{color:var(--pen);font-size:var(--t-sm);font-weight:600}',
      /* team view */
      '.avl-days{flex-wrap:wrap}',
      '.avl-team{border:1px solid var(--rule);border-radius:var(--r-3);background:var(--sheet);padding:8px 14px 10px}',
      '.avl-scale,.avl-trow{display:grid;grid-template-columns:150px minmax(0,1fr);align-items:center;gap:0 10px}',
      '.avl-scale{height:22px;border-bottom:1px solid var(--rule);margin-bottom:4px}',
      '.avl-ticks{position:relative;height:100%;font-size:var(--t-xs);color:var(--ink-3)}',
      '.avl-ticks span{position:absolute;top:2px;transform:translateX(-2px);white-space:nowrap}',
      '.avl-grp{font-weight:700;font-size:var(--t-sm);color:var(--ink-2);padding:10px 0 4px}',
      '.avl-trow{min-height:34px}',
      '.avl-tname{display:flex;flex-direction:column;line-height:1.2;min-width:0;font-size:var(--t-sm);font-weight:600}',
      '.avl-tname a{text-decoration-color:transparent;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.avl-tname a:hover{text-decoration-color:var(--ink)}',
      '.avl-tname span{font-size:var(--t-xs);font-weight:500;color:var(--ink-3)}',
      '.avl-track{position:relative;height:22px;background-image:linear-gradient(90deg,var(--rule) 1px,transparent 1px);background-size:calc(100% / 17) 100%;border-radius:2px}',
      '.avl-seg{position:absolute;top:3px;bottom:3px;border-radius:2px}',
      '.avl-seg.s2{background:var(--ink-2)}',
      '.avl-seg.s1{background-color:var(--sheet);background-image:repeating-linear-gradient(135deg,var(--ink-3) 0 1.5px,transparent 1.5px 5px);box-shadow:inset 0 0 0 1px var(--ink-3)}',
      '.avl-shift{position:absolute;top:-1px;bottom:-1px;border:2px dashed var(--ink);border-radius:3px;background:transparent}',
      '.avl-shift.out{border-color:var(--wait)}',
      '.avl-clash{color:var(--wait);font-weight:600}',
      '.avl-legend{display:flex;gap:6px 16px;flex-wrap:wrap;font-size:var(--t-sm);color:var(--ink-2)}',
      '.avl-legend span{display:inline-flex;gap:6px;align-items:center}',
      '.avl-legend .avl-shift-k{width:18px;height:12px;border:2px dashed var(--ink);border-radius:2px;display:inline-block}',
      '@container app (max-width:760px){',
      '.avl-layout{grid-template-columns:minmax(0,1fr);gap:24px}',
      '.avl-grid{grid-template-columns:38px repeat(7,minmax(0,1fr))}',
      '.avl-hr{font-size:10.5px;padding-right:4px;height:24px;line-height:24px}',
      '.avl-c{height:24px}',
      '.avl-day{height:40px}',
      '.avl-scale,.avl-trow{grid-template-columns:92px minmax(0,1fr)}',
      '.avl-team{padding:6px 10px 8px}',
      '.avl-ticks span.odd{display:none}',
      '}',
    ].join('\n'),
  );

  var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var DAYS_LONG = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];
  var STATE = ['can’t work', 'prefer not', 'available'];
  var MODES = [
    [2, 'Available'],
    [1, 'Prefer not'],
    [0, 'Can’t'],
  ];

  /* Weekly patterns for everyone except Mia (who has hers in data.js), so the
     team view and the swap checks have something real to read. Each day lists
     ranges in 24-hour time: '6-16' is 6am to 4pm, a leading ~ marks hours
     they'd rather not work, and an empty string means they can't. */
  var SPEC = {
    tess: ['~9-17', '~9-17', '~9-17', '~9-17', '~9-17', '9-17', '~9-17'],
    jordan: ['6-16', '6-16', '6-16', '6-16', '6-16', '6-23', ''],
    sam: [
      '6-16 ~16-19',
      '6-16 ~16-19',
      '6-16 ~16-19',
      '6-16 ~16-19',
      '6-16 ~16-19',
      '6-16',
      '',
    ],
    sara: ['6-16', '6-16', '6-16', '6-16', '6-16', '6-16', ''],
    alex: [
      '6-16 ~16-22',
      '6-16 ~16-22',
      '6-16 ~16-22',
      '6-16 ~16-22',
      '6-16 ~16-22',
      '6-16 ~16-22',
      '6-16 ~16-22',
    ],
    ben: ['6-16', '6-16', '6-16', '6-16', '6-16', '6-16', '6-16'],
    ellie: ['6-15', '6-15', '6-15', '6-15', '6-15', '7-15', ''],
    leo: ['6-15', '6-15', '6-15', '6-15', '6-15', '6-23', '6-15'],
    josh: ['6-15', '', '6-15', '', '15-23', '6-23', '6-15'],
    hamish: ['8-16', '8-16', '8-16', '8-16', '', '8-16', ''],
    noah: ['', '', '8-16', '~8-16', '8-16', '8-16', '8-16'],
    omar: ['8-17', '8-17', '8-17', '8-17', '8-17', '8-17', ''],
    priya: ['9-17', '9-17', '', '9-17', '9-17', '7-17', '7-17'],
    ruby: ['15-20', '15-20', '15-20', '15-20', '8-18', '8-17', '8-17'],
    chloe: ['9-17', '9-17', '9-17', '', '9-23', '15-23', ''],
    grace: ['', '9-17', '9-17', '9-17', '16-23', '6-23', '8-17'],
  };
  function fromSpec(days) {
    return days.map(function (d) {
      var row = [];
      for (var i = 0; i < 17; i++) row.push(0);
      d.split(' ')
        .filter(Boolean)
        .forEach(function (part) {
          var v = part.charAt(0) === '~' ? 1 : 2;
          var r = part.replace('~', '').split('-');
          for (var h = +r[0]; h < +r[1]; h++)
            if (h >= 6 && h < 23) row[h - 6] = v;
        });
      return row;
    });
  }
  Object.keys(SPEC).forEach(function (id) {
    if (!D.availability[id])
      D.availability[id] = {
        pattern: fromSpec(SPEC[id]),
        repeat: 'weekly',
        exceptions: [],
      };
  });

  function copy(p) {
    return p.map(function (row) {
      return row.slice();
    });
  }
  function hourLabel(h) {
    var hh = h + 6;
    return hh === 12 ? '12pm' : hh > 12 ? hh - 12 + 'pm' : hh + 'am';
  }
  function period(h) {
    return h < 6 ? 'morning' : h < 11 ? 'afternoon' : 'evening';
  }
  function list(words) {
    if (words.length < 2) return words.join('');
    return words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1];
  }

  /* "About 56 hours a week, mostly mornings and afternoons, with Mon and Wed evenings." */
  function summarise(pat) {
    var avail = 0;
    var prefer = 0;
    var by = { morning: 0, afternoon: 0, evening: 0 };
    var perDay = DAYS.map(function () {
      return { morning: 0, afternoon: 0, evening: 0 };
    });
    pat.forEach(function (row, d) {
      row.forEach(function (v, h) {
        if (v === 2) {
          avail += 1;
          by[period(h)] += 1;
          perDay[d][period(h)] += 1;
        } else if (v === 1) prefer += 1;
      });
    });
    if (!avail)
      return prefer
        ? 'No hours marked as available yet, and ' +
            prefer +
            ' you’d rather not work.'
        : 'Nothing marked yet. Drag across the grid to paint the hours you can work.';
    var order = ['morning', 'afternoon', 'evening'].sort(function (a, b) {
      return by[b] - by[a];
    });
    var main = [order[0]];
    var extra = '';
    order.slice(1).forEach(function (p) {
      var share = by[p] / avail;
      if (share < 0.08) return;
      var days = DAYS.filter(function (n, d) {
        return perDay[d][p] >= 3;
      });
      if (days.length && days.length <= 3 && share < 0.3)
        extra += ', with ' + list(days) + ' ' + p + 's';
      else if (share >= 0.25) main.push(p);
    });
    var off = DAYS.filter(function (n, d) {
      return pat[d].indexOf(2) === -1;
    });
    return (
      'About ' +
      avail +
      ' hours a week, mostly ' +
      list(
        main.map(function (p) {
          return p + 's';
        }),
      ) +
      extra +
      '.' +
      (off.length && off.length < 7
        ? ' ' + list(off) + (off.length === 1 ? ' is' : ' are') + ' off.'
        : '') +
      (prefer ? ' ' + prefer + ' more hours marked prefer not.' : '')
    );
  }

  /* ------------------------------------------------------------ editor state */
  function state(ctx) {
    var me = ctx.me.id;
    var L = ctx.local;
    if (L.who !== me) {
      var a = D.availability[me] || {
        pattern: fromSpec(['', '', '', '', '', '', '']),
        repeat: 'weekly',
        exceptions: [],
      };
      D.availability[me] = a;
      a.exceptions = a.exceptions || [];
      L.who = me;
      L.weeks = [copy(a.pattern), copy(a.pattern2 || a.pattern)];
      L.repeat = a.repeat || 'weekly';
      L.wk = 0;
      L.mode = 2;
      L.dirty = false;
      L.cell = [0, 0];
      L.savedAt = null;
    }
    return L;
  }
  function current(L) {
    return L.weeks[L.repeat === 'fortnightly' ? L.wk : 0];
  }
  function cellLabel(d, h, v) {
    return (
      DAYS_LONG[d] +
      ' ' +
      hourLabel(h) +
      ' to ' +
      hourLabel(h + 1) +
      ', ' +
      STATE[v]
    );
  }
  function statusText(L) {
    if (MS.readOnly()) return 'Read-only while Minishift is paused.';
    if (L.dirty) return 'Unsaved changes';
    return L.savedAt ? 'Saved ' + L.savedAt : 'No changes yet';
  }

  function grid(ctx, L) {
    var pat = current(L);
    var ro = MS.readOnly();
    var html = '<span class="avl-corner" aria-hidden="true"></span>';
    DAYS.forEach(function (n, d) {
      html +=
        '<button type="button" class="avl-day" data-act="paint-day" data-d="' +
        d +
        '" aria-label="Paint all of ' +
        DAYS_LONG[d] +
        ' as ' +
        MODES.filter(function (m) {
          return m[0] === L.mode;
        })[0][1].toLowerCase() +
        '"' +
        (ro ? ' disabled' : '') +
        '>' +
        n +
        '</button>';
    });
    for (var h = 0; h < 17; h++) {
      html +=
        '<span class="avl-hr' +
        (h === 0 ? ' first' : '') +
        '" aria-hidden="true">' +
        hourLabel(h) +
        '</span>';
      for (var d = 0; d < 7; d++) {
        var v = pat[d][h];
        var focus = L.cell[0] === d && L.cell[1] === h;
        html +=
          '<button type="button" class="avl-c s' +
          v +
          (h === 0 ? ' first' : '') +
          '" data-d="' +
          d +
          '" data-h="' +
          h +
          '" tabindex="' +
          (focus ? 0 : -1) +
          '" aria-label="' +
          cellLabel(d, h, v) +
          '"' +
          (ro ? ' disabled' : '') +
          '></button>';
      }
    }
    return (
      '<div class="avl-grid" role="group" aria-label="Your usual week, 6am to 11pm" aria-describedby="avl-how" data-tour="avail-grid" data-note="grid">' +
      html +
      '</div>' +
      '<p class="avl-how" id="avl-how">Drag over the hours to paint them, or tap a day to paint all of it. Painting over the same state clears it. With a keyboard, use the arrow keys to move and Space to paint.</p>'
    );
  }

  function exceptions(ctx) {
    var a = D.availability[ctx.me.id];
    var ro = MS.readOnly();
    var ex = (a.exceptions || []).slice().sort(function (x, y) {
      return x.from.localeCompare(y.from);
    });
    return (
      '<section class="stack" data-note="exceptions" aria-labelledby="avl-ex-h"><div class="section-head"><h2 id="avl-ex-h">Dates that are different</h2></div>' +
      (ex.length
        ? '<ul class="list avl-ex">' +
          ex
            .map(function (e) {
              var i = a.exceptions.indexOf(e);
              var when =
                e.from === e.to
                  ? F.day(e.from)
                  : F.day(e.from) + ' to ' + F.day(e.to);
              return (
                '<li><span class="li-main"><span class="li-title" style="display:block">' +
                when +
                '</span><span class="li-sub">' +
                esc(e.text) +
                '. ' +
                (e.kind === 'all' ? 'Can’t work at all.' : 'Part of the day.') +
                '</span></span><button class="btn sm quiet" type="button" data-act="remove-date" data-i="' +
                i +
                '" aria-label="Remove ' +
                esc(when) +
                '"' +
                (ro ? ' disabled' : '') +
                '>Remove</button></li>'
              );
            })
            .join('') +
          '</ul>'
        : '<p class="small muted">Nothing yet. Add a wedding, exams or a trip so you aren’t rostered on those days.</p>') +
      '<div><button class="btn sm" type="button" data-act="add-date"' +
      (ro ? ' disabled' : '') +
      '>' +
      MS.icon('plus', 'sm') +
      'Add a date</button></div>' +
      '<p class="small faint">Dates save as soon as you add them.</p></section>'
    );
  }

  function editor(ctx, tabs) {
    var L = state(ctx);
    var ro = MS.readOnly();
    var pat = current(L);
    var manager = ctx.manager;
    var paint =
      '<span class="seg" role="group" aria-label="Paint" data-note="paint">' +
      MODES.map(function (m) {
        return (
          '<button type="button" data-act="mode" data-v="' +
          m[0] +
          '" aria-pressed="' +
          (L.mode === m[0]) +
          '"><span class="avl-sw s' +
          m[0] +
          '" aria-hidden="true"></span>' +
          m[1] +
          '</button>'
        );
      }).join('') +
      '</span>';
    var repeat =
      '<span class="seg" role="group" aria-label="Repeats"><button type="button" data-act="repeat" data-v="weekly" aria-pressed="' +
      (L.repeat === 'weekly') +
      '">Every week</button><button type="button" data-act="repeat" data-v="fortnightly" aria-pressed="' +
      (L.repeat === 'fortnightly') +
      '">Every fortnight</button></span>';
    var weeks =
      L.repeat === 'fortnightly'
        ? '<div class="avl-bar"><span class="seg" role="group" aria-label="Which week"><button type="button" data-act="wk" data-v="0" aria-pressed="' +
          (L.wk === 0) +
          '">Week 1, from Mon 5 Oct</button><button type="button" data-act="wk" data-v="1" aria-pressed="' +
          (L.wk === 1) +
          '">Week 2, from Mon 12 Oct</button></span>' +
          (L.wk === 1 && !ro
            ? '<button class="btn sm quiet" type="button" data-act="copy-wk">Copy week 1</button>'
            : '') +
          '</div>'
        : '';
    var side =
      '<div class="sheet pad avl-save"><span class="avl-status' +
      (L.dirty ? ' dirty' : '') +
      '" id="avl-status" role="status">' +
      statusText(L) +
      '</span>' +
      '<div class="row"><button class="btn primary" type="button" data-act="save"' +
      (ro ? ' disabled' : '') +
      '>Save availability</button>' +
      (L.dirty && !ro
        ? '<button class="btn quiet" type="button" data-act="reset">Undo changes</button>'
        : '') +
      '</div>' +
      '<span class="small muted">' +
      (manager
        ? 'Used the next time a roster is built or filled.'
        : esc(MS.first('jordan')) +
          ' sees this when building the next roster.') +
      '</span></div>' +
      '<div data-note="published">' +
      ui.callout(
        '',
        'info',
        'Published shifts don’t move',
        'Changing your availability only affects rosters that haven’t been published. If you can’t work a shift you already have, swap it.',
        manager
          ? ''
          : '<a class="btn sm" href="' + MS.link('market') + '">Swaps</a>',
      ) +
      '</div>' +
      exceptions(ctx);
    return (
      '<div class="page">' +
      ui.ph({
        title: 'Availability',
        sub: manager
          ? 'Your own usual week. It’s used the same way as everyone else’s.'
          : 'When you can usually work. Shifts are only suggested inside these hours.',
      }) +
      (tabs || '') +
      (ro
        ? '<div style="margin-bottom:16px">' +
          ui.callout(
            '',
            'lock',
            'Read-only',
            'Minishift is paused for ' +
              esc(D.company.name) +
              ', so availability can’t be changed. ' +
              (ctx.role === 'admin'
                ? 'Restart it in Billing.'
                : esc(MS.name('tess')) + ' can restart it.'),
          ) +
          '</div>'
        : '') +
      '<div class="avl-layout"><div class="avl-main">' +
      '<div class="avl-bar">' +
      paint +
      repeat +
      '</div>' +
      weeks +
      grid(ctx, L) +
      '<p class="avl-sum" id="avl-sum" aria-live="polite" data-note="summary">' +
      esc(summarise(pat)) +
      '</p>' +
      '</div><div class="avl-side">' +
      side +
      '</div></div></div>'
    );
  }

  /* ------------------------------------------------------------ team (managers) */
  function runs(row) {
    var out = [];
    var i = 0;
    while (i < row.length) {
      var v = row[i];
      var j = i;
      while (j < row.length && row[j] === v) j++;
      if (v) out.push({ v: v, from: i, len: j - i });
      i = j;
    }
    return out;
  }
  function pctOf(t) {
    var p = t.split(':');
    return Math.max(
      0,
      Math.min(100, ((+p[0] * 60 + +p[1] - 360) / 1020) * 100),
    );
  }
  function reasonFor(pid, date, un) {
    var p = MS.person(pid);
    var a = D.availability[pid];
    var ex =
      a && a.exceptions
        ? a.exceptions.filter(function (e) {
            return e.from <= date && e.to >= date;
          })[0]
        : null;
    if (un === 'Unavailable')
      return ex ? esc(ex.text) : 'Marked ' + F.day(date) + ' as unavailable';
    if (un === 'Not ready yet')
      return 'Still onboarding, starts ' + F.day(p.start);
    if (un) return 'Last day is ' + F.day(p.lastDay);
    return 'Doesn’t work ' + F.dowLong(date) + 's';
  }
  function teamView(ctx, tabs) {
    var dates = Q.weekDates('next');
    var sel =
      ctx.local.day && dates.indexOf(ctx.local.day) !== -1
        ? ctx.local.day
        : dates[0];
    var di = DAYS.indexOf(F.dow(sel));
    var picker =
      '<span class="seg avl-days" role="group" aria-label="Day" data-note="days">' +
      dates
        .map(function (d) {
          return (
            '<button type="button" data-act="team-day" data-v="' +
            d +
            '" aria-pressed="' +
            (d === sel) +
            '">' +
            F.dow(d) +
            ' ' +
            F.dnum(d) +
            '</button>'
          );
        })
        .join('') +
      '</span>';
    var can = [];
    var cant = [];
    D.people.forEach(function (p) {
      var un = MS.unavailable(p.id, sel);
      var a = D.availability[p.id];
      var row = a && a.pattern ? a.pattern[di] : null;
      if (un || !row || (row.indexOf(2) === -1 && row.indexOf(1) === -1))
        cant.push({ p: p, why: reasonFor(p.id, sel, un) });
      else can.push({ p: p, row: row });
    });
    var shifts = Q.shiftsOn(sel);
    var ticks = '';
    for (var h = 0; h <= 15; h += 3)
      ticks +=
        '<span class="' +
        (h % 6 ? 'odd' : '') +
        '" style="left:' +
        ((h / 17) * 100).toFixed(2) +
        '%">' +
        hourLabel(h) +
        '</span>';
    var outside = 0;
    var body = D.company.positions
      .map(function (pos) {
        var here = can.filter(function (c) {
          return c.p.position === pos;
        });
        if (!here.length) return '';
        return (
          '<div class="avl-grp">' +
          pos +
          '</div>' +
          here
            .map(function (c) {
              var segs = runs(c.row)
                .map(function (r) {
                  return (
                    '<span class="avl-seg s' +
                    r.v +
                    '" style="left:' +
                    ((r.from / 17) * 100).toFixed(2) +
                    '%;width:' +
                    ((r.len / 17) * 100).toFixed(2) +
                    '%"></span>'
                  );
                })
                .join('');
              var mine = shifts.filter(function (s) {
                return s.person === c.p.id;
              });
              var marks = mine
                .map(function (s) {
                  var fit = MS.shiftKit ? MS.shiftKit.fit(c.p.id, s) : 2;
                  if (fit === 0) outside += 1;
                  var l = pctOf(s.start);
                  return (
                    '<span class="avl-shift' +
                    (fit === 0 ? ' out' : '') +
                    '" style="left:' +
                    l.toFixed(2) +
                    '%;width:' +
                    (pctOf(s.end) - l).toFixed(2) +
                    '%" title="Pencilled in ' +
                    F.range(s) +
                    (fit === 0 ? ', outside their availability' : '') +
                    '"></span>'
                  );
                })
                .join('');
              var label =
                esc(MS.name(c.p.id)) +
                ': ' +
                runs(c.row)
                  .map(function (r) {
                    return (
                      (r.v === 2 ? 'available ' : 'prefers not ') +
                      hourLabel(r.from) +
                      ' to ' +
                      hourLabel(r.from + r.len)
                    );
                  })
                  .join(', ') +
                (mine.length
                  ? '. Pencilled in ' + mine.map(F.range).join(', ')
                  : '');
              return (
                '<div class="avl-trow"><span class="avl-tname"><a href="' +
                MS.link('people', 'person', c.p.id) +
                '">' +
                esc(MS.short(c.p.id)) +
                '</a><span>' +
                esc(c.p.type) +
                '</span></span><div class="avl-track" role="img" aria-label="' +
                label +
                '">' +
                segs +
                marks +
                '</div></div>'
              );
            })
            .join('')
        );
      })
      .join('');
    var open = shifts.filter(function (s) {
      return !s.person;
    }).length;
    var booked = cant
      .filter(function (c) {
        return shifts.some(function (s) {
          return s.person === c.p.id;
        });
      })
      .map(function (c) {
        return c.p.first;
      });
    var named = cant.filter(function (c) {
      return c.why.indexOf('Doesn’t work') !== 0;
    });
    var sentence =
      F.dayLong(sel) +
      (sel === '2026-10-05' ? ', Labour Day' : '') +
      ': ' +
      can.length +
      ' people can work some of the day.' +
      (named.length
        ? ' ' +
          list(
            named.map(function (c) {
              return c.p.first;
            }),
          ) +
          (named.length === 1 ? ' is' : ' are') +
          ' out.'
        : '') +
      (open
        ? ' ' +
          open +
          ' open ' +
          (open === 1 ? 'shift' : 'shifts') +
          ' on the draft.'
        : ' Every shift on the draft is filled.') +
      (outside
        ? ' ' +
          outside +
          ' pencilled-in ' +
          (outside === 1 ? 'shift falls' : 'shifts fall') +
          ' outside someone’s hours.'
        : '') +
      (booked.length
        ? ' ' +
          list(booked) +
          (booked.length === 1 ? ' is' : ' are') +
          ' pencilled in despite being out.'
        : '');
    var unav =
      '<section class="stack" data-note="unavail" aria-labelledby="avl-un-h"><div class="section-head"><h2 id="avl-un-h">Not available ' +
      F.day(sel) +
      '</h2><span class="sh-sub">' +
      cant.length +
      '</span></div>' +
      (cant.length
        ? '<ul class="list">' +
          cant
            .map(function (c) {
              var on = shifts.filter(function (s) {
                return s.person === c.p.id;
              });
              var clash = on.length
                ? '<span class="li-sub avl-clash" style="display:block">Pencilled in ' +
                  on.map(F.range).join(' and ') +
                  ' anyway. Check before publishing.</span>'
                : '';
              return (
                '<li>' +
                ui.av(c.p.id, 'sm') +
                '<span class="li-main"><a class="li-title" style="display:block" href="' +
                MS.link('people', 'person', c.p.id) +
                '">' +
                esc(MS.name(c.p.id)) +
                '</a><span class="li-sub">' +
                c.why +
                '</span>' +
                clash +
                '</span></li>'
              );
            })
            .join('') +
          '</ul>'
        : '<p class="small muted">Everyone can work some of the day.</p>') +
      '</section>';
    return (
      '<div class="page">' +
      ui.ph({
        title: 'Availability',
        sub: 'Who can work next week, from each person’s usual week and the dates they’ve added. Use it while you build the roster.',
        actions:
          '<a class="btn" href="' +
          MS.link('roster', 'next') +
          '">Open next week’s roster</a>',
      }) +
      (tabs || '') +
      '<div class="avl-bar" style="margin-bottom:14px">' +
      picker +
      '</div>' +
      '<p class="muted" style="margin-bottom:12px;max-width:72ch" data-note="team">' +
      esc(sentence) +
      '</p>' +
      '<div class="avl-layout"><div style="min-width:0"><div class="avl-team"><div class="avl-scale" aria-hidden="true"><span></span><div class="avl-ticks">' +
      ticks +
      '</div></div>' +
      body +
      '</div>' +
      '<div class="avl-legend" style="margin-top:10px"><span><span class="avl-sw s2"></span>Available</span><span><span class="avl-sw s1"></span>Prefer not</span><span><span class="avl-shift-k"></span>Pencilled-in shift</span></div></div>' +
      '<div class="avl-side">' +
      unav +
      '</div></div></div>'
    );
  }

  /* ------------------------------------------------------------ grid wiring */
  function wire(ctx, view) {
    var gridEl = view.querySelector('.avl-grid');
    if (!gridEl || MS.readOnly()) return;
    var L = ctx.local;
    var cells = [];
    Array.prototype.forEach.call(
      gridEl.querySelectorAll('.avl-c'),
      function (c) {
        var d = +c.getAttribute('data-d');
        var h = +c.getAttribute('data-h');
        cells[d] = cells[d] || [];
        cells[d][h] = c;
      },
    );
    var sumEl = view.querySelector('#avl-sum');
    var statusEl = view.querySelector('#avl-status');
    var painting = null;
    var anchor = null;
    var last = null;
    var before = null;

    function touched() {
      if (!L.dirty) {
        L.dirty = true;
        if (statusEl) {
          statusEl.textContent = statusText(L);
          statusEl.classList.add('dirty');
        }
      }
    }
    function paint(d, h, v) {
      var pat = current(L);
      if (d < 0 || d > 6 || h < 0 || h > 16 || pat[d][h] === v) return;
      pat[d][h] = v;
      var c = cells[d][h];
      c.className = 'avl-c s' + v + (h === 0 ? ' first' : '');
      c.setAttribute('aria-label', cellLabel(d, h, v));
      touched();
    }
    function refresh() {
      if (sumEl) sumEl.textContent = summarise(current(L));
    }
    function focusCell(d, h) {
      var prev = cells[L.cell[0]] && cells[L.cell[0]][L.cell[1]];
      if (prev) prev.tabIndex = -1;
      L.cell = [d, h];
      cells[d][h].tabIndex = 0;
      cells[d][h].focus({ preventScroll: true });
    }
    /* painting over the same state clears it, so one gesture can also erase */
    function valueFor(d, h) {
      var cur = current(L)[d][h];
      return cur === L.mode && L.mode !== 0 ? 0 : L.mode;
    }
    function at(e) {
      var el = document.elementFromPoint(e.clientX, e.clientY);
      var c = el && el.closest ? el.closest('.avl-c') : null;
      return c && gridEl.contains(c)
        ? [+c.getAttribute('data-d'), +c.getAttribute('data-h')]
        : null;
    }
    /* a drag paints the block between where it started and where the pointer
       is now, so dragging down a day paints those hours and dragging across
       days paints the same hours on each; cells outside go back to how they were */
    function block(p) {
      var d0 = Math.min(anchor[0], p[0]);
      var d1 = Math.max(anchor[0], p[0]);
      var h0 = Math.min(anchor[1], p[1]);
      var h1 = Math.max(anchor[1], p[1]);
      for (var d = 0; d < 7; d++) {
        for (var h = 0; h < 17; h++)
          paint(
            d,
            h,
            d >= d0 && d <= d1 && h >= h0 && h <= h1 ? painting : before[d][h],
          );
      }
    }

    gridEl.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var c = e.target.closest('.avl-c');
      if (!c) return;
      e.preventDefault();
      var d = +c.getAttribute('data-d');
      var h = +c.getAttribute('data-h');
      before = copy(current(L));
      painting = valueFor(d, h);
      anchor = [d, h];
      last = [d, h];
      paint(d, h, painting);
      focusCell(d, h);
      try {
        gridEl.setPointerCapture(e.pointerId);
      } catch (err) {
        /* capture isn't essential; moves inside the grid still paint */
      }
    });
    gridEl.addEventListener('pointermove', function (e) {
      if (painting === null) return;
      var p = at(e);
      if (!p || (p[0] === last[0] && p[1] === last[1])) return;
      block(p);
      last = p;
      L.cell = p;
    });
    /* re-render once the gesture ends, so Undo changes appears; focus stays on the last cell */
    function end() {
      if (painting === null) return;
      painting = null;
      anchor = null;
      before = null;
      refresh();
      L.refocus =
        '.avl-c[data-d="' + L.cell[0] + '"][data-h="' + L.cell[1] + '"]';
      MS.render();
    }
    gridEl.addEventListener('pointerup', end);
    gridEl.addEventListener('pointercancel', end);
    gridEl.addEventListener('lostpointercapture', end);
    gridEl.addEventListener('keydown', function (e) {
      var c = e.target.closest('.avl-c');
      if (!c) return;
      var d = +c.getAttribute('data-d');
      var h = +c.getAttribute('data-h');
      var moves = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        Home: [-d, 0],
        End: [6 - d, 0],
      };
      if (moves[e.key]) {
        e.preventDefault();
        var nd = Math.max(0, Math.min(6, d + moves[e.key][0]));
        var nh = Math.max(0, Math.min(16, h + moves[e.key][1]));
        if (e.shiftKey) paint(nd, nh, L.mode);
        focusCell(nd, nh);
        refresh();
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        paint(d, h, valueFor(d, h));
        refresh();
      }
    });
  }

  function isManagerTab(ctx) {
    return ctx.manager && ctx.p1 !== 'mine';
  }

  MS.page('availability', {
    roles: ['admin', 'manager', 'tl', 'employee'],
    title: 'Availability',
    render: function (ctx) {
      if (!ctx.manager) return editor(ctx);
      var tabs = ui.tabs(
        [
          {
            key: 'team',
            label: 'Team, next week',
            href: MS.link('availability'),
          },
          {
            key: 'mine',
            label: 'Your own',
            href: MS.link('availability', 'mine'),
          },
        ],
        isManagerTab(ctx) ? 'team' : 'mine',
      );
      return isManagerTab(ctx) ? teamView(ctx, tabs) : editor(ctx, tabs);
    },
    mount: function (ctx, view) {
      wire(ctx, view);
      var L = ctx.local;
      if (L.refocus) {
        var el = view.querySelector(L.refocus);
        L.refocus = null;
        if (el) el.focus({ preventScroll: true });
      }
    },
    actions: {
      mode: function (ctx, el) {
        ctx.local.mode = +el.getAttribute('data-v');
        ctx.local.refocus =
          '[data-act="mode"][data-v="' + ctx.local.mode + '"]';
        MS.render();
      },
      repeat: function (ctx, el) {
        var L = state(ctx);
        var v = el.getAttribute('data-v');
        if (L.repeat === v) return;
        L.repeat = v;
        L.wk = 0;
        L.dirty = true;
        L.refocus = '[data-act="repeat"][data-v="' + v + '"]';
        MS.render();
      },
      wk: function (ctx, el) {
        var L = state(ctx);
        L.wk = +el.getAttribute('data-v');
        L.refocus = '[data-act="wk"][data-v="' + L.wk + '"]';
        MS.render();
      },
      'copy-wk': function (ctx) {
        var L = state(ctx);
        L.weeks[1] = copy(L.weeks[0]);
        L.dirty = true;
        MS.render();
        MS.toast('Week 1 copied into week 2');
      },
      'paint-day': function (ctx, el) {
        if (MS.readOnly()) return;
        var L = state(ctx);
        var d = +el.getAttribute('data-d');
        var row = current(L)[d];
        var all = row.every(function (v) {
          return v === L.mode;
        });
        var v = all && L.mode !== 0 ? 0 : L.mode;
        for (var h = 0; h < 17; h++) row[h] = v;
        L.dirty = true;
        L.refocus = '.avl-day[data-d="' + d + '"]';
        MS.render();
      },
      reset: function (ctx) {
        ctx.local.who = null;
        state(ctx);
        MS.render();
        MS.toast('Changes undone. Your saved availability is back.');
      },
      save: function (ctx) {
        if (MS.readOnly()) return;
        var L = state(ctx);
        var a = D.availability[ctx.me.id];
        a.pattern = copy(L.weeks[0]);
        a.pattern2 = L.repeat === 'fortnightly' ? copy(L.weeks[1]) : null;
        a.repeat = L.repeat;
        L.dirty = false;
        L.savedAt = F.time(D.now.time) + ' today';
        MS.render();
        MS.toast(
          ctx.manager
            ? 'Saved. It’s used the next time a roster is built.'
            : 'Saved. ' +
                MS.first('jordan') +
                ' sees this when building the next roster.',
        );
        if (MS.tour) MS.tour.mark('avail-saved');
      },
      'team-day': function (ctx, el) {
        ctx.local.day = el.getAttribute('data-v');
        ctx.local.refocus =
          '[data-act="team-day"][data-v="' + ctx.local.day + '"]';
        MS.render();
      },
      'add-date': function () {
        if (MS.readOnly()) return;
        MS.modal({
          title: 'Add a date',
          sub: 'For one-off things like a wedding, exams or a trip. Your usual week stays as it is.',
          body:
            '<div class="row" style="gap:12px;align-items:flex-start"><div class="field grow"><label for="avl-from">From</label><input class="input" id="avl-from" type="date" min="' +
            D.now.date +
            '" value=""></div>' +
            '<div class="field grow"><label for="avl-to">To (optional)</label><input class="input" id="avl-to" type="date" min="' +
            D.now.date +
            '" value=""></div></div>' +
            '<fieldset class="stack" style="border:0;padding:0;margin:0"><legend class="small strong" style="margin-bottom:6px">How much of the day</legend>' +
            '<label class="option"><input type="radio" name="avl-kind" value="all" checked><span><span class="o-title" style="display:block">I can’t work at all</span><span class="o-sub">You won’t be rostered on these days.</span></span></label>' +
            '<label class="option"><input type="radio" name="avl-kind" value="part"><span><span class="o-title" style="display:block">Part of the day</span><span class="o-sub">Say which part below, and ' +
            esc(MS.first('jordan')) +
            ' works around it.</span></span></label></fieldset>' +
            '<div class="field"><label for="avl-note">What it’s for</label><input class="input" id="avl-note" placeholder="e.g. Brother’s graduation, afternoon only"><span class="f-hint">' +
            esc(MS.first('jordan')) +
            ' sees this on the roster for those days.</span></div>' +
            '<p class="avl-err" id="avl-err" role="alert" hidden></p>',
          foot: '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="add-date-go">Add date</button>',
        });
      },
      'add-date-go': function (ctx) {
        var from = (document.getElementById('avl-from') || {}).value || '';
        var to = (document.getElementById('avl-to') || {}).value || '';
        var note = (
          (document.getElementById('avl-note') || {}).value || ''
        ).trim();
        var kindEl = document.querySelector('input[name="avl-kind"]:checked');
        var err = document.getElementById('avl-err');
        function fail(msg, id) {
          if (err) {
            err.textContent = msg;
            err.hidden = false;
          }
          var f = document.getElementById(id);
          if (f) {
            f.setAttribute('aria-invalid', 'true');
            f.focus();
          }
        }
        if (!from) return fail('Choose the first date.', 'avl-from');
        if (to && to < from)
          return fail(
            'The last date is before the first. Check the dates.',
            'avl-to',
          );
        var a = D.availability[ctx.me.id];
        var e = {
          from: from,
          to: to || from,
          text:
            note ||
            (kindEl && kindEl.value === 'part' ? 'Part of the day' : 'Away'),
          kind: kindEl ? kindEl.value : 'all',
        };
        a.exceptions.push(e);
        if (e.kind === 'all') {
          for (var d = e.from; d <= e.to; d = F.addDays(d, 1)) {
            D.availability.unavailableOn[d] =
              D.availability.unavailableOn[d] || [];
            if (D.availability.unavailableOn[d].indexOf(ctx.me.id) === -1)
              D.availability.unavailableOn[d].push(ctx.me.id);
          }
        }
        MS.closeLayer();
        MS.render();
        MS.toast(
          'Added. ' +
            MS.first('jordan') +
            ' sees it on the roster for ' +
            (e.from === e.to
              ? F.day(e.from)
              : F.day(e.from) + ' to ' + F.day(e.to)) +
            '.',
        );
      },
      'remove-date': function (ctx, el) {
        if (MS.readOnly()) return;
        var a = D.availability[ctx.me.id];
        var i = +el.getAttribute('data-i');
        var removed = a.exceptions.splice(i, 1)[0];
        if (!removed) return;
        MS.render();
        MS.toast(
          'Removed ' +
            (removed.from === removed.to
              ? F.day(removed.from)
              : F.day(removed.from) + ' to ' + F.day(removed.to)),
          function () {
            a.exceptions.splice(i, 0, removed);
            MS.render();
          },
        );
      },
    },
    notes: function (ctx) {
      if (isManagerTab(ctx)) {
        return [
          {
            at: '[data-note="team"]',
            title: 'The day in one sentence',
            body: 'How many can work, who is out and how many shifts are still open. That’s the sum a manager does in their head before filling a day.',
          },
          {
            at: '.avl-team',
            title: 'Same scale as the roster',
            body: 'Bars run 6am to 11pm like the day timeline. A dashed box is a shift already pencilled in, and it turns amber if it falls outside that person’s hours. That isn’t a rule breach, so it never gets red pen, but it is worth a second look before publishing.',
          },
          {
            at: '[data-note="unavail"]',
            title: 'Unavailable is a list, not a gap',
            body: 'People who can’t work that day are listed with the reason: a date they added, onboarding, or a last day. An empty row is easy to miss; a name with a reason isn’t.',
          },
          {
            at: '[data-note="days"]',
            title: 'Next week only',
            body: 'This view exists to build the next roster. This week is already published, so its availability doesn’t change anything and isn’t offered.',
          },
        ];
      }
      return [
        {
          at: '[data-note="grid"]',
          title: 'Paint the week, don’t fill a form',
          body: 'Availability is a shape, not a list of times. A start and end time per day can’t say "mornings, but evenings on Monday". Dragging across the hours paints them in one move, on a phone or a laptop.',
        },
        {
          at: '[data-note="paint"]',
          title: 'Fill patterns, not colours',
          body: 'Available is solid, prefer not is hatched and can’t is empty. The three states read in greyscale and for people who can’t tell colours apart, and no new colour joins the palette.',
        },
        {
          at: '[data-note="summary"]',
          title: 'Read it back in words',
          body: 'A live sentence under the grid says what you painted. It catches the slip where a whole morning got painted by accident.',
        },
        {
          at: '[data-note="published"]',
          title: 'Published shifts stay put',
          body: 'Changing availability never moves a shift that’s already published, because someone has planned around it. The page says so, and points to Swaps.',
        },
        {
          at: '[data-note="exceptions"]',
          title: 'One-off dates sit beside the pattern',
          body: 'A wedding or exams don’t belong in the usual week. Dates are listed separately, save straight away, and show on the roster only on those days.',
        },
      ];
    },
  });
})();
