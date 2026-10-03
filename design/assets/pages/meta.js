/* Prototype pages that sit outside the product: the index of every screen
   (with where each of today's routes went), the design system reference that
   replaces /modals, and the rationale page that renders DESIGN.md. */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var ui = MS.ui;
  var esc = MS.esc;

  MS.css(
    'meta',
    [
      '.meta{max-width:1120px;padding:28px 32px 80px}',
      '.meta-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:26px}',
      '.meta h1{font-size:40px;font-stretch:76%;font-weight:800}',
      '.meta .lede{font-size:var(--t-md);color:var(--ink-2);max-width:70ch;margin-top:8px}',
      '.howto{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px 28px;margin:20px 0 34px;padding:16px 0;border-top:1px solid var(--rule);border-bottom:1px solid var(--rule)}',
      '.howto div{font-size:var(--t-sm);color:var(--ink-2)}',
      '.howto strong{display:block;color:var(--ink);font-size:var(--t-base)}',
      '.role-links{display:flex;gap:6px;flex-wrap:wrap}',
      '.role-links a{font-size:var(--t-sm);font-weight:600;padding:3px 8px;border:1px solid var(--rule-2);border-radius:var(--r-1);text-decoration:none;background:var(--sheet)}',
      '.role-links a:hover{border-color:var(--ink)}',
      '.role-links .na{font-size:var(--t-sm);color:var(--ink-3);padding:3px 0}',
      '.cov td{vertical-align:top}',
      '.cov code{font-family:var(--f-ui);font-weight:650;font-size:var(--t-sm);background:var(--sheet-3);padding:1px 5px;border-radius:3px}',
      '.screens{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:4px 32px}',
      '.screens h3{grid-column:1/-1;margin:26px 0 6px;font-size:var(--t-lg)}',
      '.scr{display:flex;flex-direction:column;gap:6px;padding:12px 0;border-bottom:1px solid var(--rule)}',
      '.scr .s-name{font-weight:650}',
      '.scr .s-why{font-size:var(--t-sm);color:var(--ink-2)}',
      '.swatches{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}',
      '.sw{display:flex;gap:12px;align-items:flex-start}',
      '.sw i{width:44px;height:44px;border-radius:var(--r-2);border:1px solid var(--rule);flex:none}',
      '.sw .sw-n{font-weight:650}',
      '.sw .sw-m{font-size:var(--t-sm);color:var(--ink-2)}',
      '.spec{display:grid;grid-template-columns:200px minmax(0,1fr);gap:16px 28px;align-items:start;padding:18px 0;border-bottom:1px solid var(--rule)}',
      '.spec > .sp-l{font-weight:650}',
      '.spec > .sp-l span{display:block;font-weight:400;font-size:var(--t-sm);color:var(--ink-3);margin-top:2px}',
      '.md{max-width:76ch}',
      '.md h1{font-size:40px;font-stretch:76%;font-weight:800;margin:0 0 12px}',
      '.md h2{font-size:26px;margin:40px 0 10px;padding-top:18px;border-top:1px solid var(--rule)}',
      '.md h3{font-size:19px;margin:26px 0 8px}',
      '.md p,.md li{font-size:16px;line-height:1.65;color:var(--ink)}',
      '.md p{margin:0 0 12px}',
      '.md ul,.md ol{margin:0 0 14px;padding-left:1.3em}',
      '.md ul{list-style:disc}',
      '.md ol{list-style:decimal}',
      '.md li{margin:5px 0}',
      '.md table{border-collapse:collapse;width:100%;margin:8px 0 18px;font-size:var(--t-sm)}',
      '.md th,.md td{border-bottom:1px solid var(--rule);padding:8px 10px;text-align:left;vertical-align:top}',
      '.md th{background:var(--sheet-2)}',
      '.md code{font-family:var(--f-ui);font-weight:650;background:var(--sheet-3);padding:1px 5px;border-radius:3px;font-size:.92em}',
      '.md pre{background:var(--sheet-3);padding:10px 14px;border-radius:var(--r-2);overflow-x:auto;margin:0 0 14px}',
      '.md pre code{background:none;padding:0}',
      '.md blockquote{margin:0 0 14px;padding:10px 16px;background:var(--sheet-2);border-radius:var(--r-2)}',
      '.md .tbl{overflow-x:auto}',
      '@container app (max-width:760px){.meta{padding:20px 16px 60px}.spec{grid-template-columns:minmax(0,1fr)}.meta h1,.md h1{font-size:32px}}',
    ].join('\n'),
  );

  var ROLES = ['admin', 'manager', 'tl', 'employee'];
  var SHORT = {
    admin: 'Owner',
    manager: 'Manager',
    tl: 'Team leader',
    employee: 'Employee',
  };

  function roleLinks(path, roles) {
    roles = roles || ROLES;
    return (
      '<span class="role-links">' +
      roles
        .map(function (r) {
          return (
            '<a href="' +
            MS.linkAs.apply(null, [r].concat(path)) +
            '">' +
            SHORT[r] +
            '</a>'
          );
        })
        .join('') +
      '</span>'
    );
  }
  function pub(hash, label) {
    return (
      '<span class="role-links"><a href="#' +
      hash +
      '">' +
      esc(label || 'Open') +
      '</a></span>'
    );
  }

  function topBar(title) {
    return (
      '<div class="meta-top"><a class="wordmark" href="' +
      MS.link('today') +
      '" aria-label="Back to the app">mini<b>shift</b></a><span class="row"><a class="btn sm" href="#index">All screens</a><a class="btn sm" href="#system">Design system</a><a class="btn sm" href="#about">Why it looks like this</a><a class="btn sm primary" href="' +
      MS.link('today') +
      '">Back to the app</a></span></div>'
    );
  }

  /* ------------------------------------------------------------ index */
  var COVERAGE = [
    [
      '/',
      'Public home',
      pub('home', 'Home'),
      'Kept, redesigned. Shows the product doing its job instead of an illustration.',
    ],
    ['/login', 'Sign in', pub('signin', 'Sign in'), 'Kept.'],
    [
      '/register',
      'Create a business, or join a team',
      pub('signup', 'Create a business') +
        ' ' +
        pub('join.7F3A9C21', 'Join with a code'),
      'Split in two. Owners and invited staff want different things from this screen.',
    ],
    [
      '/dashboard',
      'Today',
      roleLinks(['today']),
      'Renamed and rebuilt per role. Staff see their next shift; managers see the floor and what needs them.',
    ],
    [
      '/roster',
      'Roster',
      roleLinks(['roster']),
      'Pencil for drafts, ink for published, hatched open shifts, red pen for breaches. Staff get My shifts first.',
    ],
    [
      '/scheduler',
      'Roster, Fill open shifts',
      roleLinks(['roster', 'fill'], ['admin', 'manager']),
      'Merged into the roster. Suggestions are pencilled onto the week they affect.',
    ],
    [
      '/shift-trading',
      'Requests (managers), Swaps (staff)',
      roleLinks(['requests'], ['admin', 'manager', 'tl']) +
        ' ' +
        roleLinks(['market'], ['tl', 'employee']),
      'Approvals moved to one queue. Staff swap and pick up in one place.',
    ],
    [
      '/bidding',
      'Requests, Pickups (managers), Swaps (staff)',
      roleLinks(['requests', 'pickups'], ['admin', 'manager']) +
        ' ' +
        roleLinks(['market'], ['employee']),
      'Merged with trading for the same reason.',
    ],
    [
      '/availability',
      'Availability',
      roleLinks(['availability']),
      'Paint-by-drag weekly pattern for staff; team availability by day for managers.',
    ],
    [
      '/shift-templates',
      'Roster, Templates',
      roleLinks(['roster', 'templates'], ['admin', 'manager', 'tl']),
      'Moved under the roster, where templates are used.',
    ],
    [
      '/employees',
      'People',
      roleLinks(['people'], ['admin', 'manager']),
      'Merged with HR Center.',
    ],
    [
      '/hr',
      'People: Starting, Leaving, Issues, person pages',
      roleLinks(['people', 'starting'], ['admin', 'manager']) +
        ' ' +
        roleLinks(['people', 'person', 'ellie'], ['admin', 'manager']),
      'HR is part of looking after your people, not a separate centre.',
    ],
    [
      '/onboarding',
      'Welcome checklist (new starters), People, Starting',
      roleLinks(['welcome'], ['employee']) +
        ' ' +
        roleLinks(['people', 'starting'], ['admin', 'manager']),
      'The new starter gets a phone checklist with one honest status: can they be rostered yet.',
    ],
    [
      '/policies',
      'Policies',
      roleLinks(['policies']),
      'Write or upload, publish settings, read receipts per person, versions, reader with signing.',
    ],
    [
      '/profile',
      'Me',
      roleLinks(['me']),
      'Personal details, documents, records, devices, your data.',
    ],
    [
      '/billing',
      'Billing',
      roleLinks(['billing']),
      'Owner manages it; everyone else sees who does and what a paused account means for them.',
    ],
    [
      '/settings',
      'Settings',
      roleLinks(['settings']),
      'Business settings for owners and managers; notifications and calendar for staff.',
    ],
    [
      '/modals',
      'Design system',
      pub('system', 'Design system'),
      'Replaced by a reference page for tokens, states and components.',
    ],
    [
      '/monitor, /blocklist, /my-monitor',
      'Monitor (behind MONITOR_ENABLED)',
      roleLinks(['monitor'], ['admin', 'manager']) +
        ' ' +
        roleLinks(['monitor', 'me'], ['employee']),
      'Designed, but hidden until the legal sign-off. Turn on Monitor in the prototype bar.',
    ],
    [
      '/assign-shifts, /manage-users, /hr-center',
      'Redirects',
      '<span class="small muted">Roster, People, People</span>',
      'Keep the redirects.',
    ],
    [
      '(new)',
      'Training',
      roleLinks(['training']),
      'New tab. Anyone can upload a video; managers review, require and track.',
    ],
    [
      '(new)',
      'Owner setup',
      roleLinks(['setup'], ['admin']),
      'Five steps with a live preview of the week, straight after signup.',
    ],
    [
      '(new)',
      'Welcome for managers and team leaders',
      roleLinks(['welcome'], ['manager', 'tl']),
      'Explains what their access level can do, then starts their tour.',
    ],
    [
      '(new)',
      'Getting around tour',
      '<button class="btn sm" type="button" data-act="replay-tour">Replay for the current role</button>',
      'A checklist of real tasks per role that ticks itself off as you do them.',
    ],
  ];

  var SCREENS = [
    [
      'Starting out',
      [
        ['Public home', 'The in-app home page', pub('home', 'Open')],
        ['Sign in', 'Includes the wrong-password state', pub('signin', 'Open')],
        [
          'Create a business',
          'Password rules tick as you type',
          pub('signup', 'Open'),
        ],
        [
          'Join with an invite code',
          'Code pre-filled from the link; try EXPIRED1 for the expired state',
          pub('join.7F3A9C21', 'Valid code') +
            ' ' +
            pub('join.EXPIRED1', 'Expired code'),
        ],
        [
          'Owner setup',
          'Business, hours, positions, team, first roster',
          roleLinks(['setup'], ['admin']),
        ],
        ['Welcome', 'Different for each access level', roleLinks(['welcome'])],
      ],
    ],
    [
      'Every day',
      [
        [
          'Today',
          'The home screen, different for each role',
          roleLinks(['today']),
        ],
        [
          'Roster, week',
          'Next week in pencil for managers',
          roleLinks(['roster', 'next'], ['admin', 'manager', 'tl']),
        ],
        [
          'Roster, this week',
          'Published, in ink',
          roleLinks(['roster', 'this'], ['admin', 'manager', 'tl']),
        ],
        [
          'Roster, fill open shifts',
          'The auto-scheduler inside the roster',
          roleLinks(['roster', 'fill'], ['admin', 'manager']),
        ],
        [
          'Roster, templates',
          '',
          roleLinks(['roster', 'templates'], ['admin', 'manager', 'tl']),
        ],
        [
          'My shifts and the team week',
          'Staff view of the roster',
          roleLinks(['roster'], ['employee']) +
            ' ' +
            roleLinks(['roster', 'team'], ['employee']),
        ],
        [
          'Requests',
          'Swaps, pickups, history',
          roleLinks(['requests'], ['admin', 'manager', 'tl']) +
            ' ' +
            roleLinks(['requests', 'pickups'], ['manager']),
        ],
        [
          'Swaps',
          'Offers, your requests, open shifts',
          roleLinks(['market'], ['tl', 'employee']),
        ],
        ['Post a swap', '', roleLinks(['market', 'post'], ['tl', 'employee'])],
        [
          'Availability',
          'Weekly pattern and dates',
          roleLinks(['availability']),
        ],
      ],
    ],
    [
      'People',
      [
        [
          'Everyone',
          'Directory with hours against the limit',
          roleLinks(['people'], ['admin', 'manager']),
        ],
        [
          'Invite someone',
          'Text a link or show a code',
          roleLinks(['people', 'invite'], ['admin', 'manager']),
        ],
        [
          'Starting',
          'Onboarding: ready to roster or not',
          roleLinks(['people', 'starting'], ['admin', 'manager']),
        ],
        [
          'Leaving',
          'Offboarding checklist',
          roleLinks(['people', 'leaving'], ['admin', 'manager']),
        ],
        [
          'Issues',
          'Rule breaches and warnings in one feed',
          roleLinks(['people', 'issues'], ['admin', 'manager']),
        ],
        [
          'A person',
          'Ellie, a new starter',
          roleLinks(['people', 'person', 'ellie'], ['admin', 'manager']),
        ],
      ],
    ],
    [
      'Policies',
      [
        [
          'Library',
          'What needs chasing first',
          roleLinks(['policies'], ['admin', 'manager']),
        ],
        [
          'New policy',
          'Write, upload or use a template',
          roleLinks(['policies', 'new'], ['admin', 'manager']),
        ],
        [
          'Editor',
          'Updating a live policy (re-sign or keep signatures)',
          roleLinks(['policies', 'write', 'allergen'], ['admin', 'manager']),
        ],
        [
          'Editor, from a template',
          '',
          roleLinks(['policies', 'write', 'tpl0'], ['admin', 'manager']),
        ],
        [
          'Upload a PDF',
          '',
          roleLinks(['policies', 'upload'], ['admin', 'manager']),
        ],
        [
          'Read receipts',
          'Per person: sent, opened, read, signed',
          roleLinks(['policies', 'receipts', 'allergen'], ['admin', 'manager']),
        ],
        [
          'Versions and changes',
          '',
          roleLinks(['policies', 'versions', 'allergen'], ['admin', 'manager']),
        ],
        [
          'Staff list',
          'To read, then signed',
          roleLinks(['policies'], ['tl', 'employee']),
        ],
        [
          'Reader and signing',
          'Updated policy with the change marked',
          roleLinks(['policies', 'read', 'allergen'], ['employee']),
        ],
        [
          'Reading a PDF policy',
          '',
          roleLinks(['policies', 'read', 'whs'], ['employee']),
        ],
      ],
    ],
    [
      'Training',
      [
        ['Library', 'Required first for staff', roleLinks(['training'])],
        [
          'Watch',
          'Chapters, questions, linked policy',
          roleLinks(['training', 'watch', 'allergen']),
        ],
        [
          'Upload a video',
          'Anyone can; staff uploads are checked',
          roleLinks(['training', 'upload']),
        ],
        [
          'To review',
          'Staff uploads waiting',
          roleLinks(['training', 'review'], ['admin', 'manager']),
        ],
        [
          'Progress',
          'Who has watched what',
          roleLinks(['training', 'progress'], ['admin', 'manager']),
        ],
      ],
    ],
    [
      'Account',
      [
        ['Me', '', roleLinks(['me'])],
        ['Settings', '', roleLinks(['settings'])],
        [
          'Rules and limits',
          '',
          roleLinks(['settings', 'rules'], ['admin', 'manager']),
        ],
        ['Notifications', '', roleLinks(['settings', 'notifications'])],
        [
          'Billing, each account state',
          'Opens Billing as the owner in that state',
          planLinks(),
        ],
        [
          'Billing, as staff',
          'What everyone else sees',
          roleLinks(['billing'], ['manager', 'employee']),
        ],
        [
          'Paused account',
          'Cancelled: read-only for everyone',
          '<span class="role-links"><button class="link-btn small" type="button" data-act="open-plan" data-plan="cancelled" data-to="employee.today">As an employee</button></span>',
        ],
        [
          'Monitor',
          'Turned on for the demo',
          '<span class="role-links"><button class="link-btn small" type="button" data-act="open-monitor" data-to="manager.monitor">Manager</button> <button class="link-btn small" type="button" data-act="open-monitor" data-to="employee.monitor.me">Employee</button></span>',
        ],
      ],
    ],
  ];
  function planLinks() {
    return (
      '<span class="role-links">' +
      [
        ['pro', 'Pro'],
        ['small', 'Small'],
        ['trial', 'Trial'],
        ['pastdue', 'Payment failed'],
        ['cancelled', 'Cancelled'],
      ]
        .map(function (p) {
          return (
            '<button class="link-btn small" type="button" data-act="open-plan" data-plan="' +
            p[0] +
            '" data-to="admin.billing">' +
            p[1] +
            '</button>'
          );
        })
        .join(' ') +
      '</span>'
    );
  }

  MS.page('index', {
    bare: true,
    title: 'All screens',
    render: function () {
      return (
        '<div class="meta">' +
        topBar() +
        '<h1>Every screen in the redesign</h1>' +
        '<p class="lede">This is a clickable prototype of the whole Minishift app for ' +
        esc(D.company.name) +
        ', a café in Surry Hills, on Thursday 1 October 2026. Every link below opens a real screen. The dark bar at the top is not part of the product; it lets you change who you are and what state the account is in.</p>' +
        '<div class="howto"><div><strong>View as</strong>Owner, manager, team leader or employee. The navigation, home screen and permissions change with it.</div><div><strong>Device</strong>Auto shows employees on a phone and everyone else on a laptop, because that’s how they use it.</div><div><strong>Design notes</strong>Numbered pins on each screen explain why it looks the way it does.</div><div><strong>Account</strong>Pro, Small, trial, payment failed or cancelled. Billing, banners and locked features follow it.</div><div><strong>Replay tour</strong>Restarts the Getting around checklist for the current role.</div><div><strong>Theme</strong>Day and Night. Night is for checking the roster after a late close.</div></div>' +
        '<h2 style="margin-bottom:6px">Where today’s pages went</h2><p class="small muted" style="margin-bottom:12px">Every route in client/src/router.tsx, and the new screens.</p>' +
        '<div class="sheet table-wrap"><table class="table cov"><thead><tr><th>Route today</th><th>In the redesign</th><th>Open as</th><th>What changed</th></tr></thead><tbody>' +
        COVERAGE.map(function (r) {
          return (
            '<tr><td><code>' +
            esc(r[0]) +
            '</code></td><td class="strong">' +
            esc(r[1]) +
            '</td><td>' +
            r[2] +
            '</td><td class="small muted" style="min-width:220px">' +
            esc(r[3]) +
            '</td></tr>'
          );
        }).join('') +
        '</tbody></table></div>' +
        '<div class="screens">' +
        SCREENS.map(function (g) {
          return (
            '<h3>' +
            esc(g[0]) +
            '</h3>' +
            g[1]
              .map(function (s) {
                return (
                  '<div class="scr"><span class="s-name">' +
                  esc(s[0]) +
                  '</span>' +
                  (s[1] ? '<span class="s-why">' + esc(s[1]) + '</span>' : '') +
                  s[2] +
                  '</div>'
                );
              })
              .join('')
          );
        }).join('') +
        '</div></div>'
      );
    },
    actions: {
      'open-plan': function (ctx, el) {
        MS.state.plan = el.getAttribute('data-plan');
        MS.save();
        MS.syncProto();
        location.hash = el.getAttribute('data-to');
      },
      'replay-tour': function () {
        if (MS.tour) MS.tour.restart();
        location.hash = MS.link('today').slice(1);
      },
      'open-monitor': function (ctx, el) {
        MS.state.monitor = true;
        MS.save();
        MS.syncProto();
        location.hash = el.getAttribute('data-to');
      },
    },
  });

  /* ------------------------------------------------------------ design system */
  function swatch(token, name, meaning) {
    return (
      '<div class="sw"><i style="background:var(' +
      token +
      ')"></i><div><div class="sw-n">' +
      esc(name) +
      '</div><div class="sw-m">' +
      esc(meaning) +
      '</div></div></div>'
    );
  }
  MS.page('system', {
    bare: true,
    title: 'Design system',
    render: function () {
      var demoShift = {
        id: 'demo1',
        date: '2026-10-03',
        start: '06:30',
        end: '14:30',
        label: 'Open, front bar',
        person: 'sara',
        state: 'published',
        bids: [],
      };
      var me = {
        id: 'demo2',
        date: '2026-10-03',
        start: '06:30',
        end: '14:30',
        label: 'Open, front bar',
        person: MS.ctx.me.id,
        state: 'published',
        bids: [],
      };
      var pencil = {
        id: 'demo3',
        date: '2026-10-06',
        start: '08:00',
        end: '15:30',
        label: 'Mid, front bar',
        person: 'alex',
        state: 'draft',
        bids: [],
      };
      var open = {
        id: 'demo4',
        date: '2026-10-07',
        start: '08:00',
        end: '15:30',
        label: 'Mid, front bar',
        person: null,
        state: 'draft',
        bids: ['alex'],
      };
      var breach = {
        id: 'demo5',
        date: '2026-10-10',
        start: '07:00',
        end: '15:00',
        label: 'Chef',
        person: 'josh',
        state: 'draft',
        bids: [],
        breach: { text: 'Only 8.5 hours rest.' },
      };
      return (
        '<div class="meta">' +
        topBar() +
        '<h1>Design system</h1><p class="lede">The parts every screen is built from. This replaces the Modals and Elements page. Colours carry meaning, so each one is listed with the only job it does.</p>' +
        '<div class="spec"><div class="sp-l">Colour<span>Day values shown; Night redefines every token</span></div><div class="swatches">' +
        swatch(
          '--hi',
          'Highlighter',
          'Yours, or where you are. Your shifts, your name, the current page. Nothing else.',
        ) +
        swatch(
          '--pen',
          'Red pen',
          'A rule is broken, something failed, or an action deletes.',
        ) +
        swatch(
          '--blue',
          'Blue',
          'Waiting on a decision: a swap in progress, a suggestion to accept.',
        ) +
        swatch('--go', 'Green', 'Done: signed, approved, watched, passing.') +
        swatch(
          '--wait',
          'Amber',
          'Needs attention soon: near a limit, due shortly, payment retrying.',
        ) +
        swatch('--ink', 'Ink', 'Text, published shifts, primary buttons.') +
        swatch('--ground', 'Ground', 'Behind everything.') +
        swatch(
          '--sheet',
          'Sheet',
          'Tables, grids and documents sit on sheets.',
        ) +
        '</div></div>' +
        '<div class="spec"><div class="sp-l">Type<span>Archivo for the product, Source Serif for documents</span></div><div class="stack lg">' +
        '<div><div style="font-size:44px;font-weight:800;font-stretch:70%;line-height:1">6:30am–2:30pm</div><div class="small faint">Times and big numbers: Archivo 800 at 70% width, tabular figures</div></div>' +
        '<div><div style="font-size:var(--t-2xl);font-weight:750;font-stretch:82%;line-height:1.15;letter-spacing:-0.005em">Page title</div><div class="small faint">Archivo 750 at 82% width</div></div>' +
        '<div><h2>Section heading</h2><p class="muted">Body text is Archivo 400 at 14px. Labels are sentence case, never all caps.</p></div>' +
        '<div class="doc" style="font-size:18px">Policy text is set in Source Serif 4 at 18px, so a policy reads like a document you are agreeing to.</div>' +
        '<div class="small muted">Archivo has a width axis. Narrow widths fit names and times into roster cells without cutting them off; normal width stays easy to read in paragraphs.</div>' +
        '</div></div>' +
        '<div class="spec"><div class="sp-l">Shift states<span>The roster’s vocabulary</span></div><div class="stack lg"><div class="row" style="gap:16px;align-items:flex-start">' +
        ['Published', 'Yours', 'Pencilled in', 'Open', 'Breaks a rule']
          .map(function (n, i) {
            var s = [demoShift, me, pencil, open, breach][i];
            return (
              '<div style="width:150px" class="stack">' +
              ui.shift(s, {
                tag: 'div',
                markMine: true,
                meta: i === 3 ? 'Open, 1 wants it' : s.label,
              }) +
              '<span class="small muted">' +
              n +
              '</span></div>'
            );
          })
          .join('') +
        '<div style="width:150px" class="stack"><div class="shift suggest"><span class="s-time">8am–3:30pm</span><span class="s-meta">Alex B.?</span></div><span class="small muted">Suggested</span></div>' +
        '</div><p class="small muted" style="max-width:70ch">Pencil means staff can’t see it yet. Publishing turns a week to ink. Open shifts are hatched holes. A wavy red underline and a red dot mean a shift breaks the 12-hour, 152-hour or 10-hour rest rule. Positions are never colour-coded.</p></div></div>' +
        '<div class="spec"><div class="sp-l">Buttons</div><div class="row"><button class="btn primary" type="button">Publish next week</button><button class="btn" type="button">Fill open shifts</button><button class="btn quiet" type="button">Templates</button><button class="btn danger" type="button">Cancel subscription</button><button class="btn sm" type="button">Remind</button><button class="btn" type="button" disabled>Disabled</button></div></div>' +
        '<div class="spec"><div class="sp-l">Status chips<span>Form and colour</span></div><div class="row">' +
        ui.chip('Signed', 'go', 'check') +
        ui.chip('Opened', 'wait', 'eye') +
        ui.chip('Not opened', '', 'clock') +
        ui.chip('Swap offered', 'blue', 'repeat') +
        ui.chip('Breaks a rule', 'pen', 'alert') +
        ui.chip('Draft', 'line') +
        ui.chip('You', 'you') +
        '</div></div>' +
        '<div class="spec"><div class="sp-l">Meters<span>Hours against a limit; read receipts</span></div><div class="stack lg" style="max-width:360px">' +
        ui.meter(64, 152) +
        ui.meter(134, 152) +
        ui.meter(158, 152) +
        ui.rbar({ signed: 9, opened: 3, none: 5, total: 17 }) +
        '<div class="legend"><span><i class="s"></i>Signed</span><span><i class="o"></i>Opened, not signed</span><span><i class="n"></i>Not opened</span></div></div></div>' +
        '<div class="spec"><div class="sp-l">Callouts</div><div class="stack">' +
        ui.callout(
          'pen',
          'alert',
          '1 shift breaks a rule. Fix it before publishing.',
          'Josh, Sat 10 Oct 7am–3pm. Only 8.5 hours rest.',
        ) +
        ui.callout(
          'wait',
          'clock',
          '8 still to sign, due Fri 9 Oct',
          'Reminders go by notification and email.',
        ) +
        ui.callout(
          'blue',
          'refresh',
          'What changed in version 4',
          'New rule for plant milk jugs.',
        ) +
        ui.callout(
          'go',
          'check',
          'Passes every rule',
          'No other shift that day and 10 hours rest either side.',
        ) +
        '</div></div>' +
        '<div class="spec"><div class="sp-l">Steps<span>For real sequences only</span></div><ol class="steps"><li class="done"><span class="s-dot">' +
        MS.icon('check') +
        '</span>Posted</li><li class="done"><span class="s-dot">' +
        MS.icon('check') +
        '</span>Accepted by Priya</li><li class="now"><span class="s-dot"></span>Your approval</li><li><span class="s-dot"></span>Done</li></ol></div>' +
        '<div class="spec"><div class="sp-l">Form controls</div><div class="stack lg" style="max-width:420px"><div class="field"><label for="sys-a">Label</label><input class="input" id="sys-a" placeholder="Placeholder"><span class="f-hint">Hints say what happens, not what to type.</span></div><label class="option"><input type="radio" name="sys-r" checked><span><span class="o-title" style="display:block">Read and sign</span><span class="o-sub">Options carry a sentence about their consequence.</span></span></label><label class="check"><input type="checkbox" checked> Remind people who haven’t finished</label><span class="row"><span class="toggle"><input type="checkbox" aria-label="Example toggle" checked></span> Toggle</span><span class="seg" role="group" aria-label="Example"><button type="button" aria-pressed="true">Week</button><button type="button" aria-pressed="false">Day</button></span></div></div>' +
        '<div class="spec"><div class="sp-l">People</div><div class="row">' +
        ['tess', 'jordan', 'sam', 'mia', 'sara', 'leo']
          .map(function (id) {
            return ui.av(id);
          })
          .join('') +
        ui.av('mia', 'lg', { you: true }) +
        '<span class="small muted">The ring marks you.</span></div></div>' +
        '<div class="spec"><div class="sp-l">Overlays</div><div class="row"><button class="btn" type="button" data-act="demo-modal">Open a dialog</button><button class="btn" type="button" data-act="demo-drawer">Open a side panel</button><button class="btn" type="button" data-act="demo-toast">Show a confirmation</button></div></div>' +
        '</div>'
      );
    },
    actions: {
      'demo-modal': function () {
        MS.modal({
          title: 'Publish next week',
          sub: '5 to 11 October',
          body: '<p>Dialogs are for decisions. The confirm button says exactly what will happen.</p>',
          foot: '<button class="btn" type="button" data-act="close">Not yet</button><button class="btn primary" type="button" data-act="close">Publish and notify 15 people</button>',
        });
      },
      'demo-drawer': function () {
        MS.drawer({
          title: 'Sara Haddad',
          sub: 'Sat 3 Oct, 8am–3:30pm',
          body: '<p>Side panels hold details you look at while keeping your place on the page behind. On phones they rise from the bottom.</p>',
        });
      },
      'demo-toast': function () {
        MS.toast('Published. 15 people notified.');
      },
    },
  });

  /* ------------------------------------------------------------ rationale */
  var mdCache = null;
  MS.page('about', {
    bare: true,
    title: 'Why it looks like this',
    render: function () {
      return (
        '<div class="meta">' +
        topBar() +
        '<article class="md" id="md">' +
        (mdCache || '<p class="muted">Loading the design rationale…</p>') +
        '</article></div>'
      );
    },
    mount: function (ctx, view) {
      if (mdCache) return;
      function fail() {
        var el = view.querySelector('#md');
        if (el)
          el.innerHTML =
            '<h1>Why it looks like this</h1><p>The rationale lives in <strong>design/DESIGN.md</strong> next to this prototype. It couldn’t be loaded here, which happens when the prototype is opened straight from the file system. Open DESIGN.md in an editor, or serve the design folder over http.</p>';
      }
      function show(text) {
        if (!window.marked) return fail();
        var html = window.marked
          .parse(text)
          .replace(/<table>/g, '<div class="tbl"><table>')
          .replace(/<\/table>/g, '</table></div>');
        mdCache = html;
        if (MS.ctx.page === 'about') MS.render();
      }
      function go() {
        fetch('DESIGN.md')
          .then(function (r) {
            if (!r.ok) throw new Error('not found');
            return r.text();
          })
          .then(show)
          .catch(fail);
      }
      if (window.marked) go();
      else {
        var s = document.createElement('script');
        s.src =
          'https://cdnjs.cloudflare.com/ajax/libs/marked/12.0.2/marked.min.js';
        s.onload = go;
        s.onerror = fail;
        document.head.appendChild(s);
      }
    },
  });
})();
