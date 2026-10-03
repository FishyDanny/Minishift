/* Me. The person's own profile, reached from the account menu and from More
   on phones. What they can change is edited in place, one section at a
   time. What a manager controls (position, employment type, access) is shown
   read-only with who to ask. Every section says who can see it. Managers and
   the owner get the same page about themselves. */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var F = MS.fmt;
  var Q = MS.q;
  var ui = MS.ui;
  var esc = MS.esc;

  MS.css(
    'me',
    [
      '.me-head{display:flex;gap:18px;align-items:center;margin-bottom:28px}',
      '.me-head h1{font-size:var(--t-2xl)}',
      '.me-head-sub{font-size:var(--t-md);color:var(--ink-2);margin-top:4px}',
      '.me-head .faint{margin-top:2px}',
      '.me-note{margin-bottom:22px}',
      '.me-sec{display:grid;grid-template-columns:210px minmax(0,1fr);gap:12px 36px;padding:26px 0;border-top:1px solid var(--rule)}',
      '.me-sec-head{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0}',
      '.me-sec-head h2{font-size:var(--t-lg)}',
      '.me-who{font-size:var(--t-sm);color:var(--ink-3)}',
      '.me-sec-head .btn{margin-top:6px}',
      '.me-sec-body{min-width:0}',
      '.me-dl{display:grid;grid-template-columns:minmax(120px,170px) minmax(0,1fr);margin:0}',
      '.me-dl > div{display:contents}',
      '.me-dl dt,.me-dl dd{margin:0;padding:10px 0;border-bottom:1px solid var(--rule)}',
      '.me-dl dt{color:var(--ink-2);font-size:var(--t-sm);padding-top:12px}',
      '.me-dl > div:first-child dt,.me-dl > div:first-child dd{padding-top:0}',
      '.me-dl > div:first-child dt{padding-top:2px}',
      '.me-dl > div:last-child dt,.me-dl > div:last-child dd{border-bottom:0}',
      '.me-dl dd .small{display:block}',
      '.me-form{display:flex;flex-direction:column;gap:16px;max-width:540px}',
      '.me-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}',
      '.me-err{color:var(--pen);font-size:var(--t-sm);font-weight:600}',
      '.me-err:empty{display:none}',
      '.me-form .input.bad{border-color:var(--pen)}',
      '.me-ask{margin-top:14px;font-size:var(--t-sm);color:var(--ink-2)}',
      '.me-doc{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 16px;align-items:center;padding:14px 0;border-bottom:1px solid var(--rule)}',
      '.me-doc:first-child{padding-top:0}',
      '.me-doc:last-child{border-bottom:0}',
      '.me-doc-t{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-weight:650}',
      '.me-doc-s{font-size:var(--t-sm);color:var(--ink-2);grid-column:1}',
      '.me-doc-s.pen{color:var(--pen)}',
      '.me-doc-s.wait{color:var(--wait)}',
      '.me-doc .btn{grid-column:2;grid-row:1 / span 2}',
      '.me-link{display:flex;align-items:center;gap:12px;flex:1;min-width:0;text-decoration:none;color:inherit}',
      '.me-link:hover .li-title{text-decoration:underline;text-decoration-color:var(--ink);text-underline-offset:3px}',
      '.me-link > svg.i{color:var(--ink-3)}',
      '.me-sec .list > li:first-child{padding-top:0}',
      '.me-dev-ico{width:36px;height:36px;border-radius:var(--r-2);background:var(--sheet-3);display:grid;place-items:center;flex:none;color:var(--ink-2)}',
      '.me-pw{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding-bottom:14px;margin-bottom:6px;border-bottom:1px solid var(--rule)}',
      '.me-sub-h{font-size:var(--t-sm);font-weight:650;color:var(--ink-2);margin:14px 0 2px}',
      '.me-keeps li{padding:10px 0;border-bottom:1px solid var(--rule);font-size:var(--t-sm);color:var(--ink-2)}',
      '.me-keeps li:first-child{padding-top:0}',
      '.me-keeps li strong{display:block;color:var(--ink);font-size:var(--t-base);font-weight:650}',
      '.me-files{display:flex;gap:8px;flex-wrap:wrap}',
      '.me-files input:focus-visible + label{outline:2px solid var(--ink);outline-offset:2px}',
      '.me-preview{display:flex;gap:12px;align-items:center;flex-wrap:wrap}',
      '.me-preview:empty{display:none}',
      '.me-doc-img{max-width:100%;max-height:200px;border-radius:var(--r-2);border:1px solid var(--rule)}',
      '.me-card-mock{width:220px;aspect-ratio:85.6/54;border-radius:10px;background:var(--av-1);border:1px solid var(--rule-2);padding:14px 14px 12px;display:flex;flex-direction:column;gap:6px;position:relative}',
      '.me-card-mock .me-cm-band{height:14px;width:58%;border-radius:2px;background:var(--ink-3);margin-bottom:6px}',
      '.me-card-mock i{display:block;height:5px;border-radius:2px;background:var(--rule-2)}',
      '.me-card-mock .me-cm-photo{position:absolute;right:14px;bottom:12px;width:44px;height:54px;border-radius:4px;background:var(--av-4);border:1px solid var(--rule-2)}',
      '@container app (max-width:760px){' +
        '.me-sec{grid-template-columns:minmax(0,1fr);padding:22px 0;gap:14px}' +
        '.me-sec-head{flex-direction:row;flex-wrap:wrap;align-items:baseline;justify-content:space-between}' +
        '.me-sec-head .me-who{flex-basis:100%;order:3}' +
        '.me-sec-head .btn{margin-top:0}' +
        '.me-head{gap:14px;margin-bottom:22px}' +
        '.me-head h1{font-size:26px}' +
        '.me-dl{grid-template-columns:minmax(0,1fr)}' +
        '.me-dl dt{border-bottom:0;padding:10px 0 0}' +
        '.me-dl > div:first-child dt{padding-top:0}' +
        '.me-dl dd{padding-top:2px}' +
        '.me-pair{grid-template-columns:minmax(0,1fr)}' +
        '.modal .link-btn{padding:12px 0}' +
        '}',
    ].join('\n'),
  );

  var TODAY = D.now.date;
  var MONTHS_LONG = [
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

  /* page-only fixtures, kept in the closure so they can't collide with shared data */
  var EMERGENCY = {
    mia: { name: 'Anna Kowalski', rel: 'Mum', phone: '0418 223 907' },
    tess: { name: 'Daniel Nguyen', rel: 'Partner', phone: '0410 552 318' },
    jordan: { name: 'Chris Ellis', rel: 'Brother', phone: '0433 871 204' },
  };
  var PREFERRED = {};
  var RIGHTS = {
    tess: { text: 'Australian citizen.', by: null, on: '2021-03-01' },
    jordan: {
      text: 'Australian citizen. Passport sighted.',
      by: 'tess',
      on: '2022-07-11',
    },
    sam: {
      text: 'Permanent resident. Checked in VEVO.',
      by: 'tess',
      on: '2023-02-06',
    },
    mia: { text: 'Australian citizen.', by: 'tess', on: '2025-03-10' },
  };
  /* first aid isn't in the shared certificate data yet: these show the
     amber (expiring soon) and red (expired) states */
  var EXTRA_CERTS = {
    sam: [
      {
        kind: 'First aid',
        expires: '2026-10-20',
        file: 'HLTAID011-first-aid-Sam-Okafor.pdf',
      },
    ],
    tess: [
      {
        kind: 'First aid',
        expires: '2026-09-03',
        file: 'First-aid-certificate-Tess.jpg',
      },
    ],
  };
  var KINDS = [
    {
      kind: 'RSA',
      label: 'RSA competency card',
      short: 'RSA card',
      expires: true,
    },
    {
      kind: 'Food Safety Supervisor',
      label: 'Food Safety Supervisor certificate',
      short: 'Food Safety Supervisor certificate',
      expires: true,
    },
    {
      kind: 'First aid',
      label: 'First aid certificate',
      short: 'first aid certificate',
      expires: true,
      extra: true,
    },
    {
      kind: 'rights',
      label: 'Right to work in Australia',
      short: 'right to work document',
      expires: false,
    },
  ];
  var PASSWORD_CHANGED = {
    mia: '2026-06-14',
    sam: '2025-11-30',
    jordan: '2026-08-21',
    tess: '2026-02-03',
  };
  var DEVICES = {
    employee: [
      {
        key: 'phone',
        icon: 'phone',
        name: 'iPhone 13, Safari',
        last: '2026-09-30T21:14',
      },
      {
        key: 'laptop',
        icon: 'laptop',
        name: 'MacBook Air, Chrome',
        last: '2026-09-27T19:40',
      },
    ],
    tl: [
      {
        key: 'phone',
        icon: 'phone',
        name: 'Samsung Galaxy S23, Chrome',
        last: '2026-10-01T06:52',
      },
      {
        key: 'laptop',
        icon: 'laptop',
        name: 'Windows laptop, Edge',
        last: '2026-09-26T20:05',
      },
    ],
    manager: [
      {
        key: 'laptop',
        icon: 'laptop',
        name: 'Windows laptop, Chrome',
        last: '2026-10-01T09:58',
      },
      {
        key: 'phone',
        icon: 'phone',
        name: 'iPhone 15, Safari',
        last: '2026-10-01T07:31',
      },
      {
        key: 'office',
        icon: 'monitor',
        name: 'Back office computer, Chrome',
        last: '2026-09-29T15:02',
      },
    ],
    admin: [
      {
        key: 'laptop',
        icon: 'laptop',
        name: 'MacBook Pro, Safari',
        last: '2026-10-01T08:12',
      },
      {
        key: 'phone',
        icon: 'phone',
        name: 'iPhone 14, Safari',
        last: '2026-09-30T22:40',
      },
    ],
  };
  var uploads = {};
  var signedOut = {};

  /* ------------------------------------------------------------ helpers */
  function plural(n, word) {
    return n + ' ' + word + (n === 1 ? '' : 's');
  }
  function val(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }
  function formatMobile(digits) {
    return digits.length === 10
      ? digits.slice(0, 4) + ' ' + digits.slice(4, 7) + ' ' + digits.slice(7)
      : digits;
  }
  function phoneDigits(s) {
    return String(s || '')
      .replace(/[\s()-]/g, '')
      .replace(/^\+61/, '0');
  }
  function managerId() {
    return D.personas.manager;
  }
  function ownerId() {
    return D.personas.admin;
  }
  /* who, besides you, can see your own records */
  function seers(ctx) {
    if (ctx.role === 'admin')
      return {
        list: 'You and ' + MS.first(managerId()) + ', the venue manager',
        others: MS.first(managerId()),
      };
    if (ctx.role === 'manager')
      return {
        list: 'You and ' + MS.first(ownerId()) + ', the owner',
        others: MS.first(ownerId()),
      };
    return {
      list: 'You, ' + MS.first(managerId()) + ' and ' + MS.first(ownerId()),
      others: MS.first(managerId()) + ' and ' + MS.first(ownerId()),
    };
  }
  function thisDevice(ctx) {
    var d =
      MS.state.device !== 'auto'
        ? MS.state.device
        : ctx.role === 'employee'
          ? 'phone'
          : 'desktop';
    return d === 'phone' ? 'phone' : 'laptop';
  }
  function dl(rows) {
    return (
      '<dl class="me-dl">' +
      rows
        .map(function (r) {
          return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>';
        })
        .join('') +
      '</dl>'
    );
  }
  function field(id, label, value, error, o) {
    o = o || {};
    return (
      '<div class="field"><label for="' +
      id +
      '">' +
      label +
      (o.optional
        ? ' <span class="faint" style="font-weight:500">(optional)</span>'
        : '') +
      '</label>' +
      '<input class="input' +
      (error ? ' bad' : '') +
      '" id="' +
      id +
      '" type="' +
      (o.type || 'text') +
      '" value="' +
      esc(value || '') +
      '"' +
      (o.autocomplete ? ' autocomplete="' + o.autocomplete + '"' : '') +
      (o.list ? ' list="' + o.list + '"' : '') +
      (o.inputmode ? ' inputmode="' + o.inputmode + '"' : '') +
      (error ? ' aria-invalid="true" aria-describedby="' + id + '-err"' : '') +
      '>' +
      (error
        ? '<span class="me-err" id="' + id + '-err">' + esc(error) + '</span>'
        : '') +
      (o.hint ? '<span class="f-hint">' + o.hint + '</span>' : '') +
      '</div>'
    );
  }
  function formFoot(label) {
    return (
      '<div class="row"><button class="btn primary" type="submit">' +
      label +
      '</button><button class="btn quiet" type="button" data-act="cancel-edit">Cancel</button></div>'
    );
  }
  function editButton(ctx, key, label) {
    if (ctx.local.edit === key) return '';
    var ro = MS.readOnly();
    return (
      '<button class="btn sm" type="button" data-act="edit" data-k="' +
      key +
      '"' +
      (ro
        ? ' disabled title="Minishift is paused, so details can’t be changed"'
        : '') +
      '>' +
      MS.icon('edit', 'sm') +
      (label || 'Edit') +
      '</button>'
    );
  }
  function section(key, title, who, body, opts) {
    opts = opts || {};
    return (
      '<section class="me-sec" id="me-' +
      key +
      '" aria-labelledby="me-h-' +
      key +
      '"' +
      (opts.note ? ' data-note="' + opts.note + '"' : '') +
      '>' +
      '<div class="me-sec-head"><h2 id="me-h-' +
      key +
      '">' +
      title +
      '</h2>' +
      (who
        ? '<p class="me-who"' +
          (opts.whoNote ? ' data-note="who"' : '') +
          '>' +
          who +
          '</p>'
        : '') +
      (opts.action || '') +
      '</div><div class="me-sec-body">' +
      body +
      '</div></section>'
    );
  }
  function linkRow(href, title, sub, icon) {
    return (
      '<li><a class="me-link" href="' +
      href +
      '">' +
      (icon ? '<span class="me-dev-ico">' + MS.icon(icon) + '</span>' : '') +
      '<span class="grow"><span class="li-title" style="display:block">' +
      title +
      '</span><span class="li-sub">' +
      sub +
      '</span></span>' +
      MS.icon('chev-right', 'sm') +
      '</a></li>'
    );
  }

  /* ------------------------------------------------------------ documents */
  function certFor(p, kind) {
    var up = uploads[p.id] && uploads[p.id][kind];
    if (up) return up;
    var c = (p.certs || []).filter(function (x) {
      return x.kind === kind;
    })[0];
    if (c) return { expires: c.expires, file: null };
    return (
      (EXTRA_CERTS[p.id] || []).filter(function (x) {
        return x.kind === kind;
      })[0] || null
    );
  }
  function rightsFor(p) {
    var up = uploads[p.id] && uploads[p.id].rights;
    if (up)
      return {
        pending: true,
        text: 'New document uploaded ' + F.date(up.added) + '.',
        file: up.file,
        expires: up.expires,
      };
    var r = RIGHTS[p.id];
    var sc = D.screenings[p.id] && D.screenings[p.id][0];
    if (!r && sc && sc.status === 'done')
      r = { text: sc.note + '.', by: ownerId(), on: p.start };
    return r || null;
  }
  function expiry(d) {
    var n = F.daysFrom(d);
    if (n < 0)
      return {
        tone: 'pen',
        icon: 'alert',
        chip: 'Expired',
        text: 'Expired ' + F.date(d) + '. Upload the renewed one.',
      };
    if (n <= 30)
      return {
        tone: 'wait',
        icon: 'clock',
        chip: 'Expires in ' + plural(n, 'day'),
        text:
          'Expires ' + F.date(d) + '. Book the renewal now so there’s no gap.',
      };
    return {
      tone: 'go',
      icon: 'check',
      chip: 'Current',
      text: 'Expires ' + F.date(d) + '.',
    };
  }
  function notAddedText(p, kind) {
    if (kind === 'RSA')
      return p.position === 'Floor'
        ? 'Needed for bar shifts on Friday and Saturday nights.'
        : 'Only needed if you work the bar.';
    if (kind === 'Food Safety Supervisor') {
      var holders = D.people
        .filter(function (x) {
          return (
            x.id !== p.id &&
            (x.certs || []).some(function (c) {
              return c.kind === 'Food Safety Supervisor';
            })
          );
        })
        .map(function (x) {
          return x.first;
        });
      return (
        'Only needed if you’re the café’s Food Safety Supervisor.' +
        (holders.length
          ? ' ' +
            holders.join(' and ') +
            ' hold' +
            (holders.length === 1 ? 's' : '') +
            ' it now.'
          : '')
      );
    }
    return 'Not added yet.';
  }
  function docRow(ctx, p, k) {
    var ro = MS.readOnly() ? ' disabled' : '';
    var status;
    var sub;
    var tone = '';
    var btn;
    if (k.kind === 'rights') {
      var r = rightsFor(p);
      if (!r) {
        status = ui.chip('Not checked', 'line');
        sub = 'Your manager checks this before your first shift.';
        btn = 'Upload';
      } else if (r.pending) {
        status = ui.chip(
          'Waiting for ' + MS.first(ownerId()) + ' to check',
          'blue',
          'clock',
        );
        sub =
          esc(r.text) +
          (r.file ? ' <span class="faint">' + esc(r.file) + '</span>' : '');
        btn = 'Replace';
      } else {
        status = ui.chip('Checked', 'go', 'check');
        sub =
          esc(r.text) +
          (r.by
            ? ' Checked by ' + esc(MS.first(r.by)) + ', ' + F.date(r.on) + '.'
            : '') +
          ' If your visa changes, upload the new grant.';
        btn = 'Update';
      }
    } else {
      var c = certFor(p, k.kind);
      if (!c) {
        if (k.extra) return '';
        status = ui.chip('Not added', 'line');
        sub = notAddedText(p, k.kind);
        btn = 'Add';
      } else {
        var st = expiry(c.expires);
        status = ui.chip(st.chip, st.tone, st.icon);
        sub =
          st.text +
          (c.file ? ' <span class="faint">' + esc(c.file) + '</span>' : '');
        tone = st.tone === 'go' ? '' : st.tone;
        btn = 'Replace';
      }
    }
    return (
      '<div class="me-doc"><div class="me-doc-t"><span>' +
      esc(k.label) +
      '</span>' +
      status +
      '</div>' +
      '<div class="me-doc-s ' +
      tone +
      '">' +
      sub +
      '</div>' +
      '<button class="btn sm" type="button" data-act="doc" data-kind="' +
      esc(k.kind) +
      '"' +
      ro +
      ' aria-label="' +
      btn +
      ' your ' +
      esc(k.short) +
      '">' +
      (btn === 'Add' || btn === 'Upload' ? MS.icon('upload', 'sm') : '') +
      btn +
      '</button></div>'
    );
  }
  function docPreview(f) {
    if (!f) return '';
    if (f.sample)
      return '<div class="me-card-mock" role="img" aria-label="Sample photo of a card"><span class="me-cm-band"></span><i></i><i style="width:46%"></i><i style="width:38%"></i><span class="me-cm-photo"></span></div><span class="small">Sample photo</span>';
    if (/^image\//.test(f.type))
      return (
        '<img class="me-doc-img" src="' +
        esc(f.url) +
        '" alt="Preview of ' +
        esc(f.name) +
        '"><span class="small">' +
        esc(f.name) +
        '</span>'
      );
    return (
      '<span class="me-dev-ico">' +
      MS.icon('doc') +
      '</span><span class="small"><strong>' +
      esc(f.name) +
      '</strong> <span class="faint">' +
      esc(f.size || '') +
      '</span></span>'
    );
  }

  /* ------------------------------------------------------------ sections */
  function header(ctx) {
    var p = ctx.me;
    var start = p.start.split('-');
    var bits = [];
    if (p.pronouns) bits.push(esc(p.pronouns));
    bits.push(
      'With the team since ' + MONTHS_LONG[+start[1] - 1] + ' ' + start[0],
    );
    return (
      '<header class="me-head">' +
      ui.av(p.id, 'xl', { you: true }) +
      '<div style="min-width:0"><h1>' +
      esc(MS.name(p.id)) +
      (PREFERRED[p.id]
        ? ' <span class="faint" style="font-weight:600;font-size:var(--t-lg)">(' +
          esc(PREFERRED[p.id]) +
          ')</span>'
        : '') +
      '</h1>' +
      '<p class="me-head-sub">' +
      esc(p.title) +
      ' at ' +
      esc(D.company.name) +
      ', ' +
      esc(D.company.suburb) +
      '</p>' +
      '<p class="small faint">' +
      bits.join('. ') +
      '.</p></div></header>'
    );
  }

  function personal(ctx) {
    var p = ctx.me;
    var L = ctx.local;
    var body;
    if (L.edit !== 'personal') {
      body = dl([
        ['Legal name', esc(MS.name(p.id))],
        [
          'Preferred name',
          PREFERRED[p.id]
            ? esc(PREFERRED[p.id])
            : '<span class="faint">Not set</span>',
        ],
        [
          'Pronouns',
          p.pronouns ? esc(p.pronouns) : '<span class="faint">Not set</span>',
        ],
        ['Mobile', '<span class="num">' + esc(p.phone) + '</span>'],
        ['Email', esc(p.email)],
      ]);
    } else {
      var E = L.errors || {};
      var V = L.draft || {
        first: p.first,
        last: p.last,
        pref: PREFERRED[p.id] || '',
        pron: p.pronouns || '',
        phone: p.phone,
        email: p.email,
      };
      body =
        '<form class="me-form" data-submit="save-personal" novalidate>' +
        '<div class="stack" style="gap:6px"><div class="me-pair">' +
        field('me-first', 'Legal first name', V.first, E.first, {
          autocomplete: 'given-name',
        }) +
        field('me-last', 'Legal last name', V.last, E.last, {
          autocomplete: 'family-name',
        }) +
        '</div>' +
        '<span class="f-hint small faint">As it appears on your ID. It’s the name you type when you sign a policy.</span></div>' +
        field('me-pref', 'Preferred name', V.pref, null, {
          optional: true,
          autocomplete: 'nickname',
          hint: 'What the team calls you.',
        }) +
        field('me-pron', 'Pronouns', V.pron, null, {
          optional: true,
          list: 'me-pron-list',
          hint: 'Shown next to your name for the team.',
        }) +
        '<datalist id="me-pron-list"><option value="she/her"><option value="he/him"><option value="they/them"></datalist>' +
        field('me-phone', 'Mobile', V.phone, E.phone, {
          type: 'tel',
          autocomplete: 'tel',
          inputmode: 'tel',
          hint: 'So your manager can reach you on shift. Minishift itself sends updates in the app and by email.',
        }) +
        field('me-email', 'Email', V.email, E.email, {
          type: 'email',
          autocomplete: 'email',
        }) +
        formFoot('Save details') +
        '</form>';
    }
    var s = seers(ctx);
    return section(
      'personal',
      'Personal details',
      s.list + '. Teammates see your name, preferred name and pronouns.',
      body,
      { action: editButton(ctx, 'personal'), note: 'edit', whoNote: true },
    );
  }

  function emergency(ctx) {
    var p = ctx.me;
    var L = ctx.local;
    var c = EMERGENCY[p.id];
    var caller =
      ctx.role === 'admin'
        ? MS.first(managerId())
        : ctx.role === 'manager'
          ? MS.first(ownerId())
          : MS.first(managerId());
    var body;
    if (L.edit === 'emergency') {
      var E = L.errors || {};
      var V = L.draft || c || { name: '', rel: '', phone: '' };
      body =
        '<form class="me-form" data-submit="save-emergency" novalidate>' +
        field('me-ec-name', 'Their name', V.name, E.name, {
          autocomplete: 'off',
        }) +
        field('me-ec-rel', 'How you know them', V.rel, null, {
          optional: true,
          list: 'me-rel-list',
        }) +
        '<datalist id="me-rel-list"><option value="Parent"><option value="Partner"><option value="Sibling"><option value="Friend"><option value="Housemate"></datalist>' +
        field('me-ec-phone', 'Their phone', V.phone, E.phone, {
          type: 'tel',
          inputmode: 'tel',
          autocomplete: 'off',
          hint: 'A mobile is best. Include the area code for a landline.',
        }) +
        formFoot('Save contact') +
        '</form>';
    } else if (c) {
      body = dl([
        ['Name', esc(c.name)],
        [
          'Relationship',
          c.rel ? esc(c.rel) : '<span class="faint">Not set</span>',
        ],
        ['Phone', '<span class="num">' + esc(c.phone) + '</span>'],
      ]);
    } else {
      body = ui.callout(
        'wait',
        'alert',
        'No emergency contact yet',
        'If something happens on shift, this is who ' +
          esc(caller) +
          ' calls. It takes a minute to add.',
        MS.readOnly()
          ? ''
          : '<button class="btn sm" type="button" data-act="edit" data-k="emergency">Add a contact</button>',
      );
    }
    var who = ctx.staff
      ? 'Only ' +
        MS.first(managerId()) +
        ' and ' +
        MS.first(ownerId()) +
        ', for when something happens on shift. Teammates never see it.'
      : seers(ctx).list + ', for when something happens on shift.';
    return section('emergency', 'Emergency contact', who, body, {
      action: c ? editButton(ctx, 'emergency') : '',
    });
  }

  function documents(ctx) {
    var p = ctx.me;
    var s = seers(ctx);
    var body;
    if (!MS.planHas('hr') && !MS.readOnly()) {
      body =
        '<p class="muted">Certificates and documents are kept in Minishift on the Pro plan.' +
        (ctx.role === 'admin'
          ? ' <a href="' + MS.link('billing') + '">Compare plans</a>'
          : ' Ask ' + esc(MS.first(ownerId())) + ' if you’d like them here.') +
        '</p>';
    } else {
      body =
        KINDS.map(function (k) {
          return docRow(ctx, p, k);
        }).join('') +
        '<p class="small faint" style="margin-top:12px">Take a photo of the card, or upload a PDF. You’ll get a notification 30 days before anything expires.</p>';
    }
    return section(
      'docs',
      'Documents and certificates',
      s.list + '. Teammates can’t see them.',
      body,
      { note: 'docs' },
    );
  }

  function employment(ctx) {
    var p = ctx.me;
    var access = {
      employee:
        'Sees the team roster, swaps shifts, reads policies and watches training.',
      tl:
        'Approves swaps within the ' +
        (p.team || p.position).toLowerCase() +
        ' team, as well as everything an employee can do.',
      manager:
        'Builds and publishes rosters, approves requests, and looks after people, policies and training.',
      admin: 'Everything a manager can do, plus billing and the subscription.',
    }[ctx.role];
    var ask;
    if (ctx.role === 'admin')
      ask =
        'You’re the owner, so you can change these for anyone, yourself included, in <a href="' +
        MS.link('people', 'person', p.id) +
        '">People</a>.';
    else if (ctx.role === 'manager')
      ask =
        'Something wrong here? Ask ' +
        esc(MS.name(ownerId())) +
        ', the owner. Managers can’t change their own access level.';
    else
      ask =
        'Something wrong here? Ask ' +
        esc(MS.name(managerId())) +
        ', venue manager. Only a manager can change these, because they come from your employment agreement.';
    var body =
      dl([
        [
          'Position',
          esc(p.position) +
            (p.title !== p.position
              ? '<span class="small muted">' + esc(p.title) + '</span>'
              : ''),
        ],
        ['Employment type', esc(p.type)],
        [
          'Access level',
          esc(MS.ROLE_LABEL[p.role]) +
            '<span class="small muted">' +
            esc(access) +
            '</span>',
        ],
        ['Started', F.date(p.start)],
      ]) +
      '<p class="me-ask">' +
      ask +
      '</p>';
    var who =
      ctx.role === 'admin'
        ? 'Set by you.'
        : 'Set by ' +
          (ctx.role === 'manager'
            ? MS.first(ownerId())
            : MS.first(managerId())) +
          '. Read-only here.';
    return section('employment', 'Employment', who, body, {
      note: 'employment',
    });
  }

  function records(ctx) {
    var me = ctx.me.id;
    var rows = [];
    var mine = Q.shiftsFor(me, 'this');
    var next = Q.nextShift(me);
    rows.push(
      linkRow(
        MS.link('roster'),
        'Shifts',
        (mine.length
          ? plural(mine.length, 'shift') +
            ' this week, ' +
            F.h(Q.hours(me, { week: 'this' })) +
            '.'
          : 'No shifts this week.') +
          (next
            ? ' Next: ' + F.day(next.date) + ', ' + F.range(next) + '.'
            : ''),
      ),
    );
    if (MS.planHas('hr')) {
      var pols = D.policies.filter(function (x) {
        return x.status === 'live' && x.receipts && x.receipts[me];
      });
      var signed = pols.filter(function (x) {
        return x.receipts[me].s === 's';
      }).length;
      var pend = Q.pendingPolicies(me);
      rows.push(
        linkRow(
          MS.link('policies'),
          'Signed policies',
          signed +
            ' of ' +
            pols.length +
            ' signed.' +
            (pend.length
              ? ' ' +
                esc(pend[0].title) +
                (pend[0].due
                  ? ' is due ' + F.day(pend[0].due)
                  : ' is waiting for you') +
                '.'
              : ''),
        ),
      );
      var req = Q.requiredVideos(me);
      var done = req.filter(function (v) {
        return Q.watched(me, v.id) >= 100;
      }).length;
      var all = Object.keys(D.watched[me] || {}).filter(function (k) {
        return D.watched[me][k] >= 100;
      }).length;
      rows.push(
        linkRow(
          MS.link('training'),
          'Training watched',
          done +
            ' of ' +
            req.length +
            ' required videos, ' +
            plural(all, 'video') +
            ' watched in all.',
        ),
      );
    }
    var av = D.availability[me];
    var ahead = av
      ? (av.exceptions || []).filter(function (x) {
          return (x.to || x.from || '') >= TODAY;
        }).length
      : 0;
    rows.push(
      linkRow(
        MS.link('availability'),
        'Availability',
        av
          ? 'A weekly pattern' +
              (ahead
                ? ', with ' + plural(ahead, 'exception') + ' coming up.'
                : ', and nothing different coming up.')
          : 'Not set yet. Add the hours you can work.',
      ),
    );
    return section(
      'records',
      'My records',
      'Your own history at ' + esc(D.company.name) + '.',
      '<ul class="list">' + rows.join('') + '</ul>',
      { note: 'records' },
    );
  }

  function notifications(ctx) {
    var body =
      '<ul class="list">' +
      linkRow(
        MS.link('settings', 'notifications'),
        'Notifications',
        'Choose what reaches you in the app or by email.',
        'bell',
      ) +
      linkRow(
        MS.link('settings', 'calendar'),
        'Calendar',
        'Subscribe once and your shifts show up in Google, Apple or Outlook calendar, swaps included.',
        'calendar',
      ) +
      '</ul>';
    return section('notify', 'Notifications and calendar', 'Only you.', body);
  }

  function security(ctx) {
    var me = ctx.me.id;
    var here = thisDevice(ctx);
    var out = signedOut[ctx.role] || {};
    var list = (DEVICES[ctx.role] || []).filter(function (d) {
      return d.key === here || !out[d.key];
    });
    list.sort(function (a, b) {
      return (b.key === here ? 1 : 0) - (a.key === here ? 1 : 0);
    });
    var others = list.filter(function (d) {
      return d.key !== here;
    }).length;
    var body =
      '<div class="me-pw"><div><div class="li-title">Password</div><div class="li-sub">Last changed ' +
      F.date(PASSWORD_CHANGED[me] || '2026-01-01') +
      '.</div></div><button class="btn sm" type="button" data-act="password">Change password</button></div>' +
      '<h3 class="me-sub-h">Signed in on</h3>' +
      '<ul class="list">' +
      list
        .map(function (d) {
          var mine = d.key === here;
          return (
            '<li><span class="me-dev-ico">' +
            MS.icon(d.icon) +
            '</span><div class="li-main"><div class="li-title">' +
            esc(d.name) +
            '</div><div class="li-sub">' +
            (mine
              ? 'Signed in now, Sydney.'
              : 'Last used ' + F.stamp(d.last) + ', Sydney.') +
            '</div></div>' +
            (mine
              ? ui.chip('This device', 'you')
              : '<button class="btn sm" type="button" data-act="device-out" data-key="' +
                d.key +
                '" aria-label="Sign out of ' +
                esc(d.name) +
                '">Sign out</button>') +
            '</li>'
          );
        })
        .join('') +
      '</ul>' +
      (others
        ? '<div class="row" style="margin-top:10px"><button class="btn sm" type="button" data-act="out-all">' +
          MS.icon('logout', 'sm') +
          'Sign out everywhere else</button></div>'
        : '<p class="small faint" style="margin-top:6px">You’re only signed in here.</p>');
    return section(
      'security',
      'Sign-in and security',
      'Only you. If you lose your phone, sign it out from here.',
      body,
      { note: 'security' },
    );
  }

  function yourData(ctx) {
    var s = seers(ctx);
    var owner = ctx.role === 'admin';
    var items = [
      [
        'Your contact details and emergency contact',
        s.list + '. Teammates only see your name and pronouns.',
      ],
      [
        'Your shifts, swaps and availability',
        'Your shifts are on the team roster, so the team sees them. Availability and swap history are seen by managers.',
      ],
      [
        'Policies you’ve signed and videos you’ve watched',
        'With the date, time and device. Seen by you and managers.',
      ],
      ['Certificates you upload', 'Seen by you and managers.'],
    ];
    var payroll = owner
      ? ui.callout(
          '',
          'info',
          'Pay, tax and super are handled by payroll, not Minishift',
          'They run through your payroll provider. Minishift doesn’t hold anyone’s bank account, tax file number or super fund, and doesn’t make payslips.',
        )
      : ui.callout(
          '',
          'info',
          'Pay, tax and super are handled by payroll, not Minishift',
          'Minishift doesn’t hold your bank account, tax file number or super fund, and doesn’t make payslips. Ask ' +
            esc(MS.first(ownerId())) +
            ' about pay.',
        );
    var body =
      '<p class="muted" style="margin-bottom:12px">Minishift keeps what ' +
      esc(D.company.name) +
      ' needs to roster you and keep its records.</p>' +
      '<ul class="me-keeps">' +
      items
        .map(function (i) {
          return '<li><strong>' + i[0] + '</strong>' + esc(i[1]) + '</li>';
        })
        .join('') +
      '</ul>' +
      '<div style="margin-top:16px">' +
      payroll +
      '</div>' +
      '<p class="small muted" style="margin-top:14px">Fair Work record-keeping rules ask employers to keep employment records for seven years, so your history stays after you leave.</p>' +
      '<div class="row" style="margin-top:14px"><button class="btn" type="button" data-act="download">' +
      MS.icon('download', 'sm') +
      'Download my data</button><span class="small faint">A copy of everything above, as a file you can keep.</span></div>';
    return section('data', 'Your data', '', body, { note: 'data' });
  }

  function focusFirstError() {
    var bad =
      document.querySelector('.me-form .input.bad') ||
      document.querySelector('.me-form .input');
    if (bad) bad.focus();
  }

  MS.page('me', {
    roles: ['admin', 'manager', 'tl', 'employee'],
    title: 'My profile',
    render: function (ctx) {
      var L = ctx.local;
      if (L.forRole !== ctx.role) {
        L.forRole = ctx.role;
        L.edit = null;
        L.errors = null;
        L.draft = null;
      }
      var paused = MS.readOnly()
        ? '<div class="me-note">' +
          ui.callout(
            '',
            'lock',
            'Your details can’t be changed while Minishift is paused',
            'You can still change your password, sign out other devices and download your data.',
          ) +
          '</div>'
        : '';
      return (
        '<div class="page narrow" style="max-width:860px">' +
        header(ctx) +
        paused +
        personal(ctx) +
        emergency(ctx) +
        documents(ctx) +
        employment(ctx) +
        records(ctx) +
        notifications(ctx) +
        security(ctx) +
        yourData(ctx) +
        '</div>'
      );
    },
    actions: {
      edit: function (ctx, el) {
        if (MS.readOnly()) return;
        var k = el.getAttribute('data-k');
        ctx.local.edit = k;
        ctx.local.errors = null;
        ctx.local.draft = null;
        MS.render();
        var sec = document.getElementById('me-' + k);
        var first = sec && sec.querySelector('.input');
        if (first) first.focus();
      },
      'cancel-edit': function (ctx) {
        var k = ctx.local.edit;
        ctx.local.edit = null;
        ctx.local.errors = null;
        ctx.local.draft = null;
        MS.render();
        var b = document.querySelector('#me-' + k + ' [data-act="edit"]');
        if (b) b.focus();
      },
      'save-personal': function (ctx) {
        var v = {
          first: val('me-first'),
          last: val('me-last'),
          pref: val('me-pref'),
          pron: val('me-pron'),
          phone: val('me-phone'),
          email: val('me-email'),
        };
        var e = {};
        if (!v.first)
          e.first = 'Enter your first name, as it appears on your ID.';
        if (!v.last) e.last = 'Enter your last name, as it appears on your ID.';
        var digits = phoneDigits(v.phone);
        if (!/^04\d{8}$/.test(digits))
          e.phone = 'Enter an Australian mobile number, like 0412 345 678.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email))
          e.email = 'Enter an email address, like name@example.com.';
        if (Object.keys(e).length) {
          ctx.local.errors = e;
          ctx.local.draft = v;
          MS.render();
          focusFirstError();
          return;
        }
        var p = ctx.me;
        p.first = v.first;
        p.last = v.last;
        PREFERRED[p.id] = v.pref;
        if (v.pron) p.pronouns = v.pron;
        else delete p.pronouns;
        p.phone = formatMobile(digits);
        p.email = v.email;
        ctx.local.edit = null;
        ctx.local.errors = null;
        ctx.local.draft = null;
        MS.render();
        MS.toast(
          'Saved. ' +
            (ctx.role === 'admin'
              ? 'Your details are up to date.'
              : seers(ctx).others + ' see the new details.'),
        );
      },
      'save-emergency': function (ctx) {
        var v = {
          name: val('me-ec-name'),
          rel: val('me-ec-rel'),
          phone: val('me-ec-phone'),
        };
        var e = {};
        if (!v.name) e.name = 'Enter the name of someone we can call.';
        var digits = phoneDigits(v.phone);
        if (!/^0\d{9}$/.test(digits))
          e.phone =
            'Enter a phone number with the area code, like 0412 345 678.';
        if (Object.keys(e).length) {
          ctx.local.errors = e;
          ctx.local.draft = v;
          MS.render();
          focusFirstError();
          return;
        }
        var had = !!EMERGENCY[ctx.me.id];
        EMERGENCY[ctx.me.id] = {
          name: v.name,
          rel: v.rel,
          phone: /^04/.test(digits)
            ? formatMobile(digits)
            : digits.slice(0, 2) +
              ' ' +
              digits.slice(2, 6) +
              ' ' +
              digits.slice(6),
        };
        ctx.local.edit = null;
        ctx.local.errors = null;
        ctx.local.draft = null;
        MS.render();
        MS.toast(
          (had ? 'Emergency contact updated. ' : 'Emergency contact added. ') +
            (ctx.role === 'admin' ? '' : seers(ctx).others + ' can see it.'),
        );
      },
      doc: function (ctx, el) {
        var kind = el.getAttribute('data-kind');
        var k = KINDS.filter(function (x) {
          return x.kind === kind;
        })[0];
        if (!k) return;
        ctx.local.pendingDoc = null;
        var has =
          k.kind === 'rights' ? !!rightsFor(ctx.me) : !!certFor(ctx.me, k.kind);
        MS.modal({
          title: (has ? 'Replace your ' : 'Add your ') + esc(k.short),
          sub: esc(seers(ctx).list) + ' can see it. Teammates can’t.',
          body:
            '<div class="me-files">' +
            '<input type="file" id="me-cam" class="sr" accept="image/*" capture="environment" data-change="doc-file"><label class="btn show-phone" for="me-cam">' +
            MS.icon('camera', 'sm') +
            'Take a photo</label>' +
            '<input type="file" id="me-file" class="sr" accept="image/*,application/pdf" data-change="doc-file"><label class="btn" for="me-file">' +
            MS.icon('upload', 'sm') +
            'Choose a photo or PDF</label>' +
            '</div>' +
            '<div class="me-preview" id="me-doc-preview"></div>' +
            '<p class="small muted">No file to hand? <button class="link-btn" type="button" data-act="doc-sample">Use a sample photo</button>. In this prototype the file stays on this device.</p>' +
            (k.expires
              ? '<div class="field"><label for="me-exp">Expiry date</label><input class="input" type="date" id="me-exp"><span class="f-hint">As printed on the ' +
                (k.kind === 'RSA' ? 'card' : 'certificate') +
                '. You’ll get a notification 30 days before it.</span></div>'
              : '<div class="field"><label for="me-exp">Visa expiry <span class="faint" style="font-weight:500">(optional)</span></label><input class="input" type="date" id="me-exp"><span class="f-hint">Leave it empty for citizenship or permanent residency. ' +
                esc(MS.first(ownerId())) +
                ' checks it before it counts.</span></div>') +
            '<p class="me-err" id="me-doc-err" role="alert"></p>',
          foot:
            '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="doc-save" data-kind="' +
            esc(k.kind) +
            '">Save</button>',
        });
      },
      'doc-file': function (ctx, el) {
        var f = el.files && el.files[0];
        if (!f) return;
        var err = document.getElementById('me-doc-err');
        if (!/^image\//.test(f.type || '') && f.type !== 'application/pdf') {
          if (err)
            err.textContent =
              'That file isn’t a photo or a PDF. Choose a photo of the card, or a PDF of the certificate.';
          return;
        }
        var prev = ctx.local.pendingDoc;
        if (prev && prev.url) URL.revokeObjectURL(prev.url);
        var kb = f.size / 1024;
        ctx.local.pendingDoc = {
          name: f.name,
          type: f.type,
          url: URL.createObjectURL(f),
          size:
            kb > 1024
              ? (kb / 1024).toFixed(1) + ' MB'
              : Math.max(1, Math.round(kb)) + ' KB',
        };
        if (err) err.textContent = '';
        var box = document.getElementById('me-doc-preview');
        if (box) box.innerHTML = docPreview(ctx.local.pendingDoc);
      },
      'doc-sample': function (ctx) {
        ctx.local.pendingDoc = { name: 'Photo of card.jpg', sample: true };
        var box = document.getElementById('me-doc-preview');
        if (box) box.innerHTML = docPreview(ctx.local.pendingDoc);
        var err = document.getElementById('me-doc-err');
        if (err) err.textContent = '';
        var exp = document.getElementById('me-exp');
        if (
          exp &&
          !exp.value &&
          exp
            .closest('.field')
            .querySelector('label')
            .textContent.indexOf('Visa') === -1
        )
          exp.value = '2031-05-30';
      },
      'doc-save': function (ctx, el) {
        var kind = el.getAttribute('data-kind');
        var k = KINDS.filter(function (x) {
          return x.kind === kind;
        })[0];
        var f = ctx.local.pendingDoc;
        var exp = val('me-exp');
        var err = document.getElementById('me-doc-err');
        if (!f) {
          if (err)
            err.textContent =
              'Choose a photo or PDF first, or use the sample photo.';
          return;
        }
        if (k.expires && !/^\d{4}-\d{2}-\d{2}$/.test(exp)) {
          if (err)
            err.textContent =
              'Add the expiry date printed on the ' +
              (k.kind === 'RSA' ? 'card' : 'certificate') +
              '.';
          var e2 = document.getElementById('me-exp');
          if (e2) e2.focus();
          return;
        }
        var pid = ctx.me.id;
        uploads[pid] = uploads[pid] || {};
        uploads[pid][kind] = {
          expires: exp || null,
          file: f.name,
          url: f.url || null,
          added: TODAY,
        };
        ctx.local.pendingDoc = null;
        MS.closeLayer();
        MS.render();
        var who =
          ctx.role === 'admin' ? '' : ' ' + seers(ctx).others + ' can see it.';
        if (!k.expires) {
          MS.toast('Uploaded. ' + MS.first(ownerId()) + ' will check it.');
          return;
        }
        var n = F.daysFrom(exp);
        if (n < 0)
          MS.toast(
            'Saved, but it expired on ' +
              F.date(exp) +
              '. Upload the renewed one when you have it.',
          );
        else if (n <= 30)
          MS.toast(
            'Saved. It expires in ' +
              plural(n, 'day') +
              ', so book the renewal.' +
              who,
          );
        else MS.toast('Saved. It expires ' + F.date(exp) + '.' + who);
      },
      password: function (ctx) {
        MS.modal({
          title: 'Change your password',
          sub: 'Your other devices will be signed out.',
          body:
            '<form id="me-pw-form" class="stack lg" data-submit="password-go" novalidate>' +
            '<input type="email" class="sr" autocomplete="username" value="' +
            esc(ctx.me.email) +
            '" tabindex="-1" aria-hidden="true">' +
            '<div class="field"><label for="me-pw-now">Current password</label><input class="input" type="password" id="me-pw-now" autocomplete="current-password"></div>' +
            '<div class="field"><label for="me-pw-new">New password</label><input class="input" type="password" id="me-pw-new" autocomplete="new-password" aria-describedby="me-pw-hint"><span class="f-hint" id="me-pw-hint">At least 10 characters. A short sentence is easier to remember than symbols.</span></div>' +
            '<div class="field"><label for="me-pw-again">New password again</label><input class="input" type="password" id="me-pw-again" autocomplete="new-password"></div>' +
            '<p class="me-err" id="me-pw-err" role="alert"></p></form>',
          foot: '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="submit" form="me-pw-form">Change password</button>',
        });
      },
      'password-go': function (ctx) {
        var now = (document.getElementById('me-pw-now') || {}).value || '';
        var nw = (document.getElementById('me-pw-new') || {}).value || '';
        var again = (document.getElementById('me-pw-again') || {}).value || '';
        var err = document.getElementById('me-pw-err');
        var msg = '';
        var focus = '';
        if (!now) {
          msg = 'Enter your current password.';
          focus = 'me-pw-now';
        } else if (nw.length < 10) {
          msg = 'The new password needs at least 10 characters.';
          focus = 'me-pw-new';
        } else if (nw !== again) {
          msg = 'The two new passwords don’t match. Type it again.';
          focus = 'me-pw-again';
        }
        if (msg) {
          if (err) err.textContent = msg;
          var f = document.getElementById(focus);
          if (f) f.focus();
          return;
        }
        PASSWORD_CHANGED[ctx.me.id] = TODAY;
        var here = thisDevice(ctx);
        signedOut[ctx.role] = signedOut[ctx.role] || {};
        (DEVICES[ctx.role] || []).forEach(function (d) {
          if (d.key !== here) signedOut[ctx.role][d.key] = true;
        });
        MS.closeLayer();
        MS.render();
        MS.toast('Password changed. Your other devices have been signed out.');
      },
      'device-out': function (ctx, el) {
        var key = el.getAttribute('data-key');
        var d = (DEVICES[ctx.role] || []).filter(function (x) {
          return x.key === key;
        })[0];
        signedOut[ctx.role] = signedOut[ctx.role] || {};
        signedOut[ctx.role][key] = true;
        MS.render();
        MS.toast(
          'Signed out of the ' + (d ? d.name.split(',')[0] : 'device') + '.',
          function () {
            signedOut[ctx.role][key] = false;
            MS.render();
          },
        );
      },
      'out-all': function (ctx) {
        var here = thisDevice(ctx);
        signedOut[ctx.role] = signedOut[ctx.role] || {};
        var n = 0;
        (DEVICES[ctx.role] || []).forEach(function (d) {
          if (d.key !== here && !signedOut[ctx.role][d.key]) {
            signedOut[ctx.role][d.key] = true;
            n += 1;
          }
        });
        MS.render();
        MS.toast(
          'Signed out of ' +
            plural(n, 'other device') +
            '. You’re still signed in here.',
        );
      },
      download: function () {
        MS.toast(
          'In the product this downloads a file with your details, shifts, signatures and training record',
        );
      },
    },
    notes: function (ctx) {
      var employmentNote =
        ctx.role === 'admin'
          ? {
              at: '[data-note="employment"]',
              title: 'The owner edits these in People',
              body: 'Even for the owner, position and access live in one place, People, where they’re changed for everyone. Here they’re shown so nobody has to go looking.',
            }
          : ctx.role === 'manager'
            ? {
                at: '[data-note="employment"]',
                title: 'Managers can’t raise their own access',
                body: 'Position, employment type and access level are shown read-only, even to the venue manager. Changing your own access is the owner’s call, and the page says so.',
              }
            : {
                at: '[data-note="employment"]',
                title: 'What a manager controls is shown, not editable',
                body: 'Position, employment type and access level come from the employment agreement. They’re here so people can check them, read-only so nobody changes their own access, and the page says who to ask.',
              };
      return [
        {
          at: '[data-note="edit"]',
          title: 'Edit in place, save per section',
          body: 'Each section has its own Edit and Save. Changing a mobile number can’t accidentally change anything else, and there’s no long settings form to scroll through on a phone.',
        },
        {
          at: '[data-note="who"]',
          title: 'Who sees it, beside each section',
          body: 'Every section says who can see it. Emergency contacts and certificates are for managers only. Teammates never see a phone number.',
        },
        {
          at: '[data-note="docs"]',
          title: 'Expiry is the point',
          body: 'A certificate on file only helps if it’s current. Amber from 30 days out leaves time to book a course; red once it has expired, because then it’s a compliance problem. On a phone, Take a photo opens the camera.',
        },
        employmentNote,
        {
          at: '[data-note="security"]',
          title: 'Sign out a lost phone from here',
          body: 'Staff share devices and lose phones. Every signed-in device is listed with its own Sign out, so nobody has to ask a manager. These still work when Minishift is paused.',
        },
        {
          at: '[data-note="data"]',
          title: 'Say what’s kept, and what isn’t',
          body: 'A plain list of what Minishift keeps and who sees it. Pay, tax and super belong to payroll, so the page says so rather than leaving people to look for payslips here.',
        },
      ];
    },
  });
})();
