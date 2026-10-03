/* Monitor. Activity monitoring for remote staff who have agreed to it, during
   their remote shifts only. The desktop agent can't legally ship until it has
   Privacy Act 1988 and state surveillance law sign-off, so the whole module is
   hidden unless the MONITOR_ENABLED server flag is on (MS.state.monitor), and
   it is never on a price list. Transparency first: the employee sees exactly
   what their manager sees, plus who looked at what. */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var F = MS.fmt;
  var Q = MS.q;
  var ui = MS.ui;
  var esc = MS.esc;

  /* Brew & Co's one remote role for the demo. Priya does catering orders and
     the online-order inbox from home on Tue and Thu mornings, when she isn't
     rostered at the café. This Thursday she is on the floor, so nothing is
     captured today. */
  D.monitor = D.monitor || {
    remote: {
      person: 'priya',
      title: 'Catering orders and the online-order inbox',
      days: 'Tue and Thu',
      from: '09:00',
      to: '13:00',
      next: '2026-10-08',
    },
    notice: {
      version: 1,
      title: 'Remote work monitoring notice',
      published: '2026-09-18',
    },
    interval: 10,
    retention: 30,
    pauseLimit: { each: 15, perShift: 30 },
    consents: [
      {
        person: 'priya',
        version: 1,
        at: '2026-09-21T08:52',
        device: 'Priya’s laptop, Windows',
        revoked: null,
      },
      {
        person: 'chloe',
        version: 1,
        at: '2026-08-04T09:10',
        device: 'Café office laptop',
        revoked: '2026-08-31T15:20',
        note: 'Covered the inbox in August. Her data was deleted on 30 Sep.',
      },
    ],
    shifts: [
      {
        id: 'r1',
        date: '2026-09-29',
        from: '09:00',
        to: '13:00',
        active: 186,
        idle: 31,
        paused: 14,
        flagged: 9,
        shots: 22,
        apps: [
          ['Square Online: orders', 94],
          ['Gmail: catering inbox', 52],
          ['Google Sheets: catering week 40', 24],
          ['Bidfood ordering portal', 16],
        ],
      },
      {
        id: 'r2',
        date: '2026-09-24',
        from: '09:00',
        to: '13:00',
        active: 201,
        idle: 35,
        paused: 0,
        flagged: 4,
        shots: 24,
        apps: [
          ['Square Online: orders', 102],
          ['Gmail: catering inbox', 61],
          ['Google Sheets: catering week 39', 26],
          ['Bidfood ordering portal', 12],
        ],
      },
      {
        id: 'r3',
        date: '2026-09-22',
        from: '09:00',
        to: '13:00',
        active: 192,
        idle: 48,
        paused: 0,
        flagged: 0,
        shots: 24,
        apps: [
          ['Square Online: orders', 88],
          ['Gmail: catering inbox', 70],
          ['Google Sheets: catering week 39', 34],
        ],
      },
      {
        id: 'r4',
        date: '2026-09-17',
        from: '09:00',
        to: '13:00',
        active: 210,
        idle: 30,
        paused: 0,
        flagged: 0,
        shots: 24,
        apps: [
          ['Square Online: orders', 110],
          ['Gmail: catering inbox', 64],
          ['Google Sheets: catering week 38', 36],
        ],
      },
    ],
    flags: [
      {
        id: 'f1',
        shift: 'r1',
        time: '11:52',
        site: 'youtube.com',
        mins: 9,
        block: 'b7',
        note: 'Supplier’s how-to video for the new catering order form.',
      },
      {
        id: 'f2',
        shift: 'r2',
        time: '10:14',
        site: 'facebook.com',
        mins: 4,
        block: 'b4',
        note: '',
      },
    ],
    blocklist: [
      {
        id: 'b1',
        pattern: '*.bet',
        category: 'Gambling',
        severity: 'high',
        by: 'tess',
        added: '2026-09-18',
      },
      {
        id: 'b2',
        pattern: '*casino*',
        category: 'Gambling',
        severity: 'high',
        by: 'tess',
        added: '2026-09-18',
      },
      {
        id: 'b3',
        pattern: '*torrent*',
        category: 'Piracy',
        severity: 'high',
        by: 'tess',
        added: '2026-09-18',
      },
      {
        id: 'b4',
        pattern: 'facebook.com',
        category: 'Social media',
        severity: 'low',
        by: 'tess',
        added: '2026-09-18',
      },
      {
        id: 'b5',
        pattern: 'instagram.com',
        category: 'Social media',
        severity: 'low',
        by: 'tess',
        added: '2026-09-18',
      },
      {
        id: 'b6',
        pattern: 'tiktok.com',
        category: 'Social media',
        severity: 'low',
        by: 'tess',
        added: '2026-09-18',
      },
      {
        id: 'b7',
        pattern: 'youtube.com',
        category: 'Streaming',
        severity: 'low',
        by: 'tess',
        added: '2026-09-18',
      },
      {
        id: 'b8',
        pattern: 'netflix.com',
        category: 'Streaming',
        severity: 'medium',
        by: 'tess',
        added: '2026-09-18',
      },
    ],
    access: [
      {
        by: 'jordan',
        shot: 'r1-1150',
        at: '2026-09-30T09:05',
        reason: 'Checking the flagged YouTube visit',
      },
    ],
    withdrawn: null,
    deleteAsked: null,
  };
  var M = D.monitor;

  MS.css(
    'monitor',
    [
      '.app[data-page="monitor"] .table-wrap{position:relative}',
      '.mo-lead{display:flex;flex-direction:column;gap:8px;padding:18px 20px;border:1px solid var(--rule-2);border-radius:var(--r-3);background:var(--sheet);margin-bottom:26px}',
      '.mo-lead .ml-say{font-size:var(--t-lg);font-weight:700;font-stretch:84%;line-height:1.3;max-width:60ch}',
      '.mo-shifts > li{padding:0;border-bottom:1px solid var(--rule)}',
      '.mo-shifts > li:last-child{border-bottom:0}',
      '.mo-pick{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:150px minmax(0,1fr) 190px;gap:6px 16px;align-items:center;width:100%;padding:12px 16px}',
      '.mo-pick:hover{background:var(--sheet-2)}',
      '.mo-pick:focus-visible{outline:2px solid var(--ink);outline-offset:-2px}',
      '.mo-pick[aria-pressed="true"]{background:var(--sheet-2);box-shadow:inset 0 0 0 1px var(--ink-3)}',
      '.mo-pick .mp-when{font-weight:650}',
      '.mo-pick .mp-nums{font-size:var(--t-sm);color:var(--ink-2);font-variant-numeric:tabular-nums}',
      '.mo-bar{display:flex;height:12px;border-radius:2px;overflow:hidden;background:var(--sheet-3)}',
      '.mo-bar span{display:block;height:100%}',
      '.mo-bar .mb-a,.mo-key .mb-a{background:var(--ink-2)}',
      '.mo-bar .mb-i,.mo-key .mb-i{background:var(--rule-2)}',
      '.mo-bar .mb-p,.mo-key .mb-p{background:repeating-linear-gradient(90deg,var(--ink-3) 0 2px,transparent 2px 5px)}',
      '.mo-bar .mb-f,.mo-key .mb-f{background:var(--pen)}',
      '.mo-key{display:flex;gap:6px 16px;flex-wrap:wrap;font-size:var(--t-sm);color:var(--ink-2)}',
      '.mo-key span{display:inline-flex;gap:6px;align-items:center}',
      '.mo-key i{display:inline-block;width:12px;height:12px;border-radius:2px}',
      '.mo-apps li{display:grid;grid-template-columns:minmax(0,1fr) 70px;gap:12px;padding:6px 0;border-bottom:1px solid var(--rule);font-size:var(--t-sm)}',
      '.mo-apps li:last-child{border-bottom:0}',
      '.mo-apps .mo-r{text-align:right;font-variant-numeric:tabular-nums}',
      '.mo-shots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}',
      '.mo-shot{margin:0;display:flex;flex-direction:column;gap:6px}',
      '.mo-screen{position:relative;aspect-ratio:16/10;border:1px solid var(--rule-2);border-radius:var(--r-1);overflow:hidden;background:var(--sheet)}',
      '.mo-screen .sc{position:absolute;inset:0;display:grid;grid-template-columns:22% minmax(0,1fr);grid-template-rows:12% minmax(0,1fr)}',
      '.mo-screen.mo-blur .sc{filter:blur(6px);transform:scale(1.08)}',
      '.mo-screen .sc-top{grid-column:1 / -1;background:var(--sheet-3);border-bottom:1px solid var(--rule)}',
      '.mo-screen .sc-side{background:var(--sheet-2);border-right:1px solid var(--rule);padding:8%;display:flex;flex-direction:column;gap:8%}',
      '.mo-screen .sc-main{padding:6%;display:flex;flex-direction:column;gap:7%}',
      '.mo-screen i{display:block;height:6%;min-height:3px;border-radius:2px;background:var(--rule-2)}',
      '.mo-screen i.mo-d{background:var(--ink-3)}',
      '.mo-screen i.mo-v{height:40%;background:var(--ink-2)}',
      '.mo-screen .sc-veil{position:absolute;inset:0;display:grid;place-items:center}',
      '.mo-shot figcaption{display:flex;justify-content:space-between;gap:6px;align-items:center;font-size:var(--t-sm)}',
      '.mo-shot .ms-t{font-weight:650;font-variant-numeric:tabular-nums}',
      '.mo-flags > li{align-items:flex-start}',
      '.mo-flag-note{font-size:var(--t-sm);margin-top:4px;padding:6px 10px;border-radius:var(--r-2);background:var(--sheet-2)}',
      '.mo-side{display:flex;flex-direction:column;gap:22px}',
      '.mo-side .sheet-head{background:var(--sheet-2)}',
      '.mo-week{display:flex;flex-direction:column;gap:2px}',
      '.mo-day{display:grid;grid-template-columns:64px minmax(0,1fr);gap:10px;align-items:center;min-height:38px}',
      '.mo-day .md-l{font-size:var(--t-sm);font-weight:650}',
      '.mo-day .md-l span{display:block;font-weight:500;color:var(--ink-3);font-size:var(--t-xs)}',
      '.mo-track{position:relative;height:30px;border-radius:var(--r-1);background-image:linear-gradient(90deg,var(--rule) 1px,transparent 1px);background-size:calc(100% / 17) 100%;background-color:var(--sheet)}',
      '.mo-blk{position:absolute;top:3px;bottom:3px;border-radius:var(--r-1);font-size:var(--t-xs);font-weight:650;padding:4px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.5}',
      '.mo-blk.mo-cafe{border:1px solid var(--rule-2);background:var(--sheet-2);color:var(--ink-2)}',
      '.mo-blk.mo-cap{background:var(--ink);color:var(--sheet)}',
      '.mo-now{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--pen)}',
      '.mo-hours{display:grid;grid-template-columns:64px minmax(0,1fr);gap:10px;font-size:var(--t-xs);color:var(--ink-3)}',
      '.mo-hours div{display:flex;justify-content:space-between}',
      '.mo-agree li{display:grid;grid-template-columns:18px minmax(0,1fr);gap:8px;padding:6px 0}',
      '.mo-agree li svg{margin-top:2px}',
      '.mo-ctl > li{align-items:flex-start;flex-wrap:wrap}',
      '.mo-ctl .li-main{min-width:220px}',
      '.mo-preview{background:var(--blue-soft);color:var(--blue);font-weight:600;font-size:var(--t-sm);padding:8px 12px;border-radius:var(--r-2);margin-bottom:14px}',
      '.mo-proto{border:1px dashed var(--rule-2);border-radius:var(--r-2);padding:8px 10px;font-size:var(--t-sm);color:var(--ink-3);margin-bottom:16px}',
      '.f-err{font-size:var(--t-sm);color:var(--pen);font-weight:600}',
      '.mo-add{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr) auto;gap:10px;align-items:end}',
      '@container app (max-width:760px){.mo-pick{grid-template-columns:minmax(0,1fr);padding:12px}.mo-shots{grid-template-columns:repeat(2,minmax(0,1fr))}.mo-add{grid-template-columns:minmax(0,1fr)}.mo-day,.mo-hours{grid-template-columns:48px minmax(0,1fr)}.mo-blk{font-size:10.5px;padding:4px 3px}.mo-lead{padding:14px 16px}}',
    ].join('\n'),
  );

  var NOW = D.now.date + 'T' + D.now.time;
  var PRIYA = M.remote.person;
  var SEV = {
    high: ['High', 'pen'],
    medium: ['Medium', 'wait'],
    low: ['Low', ''],
  };
  var CATEGORIES = [
    'Gambling',
    'Adult',
    'Piracy',
    'Social media',
    'Streaming',
    'Shopping',
    'Other',
  ];

  function hm(m) {
    var h = Math.floor(m / 60);
    var r = m % 60;
    return h ? h + 'h' + (r ? ' ' + r + 'm' : '') : r + 'm';
  }
  function shiftById(id) {
    for (var i = 0; i < M.shifts.length; i++)
      if (M.shifts[i].id === id) return M.shifts[i];
    return null;
  }
  function blockById(id) {
    for (var i = 0; i < M.blocklist.length; i++)
      if (M.blocklist[i].id === id) return M.blocklist[i];
    return null;
  }
  function consentOf(pid) {
    for (var i = 0; i < M.consents.length; i++)
      if (M.consents[i].person === pid) return M.consents[i];
    return null;
  }
  function capturing() {
    var c = consentOf(PRIYA);
    return !!c && !c.revoked && !MS.readOnly();
  }
  function remoteWhen() {
    return (
      M.remote.days +
      ', ' +
      F.time(M.remote.from) +
      ' to ' +
      F.time(M.remote.to)
    );
  }
  function nextRemote() {
    return F.day(M.remote.next) + ', ' + F.time(M.remote.from);
  }
  function deleteOn(s) {
    return F.day(F.addDays(s.date, M.retention));
  }
  function bucket(ctx) {
    var key = ctx.role === 'employee' ? 'me' : 'mgr';
    ctx.local[key] = ctx.local[key] || { sel: M.shifts[0].id, revealed: {} };
    return ctx.local[key];
  }

  /* ------------------------------------------------------------ shared pieces */
  function bar(s) {
    var t = s.active + s.idle + s.paused + s.flagged || 1;
    function seg(cls, v) {
      return v
        ? '<span class="' +
            cls +
            '" style="width:' +
            ((v / t) * 100).toFixed(1) +
            '%"></span>'
        : '';
    }
    return (
      '<div class="mo-bar" role="img" aria-label="' +
      hm(s.active) +
      ' active, ' +
      hm(s.idle) +
      ' idle, ' +
      hm(s.paused) +
      ' paused, ' +
      hm(s.flagged) +
      ' on flagged sites">' +
      seg('mb-a', s.active) +
      seg('mb-i', s.idle) +
      seg('mb-p', s.paused) +
      seg('mb-f', s.flagged) +
      '</div>'
    );
  }
  function key() {
    return '<div class="mo-key"><span><i class="mb-a"></i>Active</span><span><i class="mb-i"></i>Idle</span><span><i class="mb-p"></i>Paused</span><span><i class="mb-f"></i>On a flagged site</span></div>';
  }

  function shiftList(ctx, B) {
    if (MS.readOnly() && !M.shifts.length)
      return ui.empty('Nothing captured', '');
    return (
      '<ul class="sheet mo-shifts" data-note="shifts">' +
      M.shifts
        .map(function (s) {
          var on = B.sel === s.id;
          var nums =
            hm(s.active) +
            ' active, ' +
            hm(s.idle) +
            ' idle' +
            (s.paused ? ', ' + hm(s.paused) + ' paused' : '') +
            (s.flagged ? ', ' + hm(s.flagged) + ' flagged' : '');
          return (
            '<li><button class="mo-pick" type="button" data-act="pick" data-id="' +
            s.id +
            '" aria-pressed="' +
            on +
            '"><span><span class="mp-when" style="display:block">' +
            F.day(s.date) +
            '</span><span class="small muted">' +
            F.time(s.from) +
            '–' +
            F.time(s.to) +
            ', remote</span></span>' +
            bar(s) +
            '<span class="mp-nums">' +
            nums +
            '</span></button></li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }

  /* fake screen contents: an inbox, an order list, a sheet, a video page */
  var SHOT_TIMES = ['09:10', '09:50', '10:30', '11:10', '11:50', '12:30'];
  function shotKind(s, i) {
    var apps = s.apps;
    if (s.id === 'r1' && i === 4)
      return {
        title: 'youtube.com: Bidfood order form walkthrough',
        video: true,
        flagged: true,
      };
    var a = apps[i % apps.length][0];
    return { title: a, video: false, flagged: false };
  }
  function screen(kind, blur) {
    var main = kind.video
      ? '<i class="mo-v"></i><i class="mo-d" style="width:70%"></i><i style="width:50%"></i>'
      : '<i class="mo-d" style="width:55%"></i><i></i><i style="width:88%"></i><i></i><i style="width:72%"></i><i></i><i style="width:80%"></i>';
    return (
      '<div class="mo-screen' +
      (blur ? ' mo-blur' : '') +
      '" aria-hidden="true"><div class="sc"><div class="sc-top"></div><div class="sc-side"><i class="mo-d"></i><i></i><i></i><i></i></div><div class="sc-main">' +
      main +
      '</div></div></div>'
    );
  }
  function shots(ctx, s, B, self) {
    var items = SHOT_TIMES.map(function (t, i) {
      var id = s.id + '-' + t.replace(':', '');
      var kind = shotKind(s, i);
      var open = !!B.revealed[id];
      return (
        '<figure class="mo-shot">' +
        screen(kind, !open) +
        '<figcaption><span><span class="ms-t">' +
        F.time(t) +
        '</span>' +
        (kind.flagged ? ' ' + ui.chip('Flagged', '', 'flag') : '') +
        '<span class="small muted" style="display:block">' +
        (open ? esc(kind.title) : 'Blurred') +
        '</span></span>' +
        '<button class="btn sm' +
        (open ? ' quiet' : '') +
        '" type="button" data-act="' +
        (open ? 'hide' : self ? 'reveal-own' : 'reveal') +
        '" data-id="' +
        id +
        '" data-title="' +
        esc(kind.title) +
        '" aria-label="' +
        (open ? 'Blur' : 'Reveal') +
        ' the ' +
        F.time(t) +
        ' screenshot">' +
        (open ? 'Blur' : 'Reveal') +
        '</button></figcaption></figure>'
      );
    });
    return (
      '<div class="mo-shots">' +
      items.join('') +
      '</div><p class="small faint">Showing 6 of ' +
      s.shots +
      '. One every ' +
      M.interval +
      ' minutes during the shift' +
      (s.paused ? ', none while paused' : '') +
      '. Deleted ' +
      deleteOn(s) +
      '.</p>'
    );
  }

  function flagsFor(s) {
    return M.flags.filter(function (f) {
      return f.shift === s.id;
    });
  }
  function flagList(ctx, s, self) {
    var list = flagsFor(s);
    var B = bucket(ctx);
    if (!list.length)
      return '<p class="muted small">No flagged sites on this shift.</p>';
    return (
      '<ul class="list mo-flags">' +
      list
        .map(function (f) {
          var b = blockById(f.block) || {
            category: 'Other',
            severity: 'low',
            pattern: f.site,
          };
          var sev = SEV[b.severity];
          var note = f.note
            ? '<div class="mo-flag-note"><strong>' +
              esc(MS.first(PRIYA)) +
              '’s note:</strong> ' +
              esc(f.note) +
              '</div>'
            : self
              ? B.noteFor === f.id
                ? '<form class="stack" style="margin-top:6px" data-submit="flag-note" data-id="' +
                  f.id +
                  '" novalidate><label class="small strong" for="mo-note">Add a note Jordan will see</label><textarea class="textarea" id="mo-note" style="min-height:64px" placeholder="e.g. Looking up a supplier’s page"></textarea><div class="row"><button class="btn sm primary" type="submit">Save note</button><button class="btn sm quiet" type="button" data-act="note-cancel">Cancel</button></div></form>'
                : '<button class="link-btn small" type="button" data-act="note-open" data-id="' +
                  f.id +
                  '" style="margin-top:4px">Add a note Jordan will see</button>'
              : '<div class="small faint" style="margin-top:4px">No note from ' +
                esc(MS.first(PRIYA)) +
                ' yet.</div>';
          return (
            '<li><span class="li-main"><span class="li-title" style="display:block">' +
            esc(f.site) +
            ', ' +
            f.mins +
            ' min from ' +
            F.time(f.time) +
            '</span><span class="li-sub">Matched ' +
            esc(b.pattern) +
            ', ' +
            esc(b.category.toLowerCase()) +
            '</span>' +
            note +
            '</span>' +
            ui.chip(sev[0], sev[1], 'flag') +
            '</li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }

  function shiftDetail(ctx, B, self) {
    var s = shiftById(B.sel) || M.shifts[0];
    return (
      '<section class="section" data-note="detail" aria-labelledby="mo-detail-h">' +
      '<div class="section-head"><h2 id="mo-detail-h">' +
      F.dayLong(s.date) +
      ', ' +
      F.time(s.from) +
      '–' +
      F.time(s.to) +
      '</h2><span class="sh-sub">Nothing before ' +
      F.time(s.from) +
      ' or after ' +
      F.time(s.to) +
      '</span></div>' +
      '<div class="cols even" style="gap:24px"><div class="stack"><h3>Where the time went</h3><ul class="mo-apps">' +
      s.apps
        .map(function (a) {
          return (
            '<li><span>' +
            esc(a[0]) +
            '</span><span class="mo-r">' +
            hm(a[1]) +
            '</span></li>'
          );
        })
        .join('') +
      (s.flagged
        ? '<li><span>Flagged sites</span><span class="mo-r">' +
          hm(s.flagged) +
          '</span></li>'
        : '') +
      '<li><span class="muted">Idle, no mouse or keyboard for 5 minutes or more</span><span class="mo-r">' +
      hm(s.idle) +
      '</span></li>' +
      (s.paused
        ? '<li><span class="muted">Paused by ' +
          esc(MS.first(PRIYA)) +
          '</span><span class="mo-r">' +
          hm(s.paused) +
          '</span></li>'
        : '') +
      '</ul></div>' +
      '<div class="stack"><h3>Flagged sites</h3>' +
      flagList(ctx, s, self) +
      '</div></div>' +
      '<div class="stack" data-note="shots"><h3>Screenshots</h3>' +
      shots(ctx, s, B, self) +
      '</div>' +
      '</section>'
    );
  }

  function accessLog(self) {
    return (
      '<div class="sheet" data-note="access"><div class="sheet-head"><h3>' +
      (self ? 'Who has opened your screenshots' : 'Screenshot access log') +
      '</h3></div>' +
      (M.access.length
        ? '<ul class="list in-sheet">' +
          M.access
            .map(function (a) {
              var s = shiftById(a.shot.split('-')[0]);
              var t = a.shot.split('-')[1];
              return (
                '<li><span class="li-main"><span class="li-title" style="display:block">' +
                esc(MS.name(a.by)) +
                '</span><span class="li-sub">Opened the ' +
                F.time(t.slice(0, 2) + ':' + t.slice(2)) +
                ' screenshot from ' +
                (s ? F.day(s.date) : 'a shift') +
                ', on ' +
                F.stamp(a.at) +
                '. Reason: ' +
                esc(a.reason) +
                '</span></span></li>'
              );
            })
            .join('') +
          '</ul>'
        : '<p class="small muted" style="padding:14px 18px">No one has opened a screenshot.</p>') +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ off */
  function offPage(ctx) {
    return (
      '<div class="page narrow">' +
      ui.ph({
        title: 'Monitor is switched off',
        sub: 'It’s built, but it can’t be used yet.',
      }) +
      '<div class="stack lg" style="max-width:62ch">' +
      '<p data-note="what">Monitor lets a business see what remote staff do on their work computer during remote shifts: the app or site in front, active and idle time, screenshots and visits to blocked sites. It only works for people who have agreed to it.</p>' +
      '<p data-note="why">Its desktop agent can’t be used until it has been checked against the Privacy Act 1988 and state surveillance laws. Until then Monitor is hidden from everyone, owners included, unless the server’s MONITOR_ENABLED flag is turned on. It isn’t part of any plan and isn’t on the price list.</p>' +
      '<p class="mo-proto" data-note="switch">Prototype: tick <strong>Monitor</strong> in the bar at the top to see the design as if the flag were on.</p>' +
      '<div class="row"><a class="btn" href="' +
      MS.link('today') +
      '">Back to Today</a></div>' +
      '</div></div>'
    );
  }

  /* ------------------------------------------------------------ manager */
  function lead() {
    var c = consentOf(PRIYA);
    var who = esc(MS.name(PRIYA));
    var say;
    var today;
    if (c && c.revoked) {
      say =
        'No one is monitored. ' +
        who +
        ' withdrew consent on ' +
        F.stamp(c.revoked) +
        ', so her agent has stopped.';
      today =
        'What was captured before then is deleted on its normal schedule, ' +
        M.retention +
        ' days after each shift.';
    } else {
      say =
        '1 person is monitored: ' +
        who +
        ', ' +
        esc(M.remote.title.toLowerCase()) +
        ', from home on ' +
        esc(remoteWhen()) +
        '. Nothing is captured outside those shifts.';
      today = MS.readOnly()
        ? 'Capture is off while the subscription is cancelled. What’s already here stays visible until it’s deleted.'
        : 'Today ' +
          esc(MS.first(PRIYA)) +
          ' is working at the café, 9am to 4:30pm, so nothing is being captured. Next remote shift ' +
          nextRemote() +
          '.';
    }
    return (
      '<section class="mo-lead" data-note="scope"><p class="ml-say">' +
      say +
      '</p><p class="muted">' +
      today +
      '</p></section>'
    );
  }

  function consentRoster() {
    return (
      '<div class="sheet" data-note="consent"><div class="sheet-head"><h3>Consent</h3><span class="small faint">' +
      esc(M.notice.title) +
      '</span></div><ul class="list in-sheet">' +
      M.consents
        .map(function (c) {
          var chip = c.revoked
            ? ui.chip('Withdrawn ' + F.short(c.revoked.slice(0, 10)), 'line')
            : ui.chip('Agreed', 'go', 'check');
          var sub =
            'Version ' +
            c.version +
            ', agreed ' +
            F.stamp(c.at) +
            ' on ' +
            esc(c.device) +
            '.' +
            (c.revoked ? ' Withdrawn ' + F.stamp(c.revoked) + '.' : '') +
            (c.note ? ' ' + esc(c.note) : '');
          return (
            '<li class="row top">' + ui.who(c.person, sub) + chip + '</li>'
          );
        })
        .join('') +
      '</ul><p class="small faint" style="padding:0 18px 14px">Only people who agreed appear on this page. Consent is given in the desktop app, after it shows exactly what it collects.</p></div>'
    );
  }

  function retentionBox(ctx) {
    var admin = ctx.role === 'admin';
    var oldest = M.shifts[M.shifts.length - 1];
    return (
      '<div class="sheet pad stack" data-note="retention"><h3>How long it’s kept</h3>' +
      (admin
        ? '<div class="field"><label for="mo-ret">Delete activity and screenshots after</label><select class="select" id="mo-ret" data-change="retention"' +
          (MS.readOnly() ? ' disabled' : '') +
          '>' +
          [7, 14, 30]
            .map(function (d) {
              return (
                '<option value="' +
                d +
                '"' +
                (M.retention === d ? ' selected' : '') +
                '>' +
                d +
                ' days</option>'
              );
            })
            .join('') +
          '</select></div>'
        : '<p><strong>' +
          M.retention +
          ' days</strong>, then deleted automatically.</p>') +
      '<p class="small muted">Next deletion: the ' +
      F.day(oldest.date) +
      ' shift, on ' +
      deleteOn(oldest) +
      '.' +
      (admin
        ? ' Shorter only applies from now on; ' +
          esc(MS.first(PRIYA)) +
          ' is told when it changes.'
        : ' Only Tess can change this.') +
      '</p></div>'
    );
  }

  function tabs(ctx, cur) {
    return ui.tabs(
      [
        { key: 'overview', label: 'Overview', href: MS.link('monitor') },
        {
          key: 'blocklist',
          label: 'Blocklist',
          count: M.blocklist.length,
          href: MS.link('monitor', 'blocklist'),
        },
      ],
      cur,
    );
  }

  function dashboard(ctx) {
    var B = bucket(ctx);
    var c = consentOf(PRIYA);
    var body =
      c && !c.revoked
        ? shiftList(ctx, B) +
          '<div style="margin-top:8px">' +
          key() +
          '</div>' +
          '<div style="margin-top:28px">' +
          shiftDetail(ctx, B, false) +
          '</div>'
        : ui.empty(
            'Nothing to show',
            esc(MS.first(PRIYA)) +
              ' withdrew consent. Earlier shifts are hidden from this page as soon as consent is withdrawn, and deleted on schedule.',
          );
    return (
      '<div class="page">' +
      ui.ph({
        title: 'Monitor',
        sub:
          'Activity for remote staff who agreed to it, during their remote shifts only. ' +
          esc(MS.first(PRIYA)) +
          ' sees everything on this page about her.',
        actions:
          '<a class="btn" href="' +
          MS.link('monitor', 'me') +
          '">' +
          MS.icon('eye', 'sm') +
          'See what ' +
          esc(MS.first(PRIYA)) +
          ' sees</a>',
      }) +
      tabs(ctx, 'overview') +
      lead() +
      '<div class="cols side"><div style="min-width:0"><div class="section-head" style="margin-bottom:10px"><h2>Remote shifts</h2><span class="sh-sub">Last ' +
      M.retention +
      ' days</span></div>' +
      body +
      '</div>' +
      '<div class="mo-side">' +
      consentRoster() +
      retentionBox(ctx) +
      accessLog(false) +
      '</div></div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ blocklist */
  function blocklist(ctx) {
    var admin = ctx.role === 'admin';
    var L = bucket(ctx);
    var ro = MS.readOnly();
    var hits = {};
    M.flags.forEach(function (f) {
      hits[f.block] = (hits[f.block] || 0) + 1;
    });
    var order = { high: 0, medium: 1, low: 2 };
    var rows = M.blocklist
      .slice()
      .sort(function (a, b) {
        return (
          order[a.severity] - order[b.severity] ||
          a.pattern.localeCompare(b.pattern)
        );
      })
      .map(function (b) {
        var sev = SEV[b.severity];
        return (
          '<tr><td class="strong">' +
          esc(b.pattern) +
          '</td><td>' +
          esc(b.category) +
          '</td><td>' +
          ui.chip(sev[0], b.severity === 'low' ? 'line' : '') +
          '</td><td class="r num">' +
          (hits[b.id] || 0) +
          '</td><td class="small muted nowrap">' +
          esc(MS.first(b.by)) +
          ', ' +
          F.short(b.added) +
          '</td>' +
          '<td class="r">' +
          (admin && !ro
            ? '<button class="btn sm quiet danger" type="button" data-act="block-remove" data-id="' +
              b.id +
              '" aria-label="Remove ' +
              esc(b.pattern) +
              '">' +
              MS.icon('trash', 'sm') +
              'Remove</button>'
            : '') +
          '</td></tr>'
        );
      })
      .join('');
    var e = L.blockErr;
    var form = admin
      ? ro
        ? '<div data-note="add">' +
          ui.callout(
            'pen',
            'lock',
            'The blocklist can’t be changed while the subscription is cancelled',
            'It still applies to anything captured before the subscription ended.',
          ) +
          '</div>'
        : '<form class="sheet pad stack" data-submit="block-add" novalidate data-note="add"><h3>Add a pattern</h3><div class="mo-add">' +
          '<div class="field"><label for="mo-pat">Site or pattern</label><input class="input" id="mo-pat" placeholder="e.g. *.bet or reddit.com" value="' +
          esc(L.pat || '') +
          '" autocomplete="off" spellcheck="false"' +
          (e
            ? ' aria-invalid="true" aria-describedby="mo-pat-err"'
            : ' aria-describedby="mo-pat-hint"') +
          '></div>' +
          '<div class="field"><label for="mo-cat">Category</label><select class="select" id="mo-cat">' +
          CATEGORIES.map(function (c) {
            return '<option>' + c + '</option>';
          }).join('') +
          '</select></div>' +
          '<div class="field"><label for="mo-sev">Severity</label><select class="select" id="mo-sev"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div>' +
          '<button class="btn primary" type="submit">Add</button></div>' +
          (e
            ? '<span class="f-err" id="mo-pat-err">' + esc(e) + '</span>'
            : '<span class="f-hint" id="mo-pat-hint">Use * for any characters. Matching happens on the laptop, and only the match is sent, not the full address.</span>') +
          '</form>'
      : '<p class="small muted" data-note="add">Only Tess can change the blocklist, because it changes what’s collected about people. Every change is shown to ' +
        esc(MS.first(PRIYA)) +
        ' on her page.</p>';
    return (
      '<div class="page">' +
      ui.ph({
        title: 'Monitor',
        sub:
          'Sites that are flagged when someone visits them during a remote shift. ' +
          esc(MS.first(PRIYA)) +
          ' can see this list.',
      }) +
      tabs(ctx, 'blocklist') +
      '<div class="stack xl"><div class="sheet table-wrap" data-note="list"><table class="table"><thead><tr><th>Pattern</th><th>Category</th><th>Severity</th><th class="r">Matches, 30 days</th><th>Added</th><th class="r"><span class="sr">Actions</span></th></tr></thead><tbody>' +
      (rows ||
        '<tr><td colspan="6">' +
          ui.empty(
            'No patterns',
            'Nothing is flagged. Activity is still recorded during remote shifts.',
          ) +
          '</td></tr>') +
      '</tbody></table></div>' +
      form +
      '<p class="small muted" data-note="severity">A flag never does anything by itself. It shows up here and on ' +
      esc(MS.first(PRIYA)) +
      '’s page, where she can add a note, and it’s a fact for a conversation.</p>' +
      '</div></div>'
    );
  }

  /* ------------------------------------------------------------ employee (Priya) */
  function weekTimeline() {
    var dates = Q.weekDates('this');
    var remote = M.shifts.filter(function (s) {
      return dates.indexOf(s.date) !== -1;
    });
    var revoked = !capturing();
    function pct(t) {
      var p = t.split(':');
      return Math.max(
        0,
        Math.min(100, ((+p[0] * 60 + +p[1] - 360) / (17 * 60)) * 100),
      );
    }
    var rows = dates
      .map(function (d) {
        var blocks = '';
        Q.shiftsFor(PRIYA, 'this')
          .filter(function (s) {
            return s.date === d;
          })
          .forEach(function (s) {
            blocks +=
              '<span class="mo-blk mo-cafe" style="left:' +
              pct(s.start) +
              '%;width:' +
              (pct(s.end) - pct(s.start)) +
              '%" title="At the café, ' +
              F.range(s) +
              ', not captured">At the café</span>';
          });
        remote
          .filter(function (s) {
            return s.date === d;
          })
          .forEach(function (s) {
            blocks +=
              '<span class="mo-blk mo-cap" style="left:' +
              pct(s.from) +
              '%;width:' +
              (pct(s.to) - pct(s.from)) +
              '%" title="Remote shift, ' +
              F.time(s.from) +
              '–' +
              F.time(s.to) +
              ', captured">Captured</span>';
          });
        var now =
          d === D.now.date
            ? '<span class="mo-now" style="left:' +
              pct(D.now.time) +
              '%" aria-hidden="true"></span>'
            : '';
        return (
          '<div class="mo-day"><span class="md-l">' +
          F.dow(d) +
          ' ' +
          F.dnum(d) +
          (d === D.now.date
            ? '<span>Now ' + F.time(D.now.time) + '</span>'
            : '') +
          '</span><div class="mo-track">' +
          blocks +
          now +
          '</div></div>'
        );
      })
      .join('');
    return (
      '<div class="sheet pad stack" data-note="timeline"><div class="row between"><h3>This week</h3><span class="small faint">6am to 11pm</span></div>' +
      '<div class="mo-week" role="img" aria-label="Your shifts this week. Only the Tuesday remote shift was captured.">' +
      '<div class="mo-hours" aria-hidden="true"><span></span><div><span>6am</span><span>12pm</span><span>6pm</span><span>11pm</span></div></div>' +
      rows +
      '</div>' +
      '<p class="small muted">' +
      (revoked
        ? 'Nothing is captured now. '
        : 'Only the dark block is captured: your remote shift on Tuesday. ') +
      'Shifts at the café, evenings and days off are never captured. This Thursday you’re at the café, so your laptop agent is idle. Next remote shift ' +
      nextRemote() +
      '.</p></div>'
    );
  }

  function selfView(ctx) {
    var preview = ctx.role !== 'employee';
    var B = bucket(ctx);
    var c = consentOf(PRIYA);
    var revoked = c && c.revoked;
    var dis = preview ? ' disabled' : '';
    var consentBox = revoked
      ? '<div class="sheet pad stack" data-note="consent-me"><h2>You withdrew consent</h2><p>On ' +
        F.stamp(c.revoked) +
        '. The agent stopped and signed out of your laptop. Nothing new is captured.</p><p class="small muted">To agree again, open the Minishift desktop app. It shows exactly what it collects before you choose.</p></div>'
      : '<div class="sheet pad stack" data-note="consent-me"><div class="row between"><h2>What you agreed to</h2>' +
        ui.chip('Agreed ' + F.short(c.at.slice(0, 10)), 'go', 'check') +
        '</div>' +
        '<p class="small muted">' +
        esc(M.notice.title) +
        ', version ' +
        c.version +
        ', on ' +
        F.stamp(c.at) +
        ', on ' +
        esc(c.device) +
        '.</p>' +
        '<ul class="mo-agree">' +
        [
          [
            'monitor',
            'Collected: the app or site in front, active and idle time, a screenshot every ' +
              M.interval +
              ' minutes, and visits to sites on the blocklist.',
          ],
          [
            'clock',
            'Only during your remote shifts, ' +
              remoteWhen() +
              '. Never at the café, never after hours.',
          ],
          [
            'x',
            'Never collected: what you type, your webcam or microphone, or anything when you’re not on a remote shift.',
          ],
          [
            'eye',
            'Who can see it: Jordan Ellis and Tess Nguyen. Every screenshot they open is listed below, with their reason.',
          ],
          [
            'trash',
            'Kept ' + M.retention + ' days, then deleted automatically.',
          ],
        ]
          .map(function (r) {
            return (
              '<li>' +
              MS.icon(r[0], 'sm') +
              '<span>' +
              esc(r[1]) +
              '</span></li>'
            );
          })
          .join('') +
        '</ul></div>';
    var del = M.deleteAsked;
    var controls =
      '<section class="section" data-note="controls"><div class="section-head"><h2>Your choices</h2></div><ul class="list sheet in-sheet mo-ctl">' +
      '<li><span class="li-main"><span class="li-title" style="display:block">Pause capture</span><span class="li-sub">During a remote shift you can pause for up to ' +
      M.pauseLimit.each +
      ' minutes at a time, ' +
      M.pauseLimit.perShift +
      ' minutes a shift. Paused time shows as paused, not idle.</span></span><span class="stack" style="gap:4px;align-items:flex-end"><button class="btn sm" type="button" disabled>' +
      MS.icon('pause', 'sm') +
      'Pause for ' +
      M.pauseLimit.each +
      ' minutes</button><span class="xsmall faint">' +
      (revoked ? 'Capture is off' : 'You’re not on a remote shift now') +
      '</span></span></li>' +
      '<li><span class="li-main"><span class="li-title" style="display:block">Download your data</span><span class="li-sub">Everything captured about you: activity, flags, screenshots and the access log, as a zip file.</span></span><button class="btn sm" type="button" data-act="export"' +
      dis +
      '>' +
      MS.icon('download', 'sm') +
      'Download</button></li>' +
      '<li><span class="li-main"><span class="li-title" style="display:block">Ask to delete your data</span><span class="li-sub">' +
      (del
        ? 'You asked on ' + F.stamp(del) + '. Tess has been told.'
        : 'Your request goes to Tess, and you see its status here.') +
      '</span></span>' +
      (del
        ? ui.chip('Waiting on Tess', 'blue', 'clock')
        : '<button class="btn sm" type="button" data-act="delete-ask"' +
          dis +
          '>Ask to delete</button>') +
      '</li>' +
      (revoked
        ? ''
        : '<li><span class="li-main"><span class="li-title" style="display:block">Withdraw consent</span><span class="li-sub">The agent stops straight away. Jordan and Tess are told.</span></span><button class="btn sm danger" type="button" data-act="withdraw"' +
          dis +
          '>Withdraw consent</button></li>') +
      '</ul><p class="small faint">These stay available even if ' +
      esc(D.company.name) +
      '’s subscription lapses.</p></section>';
    var captured = revoked
      ? ''
      : '<section class="section" data-note="same"><div class="section-head"><h2>What’s been captured</h2><span class="sh-sub">The same view Jordan sees</span></div>' +
        shiftList(ctx, B) +
        '<div style="margin-top:8px">' +
        key() +
        '</div><div style="margin-top:24px">' +
        shiftDetail(ctx, B, true) +
        '</div></section>';
    return (
      '<div class="page">' +
      (preview
        ? '<div class="mo-preview">Preview: this is exactly what ' +
          esc(MS.name(PRIYA)) +
          ' sees. Her buttons are switched off here.</div>'
        : '<p class="mo-proto" data-note="persona">Prototype: shown as ' +
          esc(MS.name(PRIYA)) +
          ', who works from home on Tuesday and Thursday mornings. Mia isn’t monitored, so her page would only say so.</p>') +
      ui.ph({
        title: 'Monitoring',
        sub: 'What’s collected about you, when, and who can see it. Jordan and Tess see exactly what’s on this page.',
        actions: preview
          ? '<a class="btn" href="' +
            MS.link('monitor') +
            '">Back to Monitor</a>'
          : '',
      }) +
      '<div class="cols even" style="margin-bottom:32px">' +
      consentBox +
      weekTimeline() +
      '</div>' +
      captured +
      '<div class="cols even" style="margin-top:32px">' +
      controls +
      '<div class="section">' +
      accessLog(true) +
      '</div></div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ registration */
  MS.page('monitor', {
    roles: ['admin', 'manager', 'employee'],
    title: 'Monitor',
    whyHidden:
      'Team leaders don’t manage remote staff, so Monitor isn’t in their view.',
    render: function (ctx) {
      if (!MS.state.monitor) return offPage(ctx);
      if (ctx.role === 'employee' || ctx.p1 === 'me') return selfView(ctx);
      if (ctx.p1 === 'blocklist') return blocklist(ctx);
      return dashboard(ctx);
    },
    actions: {
      pick: function (ctx, el) {
        bucket(ctx).sel = el.getAttribute('data-id');
        MS.render();
        var b = document.querySelector(
          '.mo-pick[data-id="' + el.getAttribute('data-id') + '"]',
        );
        if (b) b.focus({ preventScroll: true });
      },
      reveal: function (ctx, el) {
        var id = el.getAttribute('data-id');
        var s = shiftById(id.split('-')[0]);
        var t = id.split('-')[1];
        MS.modal({
          title: 'Reveal this screenshot?',
          sub:
            esc(MS.name(PRIYA)) +
            ', ' +
            F.day(s.date) +
            ' at ' +
            F.time(t.slice(0, 2) + ':' + t.slice(2)),
          body:
            ui.callout(
              'wait',
              'eye',
              'Opening a screenshot is logged',
              esc(MS.first(PRIYA)) +
                ' sees that you opened it, when, and the reason you give here.',
            ) +
            '<form class="field" data-submit="reveal-go" data-id="' +
            id +
            '" novalidate><label for="mo-why">Why are you opening it?</label><input class="input" id="mo-why" placeholder="e.g. Checking the flagged visit at 11:52am" autocomplete="off"><span class="f-err" id="mo-why-err" hidden></span></form>',
          foot:
            '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="reveal-go" data-id="' +
            id +
            '">Reveal and log it</button>',
        });
      },
      'reveal-go': function (ctx, el) {
        var id = el.getAttribute('data-id');
        var why = (
          (document.getElementById('mo-why') || {}).value || ''
        ).trim();
        if (!why) {
          var err = document.getElementById('mo-why-err');
          var inp = document.getElementById('mo-why');
          if (err) {
            err.hidden = false;
            err.textContent =
              'Add a reason. ' +
              MS.first(PRIYA) +
              ' sees it next to your name.';
          }
          if (inp) {
            inp.setAttribute('aria-invalid', 'true');
            inp.setAttribute('aria-describedby', 'mo-why-err');
            inp.focus();
          }
          return;
        }
        M.access.unshift({ by: ctx.me.id, shot: id, at: NOW, reason: why });
        bucket(ctx).revealed[id] = true;
        MS.closeLayer();
        MS.render();
        MS.toast('Revealed. Logged where ' + MS.first(PRIYA) + ' can see it.');
      },
      'reveal-own': function (ctx, el) {
        bucket(ctx).revealed[el.getAttribute('data-id')] = true;
        MS.render();
      },
      hide: function (ctx, el) {
        bucket(ctx).revealed[el.getAttribute('data-id')] = false;
        MS.render();
      },
      'note-open': function (ctx, el) {
        bucket(ctx).noteFor = el.getAttribute('data-id');
        MS.render();
        var t = document.getElementById('mo-note');
        if (t) t.focus();
      },
      'note-cancel': function (ctx) {
        bucket(ctx).noteFor = null;
        MS.render();
      },
      'flag-note': function (ctx, el) {
        var text = (
          (document.getElementById('mo-note') || {}).value || ''
        ).trim();
        if (!text) {
          MS.toast('Write a short note first, or cancel');
          return;
        }
        M.flags.forEach(function (f) {
          if (f.id === el.getAttribute('data-id')) f.note = text;
        });
        bucket(ctx).noteFor = null;
        MS.render();
        MS.toast('Note saved. Jordan sees it next to the flag.');
      },
      retention: function (ctx, el) {
        var was = M.retention;
        M.retention = +el.value;
        MS.render();
        MS.toast(
          'Kept for ' +
            M.retention +
            ' days from now on. ' +
            MS.first(PRIYA) +
            ' has been told.',
          function () {
            M.retention = was;
            MS.render();
          },
        );
      },
      'block-add': function (ctx) {
        var L = bucket(ctx);
        var pat = ((document.getElementById('mo-pat') || {}).value || '')
          .trim()
          .toLowerCase();
        var cat = (document.getElementById('mo-cat') || {}).value || 'Other';
        var sev = (document.getElementById('mo-sev') || {}).value || 'low';
        L.pat = pat;
        L.blockErr = null;
        if (!pat)
          L.blockErr = 'Type a site like reddit.com, or a pattern like *.bet.';
        else if (/\s/.test(pat) || !/[a-z0-9]/.test(pat))
          L.blockErr =
            'Patterns can’t have spaces. Use * for any characters, like *casino*.';
        else if (
          M.blocklist.some(function (b) {
            return b.pattern === pat;
          })
        )
          L.blockErr = pat + ' is already on the list.';
        if (L.blockErr) {
          MS.render();
          var f = document.getElementById('mo-pat');
          if (f) f.focus();
          return;
        }
        M.blocklist.push({
          id: 'b' + (M.blocklist.length + 10),
          pattern: pat,
          category: cat,
          severity: sev,
          by: ctx.me.id,
          added: D.now.date,
        });
        L.pat = '';
        MS.render();
        MS.toast(pat + ' added. ' + MS.first(PRIYA) + ' can see the change.');
      },
      'block-remove': function (ctx, el) {
        var id = el.getAttribute('data-id');
        var idx = -1;
        M.blocklist.forEach(function (b, i) {
          if (b.id === id) idx = i;
        });
        if (idx === -1) return;
        var gone = M.blocklist.splice(idx, 1)[0];
        MS.render();
        MS.toast(
          gone.pattern + ' removed. Visits to it are no longer flagged.',
          function () {
            M.blocklist.splice(idx, 0, gone);
            MS.render();
          },
        );
      },
      export: function () {
        MS.toast(
          'In the product this downloads a zip: activity, flags, screenshots and the access log',
        );
      },
      'delete-ask': function () {
        MS.modal({
          title: 'Ask to delete your data',
          sub: 'Activity, flags and screenshots from your remote shifts',
          body:
            '<p>Your request goes to Tess Nguyen. You’ll see its status on this page, and you’re told when it’s done.</p><p class="small muted">Anything not deleted early is still removed ' +
            M.retention +
            ' days after each shift. Asking doesn’t change your shifts or your consent.</p><div class="field"><label for="mo-del-why">Anything Tess should know? (optional)</label><textarea class="textarea" id="mo-del-why" style="min-height:64px"></textarea></div>',
          foot: '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="delete-go">Send request to Tess</button>',
        });
      },
      'delete-go': function () {
        M.deleteAsked = NOW;
        MS.closeLayer();
        MS.render();
        MS.toast('Request sent to Tess. Its status is on this page.');
      },
      withdraw: function () {
        MS.modal({
          title: 'Withdraw consent?',
          sub: esc(M.notice.title) + ', version ' + M.notice.version,
          body:
            '<ul class="list"><li><span class="li-main"><span class="li-title" style="display:block">The agent stops straight away</span><span class="li-sub">It signs out of your laptop and captures nothing new.</span></span></li>' +
            '<li><span class="li-main"><span class="li-title" style="display:block">Jordan and Tess are told</span><span class="li-sub">Your remote shifts stay on the roster until you’ve talked about them.</span></span></li>' +
            '<li><span class="li-main"><span class="li-title" style="display:block">What’s already captured is deleted on schedule</span><span class="li-sub">' +
            M.retention +
            ' days after each shift, or sooner if you ask to delete it.</span></span></li></ul>',
          foot: '<button class="btn" type="button" data-act="close">Keep consent</button><button class="btn danger" type="button" data-act="withdraw-go">Withdraw consent</button>',
        });
      },
      'withdraw-go': function () {
        var c = consentOf(PRIYA);
        if (c) c.revoked = NOW;
        MS.closeLayer();
        MS.render();
        MS.toast(
          'Consent withdrawn. The agent has stopped, and Jordan and Tess have been told.',
        );
      },
    },
    notes: function (ctx) {
      if (!MS.state.monitor) {
        return [
          {
            at: '[data-note="why"]',
            title: 'Off is a real state',
            body: 'Monitor stays hidden from every role unless MONITOR_ENABLED is set on the server. Someone with an old link gets this page, which says what it is and why it’s off, instead of an error.',
          },
          {
            at: '[data-note="what"]',
            title: 'Not sold, not teased',
            body: 'It isn’t in Billing, on a plan or on the price list, even as “coming soon”. A feature that can’t legally ship doesn’t get used to sell anything.',
          },
          {
            at: '[data-note="switch"]',
            title: 'The prototype switch',
            body: 'The Monitor tick box in the prototype bar plays the part of the server flag, so the design can be reviewed before the legal work is done.',
          },
        ];
      }
      if (ctx.role === 'employee' || ctx.p1 === 'me') {
        var n = [
          {
            at: '[data-note="consent-me"]',
            title: 'What was agreed, in plain words',
            body: 'The notice version and date, then five lines: what’s collected, when, what never is, who can see it and how long it’s kept. Nobody has to find the original notice to know where they stand.',
          },
          {
            at: '[data-note="timeline"]',
            title: 'Capture drawn against her shifts',
            body: 'The week shows every shift, and only the remote one is captured. Café shifts, evenings and days off are visibly empty, which is the fairness promise made visible.',
          },
          {
            at: '[data-note="same"]',
            title: 'She sees exactly what her manager sees',
            body: 'This is the same component as the manager’s dashboard, with the same numbers and screenshots. Nothing exists about her that she can’t look at.',
          },
          {
            at: '[data-note="controls"]',
            title: 'Rights as buttons',
            body: 'Pause, download, ask to delete and withdraw each say what happens. They stay available even if the business stops paying, because they’re her rights, not a feature of the plan.',
          },
          {
            at: '[data-note="access"]',
            title: 'Who looked, and why',
            body: 'Every screenshot a manager opens is listed with the reason they typed. Knowing that a look is visible is what keeps looking rare.',
          },
        ];
        if (ctx.role === 'employee')
          n.push({
            at: '[data-note="persona"]',
            title: 'Why Priya, not Mia',
            body: 'Mia isn’t in a remote role, so her page would only say she isn’t monitored. This screen borrows Priya to show the real thing.',
          });
        return n;
      }
      if (ctx.p1 === 'blocklist') {
        return [
          {
            at: '[data-note="list"]',
            title: 'Patterns anyone can read',
            body: 'Plain site names and simple * patterns, sorted by severity. Priya sees the same list on her own page, so nothing is flagged by a rule she can’t read.',
          },
          {
            at: '[data-note="add"]',
            title:
              ctx.role === 'admin'
                ? 'Owners change what’s collected'
                : 'Only the owner edits',
            body: 'Changing the blocklist changes what’s collected about people, so it follows the spec and stays with the owner. Each change is dated and attributed.',
          },
          {
            at: '[data-note="severity"]',
            title: 'A flag is a fact, not a verdict',
            body: 'Severity sorts the list and colours the flag. Nothing happens automatically: there’s no score, warning or report generated from a flag.',
          },
        ];
      }
      return [
        {
          at: '[data-note="scope"]',
          title: 'Who and when, before anything else',
          body: 'The page opens by saying exactly who is monitored and when, and what is happening today. If that sentence ever gets long, something has gone wrong.',
        },
        {
          at: '[data-note="shifts"]',
          title: 'Minutes, not a score',
          body: 'Active, idle, paused and flagged minutes for each remote shift as one bar. The spec’s productivity score is left out on purpose: one number invites ranking people on mouse movement, and an inbox job has quiet spells by nature.',
        },
        {
          at: '[data-note="shots"]',
          title: 'Blurred until someone needs to look',
          body: 'Screenshots load blurred. Revealing one asks for a reason and logs who, when and why, and Priya sees that log on her own page.',
        },
        {
          at: '[data-note="consent"]',
          title: 'Consent is a record',
          body: 'Each person’s notice version, date, device and any withdrawal. Only people who agreed appear anywhere on this page, and a withdrawal hides their data at once.',
        },
        {
          at: '[data-note="retention"]',
          title: 'Deleted on a schedule you can see',
          body: 'Thirty days, then gone automatically. The next deletion date is shown so nobody has to trust that it happens.',
        },
        {
          at: '.ph',
          title: 'Off by default, off the price list',
          body: 'Monitor appears only when the MONITOR_ENABLED flag is on, and it’s on no plan, because the desktop agent can’t ship until it has legal sign-off.',
        },
      ];
    },
  });
})();
