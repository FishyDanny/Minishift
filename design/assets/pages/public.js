/* Public pages: the app's own front door. A compact landing (/), sign in
   (/login), create a business (/register) and join a team with an invite code.
   The full marketing site is separate; this page only has to explain the
   product in one screen and get people to the right door. */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var F = MS.fmt;
  var ui = MS.ui;
  var esc = MS.esc;

  MS.css(
    'public',
    [
      '.app[data-page="home"] .table-wrap{position:relative}',
      '.page.pub{max-width:1120px;margin:0 auto;padding-top:18px}',
      '.pub-top{display:flex;align-items:center;gap:10px 20px;flex-wrap:wrap;padding-bottom:16px;border-bottom:1px solid var(--rule);margin-bottom:44px}',
      '.pub-top .grow{flex:1}',
      '.pub-nav{display:flex;gap:6px 18px;align-items:center;flex-wrap:wrap}',
      '.pub-nav a:not(.btn){text-decoration:none;font-weight:600;color:var(--ink-2)}',
      '.pub-nav a:not(.btn):hover{color:var(--ink)}',
      /* landing */
      '.pub-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);gap:48px;align-items:center;margin-bottom:72px}',
      '.pub-hero h1{font-size:var(--t-3xl);font-stretch:76%;font-weight:800;line-height:1.04;max-width:18ch}',
      '.pub-lede{font-size:var(--t-md);color:var(--ink-2);max-width:50ch;margin:16px 0 22px}',
      '.pub-demo{margin:0;display:flex;flex-direction:column;gap:12px}',
      '.pub-demo .pd-sheet{background:var(--sheet);border:1px solid var(--rule);border-radius:var(--r-3);overflow:hidden}',
      '.pub-demo .pd-head{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 14px;border-bottom:1px solid var(--rule);background:var(--sheet-2);font-size:var(--t-sm)}',
      '.pd-grid{width:100%;border-collapse:collapse;table-layout:fixed}',
      '.pd-grid th,.pd-grid td{border-bottom:1px solid var(--rule);border-right:1px solid var(--rule);padding:6px;vertical-align:top;text-align:left}',
      '.pd-grid tr:last-child th,.pd-grid tr:last-child td{border-bottom:0}',
      '.pd-grid th:last-child,.pd-grid td:last-child{border-right:0}',
      '.pd-grid thead th{font-size:var(--t-sm);color:var(--ink-2);font-weight:600;background:var(--sheet)}',
      '.pd-grid thead th b{font-size:var(--t-lg);font-stretch:78%;color:var(--ink);margin-right:4px}',
      '.pd-grid tbody th{font-weight:600;font-size:var(--t-sm);width:96px}',
      '.pd-grid .shift{cursor:default}',
      '.pd-grid .pd-gap{display:block;min-height:40px}',
      '.pd-pen{display:flex;gap:8px;align-items:flex-start;color:var(--pen);font-weight:600;font-size:var(--t-sm);padding:10px 14px;border-top:1px dashed var(--pen)}',
      '.pd-pen svg{margin-top:1px}',
      '.pd-check{background:var(--sheet);border:1px solid var(--rule);border-radius:var(--r-3);padding:12px 14px;display:flex;flex-direction:column;gap:8px}',
      '.pd-check ul{display:flex;flex-direction:column;gap:4px;font-size:var(--t-sm)}',
      '.pd-check li{display:grid;grid-template-columns:18px minmax(0,1fr);gap:6px}',
      '.pd-check li svg{margin-top:1px}',
      '.pd-check li.pd-ok svg{color:var(--go)}',
      '.pd-check li.pd-no{color:var(--pen);font-weight:600}',
      '.pub-sec{margin-bottom:64px}',
      '.pub-sec > h2{font-size:var(--t-xl);margin-bottom:16px}',
      '.pub-what > li{display:grid;grid-template-columns:260px minmax(0,1fr);gap:6px 28px;align-items:baseline;padding:16px 0;border-bottom:1px solid var(--rule)}',
      '.pub-what > li:first-child{border-top:1px solid var(--rule)}',
      '.pub-what .pw-h{font-weight:700;font-size:var(--t-md)}',
      '.pub-what .pw-b{color:var(--ink-2);max-width:62ch}',
      '.pub-price{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);background:var(--sheet);border:1px solid var(--rule);border-radius:var(--r-3)}',
      '.pub-price > div{padding:20px 22px;display:flex;flex-direction:column;gap:8px}',
      '.pub-price > div + div{border-left:1px solid var(--rule)}',
      '.pub-price .pp-n{display:flex;align-items:baseline;gap:6px}',
      '.pub-price .pp-n b{font-size:var(--t-3xl);font-weight:800;font-stretch:70%;line-height:1}',
      '.pub-faq details{border-bottom:1px solid var(--rule)}',
      '.pub-faq details:first-child{border-top:1px solid var(--rule)}',
      '.pub-faq summary{cursor:pointer;padding:14px 0;font-weight:650;list-style:none;display:flex;justify-content:space-between;gap:12px}',
      '.pub-faq summary::-webkit-details-marker{display:none}',
      '.pub-faq summary svg{transition:transform var(--motion);flex:none}',
      '.pub-faq details[open] summary svg{transform:rotate(180deg)}',
      '.pub-faq details p{padding:0 0 16px;color:var(--ink-2);max-width:66ch}',
      '.pub-foot{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-top:18px;border-top:1px solid var(--rule);font-size:var(--t-sm);color:var(--ink-3)}',
      '.pub-foot nav{display:flex;gap:6px 18px;flex-wrap:wrap}',
      /* forms */
      '.pub-auth{display:grid;grid-template-columns:minmax(0,420px) minmax(0,340px);gap:72px;align-items:start}',
      '.pub-form{display:flex;flex-direction:column;gap:16px}',
      '.pub-form h1{font-size:var(--t-2xl)}',
      '.pub-aside{display:flex;flex-direction:column;gap:22px;padding-top:6px}',
      '.pub-aside h2{font-size:var(--t-md);margin-bottom:4px}',
      '.pub-aside ul{display:flex;flex-direction:column;gap:6px;font-size:var(--t-sm);color:var(--ink-2)}',
      '.pub-aside li{display:grid;grid-template-columns:18px minmax(0,1fr);gap:6px}',
      '.pub-aside li svg{margin-top:1px}',
      '.pw-wrap{position:relative}',
      '.pw-wrap .input{padding-right:64px}',
      '.pw-toggle{position:absolute;right:4px;top:4px;height:32px;padding:0 10px;border:0;border-radius:var(--r-1);background:transparent;font-weight:600;font-size:var(--t-sm);color:var(--ink-2)}',
      '.pw-toggle:hover{background:var(--sheet-3);color:var(--ink)}',
      '.pw-rules{display:flex;flex-direction:column;gap:3px;font-size:var(--t-sm);color:var(--ink-3)}',
      '.pw-rules li{display:flex;gap:6px;align-items:center}',
      '.pw-rules li .pr-box{width:15px;height:15px;border-radius:50%;border:1.5px solid var(--rule-2);display:inline-grid;place-items:center;flex:none}',
      '.pw-rules li.pr-ok{color:var(--go)}',
      '.pw-rules li.pr-ok .pr-box{background:var(--go);border-color:var(--go);color:var(--sheet)}',
      '.pw-rules li .pr-box svg{width:10px;height:10px;stroke-width:3}',
      '.pub-proto{border:1px dashed var(--rule-2);border-radius:var(--r-2);padding:8px 10px;font-size:var(--t-sm);color:var(--ink-3)}',
      '.f-err{font-size:var(--t-sm);color:var(--pen);font-weight:600}',
      '.pub-form .input[aria-invalid="true"]{border-color:var(--pen)}',
      '.code-input{font-size:28px;font-weight:750;font-stretch:76%;letter-spacing:.2em;text-transform:uppercase;height:58px;max-width:280px;font-variant-numeric:tabular-nums}',
      '.join-card{display:flex;flex-direction:column;gap:12px;padding:16px 18px;border:1.5px solid var(--ink);border-radius:var(--r-3);background:var(--sheet)}',
      '.join-card .jc-top{display:grid;grid-template-columns:44px minmax(0,1fr);gap:12px;align-items:center}',
      '.join-card .jc-say{font-size:var(--t-lg);font-weight:700;font-stretch:84%;line-height:1.25}',
      '@container app (max-width:760px){.page.pub{padding-top:10px}.pub-top{margin-bottom:26px}.pub-hero{grid-template-columns:minmax(0,1fr);gap:28px;margin-bottom:48px}.pub-hero h1{font-size:36px}.pub-what > li{grid-template-columns:minmax(0,1fr)}.pub-price{grid-template-columns:minmax(0,1fr)}.pub-price > div + div{border-left:0;border-top:1px solid var(--rule)}.pub-auth{grid-template-columns:minmax(0,1fr);gap:36px}.pd-grid tbody th{width:64px}.pd-grid th,.pd-grid td{padding:4px}.pd-grid .pd-sun{display:none}}',
    ].join('\n'),
  );

  /* ------------------------------------------------------------ shared pieces */
  function topBar(here) {
    var links = [];
    if (here !== 'signin') links.push('<a href="#signin">Sign in</a>');
    if (here !== 'join')
      links.push(
        '<a href="#join"' +
          (here === 'home' ? ' class="hide-phone"' : '') +
          '>Join your team</a>',
      );
    if (here !== 'signup')
      links.push(
        '<a class="btn sm primary" href="#signup">Start a free trial</a>',
      );
    return (
      '<header class="pub-top"><a class="wordmark" href="#home" aria-label="Minishift home">mini<b>shift</b></a><span class="grow"></span><nav class="pub-nav" aria-label="Account">' +
      links.join('') +
      '</nav></header>'
    );
  }

  function footer() {
    return (
      '<footer class="pub-foot"><span>Minishift. Rostering for Australian cafés and restaurants. Prices in AUD.</span>' +
      '<nav aria-label="Footer"><a href="#signin">Sign in</a><a href="#signup">Start a free trial</a><a href="#join">Join your team</a></nav></footer>'
    );
  }

  var RULES = [
    ['len', '8 or more characters'],
    ['case', 'Upper and lower case letters'],
    ['num', 'At least one number'],
  ];
  function ruleState(pw) {
    return {
      len: pw.length >= 8,
      case: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
      num: /\d/.test(pw),
    };
  }
  function pwRules(id, pw) {
    var st = ruleState(pw || '');
    return (
      '<ul class="pw-rules" id="' +
      id +
      '-rules" aria-label="Password rules">' +
      RULES.map(function (r) {
        return (
          '<li data-rule="' +
          r[0] +
          '"' +
          (st[r[0]] ? ' class="pr-ok"' : '') +
          '><span class="pr-box" aria-hidden="true">' +
          (st[r[0]] ? MS.icon('check') : '') +
          '</span>' +
          r[1] +
          '<span class="sr">' +
          (st[r[0]] ? ', done' : ', not yet') +
          '</span></li>'
        );
      }).join('') +
      '</ul>'
    );
  }
  /* live ticks without a re-render, so the caret and the typed value stay put */
  function tickRules(input) {
    var list = document.getElementById(input.id + '-rules');
    if (!list) return;
    var st = ruleState(input.value);
    Array.prototype.forEach.call(list.querySelectorAll('li'), function (li) {
      var ok = st[li.getAttribute('data-rule')];
      li.classList.toggle('pr-ok', ok);
      li.querySelector('.pr-box').innerHTML = ok ? MS.icon('check') : '';
      li.querySelector('.sr').textContent = ok ? ', done' : ', not yet';
    });
  }
  function rulesMet(pw) {
    var st = ruleState(pw);
    return st.len && st.case && st.num;
  }

  function field(id, label, opts) {
    opts = opts || {};
    var err = opts.err;
    var describe = err
      ? id + '-err'
      : opts.describe
        ? opts.describe
        : opts.hint
          ? id + '-hint'
          : '';
    if (opts.rules) describe = (describe ? describe + ' ' : '') + id + '-rules';
    var input =
      '<input class="input' +
      (opts.cls ? ' ' + opts.cls : '') +
      '" id="' +
      id +
      '" name="' +
      id +
      '" type="' +
      (opts.type || 'text') +
      '" value="' +
      esc(opts.value || '') +
      '"' +
      (opts.auto ? ' autocomplete="' + opts.auto + '"' : '') +
      (opts.mode ? ' inputmode="' + opts.mode + '"' : '') +
      (opts.input ? ' data-input="' + opts.input + '"' : '') +
      (opts.extra || '') +
      (err || opts.invalid ? ' aria-invalid="true"' : '') +
      (describe ? ' aria-describedby="' + describe + '"' : '') +
      '>';
    if (opts.type === 'password') {
      input =
        '<div class="pw-wrap">' +
        input +
        '<button class="pw-toggle" type="button" data-act="pw-toggle" data-for="' +
        id +
        '" aria-pressed="false" aria-label="Show password">Show</button></div>';
    }
    return (
      '<div class="field"><label for="' +
      id +
      '">' +
      label +
      '</label>' +
      input +
      (err
        ? '<span class="f-err" id="' + id + '-err">' + err + '</span>'
        : opts.hint
          ? '<span class="f-hint" id="' + id + '-hint">' + opts.hint + '</span>'
          : '') +
      (opts.rules ? pwRules(id, opts.value) : '') +
      '</div>'
    );
  }
  function val(id) {
    var el = document.getElementById(id);
    return el ? el.value : '';
  }
  function focusFirstError() {
    var el = document.querySelector('.pub [aria-invalid="true"]');
    if (el) el.focus();
  }
  function pwToggle(ctx, el) {
    var input = document.getElementById(el.getAttribute('data-for'));
    if (!input) return;
    var show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    el.setAttribute('aria-pressed', String(show));
    el.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    el.textContent = show ? 'Hide' : 'Show';
  }
  function emailOk(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }
  function mobileOk(v) {
    return /^(\+?61|0)4\d{8}$/.test(v.replace(/[\s()-]/g, ''));
  }

  /* ------------------------------------------------------------ landing */
  function demoShift(over) {
    var s = {
      id: 'demo',
      start: '07:00',
      end: '15:00',
      label: 'Open, floor',
      person: 'sam',
      state: 'published',
      bids: [],
    };
    Object.keys(over).forEach(function (k) {
      s[k] = over[k];
    });
    return s;
  }
  function demoRoster() {
    var days = [
      ['Fri', '2'],
      ['Sat', '3'],
      ['Sun', '4'],
    ];
    var rows = [
      ['sam', [null, demoShift({ meta: 'Giving it to Grace' }), null]],
      [
        'grace',
        [
          demoShift({
            person: 'grace',
            start: '17:00',
            end: '22:30',
            label: 'Dinner, floor',
          }),
          demoShift({
            person: 'grace',
            state: 'draft',
            label: 'Swap from Sam',
            breach: {
              rule: 'rest',
              text: 'Only 8.5 hours rest after Friday dinner.',
            },
          }),
          demoShift({
            person: 'grace',
            start: '09:30',
            end: '16:30',
            label: 'Close, floor',
          }),
        ],
      ],
      [
        'priya',
        [
          demoShift({
            person: 'priya',
            start: '09:00',
            end: '16:30',
            label: 'Close, floor',
          }),
          null,
          demoShift({ person: 'priya', label: 'Open, floor' }),
        ],
      ],
    ];
    var body = rows
      .map(function (r) {
        return (
          '<tr><th scope="row">' +
          esc(MS.short(r[0])) +
          '</th>' +
          r[1]
            .map(function (s, i) {
              var cls = i === 2 ? ' class="pd-sun"' : '';
              if (!s)
                return (
                  '<td' +
                  cls +
                  '><span class="pd-gap"></span><span class="sr">No shift</span></td>'
                );
              return (
                '<td' +
                cls +
                '>' +
                ui.shift(s, { tag: 'div', meta: esc(s.meta || s.label) }) +
                '</td>'
              );
            })
            .join('') +
          '</tr>'
        );
      })
      .join('');
    return (
      '<figure class="pub-demo" data-note="demo" aria-label="Example: a swap that breaks the 10-hour rest rule">' +
      '<div class="pd-sheet">' +
      '<div class="pd-head"><strong>Floor team, this weekend</strong><span class="muted">Sam wants to give Grace his Saturday open</span></div>' +
      '<div class="table-wrap"><table class="pd-grid"><caption class="sr">Floor team roster, Friday to Sunday</caption><thead><tr><th scope="col"><span class="sr">Person</span></th>' +
      days
        .map(function (d, i) {
          return (
            '<th scope="col"' +
            (i === 2 ? ' class="pd-sun"' : '') +
            '><b>' +
            d[1] +
            '</b>' +
            d[0] +
            '</th>'
          );
        })
        .join('') +
      '</tr></thead><tbody>' +
      body +
      '</tbody></table></div>' +
      '<p class="pd-pen">' +
      MS.icon('alert', 'sm') +
      '<span>Grace finishes Friday dinner at 10:30pm. This starts 7am Saturday, only 8.5 hours later. The rule is 10.</span></p>' +
      '</div>' +
      '<div class="pd-check" aria-label="The checks on this swap">' +
      '<div class="row between"><strong>Swap: Sam to Grace, Sat 3 Oct, 7am–3pm</strong>' +
      ui.chip('Can’t be approved', 'pen', 'x') +
      '</div>' +
      '<ul><li class="pd-ok">' +
      MS.icon('check', 'sm') +
      '<span>Grace works Floor, same as the shift</span></li><li class="pd-ok">' +
      MS.icon('check', 'sm') +
      '<span>Under 12 hours that day and 152 this month</span></li><li class="pd-no">' +
      MS.icon('x', 'sm') +
      '<span>Breaks the 10-hour rest rule</span></li></ul>' +
      '<span class="small muted">Sam and Grace are told why, before it reaches a manager.</span>' +
      '</div>' +
      '</figure>'
    );
  }

  function home() {
    var what = [
      [
        'Rosters with the rules built in',
        'Every shift is checked against 12 hours in a day, 152 hours in a month and 10 hours rest between shifts. Drafts stay in pencil until you publish. Fill open shifts suggests someone for each gap and says why.',
      ],
      [
        'Swaps and pickups on their phones',
        'Staff swap shifts and pick up open ones without a group chat. Each request reaches you with its checks already done, so approving takes one tap.',
      ],
      [
        'Policies with read receipts',
        'Write a policy or upload a PDF. See who opened it, who read to the end and who signed, and remind the rest in one go.',
        true,
      ],
      [
        'Training videos',
        'Film the thing you explain every week, once. Make it required for a position and see who has watched it.',
        true,
      ],
    ];
    var faq = [
      [
        'Does Minishift do pay or super?',
        'No. Minishift handles the roster, swaps, policies and staff records. Pay and superannuation stay in your payroll software.',
      ],
      [
        'Does it know my award?',
        'It checks three limits on every shift and swap: 12 hours in a day, 152 hours in a month and 10 hours between shifts. You can change them in Settings. Penalty rates, breaks and other conditions depend on your award, so check your award.',
      ],
      [
        'How do my staff join?',
        'You add their name and email, and each person gets a link to join, or a code you can pass on yourself. Codes last 24 hours. Staff see their shifts, swap and sign policies on their phones.',
      ],
      [
        'What happens when the trial ends?',
        'Choose Small or Pro. If you don’t, your account goes read-only and nothing is deleted. You never need a card to try it.',
      ],
      [
        'Can I cancel?',
        'Yes, any time, from the Billing page. There’s no lock-in, and your data is kept if you come back.',
      ],
      [
        'Is GST included?',
        'Minishift isn’t registered for GST yet, so there’s no GST on invoices.',
      ],
    ];
    return (
      '<div class="page wide pub">' +
      topBar('home') +
      '<section class="pub-hero">' +
      '<div data-note="hero"><h1>Rostering for cafés, with the rules checked for you.</h1>' +
      '<p class="pub-lede">Build the week in pencil, publish it in ink. When someone swaps or picks up a shift, Minishift checks it against the hours and rest rules before it reaches you.</p>' +
      '<div class="row"><a class="btn primary lg" href="#signup">Start a free trial</a><a class="btn lg" href="#signin">Sign in</a></div>' +
      '<p class="small muted" style="margin-top:10px">14 days free. No card needed. Got an invite code from your manager? <a href="#join">Join your team</a>.</p></div>' +
      demoRoster() +
      '</section>' +
      '<section class="pub-sec" aria-labelledby="pub-what-h"><h2 id="pub-what-h">What it does</h2><ul class="pub-what" data-note="what">' +
      what
        .map(function (w) {
          return (
            '<li><span class="pw-h">' +
            esc(w[0]) +
            (w[2] ? ' <span class="tag">Pro</span>' : '') +
            '</span><span class="pw-b">' +
            esc(w[1]) +
            '</span></li>'
          );
        })
        .join('') +
      '</ul></section>' +
      '<section class="pub-sec" aria-labelledby="pub-price-h"><h2 id="pub-price-h">Two plans, one price for the whole business</h2>' +
      '<div class="pub-price" data-note="price">' +
      '<div><h3>Small</h3><div class="pp-n"><b>$29</b><span class="muted">a month</span></div><span class="small muted">Up to 25 people</span><span>Rostering with the rules, swaps and pickups, availability, templates and Fill open shifts.</span></div>' +
      '<div><h3>Pro</h3><div class="pp-n"><b>$69</b><span class="muted">a month</span></div><span class="small muted">Up to 100 people</span><span>Everything in Small, plus policies with read receipts, training videos, onboarding checklists, staff records and reporting.</span></div>' +
      '</div>' +
      '<div class="row" style="margin-top:16px;gap:10px 16px"><a class="btn primary" href="#signup">Start a free trial</a><span class="small muted">14 days free, no card needed. The trial includes everything in Small. Prices in AUD, billed monthly, no lock-in.</span></div>' +
      '</section>' +
      '<section class="pub-sec" aria-labelledby="pub-faq-h"><h2 id="pub-faq-h">Questions owners ask</h2><div class="pub-faq" data-note="faq">' +
      faq
        .map(function (q) {
          return (
            '<details><summary>' +
            esc(q[0]) +
            MS.icon('chev-down', 'sm') +
            '</summary><p>' +
            esc(q[1]) +
            '</p></details>'
          );
        })
        .join('') +
      '</div></section>' +
      footer() +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ sign in */
  function signin(ctx) {
    var L = ctx.local;
    if (L.email == null) L.email = ctx.me ? ctx.me.email : '';
    var e = L.errors || {};
    var form;
    if (L.mode === 'forgot') {
      if (L.sent) {
        form =
          '<div class="pub-form" data-note="form"><h1>Check your email</h1>' +
          '<p class="muted">If there’s an account for <strong>' +
          esc(L.sent) +
          '</strong>, a link to set a new password is on its way. It can take a minute or two.</p>' +
          '<p class="small muted">Nothing arrived? Check your junk folder, or ask your manager to check the email on your profile.</p>' +
          '<div class="row"><button class="btn primary" type="button" data-act="back-signin">Back to sign in</button></div></div>';
      } else {
        form =
          '<form class="pub-form" data-submit="forgot-send" novalidate data-note="form"><h1>Reset your password</h1>' +
          '<p class="muted">Enter the email on your account and we’ll send a link to set a new password.</p>' +
          field('fp-email', 'Email', {
            type: 'email',
            auto: 'email',
            value: L.email,
            err: e.email,
          }) +
          '<div class="row"><button class="btn primary lg" type="submit">Send reset link</button><button class="btn quiet" type="button" data-act="back-signin">Back to sign in</button></div></form>';
      }
    } else {
      form =
        '<form class="pub-form" data-submit="signin" novalidate data-note="form"><h1>Sign in</h1>' +
        (L.wrong
          ? '<div role="alert" id="si-wrong" data-note="error">' +
            ui.callout(
              'pen',
              'alert',
              'That email and password don’t match',
              'Check Caps Lock is off and try again. Still stuck? <button class="link-btn" type="button" data-act="forgot">Reset your password</button>.',
            ) +
            '</div>'
          : '') +
        field('si-email', 'Email', {
          type: 'text',
          auto: 'username',
          value: L.email,
          err: e.email,
          extra: ' spellcheck="false" autocapitalize="off"',
        }) +
        field('si-pw', 'Password', {
          type: 'password',
          auto: 'current-password',
          err: e.pw,
          invalid: L.wrong,
          describe: L.wrong ? 'si-wrong' : '',
        }) +
        '<div class="row between"><button class="btn primary lg" type="submit">Sign in</button><button class="link-btn small" type="button" data-act="forgot">Forgot your password?</button></div>' +
        '<p class="pub-proto">Prototype: any password signs you in to the ' +
        esc(MS.ROLE_LABEL[MS.state.role].toLowerCase()) +
        ' view. Type <strong>wrong</strong> as the password to see the error.</p>' +
        '</form>';
    }
    return (
      '<div class="page wide pub">' +
      topBar('signin') +
      '<div class="pub-auth">' +
      form +
      '<aside class="pub-aside" data-note="doors">' +
      '<div><h2>Got an invite code?</h2><p class="small muted">If your manager sent you a code, you don’t need to sign up. Join your team with the code instead.</p><a class="btn sm" style="margin-top:8px" href="#join">Join your team</a></div>' +
      '<div><h2>Setting up a new business?</h2><p class="small muted">14 days free, no card needed.</p><a class="btn sm" style="margin-top:8px" href="#signup">Start a free trial</a></div>' +
      '</aside></div></div>'
    );
  }

  /* ------------------------------------------------------------ create a business */
  function signup(ctx) {
    var L = ctx.local;
    var v = L.values || {};
    var e = L.errors || {};
    return (
      '<div class="page wide pub">' +
      topBar('signup') +
      '<div class="pub-auth">' +
      '<form class="pub-form" data-submit="signup" novalidate data-note="form"><h1>Start your free trial</h1>' +
      '<p class="muted">Four things now. Opening hours, positions and your team come next, with a preview of your week as you go.</p>' +
      field('su-biz', 'Business name', {
        auto: 'organization',
        value: v.biz,
        err: e.biz,
        hint: 'As your staff know it, like Brew & Co Café.',
      }) +
      field('su-name', 'Your name', {
        auto: 'name',
        value: v.name,
        err: e.name,
      }) +
      field('su-email', 'Email', {
        type: 'email',
        auto: 'email',
        value: v.email,
        err: e.email,
        extra: ' spellcheck="false" autocapitalize="off"',
      }) +
      field('su-pw', 'Password', {
        type: 'password',
        auto: 'new-password',
        value: v.pw,
        err: e.pw,
        input: 'rules',
        rules: true,
      }) +
      '<div class="stack" data-note="trial"><button class="btn primary lg" type="submit">Create business and start trial</button><span class="small muted">14 days free. No card needed.</span></div>' +
      '</form>' +
      '<aside class="pub-aside" data-note="included">' +
      '<div><h2>In your trial</h2><ul>' +
      [
        'Rostering, checked against the hours and rest rules',
        'Fill open shifts',
        'Swaps, pickups and availability',
        'Templates and invite codes',
      ]
        .map(function (t) {
          return (
            '<li>' + MS.icon('check', 'sm') + '<span>' + t + '</span></li>'
          );
        })
        .join('') +
      '</ul></div>' +
      '<div><h2>Not in the trial</h2><ul>' +
      ['Policies, training, onboarding and staff records. They’re part of Pro.']
        .map(function (t) {
          return (
            '<li>' + MS.icon('minus', 'sm') + '<span>' + t + '</span></li>'
          );
        })
        .join('') +
      '</ul></div>' +
      '<div><h2>On day 14</h2><p class="small muted">Choose Small ($29 a month) or Pro ($69 a month). If you don’t, the account goes read-only and nothing is deleted.</p></div>' +
      '<p class="small muted">Joining a team that already uses Minishift? <a href="#join">Use your invite code</a>.</p>' +
      '</aside></div></div>'
    );
  }

  /* ------------------------------------------------------------ join with a code */
  var CODES = {
    '7F3A9C21': {
      ok: true,
      biz: D.company.name,
      position: 'barista',
      by: 'tess',
      name: MS.name('ellie'),
      mobile: MS.person('ellie').phone,
    },
    EXPIRED1: { ok: false, expired: '2026-09-30', by: 'tess' },
  };
  function cleanCode(v) {
    return String(v || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
  }
  function checkCode(L, code) {
    L.code = code;
    L.codeErr = null;
    L.expired = null;
    L.invite = null;
    if (!code) {
      L.codeErr = 'Enter the 8-character code from your invite.';
      return;
    }
    if (code.length !== 8) {
      L.codeErr =
        'Invite codes are 8 characters. You’ve typed ' + code.length + '.';
      return;
    }
    var c = CODES[code];
    if (!c) {
      L.codeErr =
        'We couldn’t find that code. Check it against the text from your manager. It’s 8 letters and numbers, like 7F3A9C21.';
      return;
    }
    if (c.expired) {
      L.expired = c;
      return;
    }
    L.invite = c;
  }

  function join(ctx) {
    var L = ctx.local;
    var fromLink = cleanCode(ctx.p1 || '');
    if (fromLink && L.linkCode !== fromLink) {
      L.linkCode = fromLink;
      checkCode(L, fromLink);
    } else if (!fromLink && L.linkCode) {
      L.linkCode = null;
      checkCode(L, '');
      L.codeErr = null;
    }
    var main;
    if (L.invite) {
      var inv = L.invite;
      var a = L.acct || { name: inv.name, mobile: inv.mobile };
      var e = L.errors || {};
      main =
        '<div class="pub-form">' +
        '<h1>Join your team</h1>' +
        '<div class="join-card" data-note="confirm"><div class="jc-top">' +
        ui.av(inv.by, 'lg') +
        '<p class="jc-say">You’re joining ' +
        esc(inv.biz) +
        ' as a ' +
        esc(inv.position) +
        '. ' +
        esc(MS.name(inv.by)) +
        ' invited you.</p></div>' +
        '<span class="small muted">Code ' +
        esc(L.code) +
        '. Not right? <button class="link-btn" type="button" data-act="code-again">Use a different code</button></span></div>' +
        '<form class="stack lg" data-submit="join-create" novalidate data-note="account"><h2>Create your account</h2>' +
        '<p class="small muted">' +
        esc(MS.first(inv.by)) +
        ' entered your name and mobile when she invited you. Change them if they’re wrong.</p>' +
        field('jn-name', 'Your name', {
          auto: 'name',
          value: a.name,
          err: e.name,
        }) +
        field('jn-mobile', 'Mobile', {
          type: 'tel',
          auto: 'tel',
          mode: 'tel',
          value: a.mobile,
          err: e.mobile,
          hint: 'So your manager can reach you on shift.',
        }) +
        field('jn-pw', 'Password', {
          type: 'password',
          auto: 'new-password',
          value: a.pw,
          err: e.pw,
          input: 'rules',
          rules: true,
        }) +
        '<div class="row"><button class="btn primary lg" type="submit">Create account and join</button></div>' +
        '</form></div>';
    } else {
      var exp = L.expired;
      main =
        '<form class="pub-form" data-submit="code" novalidate data-note="code"><h1>Join your team</h1>' +
        '<p class="muted">Enter the invite code your manager sent you.</p>' +
        (exp
          ? '<div role="alert" data-note="expired">' +
            ui.callout(
              'pen',
              'clock',
              'This code expired on ' + F.day(exp.expired),
              'Ask ' +
                esc(MS.first(exp.by)) +
                ' for a new one; codes last 24 hours.',
            ) +
            '</div>'
          : '') +
        '<div class="field"><label for="jn-code">Invite code</label>' +
        '<input class="input code-input" id="jn-code" value="' +
        esc(L.code || '') +
        '" autocomplete="off" autocapitalize="characters" spellcheck="false" data-input="code-type"' +
        (L.codeErr
          ? ' aria-invalid="true" aria-describedby="jn-code-err"'
          : ' aria-describedby="jn-code-hint"') +
        '>' +
        (L.codeErr
          ? '<span class="f-err" id="jn-code-err">' + esc(L.codeErr) + '</span>'
          : '<span class="f-hint" id="jn-code-hint"><span id="jn-count">' +
            (L.code || '').length +
            ' of 8</span> characters. Letters and numbers, like 7F3A9C21.</span>') +
        '</div>' +
        '<div class="row"><button class="btn primary lg" type="submit">Check code</button></div>' +
        '<p class="pub-proto">Prototype: 7F3A9C21 works. EXPIRED1 shows an expired code.</p>' +
        '</form>';
    }
    return (
      '<div class="page wide pub">' +
      topBar('join') +
      '<div class="pub-auth">' +
      main +
      '<aside class="pub-aside" data-note="where">' +
      '<div><h2>Where’s my code?</h2><p class="small muted">In the text or email from your manager. If they sent a link, opening it fills the code in for you.</p></div>' +
      '<div><h2>Codes last 24 hours</h2><p class="small muted">If yours has run out, ask your manager to send a new one. It only takes them a moment.</p></div>' +
      '<div><h2>Already have an account?</h2><a class="btn sm" style="margin-top:6px" href="#signin">Sign in</a></div>' +
      '</aside></div></div>'
    );
  }

  /* ------------------------------------------------------------ registration */
  function pubNotes(list) {
    return function () {
      return list;
    };
  }

  MS.page('home', {
    bare: true,
    title: 'Minishift',
    render: home,
    notes: pubNotes([
      {
        at: '[data-note="demo"]',
        title: 'The product’s real moment, not an illustration',
        body: 'The hero is a piece of the actual roster: a swap caught by the rest rule, in red pen. Owners recognise the problem straight away, and it shows the pencil, ink and red pen they’ll use every day.',
      },
      {
        at: '[data-note="hero"]',
        title: 'Claims you can check',
        body: 'No stats, logos or testimonials we can’t back up. The rules, the trial and the two prices are specific, and they’re what a café owner compares apps on.',
      },
      {
        at: '[data-note="what"]',
        title: 'A list, not a grid of icons',
        body: 'Four things, each with a sentence about what actually happens. Pro features are tagged, so nobody signs up for a trial expecting policies.',
      },
      {
        at: '[data-note="price"]',
        title: 'Prices on the front page',
        body: 'Owners decide in a minute whether an app fits the budget. Two prices and the no-card trial answer that before they sign up. There’s no Premium tier to anchor against.',
      },
      {
        at: '[data-note="faq"]',
        title: 'Answer the awkward questions',
        body: 'Pay and super aren’t handled, and only three award-style limits are checked. Saying so up front stops the wrong customers signing up and churning in week two.',
      },
    ]),
  });

  MS.page('signin', {
    bare: true,
    title: 'Sign in',
    render: signin,
    actions: {
      'pw-toggle': pwToggle,
      forgot: function (ctx) {
        ctx.local.email = val('si-email') || ctx.local.email;
        ctx.local.mode = 'forgot';
        ctx.local.sent = null;
        ctx.local.errors = null;
        ctx.local.wrong = false;
        MS.render();
        var f = document.getElementById('fp-email');
        if (f) f.focus();
      },
      'forgot-send': function (ctx) {
        var email = val('fp-email').trim();
        if (!emailOk(email)) {
          ctx.local.errors = {
            email: 'Enter an email address like you@yourcafe.com.au.',
          };
          MS.render();
          focusFirstError();
          return;
        }
        ctx.local.errors = null;
        ctx.local.sent = email;
        MS.render();
      },
      'back-signin': function (ctx) {
        ctx.local.mode = null;
        ctx.local.sent = null;
        ctx.local.errors = null;
        MS.render();
        var f = document.getElementById('si-pw');
        if (f) f.focus();
      },
      signin: function (ctx) {
        var L = ctx.local;
        var email = val('si-email').trim();
        var pw = val('si-pw');
        var e = {};
        L.email = email;
        L.wrong = false;
        if (!email)
          e.email = 'Enter the email or mobile number on your account.';
        if (!pw) e.pw = 'Enter your password.';
        L.errors = e;
        if (!e.email && !e.pw && pw.trim().toLowerCase() === 'wrong') {
          L.errors = null;
          L.wrong = true;
        }
        if (L.wrong || Object.keys(e).length) {
          MS.render();
          if (L.wrong) {
            var p = document.getElementById('si-pw');
            if (p) p.focus();
          } else focusFirstError();
          return;
        }
        L.errors = null;
        location.hash = MS.linkAs(MS.state.role, 'today');
      },
    },
    notes: function (ctx) {
      var L = ctx.local;
      if (L.mode === 'forgot') {
        return [
          {
            at: '[data-note="form"]',
            title: 'Same answer whether or not the account exists',
            body: 'The confirmation says a link is on its way “if there’s an account”, so the form can’t be used to check who works where.',
          },
          {
            at: '[data-note="doors"]',
            title: 'The other doors stay open',
            body: 'People who can’t remember a password are often new staff who never set one. The invite code is right there.',
          },
          {
            at: '.pub-top',
            title: 'No app chrome before sign in',
            body: 'Public pages drop the sidebar and tab bar. The wordmark goes home and there are only the links someone without an account needs.',
          },
        ];
      }
      return [
        {
          at: '#si-email',
          title: 'Email',
          body: 'Owners sign up with an email, but staff join with a mobile number from their invite. One field takes either, so nobody has to remember which they used.',
        },
        {
          at: L.wrong ? '[data-note="error"]' : '.pub-proto',
          title: 'An error that says what to do',
          body: 'A wrong password says the two don’t match, suggests Caps Lock, and offers the reset in the same sentence. It doesn’t say whether the email exists.',
        },
        {
          at: '.pw-toggle',
          title: 'Show the password instead of asking twice',
          body: 'On a phone, typos in a hidden field are the main reason sign-in fails. Show and hide is a real button with its state announced.',
        },
        {
          at: '[data-note="doors"]',
          title: 'Two other doors, side by side',
          body: 'Most people here without an account are new staff with a code, not owners. The invite code and the trial sit next to the form, not under a “Don’t have an account?” link.',
        },
      ];
    },
  });
  MS.page('signup', {
    bare: true,
    title: 'Start a free trial',
    render: signup,
    actions: {
      'pw-toggle': pwToggle,
      rules: function (ctx, el) {
        tickRules(el);
      },
      signup: function (ctx) {
        var v = {
          biz: val('su-biz').trim(),
          name: val('su-name').trim(),
          email: val('su-email').trim(),
          pw: val('su-pw'),
        };
        var e = {};
        if (!v.biz)
          e.biz = 'Enter your business name. You can change it later.';
        if (!v.name)
          e.name = 'Enter your name, so your team knows who invited them.';
        if (!emailOk(v.email))
          e.email = 'Enter an email address like you@yourcafe.com.au.';
        else if (/@brewandco\.com\.au$/i.test(v.email))
          e.email =
            'There’s already an account for ' +
            esc(v.email) +
            '. <a href="#signin">Sign in</a> instead, or ask the owner to invite you.';
        if (!rulesMet(v.pw))
          e.pw = 'Your password needs all three of the things below.';
        ctx.local.values = v;
        ctx.local.errors = e;
        if (Object.keys(e).length) {
          MS.render();
          focusFirstError();
          return;
        }
        ctx.local.errors = null;
        MS.local.setup = MS.local.setup || {};
        MS.local.setup.fromSignup = { biz: v.biz, name: v.name };
        location.hash = '#admin.setup';
      },
    },
    notes: pubNotes([
      {
        at: '#su-pw-rules',
        title: 'Password rules shown, and ticked as you type',
        body: 'The three rules are visible before anyone types, and each one ticks off live. Nobody finds out about a rule from an error after pressing the button.',
      },
      {
        at: '[data-note="trial"]',
        title: 'The reassurance sits next to the button',
        body: '“14 days free. No card needed.” is under the button, at the moment someone decides whether to commit.',
      },
      {
        at: '[data-note="form"] h1',
        title: 'Four fields, then a guided setup',
        body: 'Only what’s needed to create the account. Opening hours, positions and the team come next in setup, where a preview of the week shows why each answer matters.',
      },
      {
        at: '[data-note="included"]',
        title: 'Honest about what the trial leaves out',
        body: 'The trial mirrors Small. Saying that policies and training are Pro, before sign-up, avoids a trial that feels like a bait and switch.',
      },
    ]),
  });

  MS.page('join', {
    bare: true,
    title: 'Join your team',
    render: join,
    actions: {
      'pw-toggle': pwToggle,
      rules: function (ctx, el) {
        tickRules(el);
      },
      'code-type': function (ctx, el) {
        var clean = cleanCode(el.value);
        if (clean !== el.value) {
          var pos = el.selectionStart;
          el.value = clean;
          try {
            el.setSelectionRange(
              Math.min(pos, clean.length),
              Math.min(pos, clean.length),
            );
          } catch (e) {
            /* some input types refuse a selection; the value is still right */
          }
        }
        var n = document.getElementById('jn-count');
        if (n) n.textContent = clean.length + ' of 8';
      },
      code: function (ctx) {
        var L = ctx.local;
        checkCode(L, cleanCode(val('jn-code')));
        if (L.invite && L.code !== cleanCode(ctx.p1 || '')) {
          /* keep the address in step with the code, like the link in the text would */
          L.linkCode = L.code;
          location.hash = '#join.' + L.code;
          return;
        }
        MS.render();
        var f = document.getElementById('jn-code');
        if (f && !L.invite) f.focus();
      },
      'code-again': function (ctx) {
        var L = ctx.local;
        L.invite = null;
        L.acct = null;
        L.errors = null;
        L.code = '';
        L.linkCode = null;
        if (ctx.p1) location.hash = '#join';
        else MS.render();
        setTimeout(function () {
          var f = document.getElementById('jn-code');
          if (f) f.focus();
        }, 0);
      },
      'join-create': function (ctx) {
        var L = ctx.local;
        var a = {
          name: val('jn-name').trim(),
          mobile: val('jn-mobile').trim(),
          pw: val('jn-pw'),
        };
        var e = {};
        if (!a.name) e.name = 'Enter your name as you’d like it on the roster.';
        if (!mobileOk(a.mobile))
          e.mobile = 'Enter an Australian mobile number, like 0412 345 678.';
        if (!rulesMet(a.pw))
          e.pw = 'Your password needs all three of the things below.';
        L.acct = a;
        L.errors = e;
        if (Object.keys(e).length) {
          MS.render();
          focusFirstError();
          return;
        }
        L.errors = null;
        location.hash = '#employee.welcome';
        MS.toast('Account created. You’re in ' + L.invite.biz + '.');
      },
    },
    notes: function (ctx) {
      var L = ctx.local;
      if (L.invite) {
        return [
          {
            at: '[data-note="confirm"]',
            title: 'Confirm who you’re joining first',
            body: 'The business, the position and the person who invited you come before any account fields, so nobody joins the wrong café, or hands a password to a code that isn’t what they think.',
          },
          {
            at: '#jn-name',
            title: 'Filled in from the invite',
            body: 'The owner typed the name and mobile in setup. The new starter only checks them and picks a password.',
          },
          {
            at: '#jn-mobile',
            title: 'Mobile, not email',
            body: 'Hospitality staff live on their phones and many don’t check email. The mobile is the sign-in and where roster changes go.',
          },
          {
            at: '#jn-pw-rules',
            title: 'Same password rules everywhere',
            body: 'The rules are the same as for owners and tick as you type.',
          },
        ];
      }
      return [
        {
          at: '#jn-code',
          title: 'A code field that helps',
          body: 'Large, uppercases as you type, ignores spaces and dashes, and counts to 8. Codes are read off a phone screen, so the field forgives the usual slips.',
        },
        {
          at: L.expired ? '[data-note="expired"]' : '[data-note="where"]',
          title: L.expired
            ? 'An expired code says what to do'
            : 'Where to find the code',
          body: L.expired
            ? 'It says when it expired, who to ask and how long codes last, so the new starter can fix it with one text instead of guessing.'
            : 'New starters often don’t know what they’re looking for. The side panel says where the code is and that a link fills it in.',
        },
        {
          at: '.pub-top',
          title: 'One door per kind of person',
          body: 'Owners start a trial, staff join with a code, and everyone signs in from the same place. The top bar links to the other two doors.',
        },
      ];
    },
  });
})();
