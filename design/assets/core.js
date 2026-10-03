/* Minishift redesign prototype: core.
   Router, app shell, overlays, design notes and the prototype bar.
   Classic script (no modules) so the prototype also opens from file://.
   Routes are bare hash tokens: #<role>.<page>[.<param>[.<param>]]
   e.g. #manager.policies.receipts.allergen, #employee.training.watch.milk */
(function () {
  'use strict';

  var MS = (window.MS = window.MS || {});
  var D = MS.data;

  MS.ROLES = ['admin', 'manager', 'tl', 'employee'];
  MS.ROLE_LABEL = {
    admin: 'Owner',
    manager: 'Manager',
    tl: 'Team leader',
    employee: 'Employee',
  };
  MS.pages = {};
  MS.local = {};
  MS.actions = {};

  /* ---------------------------------------------------------------- storage */
  var STORE_KEY = 'minishift-redesign-v1';
  function load() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }
  function save() {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(MS.state));
    } catch (e) {
      /* private window or blocked storage: the prototype still works, it just forgets */
    }
  }
  var saved = load();
  MS.state = {
    role:
      saved.role && MS.ROLES.indexOf(saved.role) !== -1
        ? saved.role
        : 'manager',
    device: saved.device || 'auto',
    theme: saved.theme || 'system',
    notes: !!saved.notes,
    plan: saved.plan || 'pro',
    monitor: !!saved.monitor,
    tour: saved.tour || {},
  };
  MS.save = save;

  /* ---------------------------------------------------------------- helpers */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  MS.esc = esc;

  MS.icon = function (name, cls) {
    return (
      '<svg class="i' +
      (cls ? ' ' + cls : '') +
      '" aria-hidden="true"><use href="#i-' +
      name +
      '"></use></svg>'
    );
  };

  /* people */
  var byPerson = {};
  D.people.forEach(function (p) {
    byPerson[p.id] = p;
  });
  MS.person = function (id) {
    return byPerson[id] || null;
  };
  MS.name = function (id) {
    var p = byPerson[id];
    return p ? p.first + ' ' + p.last : 'Unknown';
  };
  MS.first = function (id) {
    var p = byPerson[id];
    return p ? p.first : 'Unknown';
  };
  MS.short = function (id) {
    var p = byPerson[id];
    return p ? p.first + ' ' + p.last.charAt(0) + '.' : 'Unknown';
  };
  function tint(id) {
    var h = 0;
    for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997;
    return (h % 5) + 1;
  }

  /* ---------------------------------------------------------------- dates and times */
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var DOW_LONG = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  var MON = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  var MON_LONG = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  function parseDate(d) {
    var p = d.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2], 12, 0, 0);
  }
  function iso(dt) {
    return (
      dt.getFullYear() +
      '-' +
      String(dt.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(dt.getDate()).padStart(2, '0')
    );
  }
  function mins(t) {
    var p = t.split(':');
    return +p[0] * 60 + +p[1];
  }
  var F = {
    time: function (t) {
      var m = mins(t);
      var h = Math.floor(m / 60) % 24;
      var mm = m % 60;
      var ap = h < 12 ? 'am' : 'pm';
      var h12 = h % 12 === 0 ? 12 : h % 12;
      return h12 + (mm ? ':' + String(mm).padStart(2, '0') : '') + ap;
    },
    range: function (s) {
      return F.time(s.start) + '–' + F.time(s.end);
    },
    hours: function (s) {
      var a = mins(s.start);
      var b = mins(s.end);
      if (b <= a) b += 1440;
      return (b - a) / 60;
    },
    h: function (n) {
      var r = Math.round(n * 10) / 10;
      return (r % 1 === 0 ? r.toFixed(0) : r.toFixed(1)) + 'h';
    },
    dow: function (d) {
      return DOW[parseDate(d).getDay()];
    },
    dowLong: function (d) {
      return DOW_LONG[parseDate(d).getDay()];
    },
    dnum: function (d) {
      return String(parseDate(d).getDate());
    },
    day: function (d) {
      var dt = parseDate(d);
      return DOW[dt.getDay()] + ' ' + dt.getDate() + ' ' + MON[dt.getMonth()];
    },
    dayLong: function (d) {
      var dt = parseDate(d);
      return (
        DOW_LONG[dt.getDay()] +
        ' ' +
        dt.getDate() +
        ' ' +
        MON_LONG[dt.getMonth()]
      );
    },
    date: function (d) {
      var dt = parseDate(d);
      return dt.getDate() + ' ' + MON[dt.getMonth()] + ' ' + dt.getFullYear();
    },
    short: function (d) {
      var dt = parseDate(d);
      return dt.getDate() + ' ' + MON[dt.getMonth()];
    },
    stamp: function (isoStr) {
      if (!isoStr) return '';
      var d = isoStr.slice(0, 10);
      var t = isoStr.slice(11, 16);
      return F.day(d) + ', ' + F.time(t);
    },
    rel: function (d) {
      var diff = Math.round((parseDate(d) - parseDate(D.now.date)) / 86400000);
      if (diff === 0) return 'Today';
      if (diff === 1) return 'Tomorrow';
      if (diff === -1) return 'Yesterday';
      if (diff > 1 && diff < 7) return 'In ' + diff + ' days';
      if (diff < -1 && diff > -7) return -diff + ' days ago';
      return F.day(d);
    },
    daysFrom: function (d) {
      return Math.round((parseDate(d) - parseDate(D.now.date)) / 86400000);
    },
    addDays: function (d, n) {
      var dt = parseDate(d);
      dt.setDate(dt.getDate() + n);
      return iso(dt);
    },
    secs: function (s) {
      if (s < 60) return s + ' sec';
      return Math.round(s / 60) + ' min';
    },
  };
  MS.fmt = F;

  /* ---------------------------------------------------------------- queries */
  var Q = {
    weekDates: function (week) {
      var start = week === 'next' ? '2026-10-05' : '2026-09-28';
      var out = [];
      for (var i = 0; i < 7; i++) out.push(F.addDays(start, i));
      return out;
    },
    shift: function (id) {
      for (var i = 0; i < D.shifts.length; i++)
        if (D.shifts[i].id === id) return D.shifts[i];
      return null;
    },
    shiftsFor: function (pid, week) {
      return D.shifts
        .filter(function (s) {
          return s.person === pid && (!week || s.week === week);
        })
        .sort(function (a, b) {
          return (a.date + a.start).localeCompare(b.date + b.start);
        });
    },
    shiftsOn: function (date) {
      return D.shifts.filter(function (s) {
        return s.date === date;
      });
    },
    hours: function (pid, opts) {
      var total = 0;
      D.shifts.forEach(function (s) {
        if (s.person !== pid) return;
        if (opts.week && s.week !== opts.week) return;
        if (opts.month && s.date.slice(0, 7) !== opts.month) return;
        total += F.hours(s);
      });
      return total;
    },
    nextShift: function (pid) {
      var now = D.now.date + 'T' + D.now.time;
      var list = Q.shiftsFor(pid).filter(function (s) {
        return s.state === 'published' && s.date + 'T' + s.end > now;
      });
      return list[0] || null;
    },
    coworkers: function (s) {
      return D.shifts
        .filter(function (o) {
          return (
            o.date === s.date &&
            o.person &&
            o.person !== s.person &&
            mins(o.start) < mins(s.end) &&
            mins(o.end) > mins(s.start)
          );
        })
        .map(function (o) {
          return o.person;
        });
    },
    swap: function (id) {
      for (var i = 0; i < D.swaps.length; i++)
        if (D.swaps[i].id === id) return D.swaps[i];
      return null;
    },
    policy: function (id) {
      for (var i = 0; i < D.policies.length; i++)
        if (D.policies[i].id === id) return D.policies[i];
      return null;
    },
    video: function (id) {
      for (var i = 0; i < D.training.length; i++)
        if (D.training[i].id === id) return D.training[i];
      return null;
    },
    policyStats: function (p) {
      var st = { signed: 0, opened: 0, none: 0, total: 0, outdated: 0 };
      if (!p.receipts) return st;
      Object.keys(p.receipts).forEach(function (k) {
        var r = p.receipts[k];
        st.total += 1;
        if (r.s === 's') st.signed += 1;
        else if (r.s === 'o') st.opened += 1;
        else if (r.s === 'old') {
          st.outdated += 1;
          st.opened += 1;
        } else st.none += 1;
      });
      return st;
    },
    pendingPolicies: function (pid) {
      return D.policies.filter(function (p) {
        if (p.status !== 'live' || !p.receipts || !p.receipts[pid])
          return false;
        return p.receipts[pid].s !== 's';
      });
    },
    requiredVideos: function (pid) {
      var person = byPerson[pid];
      return D.training.filter(function (v) {
        if (v.status !== 'live' || !v.required) return false;
        var who = v.required.who;
        if (who === 'Everyone') return true;
        if (who === 'Baristas') return person.position === 'Barista';
        if (who === 'Kitchen') return person.position === 'Kitchen';
        if (who === 'Floor') return person.position === 'Floor';
        return false;
      });
    },
    watched: function (pid, vid) {
      var w = D.watched[pid] || {};
      return w[vid] || 0;
    },
    requestsCount: function (role, pid) {
      var swaps = D.swaps.filter(function (s) {
        if (s.stage !== 'manager') return false;
        if (role === 'tl')
          return (
            Q.shift(s.shift).position === 'Floor' &&
            s.from !== pid &&
            s.to !== pid
          );
        return true;
      }).length;
      if (role === 'tl') return swaps;
      var picks = D.shifts.filter(function (s) {
        return !s.person && s.bids.length;
      }).length;
      return swaps + picks;
    },
    actionsFor: function (pid) {
      return D.swaps.filter(function (s) {
        return s.stage === 'owner' && s.from === pid;
      }).length;
    },
  };
  MS.q = Q;

  MS.planHas = function (feature) {
    var plan = MS.state.plan;
    /* a cancelled account was on Pro: its HR pages stay readable, MS.readOnly() blocks changes */
    if (feature === 'hr')
      return plan === 'pro' || plan === 'pastdue' || plan === 'cancelled';
    return true;
  };
  MS.readOnly = function () {
    return MS.state.plan === 'cancelled';
  };

  /* ---------------------------------------------------------------- UI snippets */
  var ui = {
    av: function (id, size, opts) {
      var p = byPerson[id];
      if (!p) return '';
      var you = opts && opts.you;
      return (
        '<span class="av a' +
        tint(id) +
        (size ? ' ' + size : '') +
        (you ? ' you' : '') +
        '" aria-hidden="true">' +
        p.first.charAt(0) +
        p.last.charAt(0) +
        '</span>'
      );
    },
    who: function (id, sub, opts) {
      opts = opts || {};
      var me = MS.ctx && MS.ctx.me && MS.ctx.me.id === id;
      var nm = esc(opts.short ? MS.short(id) : MS.name(id));
      if (me) nm = '<span class="hl">' + nm + '</span>';
      var inner = opts.link
        ? '<a href="' + MS.link('people', 'person', id) + '">' + nm + '</a>'
        : nm;
      return (
        '<span class="who">' +
        ui.av(id, opts.size) +
        '<span class="grow"><span class="li-title" style="display:block">' +
        inner +
        '</span>' +
        (sub
          ? '<span class="li-sub" style="display:block">' + sub + '</span>'
          : '') +
        '</span></span>'
      );
    },
    chip: function (text, tone, icon) {
      return (
        '<span class="chip' +
        (tone ? ' ' + tone : '') +
        '">' +
        (icon ? MS.icon(icon) : '') +
        esc(text) +
        '</span>'
      );
    },
    meter: function (val, max, label) {
      var pct = Math.max(0, Math.min(100, (val / max) * 100));
      var cls = val > max ? 'over' : pct >= 85 ? 'near' : '';
      return (
        '<div class="meter ' +
        cls +
        '" role="img" aria-label="' +
        esc(label || F.h(val) + ' of ' + max + ' hours') +
        '"><span style="width:' +
        pct.toFixed(1) +
        '%"></span></div>'
      );
    },
    rbar: function (st) {
      var t = st.total || 1;
      return (
        '<div class="rbar" role="img" aria-label="' +
        st.signed +
        ' signed, ' +
        st.opened +
        ' opened but not signed, ' +
        st.none +
        ' not opened">' +
        '<span class="s" style="width:' +
        ((st.signed / t) * 100).toFixed(1) +
        '%"></span>' +
        '<span class="o" style="width:' +
        ((st.opened / t) * 100).toFixed(1) +
        '%"></span>' +
        '<span class="n" style="width:' +
        ((st.none / t) * 100).toFixed(1) +
        '%"></span></div>'
      );
    },
    ph: function (o) {
      return (
        '<header class="ph' +
        (o.cls ? ' ' + o.cls : '') +
        '"><div class="ph-text">' +
        (o.crumbs
          ? '<nav class="crumbs" aria-label="Breadcrumb">' + o.crumbs + '</nav>'
          : '') +
        '<h1>' +
        o.title +
        '</h1>' +
        (o.sub ? '<p class="ph-sub">' + o.sub + '</p>' : '') +
        '</div>' +
        (o.actions ? '<div class="ph-actions">' + o.actions + '</div>' : '') +
        '</header>'
      );
    },
    tabs: function (items, current) {
      return (
        '<nav class="tabs" aria-label="Sections">' +
        items
          .map(function (it) {
            return (
              '<a href="' +
              it.href +
              '"' +
              (it.key === current ? ' aria-current="page"' : '') +
              (it.tour ? ' data-tour="' + it.tour + '"' : '') +
              '>' +
              esc(it.label) +
              (it.count != null && it.count !== ''
                ? ' <span class="t-count">' + it.count + '</span>'
                : '') +
              '</a>'
            );
          })
          .join('') +
        '</nav>'
      );
    },
    shift: function (s, opts) {
      opts = opts || {};
      var cls = ['shift'];
      var meId = MS.ctx && MS.ctx.me ? MS.ctx.me.id : null;
      if (!s.person) cls.push('open');
      else if (opts.mine || (opts.markMine && s.person === meId))
        cls.push('mine');
      else if (s.state === 'draft' || s.suggested) cls.push('pencil');
      if (s.breach) cls.push('breach');
      var meta =
        opts.meta != null
          ? opts.meta
          : !s.person
            ? 'Open' + (s.bids.length ? ', ' + s.bids.length + ' want it' : '')
            : esc(opts.showName ? MS.short(s.person) : s.label);
      var flag = '';
      if (s.breach) flag = '<span class="s-flag" aria-hidden="true">!</span>';
      else if (s.swap && Q.swap(s.swap) && Q.swap(s.swap).stage !== 'done')
        flag = '<span class="s-flag swap" aria-hidden="true">⇄</span>';
      var label =
        F.range(s) +
        ', ' +
        (s.person ? MS.name(s.person) : 'open shift') +
        ', ' +
        s.label +
        (s.breach ? '. Breaks a rule: ' + s.breach.text : '') +
        (s.state === 'draft' ? '. Draft' : '');
      var tag = opts.tag || 'button';
      return (
        '<' +
        tag +
        ' class="' +
        cls.join(' ') +
        '"' +
        (tag === 'button' ? ' type="button"' : '') +
        (opts.act
          ? ' data-act="' + opts.act + '" data-id="' + s.id + '"'
          : '') +
        (opts.href ? ' href="' + opts.href + '"' : '') +
        ' aria-label="' +
        esc(label) +
        '"' +
        (opts.attrs || '') +
        '>' +
        '<span class="s-time">' +
        F.range(s) +
        '</span><span class="s-meta">' +
        meta +
        '</span>' +
        flag +
        '</' +
        tag +
        '>'
      );
    },
    empty: function (title, body, action) {
      return (
        '<div class="empty"><h3>' +
        title +
        '</h3>' +
        (body ? '<p>' + body + '</p>' : '') +
        (action || '') +
        '</div>'
      );
    },
    callout: function (tone, icon, title, body, action) {
      return (
        '<div class="callout ' +
        (tone || '') +
        '">' +
        MS.icon(icon || 'info') +
        '<div class="c-body">' +
        (title ? '<div class="c-title">' + title + '</div>' : '') +
        (body ? '<div>' + body + '</div>' : '') +
        '</div>' +
        (action || '') +
        '</div>'
      );
    },
    locked: function (what) {
      var admin = MS.state.role === 'admin';
      return (
        '<div class="sheet pad" style="max-width:640px">' +
        '<div class="stack lg"><div class="row">' +
        MS.icon('lock', 'lg') +
        '<h2>' +
        esc(what) +
        ' is part of Pro</h2></div>' +
        '<p class="muted">You’re on ' +
        (MS.state.plan === 'trial'
          ? 'the free trial, which includes everything in Small'
          : 'Small') +
        '. Pro adds policies with read receipts, training videos, onboarding checklists and staff records, for $69 a month and up to 100 people.</p>' +
        (admin
          ? '<div class="row"><a class="btn primary" href="' +
            MS.link('billing') +
            '">Compare plans</a></div>'
          : '<p class="muted">Ask ' +
            esc(MS.name('tess')) +
            ' if you’d like this turned on.</p>') +
        '</div></div>'
      );
    },
    statusChip: function (r) {
      if (!r) return ui.chip('Not sent', '');
      if (r.s === 's') return ui.chip('Signed', 'go', 'check');
      if (r.s === 'o') return ui.chip('Opened', 'wait', 'eye');
      if (r.s === 'old')
        return ui.chip('Signed v' + r.v + ' only', 'wait', 'refresh');
      return ui.chip('Not opened', '', 'clock');
    },
  };
  MS.ui = ui;

  /* ---------------------------------------------------------------- routing */
  var PUBLIC = ['home', 'signin', 'signup', 'join'];
  var META = ['index', 'about', 'system'];
  var ALIAS = {
    /* when the role changes, land on the closest page that exists for it */
    employee: { requests: 'market', people: 'today', setup: 'welcome' },
    tl: { people: 'today', setup: 'welcome', monitor: 'today' },
    manager: { market: 'requests', setup: 'welcome' },
    admin: { market: 'requests', welcome: 'setup' },
  };

  function parse(hash) {
    var h = (hash || '').replace(/^#/, '');
    if (!h) return { role: MS.state.role, page: 'today', params: [] };
    var parts = h.split('.');
    if (PUBLIC.indexOf(parts[0]) !== -1 || META.indexOf(parts[0]) !== -1) {
      return {
        role: MS.state.role,
        page: parts[0],
        params: parts.slice(1),
        roleless: true,
      };
    }
    if (MS.ROLES.indexOf(parts[0]) !== -1) {
      return {
        role: parts[0],
        page: parts[1] || 'today',
        params: parts.slice(2),
      };
    }
    return { role: MS.state.role, page: parts[0], params: parts.slice(1) };
  }
  MS.parse = parse;

  MS.link = function () {
    var args = Array.prototype.slice.call(arguments);
    var page = args.shift();
    if (PUBLIC.indexOf(page) !== -1 || META.indexOf(page) !== -1)
      return '#' + [page].concat(args).join('.');
    return '#' + [MS.state.role, page].concat(args).join('.');
  };
  MS.linkAs = function (role) {
    var args = Array.prototype.slice.call(arguments, 1);
    return '#' + [role].concat(args).join('.');
  };
  MS.go = function () {
    location.hash = MS.link.apply(null, arguments).slice(1);
  };

  MS.page = function (key, def) {
    MS.pages[key] = def;
  };

  /* page-specific styles, injected once; colours must come from the tokens */
  MS.css = function (id, text) {
    if (document.getElementById('css-' + id)) return;
    var s = document.createElement('style');
    s.id = 'css-' + id;
    s.textContent = text;
    document.head.appendChild(s);
  };

  MS.unavailable = function (pid, date) {
    var p = byPerson[pid];
    if (!p) return null;
    if (p.status === 'onboarding') return 'Not ready yet';
    if (p.status === 'leaving' && p.lastDay && date > p.lastDay)
      return 'Left ' + F.short(p.lastDay);
    var list = D.availability.unavailableOn[date] || [];
    if (list.indexOf(pid) !== -1) return 'Unavailable';
    return null;
  };

  /* ---------------------------------------------------------------- navigation model */
  var NAV = {
    admin: [
      ['today', 'Today', 'home'],
      ['roster', 'Roster', 'calendar'],
      ['requests', 'Requests', 'inbox'],
      ['people', 'People', 'users'],
      ['policies', 'Policies', 'doc'],
      ['training', 'Training', 'play'],
      '|',
      ['settings', 'Settings', 'sliders'],
      ['billing', 'Billing', 'card'],
    ],
    manager: [
      ['today', 'Today', 'home'],
      ['roster', 'Roster', 'calendar'],
      ['requests', 'Requests', 'inbox'],
      ['people', 'People', 'users'],
      ['policies', 'Policies', 'doc'],
      ['training', 'Training', 'play'],
      '|',
      ['settings', 'Settings', 'sliders'],
    ],
    tl: [
      ['today', 'Today', 'home'],
      ['roster', 'Roster', 'calendar'],
      ['requests', 'Requests', 'inbox'],
      ['market', 'Swaps', 'repeat'],
      ['availability', 'Availability', 'clock'],
      ['policies', 'Policies', 'doc'],
      ['training', 'Training', 'play'],
      '|',
      ['settings', 'Settings', 'sliders'],
    ],
    employee: [
      ['today', 'Today', 'home'],
      ['roster', 'Roster', 'calendar'],
      ['market', 'Swaps', 'repeat'],
      ['availability', 'Availability', 'clock'],
      ['policies', 'Policies', 'doc'],
      ['training', 'Training', 'play'],
      '|',
      ['settings', 'Settings', 'sliders'],
    ],
  };
  var TABS = {
    admin: ['today', 'roster', 'requests', 'people', 'more'],
    manager: ['today', 'roster', 'requests', 'people', 'more'],
    tl: ['today', 'roster', 'requests', 'market', 'more'],
    employee: ['today', 'roster', 'market', 'training', 'more'],
  };
  MS.nav = NAV;

  function navCount(role, key, me) {
    if (key === 'requests') {
      var n = Q.requestsCount(role, me.id);
      return n ? { n: n, act: false } : null;
    }
    if (key === 'market') {
      var a = Q.actionsFor(me.id);
      return a ? { n: a, act: true } : null;
    }
    if (key === 'policies' && (role === 'employee' || role === 'tl')) {
      if (!MS.planHas('hr')) return null;
      var p = Q.pendingPolicies(me.id).length;
      return p ? { n: p, act: true } : null;
    }
    if (key === 'training') {
      if (!MS.planHas('hr')) return null;
      if (role === 'manager' || role === 'admin') {
        var r = D.training.filter(function (v) {
          return v.status === 'review';
        }).length;
        return r ? { n: r, act: false } : null;
      }
      var due = Q.requiredVideos(me.id).filter(function (v) {
        return Q.watched(me.id, v.id) < 100;
      }).length;
      return due ? { n: due, act: false } : null;
    }
    return null;
  }

  function navLabel(key, role) {
    var list = NAV[role];
    for (var i = 0; i < list.length; i++)
      if (list[i] !== '|' && list[i][0] === key) return list[i];
    if (key === 'more') return ['more', 'More', 'menu'];
    if (key === 'me') return ['me', 'Me', 'user'];
    if (key === 'monitor') return ['monitor', 'Monitor', 'monitor'];
    return [key, key, 'doc'];
  }

  function hrLocked(key) {
    return (key === 'policies' || key === 'training') && !MS.planHas('hr');
  }

  function rail(ctx) {
    var role = ctx.role;
    var me = ctx.me;
    var items = NAV[role].slice();
    if (MS.state.monitor && role !== 'tl') {
      var cut = items.indexOf('|');
      items.splice(cut, 0, ['monitor', 'Monitor', 'monitor']);
    }
    var groups = [[]];
    items.forEach(function (it) {
      if (it === '|') groups.push([]);
      else groups[groups.length - 1].push(it);
    });
    var html = groups
      .map(function (g, gi) {
        return (
          '<nav class="nav" aria-label="' +
          (gi === 0 ? 'Main' : 'Account') +
          '">' +
          g
            .map(function (it) {
              var c = navCount(role, it[0], me);
              var cur =
                ctx.page === it[0] ||
                (it[0] === 'today' && ctx.page === 'today');
              var right = '';
              if (hrLocked(it[0]))
                right =
                  '<span class="n-lock" title="Pro plan">' +
                  MS.icon('lock', 'sm') +
                  '</span>';
              else if (c)
                right =
                  '<span class="n-count' +
                  (c.act ? ' act' : '') +
                  '">' +
                  c.n +
                  '</span>';
              return (
                '<a href="' +
                MS.link(it[0]) +
                '" data-tour="nav-' +
                it[0] +
                '"' +
                (cur ? ' aria-current="page"' : '') +
                '><span class="n-label">' +
                esc(it[1]) +
                '</span>' +
                right +
                '</a>'
              );
            })
            .join('') +
          '</nav>'
        );
      })
      .join('');
    return (
      '<aside class="rail" data-note="rail">' +
      '<div class="stack" style="gap:14px"><div class="rail-brand"><a class="wordmark" href="' +
      MS.link('today') +
      '" aria-label="Minishift, go to Today">mini<b>shift</b></a></div>' +
      '<div class="biz"><span class="b-name">' +
      esc(D.company.name) +
      '</span><span class="b-sub">' +
      esc(D.company.suburb) +
      '</span></div></div>' +
      html +
      '<div class="rail-foot"><button class="me-chip" type="button" data-act="menu-me" aria-haspopup="menu">' +
      ui.av(me.id) +
      '<span class="grow"><span class="m-name" style="display:block">' +
      esc(MS.name(me.id)) +
      '</span><span class="m-role" style="display:block">' +
      esc(me.title) +
      '</span></span>' +
      MS.icon('chev-down', 'sm') +
      '</button></div>' +
      '</aside>'
    );
  }

  function topbar(ctx, title) {
    var notes = D.notifications[ctx.role] || [];
    var unread = notes.filter(function (n) {
      return n.unread;
    }).length;
    return (
      '<header class="topbar">' +
      '<span class="tb-mark"><a class="wordmark" href="' +
      MS.link('today') +
      '" aria-label="Minishift, go to Today">mini<b>shift</b></a></span>' +
      '<button class="search" type="button" data-act="palette" data-tour="search">' +
      MS.icon('search', 'sm') +
      '<span>Search people, shifts, policies</span></button>' +
      '<span class="tb-spacer"></span>' +
      '<button class="icon-btn" type="button" data-act="help" aria-label="Getting around: show the tour checklist" data-tour="help">' +
      MS.icon('help') +
      '</button>' +
      '<button class="icon-btn" type="button" data-act="notifs" aria-label="Notifications, ' +
      unread +
      ' unread" data-tour="bell">' +
      MS.icon('bell') +
      (unread ? '<span class="dot">' + unread + '</span>' : '') +
      '</button>' +
      '<button class="icon-btn show-phone" type="button" data-act="menu-me" aria-label="Your account">' +
      ui.av(ctx.me.id, 'sm') +
      '</button>' +
      '</header>'
    );
  }

  function banner(ctx) {
    var plan = MS.state.plan;
    var admin = ctx.role === 'admin';
    var b = D.billing;
    if (plan === 'trial' && (admin || ctx.role === 'manager')) {
      return (
        '<div class="banner" role="status"><span class="bn-text"><strong>Free trial: ' +
        b.trialDaysLeft +
        ' days left.</strong> It ends ' +
        b.trialEnds +
        '. ' +
        (admin
          ? 'Choose a plan to keep publishing rosters after that. No card is needed until then.'
          : esc(MS.first('tess')) + ' can choose a plan in Billing.') +
        '</span>' +
        (admin
          ? '<a class="btn sm" href="' +
            MS.link('billing') +
            '">Choose a plan</a>'
          : '') +
        '</div>'
      );
    }
    if (plan === 'pastdue' && admin) {
      return (
        '<div class="banner wait" role="status"><span class="bn-text"><strong>Your last payment didn’t go through.</strong> $69.00 on ' +
        b.failedOn +
        ' was declined. Stripe will try again on ' +
        b.retryOn +
        '. Update your card to avoid a pause.</span><a class="btn sm" href="' +
        MS.link('billing') +
        '">Update card</a></div>'
      );
    }
    if (plan === 'cancelled') {
      return admin
        ? '<div class="banner pen" role="status"><span class="bn-text"><strong>Your subscription ended on ' +
            b.cancelledOn +
            '.</strong> Everything is read-only. Your data is still here.</span><a class="btn sm" href="' +
            MS.link('billing') +
            '">Restart subscription</a></div>'
        : '<div class="banner pen" role="status"><span class="bn-text"><strong>Minishift is paused for ' +
            esc(D.company.name) +
            '.</strong> You can still see shifts that were already published, but nothing can be changed. ' +
            esc(MS.name('tess')) +
            ' can restart it.</span></div>';
    }
    return '';
  }

  function tabbar(ctx) {
    var me = ctx.me;
    return (
      '<nav class="tabbar" aria-label="Main">' +
      TABS[ctx.role]
        .map(function (key) {
          var it = navLabel(key, ctx.role);
          var c = key === 'more' ? null : navCount(ctx.role, key, me);
          var inMore =
            key === 'more' &&
            [
              'policies',
              'availability',
              'training',
              'settings',
              'billing',
              'me',
              'more',
              'people',
              'market',
              'monitor',
            ].indexOf(ctx.page) !== -1 &&
            TABS[ctx.role].indexOf(ctx.page) === -1;
          var cur = ctx.page === key || inMore;
          return (
            '<a href="' +
            MS.link(key) +
            '" data-tour="tab-' +
            key +
            '"' +
            (cur ? ' aria-current="page"' : '') +
            '>' +
            MS.icon(it[2]) +
            '<span class="tb-l">' +
            esc(it[1]) +
            '</span>' +
            (c ? '<span class="tb-dot">' + c.n + '</span>' : '') +
            '</a>'
          );
        })
        .join('') +
      '</nav>'
    );
  }

  /* ---------------------------------------------------------------- rendering */
  var appEl, layerEl, pinsEl, stageEl, deviceEl;
  var lastRoute = '';

  function makeCtx(r) {
    var role = r.role;
    var me = byPerson[D.personas[role]];
    var key = r.page;
    MS.local[key] = MS.local[key] || {};
    return {
      role: role,
      me: me,
      page: key,
      params: r.params,
      p1: r.params[0],
      p2: r.params[1],
      d: D,
      local: MS.local[key],
      manager: role === 'manager' || role === 'admin',
      staff: role === 'employee' || role === 'tl',
    };
  }

  function notAvailable(ctx, def) {
    var roles = (def.roles || []).map(function (r) {
      return MS.ROLE_LABEL[r];
    });
    return (
      '<div class="page narrow">' +
      ui.ph({
        title:
          'Not part of the ' + MS.ROLE_LABEL[ctx.role].toLowerCase() + ' view',
      }) +
      '<p class="muted" style="max-width:56ch">This page is for ' +
      roles.join(', ').toLowerCase() +
      '. ' +
      (def.whyHidden ? def.whyHidden : '') +
      '</p>' +
      '<div class="row" style="margin-top:16px">' +
      (def.roles || [])
        .map(function (r) {
          return (
            '<a class="btn" href="' +
            MS.linkAs(r, ctx.page) +
            '">See it as ' +
            MS.ROLE_LABEL[r].toLowerCase() +
            '</a>'
          );
        })
        .join('') +
      '<a class="btn quiet" href="' +
      MS.link('today') +
      '">Back to Today</a></div></div>'
    );
  }

  function title(def, ctx) {
    if (!def) return 'Minishift';
    if (typeof def.title === 'function') return def.title(ctx);
    return def.title || 'Minishift';
  }

  function render(opts) {
    opts = opts || {};
    var r = parse(location.hash);
    if (!r.roleless && r.role !== MS.state.role) {
      MS.state.role = r.role;
      save();
      syncProto();
    }
    var def = MS.pages[r.page];
    var ctx = makeCtx(r);
    MS.ctx = ctx;
    var routeKey = location.hash;
    var view = appEl.querySelector('.view');
    var keepScroll =
      view && routeKey === lastRoute && !opts.top ? view.scrollTop : 0;

    var body;
    var allowed = def && (!def.roles || def.roles.indexOf(ctx.role) !== -1);
    if (!def) {
      def = MS.pages.notfound;
      body = def.render(ctx);
    } else if (!allowed) {
      body = notAvailable(ctx, def);
    } else {
      body = def.render(ctx);
    }
    var bare = !!def.bare;
    var t = title(def, ctx);
    appEl.className = 'app' + (bare ? ' bare' : '');
    appEl.setAttribute('data-page', ctx.page);
    appEl.setAttribute('data-role', ctx.role);
    appEl.innerHTML =
      (bare ? '' : rail(ctx)) +
      '<div class="main">' +
      (bare ? '' : topbar(ctx, t) + banner(ctx)) +
      '<div class="view' +
      (MS.state.notes ? ' notes-open' : '') +
      '" id="view" tabindex="-1">' +
      body +
      '</div></div>' +
      (bare ? '' : tabbar(ctx));
    view = appEl.querySelector('.view');
    appEl.scrollTop = 0;
    deviceEl.scrollTop = 0;
    if (allowed && def.mount) def.mount(ctx, view);
    view.scrollTop = keepScroll;
    if (routeKey !== lastRoute) {
      closeLayer();
      if (!opts.keepFocus) view.focus({ preventScroll: true });
    }
    lastRoute = routeKey;
    view.addEventListener('scroll', placePins, { passive: true });
    syncDevice();
    renderNotes();
    if (MS.tour) MS.tour.onRender(ctx);
  }
  MS.render = render;

  /* ---------------------------------------------------------------- overlays */
  function closeLayer() {
    layerEl.innerHTML = '';
    layerEl.removeAttribute('data-kind');
  }
  MS.closeLayer = closeLayer;

  MS.modal = function (o) {
    var html =
      '<div class="scrim" data-act="scrim">' +
      '<div class="modal' +
      (o.wide ? ' wide' : '') +
      '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal-head"><div><h2 id="modal-title">' +
      o.title +
      '</h2>' +
      (o.sub ? '<p class="mh-sub">' + o.sub + '</p>' : '') +
      '</div>' +
      '<button class="icon-btn" type="button" data-act="close" aria-label="Close">' +
      MS.icon('x') +
      '</button></div>' +
      '<div class="modal-body">' +
      (o.body || '') +
      '</div>' +
      (o.foot ? '<div class="modal-foot">' + o.foot + '</div>' : '') +
      '</div></div>';
    layerEl.innerHTML = html;
    layerEl.setAttribute('data-kind', 'modal');
    var m = layerEl.querySelector('.modal');
    if (o.mount) o.mount(m);
    var first =
      m.querySelector('[autofocus], input, select, textarea, button.primary') ||
      m.querySelector('button');
    if (first) first.focus();
    return m;
  };

  MS.drawer = function (o) {
    layerEl.innerHTML =
      '<div class="drawer-scrim" data-act="close"></div>' +
      '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">' +
      '<div class="modal-head"><div><h2 id="drawer-title">' +
      o.title +
      '</h2>' +
      (o.sub ? '<p class="mh-sub">' + o.sub + '</p>' : '') +
      '</div>' +
      '<button class="icon-btn" type="button" data-act="close" aria-label="Close">' +
      MS.icon('x') +
      '</button></div>' +
      '<div class="modal-body">' +
      (o.body || '') +
      '</div>' +
      (o.foot ? '<div class="modal-foot">' + o.foot + '</div>' : '') +
      '</aside>';
    layerEl.setAttribute('data-kind', 'drawer');
    var dEl = layerEl.querySelector('.drawer');
    if (o.mount) o.mount(dEl);
    var btn = dEl.querySelector('.modal-head .icon-btn');
    if (btn) btn.focus();
    return dEl;
  };

  MS.menu = function (anchor, html) {
    var a = anchor.getBoundingClientRect();
    var d = deviceEl.getBoundingClientRect();
    layerEl.innerHTML =
      '<div class="drawer-scrim" data-act="close" style="background:transparent"></div><div class="menu" role="menu">' +
      html +
      '</div>';
    layerEl.setAttribute('data-kind', 'menu');
    var m = layerEl.querySelector('.menu');
    var top = a.bottom - d.top + 6;
    var left = a.left - d.left;
    var mw = m.offsetWidth;
    if (left + mw > d.width - 8) left = d.width - mw - 8;
    if (top + m.offsetHeight > d.height - 8)
      top = a.top - d.top - m.offsetHeight - 6;
    m.style.top = Math.max(8, top) + 'px';
    m.style.left = Math.max(8, left) + 'px';
    var f = m.querySelector('button, a');
    if (f) f.focus();
    return m;
  };

  var toastTimer;
  MS.toast = function (msg, undo) {
    var t = document.getElementById('toast');
    if (t) t.remove();
    var el = document.createElement('div');
    el.className = 'toast';
    el.id = 'toast';
    el.setAttribute('role', 'status');
    el.innerHTML =
      '<span>' +
      esc(msg) +
      '</span>' +
      (undo ? '<button type="button">Undo</button>' : '');
    deviceEl.appendChild(el);
    if (undo) {
      el.querySelector('button').addEventListener('click', function () {
        undo();
        el.remove();
      });
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (el.parentNode) el.remove();
    }, 4200);
  };

  /* ---------------------------------------------------------------- command palette */
  function paletteItems() {
    var role = MS.state.role;
    var items = [];
    NAV[role].forEach(function (it) {
      if (it !== '|')
        items.push({ label: it[1], kind: 'Page', href: MS.link(it[0]) });
    });
    items.push({ label: 'My profile', kind: 'Page', href: MS.link('me') });
    if (role === 'manager' || role === 'admin') {
      items.push({
        label: 'Fill open shifts for next week',
        kind: 'Action',
        href: MS.link('roster', 'fill'),
      });
      items.push({
        label: 'Invite someone',
        kind: 'Action',
        href: MS.link('people', 'invite'),
      });
      items.push({
        label: 'Write a new policy',
        kind: 'Action',
        href: MS.link('policies', 'new'),
      });
      D.people.forEach(function (p) {
        items.push({
          label: p.first + ' ' + p.last,
          kind: p.title,
          href: MS.link('people', 'person', p.id),
        });
      });
    } else {
      items.push({
        label: 'Swap a shift',
        kind: 'Action',
        href: MS.link('market'),
      });
      items.push({
        label: 'Change my availability',
        kind: 'Action',
        href: MS.link('availability'),
      });
    }
    items.push({
      label: 'Upload a training video',
      kind: 'Action',
      href: MS.link('training', 'upload'),
    });
    D.policies.forEach(function (p) {
      if (p.status === 'live' || role === 'manager' || role === 'admin')
        items.push({
          label: p.title,
          kind: 'Policy',
          href: MS.link(
            'policies',
            role === 'manager' || role === 'admin' ? 'receipts' : 'read',
            p.id,
          ),
        });
    });
    D.training.forEach(function (v) {
      if (v.status === 'live')
        items.push({
          label: v.title,
          kind: 'Training',
          href: MS.link('training', 'watch', v.id),
        });
    });
    return items;
  }
  function openPalette() {
    layerEl.innerHTML =
      '<div class="drawer-scrim" data-act="close"></div><div class="palette" role="dialog" aria-label="Search"><input id="palette-q" type="search" placeholder="Search people, shifts, policies" autocomplete="off" aria-label="Search"><ul id="palette-list"></ul></div>';
    layerEl.setAttribute('data-kind', 'palette');
    var input = layerEl.querySelector('#palette-q');
    var list = layerEl.querySelector('#palette-list');
    var all = paletteItems();
    var sel = 0;
    function draw() {
      var q = input.value.trim().toLowerCase();
      var hits = all
        .filter(function (it) {
          return (
            !q ||
            it.label.toLowerCase().indexOf(q) !== -1 ||
            it.kind.toLowerCase().indexOf(q) !== -1
          );
        })
        .slice(0, 12);
      if (sel >= hits.length) sel = hits.length - 1;
      if (sel < 0) sel = 0;
      list.innerHTML = hits.length
        ? hits
            .map(function (it, i) {
              return (
                '<li><a href="' +
                it.href +
                '"' +
                (i === sel ? ' class="sel"' : '') +
                '><span>' +
                esc(it.label) +
                '</span><span class="p-kind">' +
                esc(it.kind) +
                '</span></a></li>'
              );
            })
            .join('')
        : '<li class="faint" style="padding:10px">Nothing matches “' +
          esc(input.value) +
          '”</li>';
    }
    input.addEventListener('input', function () {
      sel = 0;
      draw();
    });
    input.addEventListener('keydown', function (e) {
      var links = list.querySelectorAll('a');
      if (e.key === 'ArrowDown') {
        sel = Math.min(links.length - 1, sel + 1);
        draw();
        e.preventDefault();
      } else if (e.key === 'ArrowUp') {
        sel = Math.max(0, sel - 1);
        draw();
        e.preventDefault();
      } else if (e.key === 'Enter' && links[sel]) {
        location.hash = links[sel].getAttribute('href').slice(1);
        closeLayer();
      }
    });
    draw();
    input.focus();
  }
  MS.openPalette = openPalette;

  /* ---------------------------------------------------------------- global actions */
  MS.actions = {
    close: closeLayer,
    scrim: function (ctx, el, e) {
      if (e.target === el) closeLayer();
    },
    palette: openPalette,
    notifs: function (ctx) {
      var list = D.notifications[ctx.role] || [];
      MS.drawer({
        title: 'Notifications',
        body:
          '<ul class="list">' +
          list
            .map(function (n) {
              return (
                '<li><span class="li-main"><span style="display:block' +
                (n.unread ? ';font-weight:650' : '') +
                '">' +
                esc(n.text) +
                '</span><span class="li-sub">' +
                esc(n.when) +
                '</span></span>' +
                (n.link
                  ? '<a class="btn sm" href="' + MS.link(n.link) + '">Open</a>'
                  : '') +
                '</li>'
              );
            })
            .join('') +
          '</ul><p class="small faint">Choose what reaches your phone in <a href="' +
          MS.link('settings', 'notifications') +
          '">notification settings</a>.</p>',
        foot: '<button class="btn" type="button" data-act="notifs-read">Mark all as read</button>',
      });
    },
    'notifs-read': function (ctx) {
      (D.notifications[ctx.role] || []).forEach(function (n) {
        n.unread = false;
      });
      closeLayer();
      render();
      MS.toast('All notifications marked as read');
    },
    'menu-me': function (ctx, el) {
      MS.menu(
        el,
        '<a href="' +
          MS.link('me') +
          '" role="menuitem">' +
          MS.icon('user') +
          'My profile</a>' +
          '<a href="' +
          MS.link('availability') +
          '" role="menuitem">' +
          MS.icon('clock') +
          'My availability</a>' +
          '<a href="' +
          MS.link('settings', 'notifications') +
          '" role="menuitem">' +
          MS.icon('bell') +
          'Notifications</a>' +
          '<hr><a href="#signin" role="menuitem">' +
          MS.icon('logout') +
          'Sign out</a>',
      );
    },
    help: function () {
      if (MS.tour) MS.tour.open();
    },
  };

  function dispatch(name, el, e) {
    var ctx = MS.ctx;
    var def = MS.pages[ctx.page];
    var fn = (def && def.actions && def.actions[name]) || MS.actions[name];
    if (fn) {
      fn(ctx, el, e);
      return true;
    }
    return false;
  }
  MS.dispatch = dispatch;

  /* ---------------------------------------------------------------- design notes */
  var activeNote = -1;
  /* a note's "at" may list alternatives ("grid on a laptop, day strip on a phone");
     the pin goes on the first one that is actually on screen */
  function noteTarget(sel) {
    if (!sel) return null;
    var parts = sel.split(/,(?![^\[]*\])/);
    for (var i = 0; i < parts.length; i++) {
      var el = appEl.querySelector(parts[i].trim());
      if (el && el.getClientRects().length) return el;
    }
    return null;
  }
  MS.noteTarget = noteTarget;
  MS.narrow = function () {
    return deviceEl.getBoundingClientRect().width <= 760;
  };
  function currentNotes() {
    var ctx = MS.ctx;
    var def = MS.pages[ctx.page];
    if (!def) return [];
    if (def.roles && def.roles.indexOf(ctx.role) === -1) {
      return [
        {
          at: '.ph',
          title: 'Pages a role can’t use aren’t in its menu',
          body: 'Each role only sees what it can act on. If someone follows an old link here, the page says who it’s for and offers a way back, instead of an error.',
        },
      ];
    }
    if (!def.notes) return [];
    var n =
      (typeof def.notes === 'function' ? def.notes(ctx) : def.notes) || [];
    /* a note about something this account state hides has nothing to point at, so it isn't shown */
    return n.filter(function (x) {
      return x && (!x.at || noteTarget(x.at));
    });
  }
  function renderNotes() {
    pinsEl.innerHTML = '';
    var old = deviceEl.querySelector('.notes-panel');
    if (old) old.remove();
    deviceEl.classList.toggle('notes-on', !!MS.state.notes);
    if (!MS.state.notes) return;
    var notes = currentNotes();
    var panel = document.createElement('aside');
    panel.className = 'notes-panel';
    panel.setAttribute('aria-label', 'Design notes');
    panel.innerHTML =
      '<header><span class="n-title">Design notes</span><span class="small faint">' +
      notes.length +
      ' on this screen</span><button class="icon-btn" type="button" data-act="notes-off" aria-label="Hide design notes">' +
      MS.icon('x') +
      '</button></header>' +
      (notes.length
        ? '<ol>' +
          notes
            .map(function (n, i) {
              return (
                '<li data-note-i="' +
                i +
                '"' +
                (i === activeNote ? ' class="on"' : '') +
                '><button class="pin" type="button" data-act="note-pick" data-i="' +
                i +
                '" aria-label="Show note ' +
                (i + 1) +
                ' on the page">' +
                (i + 1) +
                '</button><div><div class="nt-title">' +
                n.title +
                '</div><div class="nt-body">' +
                n.body +
                '</div></div></li>'
              );
            })
            .join('') +
          '</ol>'
        : '<p class="small faint" style="padding:16px">No notes on this screen. The shared ones live on <a href="#about">Why it looks like this</a>.</p>');
    deviceEl.appendChild(panel);
    notes.forEach(function (n, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pin' + (i === activeNote ? ' on' : '');
      b.textContent = String(i + 1);
      b.setAttribute('data-act', 'note-pick');
      b.setAttribute('data-i', String(i));
      b.setAttribute(
        'aria-label',
        'Design note ' + (i + 1) + ': ' + n.title.replace(/<[^>]+>/g, ''),
      );
      b.setAttribute('data-at', n.at || '');
      pinsEl.appendChild(b);
    });
    placePins();
  }
  function placePins() {
    if (!MS.state.notes) return;
    var d = deviceEl.getBoundingClientRect();
    var view = appEl.querySelector('.view');
    var vr = view ? view.getBoundingClientRect() : d;
    Array.prototype.forEach.call(pinsEl.children, function (b) {
      var sel = b.getAttribute('data-at');
      var target = noteTarget(sel);
      if (!target || !target.getClientRects().length) {
        b.style.display = 'none';
        return;
      }
      var r = target.getBoundingClientRect();
      var inView = target.closest('.view');
      if (inView && (r.bottom < vr.top + 4 || r.top > vr.bottom - 10)) {
        b.style.display = 'none';
        return;
      }
      b.style.display = '';
      var top = inView ? Math.max(r.top, vr.top + 6) : r.top;
      b.style.top = Math.max(2, top - d.top - 9) + 'px';
      b.style.left = Math.max(2, r.left - d.left - 9) + 'px';
    });
  }
  MS.placePins = placePins;

  /* scroll only the page's own view. scrollIntoView would also scroll the
     overflow:hidden frame around the app and push the whole shell out of place. */
  MS.scrollToEl = function (target, smooth) {
    var view = appEl.querySelector('.view');
    if (!view || !view.contains(target)) return;
    var vr = view.getBoundingClientRect();
    var r = target.getBoundingClientRect();
    var tall = r.height > vr.height * 0.6;
    var delta = tall
      ? r.top - vr.top - 16
      : r.top - vr.top - (vr.height - r.height) / 2;
    view.scrollTo({
      top: view.scrollTop + delta,
      behavior: smooth ? 'smooth' : 'instant',
    });
  };
  MS.actions['note-pick'] = function (ctx, el) {
    activeNote = +el.getAttribute('data-i');
    renderNotes();
    var li = deviceEl.querySelector(
      '.notes-panel li[data-note-i="' + activeNote + '"]',
    );
    if (li) li.scrollIntoView({ block: 'nearest' });
    var n = currentNotes()[activeNote];
    var target = n ? noteTarget(n.at) : null;
    if (target && target.closest('.view')) {
      MS.scrollToEl(target, true);
      setTimeout(placePins, 350);
    }
  };
  MS.actions['notes-off'] = function () {
    MS.state.notes = false;
    save();
    syncProto();
    render();
  };

  /* ---------------------------------------------------------------- prototype bar */
  function effectiveDevice() {
    if (MS.state.device !== 'auto') return MS.state.device;
    var r = parse(location.hash);
    if (r.roleless)
      return r.page === 'join' || r.page === 'signin' ? 'desktop' : 'desktop';
    return r.role === 'employee' ? 'phone' : 'desktop';
  }
  function syncDevice() {
    stageEl.setAttribute('data-device', effectiveDevice());
  }
  /* the page that hosts the prototype may set its own theme; Auto hands control back to it */
  var hostTheme = document.documentElement.getAttribute('data-theme');
  function applyTheme() {
    var root = document.documentElement;
    if (MS.state.theme !== 'system')
      root.setAttribute('data-theme', MS.state.theme);
    else if (hostTheme) root.setAttribute('data-theme', hostTheme);
    else root.removeAttribute('data-theme');
  }
  function syncProto() {
    var bar = document.getElementById('proto');
    if (!bar) return;
    Array.prototype.forEach.call(
      bar.querySelectorAll('[data-proto]'),
      function (b) {
        var k = b.getAttribute('data-proto');
        var v = b.getAttribute('data-v');
        if (k === 'notes')
          b.setAttribute('aria-pressed', String(MS.state.notes));
        else if (v != null)
          b.setAttribute('aria-pressed', String(MS.state[k] === v));
      },
    );
    var plan = document.getElementById('proto-plan');
    if (plan) plan.value = MS.state.plan;
    var dev = document.getElementById('proto-device');
    if (dev) dev.value = MS.state.device;
    var th = document.getElementById('proto-theme');
    if (th) th.value = MS.state.theme;
    var mon = document.getElementById('proto-monitor');
    if (mon) mon.checked = MS.state.monitor;
  }
  MS.syncProto = syncProto;

  function protoBar() {
    var roles = MS.ROLES.map(function (r) {
      return (
        '<button type="button" data-proto="role" data-v="' +
        r +
        '">' +
        MS.ROLE_LABEL[r] +
        '</button>'
      );
    }).join('');
    return (
      '<span class="p-name">Prototype</span>' +
      '<span class="p-group"><span class="p-label">View as</span><span class="p-seg" role="group" aria-label="View as">' +
      roles +
      '</span></span>' +
      '<span class="p-group p-device"><label class="p-label" for="proto-device">Device</label><select id="proto-device" title="Auto shows employees on a phone and everyone else on a laptop"><option value="auto">Auto</option><option value="desktop">Laptop</option><option value="phone">Phone</option></select></span>' +
      '<span class="p-group"><label class="p-label" for="proto-theme">Theme</label><select id="proto-theme"><option value="system">Auto</option><option value="light">Day</option><option value="dark">Night</option></select></span>' +
      '<span class="p-group"><label class="p-label" for="proto-plan">Account</label><select id="proto-plan"><option value="pro">Pro, paid</option><option value="small">Small, paid</option><option value="trial">Free trial</option><option value="pastdue">Payment failed</option><option value="cancelled">Cancelled</option></select></span>' +
      '<span class="p-group"><label class="p-label" for="proto-monitor" title="Mirrors the MONITOR_ENABLED server flag">Monitor</label><input type="checkbox" id="proto-monitor"></span>' +
      '<span class="p-spacer"></span>' +
      '<button class="p-btn" type="button" data-proto="notes">Design notes</button>' +
      '<button class="p-btn" type="button" data-proto="tour">Replay tour</button>' +
      '<a class="p-btn" href="#index">All screens</a>' +
      '<a class="p-btn" href="#about">Rationale</a>'
    );
  }

  function onProto(e) {
    var b = e.target.closest('[data-proto]');
    if (!b) return;
    var k = b.getAttribute('data-proto');
    var v = b.getAttribute('data-v');
    if (k === 'role') {
      var r = parse(location.hash);
      var page = r.roleless ? 'today' : r.page;
      var alias = ALIAS[v] && ALIAS[v][page];
      if (alias) page = alias;
      var def = MS.pages[page];
      if (def && def.roles && def.roles.indexOf(v) === -1) page = 'today';
      MS.state.role = v;
      save();
      var keep = !r.roleless && page === r.page ? r.params : [];
      location.hash = [v, page].concat(keep).join('.');
    } else if (k === 'device') {
      MS.state.device = v;
      save();
      syncDevice();
      setTimeout(placePins, 50);
    } else if (k === 'theme') {
      MS.state.theme = v;
      save();
      applyTheme();
    } else if (k === 'notes') {
      MS.state.notes = !MS.state.notes;
      activeNote = -1;
      save();
      render();
    } else if (k === 'tour') {
      if (MS.tour) MS.tour.restart();
    }
    syncProto();
  }

  /* ---------------------------------------------------------------- icons */
  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    calendar:
      '<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    repeat: '<path d="M7 7.5h13M16 3.5l4 4-4 4M17 16.5H4M8 12.5l-4 4 4 4"/>',
    play: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="m10 9 5 3-5 3z"/>',
    menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
    inbox:
      '<path d="M3 13.5h5l1.5 3h5l1.5-3h5"/><path d="M5.5 5h13L21 13.5V19a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19v-5.5z"/>',
    users:
      '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.7 3.2 2.5 3.5 5.2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6.5 8-6.5s7.2 2.5 8 6.5"/>',
    doc: '<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path d="M14 2.5V8h5.5M8.5 13h7M8.5 17h5"/>',
    sliders:
      '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6.5 15h4"/>',
    bell: '<path d="M6 8.5a6 6 0 0 1 12 0c0 6 2.5 8 2.5 8h-17S6 14.5 6 8.5"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.5-4.5"/>',
    help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.6-2.7 2.6M12 17h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    'chev-left': '<path d="m15 18-6-6 6-6"/>',
    'chev-right': '<path d="m9 18 6-6-6-6"/>',
    'chev-down': '<path d="m6 9 6 6 6-6"/>',
    upload:
      '<path d="M12 15.5V3.5M7 8l5-5 5 5"/><path d="M4 15.5v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    camera:
      '<path d="M14.5 4h-5L7.5 6.5H4.5a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h15a2 2 0 0 0 2-2V8.5a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.5"/>',
    edit: '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12"/><circle cx="12" cy="12" r="3"/>',
    clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7v5l3 2"/>',
    alert:
      '<path d="M10.3 3.9 1.9 18a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-5M12 8h.01"/>',
    send: '<path d="M21.5 2.5 11 13"/><path d="m21.5 2.5-7 19-3.5-8.5L2.5 9.5z"/>',
    more: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
    filter: '<path d="M3 5h18l-7 8.5V20l-4-2v-4.5z"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
    'user-plus':
      '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5M19 8v6M16 11h6"/>',
    bold: '<path d="M7 4.5h6a3.5 3.5 0 0 1 0 7H7zM7 11.5h7a3.5 3.5 0 0 1 0 7H7z"/>',
    italic: '<path d="M19 4.5h-9M14 19.5H5M15 4.5 9 19.5"/>',
    underline: '<path d="M6.5 4v6.5a5.5 5.5 0 0 0 11 0V4M5 20.5h14"/>',
    list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="17.5" r="1" fill="currentColor"/>',
    'list-ol':
      '<path d="M10 6.5h10M10 12h10M10 17.5h10M4 5.5h1.5v4M4 9.5h3M4 14.5h2.5L4 18.5h3"/>',
    link: '<path d="M10 13.5a4.5 4.5 0 0 0 6.4.4l2.8-2.8a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10.5a4.5 4.5 0 0 0-6.4-.4l-2.8 2.8a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>',
    undo: '<path d="M9 14.5 4 9.5l5-5"/><path d="M4 9.5h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="m15 14.5 5-5-5-5"/><path d="M20 9.5H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    minus: '<path d="M4 12h16"/>',
    heading: '<path d="M6 4.5v15M18 4.5v15M6 12h12"/>',
    external:
      '<path d="M14 3.5h6.5V10M20.5 3.5 11 13M18 14v5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V8a1.5 1.5 0 0 1 1.5-1.5h5"/>',
    logout:
      '<path d="M9.5 20.5H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h4.5M16 16.5l4.5-4.5L16 7.5M20.5 12H9"/>',
    phone:
      '<rect x="6.5" y="2.5" width="11" height="19" rx="2"/><path d="M11 18.5h2"/>',
    laptop:
      '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19.5h20"/>',
    mail: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m3 6.5 9 6.5 9-6.5"/>',
    trash: '<path d="M3.5 6.5h17M9 6.5V4h6v2.5M6 6.5l1 14h10l1-14"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5"/>',
    refresh:
      '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V8H16"/>',
    flag: '<path d="M5 21.5V4M5 4.5h12l-2 4 2 4H5"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    'play-solid': '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
    shield: '<path d="M12 21.5s8-3.5 8-10V5.5l-8-3-8 3v6c0 6.5 8 10 8 10"/>',
    monitor:
      '<rect x="2.5" y="4" width="19" height="13" rx="1.5"/><path d="M8.5 21h7M12 17v4"/>',
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    grip: '<circle cx="9" cy="6" r="1" fill="currentColor"/><circle cx="15" cy="6" r="1" fill="currentColor"/><circle cx="9" cy="12" r="1" fill="currentColor"/><circle cx="15" cy="12" r="1" fill="currentColor"/><circle cx="9" cy="18" r="1" fill="currentColor"/><circle cx="15" cy="18" r="1" fill="currentColor"/>',
    archive:
      '<rect x="2.5" y="4" width="19" height="5" rx="1"/><path d="M4.5 9v10a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>',
    message:
      '<path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L3 21l1.5-5.6A8.5 8.5 0 1 1 21 12"/>',
    download:
      '<path d="M12 3.5v12M7 10.5l5 5 5-5"/><path d="M4 15.5v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  };
  function sprite() {
    var s =
      '<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">';
    Object.keys(ICONS).forEach(function (k) {
      s +=
        '<symbol id="i-' +
        k +
        '" viewBox="0 0 24 24">' +
        ICONS[k] +
        '</symbol>';
    });
    return s + '</svg>';
  }

  /* ---------------------------------------------------------------- built-in pages */
  MS.page('notfound', {
    title: 'Not found',
    render: function () {
      return (
        '<div class="page narrow">' +
        ui.ph({
          title: 'That page doesn’t exist',
          sub: 'The link may be from an older version of the prototype.',
        }) +
        '<a class="btn" href="#index">See all screens</a></div>'
      );
    },
  });

  MS.page('more', {
    title: 'More',
    notes: [
      {
        at: '.list',
        title: 'Four tabs, then More',
        body: 'A phone tab bar holds five targets comfortably. Each role gets its four most-used pages as tabs; everything else lives here, in the same order as the laptop menu.',
      },
    ],
    render: function (ctx) {
      var shown = TABS[ctx.role];
      var rest = NAV[ctx.role].filter(function (it) {
        return it !== '|' && shown.indexOf(it[0]) === -1;
      });
      if (MS.state.monitor && ctx.role !== 'tl')
        rest.push(['monitor', 'Monitor', 'monitor']);
      return (
        '<div class="page narrow">' +
        ui.ph({ title: 'More' }) +
        '<div class="row" style="gap:12px;margin-bottom:18px">' +
        ui.av(ctx.me.id, 'lg') +
        '<div><div class="strong">' +
        esc(MS.name(ctx.me.id)) +
        '</div><div class="small muted">' +
        esc(ctx.me.title) +
        ', ' +
        esc(D.company.name) +
        '</div></div></div>' +
        '<ul class="list sheet in-sheet more-list">' +
        rest
          .map(function (it) {
            var c = navCount(ctx.role, it[0], ctx.me);
            return (
              '<li><a class="row grow" style="text-decoration:none;gap:12px" href="' +
              MS.link(it[0]) +
              '">' +
              MS.icon(it[2]) +
              '<span class="grow">' +
              esc(it[1]) +
              '</span>' +
              (hrLocked(it[0])
                ? MS.icon('lock', 'sm')
                : c
                  ? '<span class="n-count">' + c.n + '</span>'
                  : '') +
              MS.icon('chev-right', 'sm') +
              '</a></li>'
            );
          })
          .join('') +
        '<li><a class="row grow" style="text-decoration:none;gap:12px" href="' +
        MS.link('me') +
        '">' +
        MS.icon('user') +
        '<span class="grow">My profile</span>' +
        MS.icon('chev-right', 'sm') +
        '</a></li>' +
        '<li><a class="row grow" style="text-decoration:none;gap:12px" href="#signin">' +
        MS.icon('logout') +
        '<span class="grow">Sign out</span></a></li>' +
        '</ul></div>'
      );
    },
  });

  /* ---------------------------------------------------------------- boot */
  function boot() {
    document.body.insertAdjacentHTML('afterbegin', sprite());
    var bar = document.getElementById('proto');
    bar.innerHTML = protoBar();
    bar.addEventListener('click', onProto);
    document
      .getElementById('proto-plan')
      .addEventListener('change', function (e) {
        MS.state.plan = e.target.value;
        save();
        render();
      });
    document
      .getElementById('proto-device')
      .addEventListener('change', function (e) {
        MS.state.device = e.target.value;
        save();
        syncDevice();
        setTimeout(placePins, 50);
      });
    document
      .getElementById('proto-theme')
      .addEventListener('change', function (e) {
        MS.state.theme = e.target.value;
        save();
        applyTheme();
      });
    document
      .getElementById('proto-monitor')
      .addEventListener('change', function (e) {
        MS.state.monitor = e.target.checked;
        save();
        render();
        MS.toast(
          e.target.checked
            ? 'Monitor shown, as if MONITOR_ENABLED=true'
            : 'Monitor hidden again',
        );
      });
    stageEl = document.getElementById('stage');
    deviceEl = document.getElementById('device');
    appEl = document.getElementById('app');
    layerEl = document.getElementById('layer');
    pinsEl = document.getElementById('pins');
    MS.el = { app: appEl, layer: layerEl, device: deviceEl };
    applyTheme();
    syncProto();

    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-act]');
      if (!el || !deviceEl.contains(el)) return;
      var name = el.getAttribute('data-act');
      if (el.tagName === 'A' && !el.getAttribute('href')) e.preventDefault();
      if (dispatch(name, el, e) && el.tagName === 'BUTTON') e.preventDefault();
    });
    document.addEventListener('change', function (e) {
      var el = e.target.closest('[data-change]');
      if (el && deviceEl.contains(el))
        dispatch(el.getAttribute('data-change'), el, e);
    });
    document.addEventListener('input', function (e) {
      var el = e.target.closest('[data-input]');
      if (el && deviceEl.contains(el))
        dispatch(el.getAttribute('data-input'), el, e);
    });
    document.addEventListener('submit', function (e) {
      var el = e.target.closest('form');
      if (!el || !deviceEl.contains(el)) return;
      e.preventDefault();
      if (el.getAttribute('data-submit'))
        dispatch(el.getAttribute('data-submit'), el, e);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && layerEl.innerHTML) {
        closeLayer();
        var v = appEl.querySelector('.view');
        if (v) v.focus({ preventScroll: true });
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (!MS.pages[MS.ctx.page] || !MS.pages[MS.ctx.page].bare)
          openPalette();
      }
    });
    window.addEventListener('hashchange', function () {
      render({ top: true });
    });
    window.addEventListener('resize', placePins);
    render({ top: true });
  }
  MS.boot = boot;
})();
