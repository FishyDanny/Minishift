/* Billing. The owner sees where the business stands in one sentence, then the
   two plans, the card, billing details and every invoice. Payments and card
   changes happen on Stripe's hosted pages (Checkout and the customer portal),
   so card numbers never reach Minishift. Everyone else sees who looks after
   billing and, when the account has a problem, what that means for them. */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var ui = MS.ui;
  var esc = MS.esc;
  var B = D.billing;

  MS.css(
    'billing',
    [
      /* .sr labels are absolutely positioned; anchor them inside the scrolling table so they can't widen the page */
      '.app[data-page="billing"] .table-wrap{position:relative}',
      '.bl-lead{display:flex;flex-direction:column;gap:14px;padding:20px 22px;border:1px solid var(--rule-2);border-radius:var(--r-3);background:var(--sheet);margin-bottom:34px}',
      '.bl-say{font-size:var(--t-xl);font-weight:700;font-stretch:84%;line-height:1.25;max-width:46ch}',
      '.bl-more{color:var(--ink-2);max-width:64ch}',
      '.bl-seats{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:6px 16px;align-items:center}',
      '.bl-seats .meter{height:8px}',
      '.bl-seats.bl-plain{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline}',
      '.bl-seats .bs-n{font-weight:700;font-variant-numeric:tabular-nums}',
      '.bl-seats .bs-why{grid-column:1 / -1;font-size:var(--t-sm);color:var(--ink-2);max-width:64ch}',
      '.bl-acts{display:flex;gap:8px 14px;align-items:center;flex-wrap:wrap}',
      '.bl-plans{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}',
      '.bl-plan{display:flex;flex-direction:column;gap:12px;padding:20px 22px}',
      '.bl-plan + .bl-plan{border-left:1px solid var(--rule)}',
      '.bl-plan h3{font-size:var(--t-lg)}',
      '.bl-price{display:flex;align-items:baseline;gap:6px}',
      '.bl-price b{font-size:var(--t-3xl);font-weight:800;font-stretch:70%;line-height:1;font-variant-numeric:tabular-nums}',
      '.bl-feat{display:flex;flex-direction:column;gap:6px}',
      '.bl-feat li{display:grid;grid-template-columns:18px minmax(0,1fr);gap:8px;align-items:start}',
      '.bl-feat li svg{margin-top:2px;color:var(--ink-2)}',
      '.bl-feat li.plus{font-weight:600}',
      '.bl-act{margin-top:auto;padding-top:6px;display:flex;flex-direction:column;gap:6px;align-items:flex-start}',
      '.bl-act .small{max-width:46ch}',
      '.bl-terms{display:flex;gap:10px 16px;align-items:center;flex-wrap:wrap;margin-top:12px}',
      '.bl-card{display:flex;gap:12px;align-items:center}',
      '.bl-card .bc-ico{width:44px;height:32px;border-radius:var(--r-1);border:1px solid var(--rule-2);display:grid;place-items:center;color:var(--ink-2);flex:none}',
      '.bl-dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 18px;margin:0}',
      '.bl-dl dt{color:var(--ink-2)}',
      '.bl-dl dd{margin:0;overflow-wrap:anywhere}',
      '.f-err{font-size:var(--t-sm);color:var(--pen);font-weight:600}',
      '.input[aria-invalid="true"]{border-color:var(--pen)}',
      '.bl-reasons{display:flex;flex-direction:column;gap:8px;border:0;margin:0;padding:0}',
      '.bl-reasons legend{font-weight:600;font-size:var(--t-sm);margin-bottom:6px;padding:0}',
      '.bl-staff-lists{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px}',
      '.bl-staff-lists h3{margin-bottom:6px}',
      '.bl-staff-lists li{display:grid;grid-template-columns:18px minmax(0,1fr);gap:8px;padding:5px 0}',
      '.bl-staff-lists li svg{margin-top:2px}',
      '@container app (max-width:760px){.bl-say{font-size:var(--t-lg)}.bl-seats{grid-template-columns:minmax(0,1fr)}.bl-plans{grid-template-columns:minmax(0,1fr)}.bl-plan + .bl-plan{border-left:0;border-top:1px solid var(--rule)}.bl-staff-lists{grid-template-columns:minmax(0,1fr)}.bl-lead{padding:16px}}',
    ].join('\n'),
  );

  /* the month already paid for runs 14 Sep to 13 Oct; a restart today renews on 1 Nov */
  var PAID_TO = 'Tue 13 Oct';
  var RESTART_NEXT = 'Sun 1 Nov 2026';
  var NEW_CARD = { brand: 'Mastercard', last4: '5100', exp: '03/30' };
  var STRIPE = 'Opens Stripe’s secure page';

  var PLANS = {
    small: {
      name: 'Small',
      price: 29,
      cap: 25,
      who: 'Up to 25 people',
      features: [
        'Rostering, checked against 12 hours a day, 152 a month and 10 hours rest',
        'Fill open shifts, with a reason for every suggestion',
        'Swaps, pickups and bids on open shifts',
        'Availability, with repeating weekly patterns',
        'Roster templates and day, week and month views',
        'Invite codes for new staff',
      ],
    },
    pro: {
      name: 'Pro',
      price: 69,
      cap: 100,
      who: 'Up to 100 people',
      features: [
        'Policies with read receipts and typed signatures',
        'Training videos, with required videos per position',
        'Onboarding and offboarding checklists',
        'Staff records, screenings and certificates',
        'Reporting',
      ],
    },
  };

  var REASONS = [
    ['price', 'It costs too much for us'],
    ['missing', 'It’s missing something we need'],
    ['season', 'We’re closing for the season'],
    ['closing', 'We’re closing or selling the business'],
    ['other-app', 'We’re moving to another app'],
    ['other', 'Something else'],
  ];

  B.details = B.details || {
    name: D.company.name,
    abn: D.company.abn,
    email: B.billingEmail,
  };

  /* ------------------------------------------------------------ state */
  function plan() {
    return MS.state.plan;
  }
  function planName(key) {
    return key === 'small' ? 'Small' : 'Pro';
  }
  /* the plan being paid for (pastdue is still Pro) */
  function paidKey() {
    var p = plan();
    if (p === 'small') return 'small';
    if (p === 'pro' || p === 'pastdue') return 'pro';
    return null;
  }
  /* a cancellation booked for the end of the paid month */
  function ending(ctx) {
    return ctx.local.ending && ctx.local.ending === plan()
      ? ctx.local.ending
      : null;
  }
  function nextDate(ctx) {
    var o = ctx.local.next;
    return o && o.plan === plan() ? o.date : B.nextDate;
  }
  function cardText() {
    return B.card.brand + ' ending ' + B.card.last4;
  }
  function team() {
    return D.people.length;
  }

  /* ------------------------------------------------------------ the one sentence */
  function seats() {
    var n = team();
    var p = plan();
    if (p === 'trial') {
      return (
        '<div class="bl-seats bl-plain" data-note="seats"><span class="bs-n">' +
        n +
        ' people</span><span class="small muted">The trial has no limit. Small fits up to 25 people, Pro up to 100.</span></div>'
      );
    }
    if (p === 'cancelled') {
      return (
        '<div class="bl-seats bl-plain" data-note="seats"><span class="bs-n">' +
        n +
        ' people</span><span class="small muted">Their logins still work. They can see shifts that were already published.</span></div>'
      );
    }
    var key = paidKey();
    var cap = PLANS[key].cap;
    var left = cap - n;
    /* Small turns amber with 8 places left: a café hiring casuals for summer can use that in a week */
    var near = key === 'small' ? left <= 8 : left <= 10;
    var cls = left < 0 ? 'over' : near ? 'near' : '';
    var pct = Math.min(100, (n / cap) * 100);
    var why = '';
    if (key === 'small') {
      why =
        '<span class="bs-why">' +
        left +
        ' places left. At 25 people, new invites stop until you move to Pro. Hiring casuals for summer? Pro takes up to 100 people and adds policies, training and staff records.</span>';
    }
    return (
      '<div class="bl-seats" data-note="seats">' +
      '<div class="meter ' +
      cls +
      '" role="img" aria-label="' +
      n +
      ' of ' +
      cap +
      ' people"><span style="width:' +
      pct.toFixed(1) +
      '%"></span></div>' +
      '<span><span class="bs-n">' +
      n +
      ' of ' +
      cap +
      ' people</span>' +
      (key === 'pro'
        ? ' <span class="small muted">' + left + ' places left</span>'
        : '') +
      '</span>' +
      why +
      '</div>'
    );
  }

  function lead(ctx) {
    var p = plan();
    var end = ending(ctx);
    var say = '';
    var more = '';
    var acts = '';
    var stripeNote = '<span class="small faint">' + STRIPE + '</span>';
    if (end) {
      say =
        'You’re on ' +
        planName(end) +
        ' until ' +
        PAID_TO +
        '. You cancelled today, so you won’t be charged again.';
      more =
        'After ' +
        PAID_TO +
        ' everything goes read-only. Staff can still see published shifts, and nothing is deleted.';
      acts =
        '<button class="btn primary" type="button" data-act="resume">Keep ' +
        planName(end) +
        '</button><span class="small faint">Undoes the cancellation. Payments carry on from ' +
        esc(B.nextDate) +
        '.</span>';
    } else if (p === 'pro' || p === 'small') {
      say =
        'You’re on ' +
        planName(p) +
        '. $' +
        PLANS[p].price +
        ' a month. Next payment ' +
        esc(nextDate(ctx)) +
        ' on ' +
        esc(cardText()) +
        '.';
      if (p === 'small')
        acts =
          '<button class="btn primary" type="button" data-act="plan" data-plan="pro">Upgrade to Pro</button>';
      acts +=
        '<button class="btn" type="button" data-act="card">Update card</button>' +
        stripeNote;
    } else if (p === 'trial') {
      say =
        'You’re on the free trial, with ' +
        B.trialDaysLeft +
        ' days left. It ends ' +
        esc(B.trialEnds) +
        ', and there’s no card on file.';
      more =
        'Choose a plan before then to keep publishing rosters. You only add a card when you choose. If you don’t, Minishift goes read-only on ' +
        esc(B.trialEnds.replace(' 2026', '')) +
        ' and nothing is deleted.';
      acts =
        '<button class="btn primary" type="button" data-act="to-plans">Choose a plan</button><span class="small faint">No card needed until you choose</span>';
    } else if (p === 'pastdue') {
      say =
        'Your last payment didn’t go through. $69.00 on ' +
        esc(B.failedOn) +
        ' was declined, and Stripe will try again on ' +
        esc(B.retryOn) +
        '.';
      more =
        'Nothing changes for your team while Stripe retries. If the ' +
        esc(B.retryOn) +
        ' attempt fails too, Minishift is paused until the card is updated. Updating the card now retries the payment straight away.';
      acts =
        '<button class="btn primary" type="button" data-act="card">Update card</button>' +
        stripeNote;
    } else {
      say =
        'Your subscription ended on ' +
        esc(B.cancelledOn) +
        '. Everything is read-only, and all your data is still here.';
      more =
        'Staff can still sign in and see shifts that were already published. Rosters, swaps, pickups and policies can’t be changed until you restart. When you do, everything carries on where it stopped.';
      acts =
        '<button class="btn primary" type="button" data-act="to-plans">Restart subscription</button><span class="small faint">Choose Small or Pro below</span>';
    }
    return (
      '<section class="bl-lead" data-tour="plan" data-note="plan" aria-label="Where you stand">' +
      '<p class="bl-say">' +
      say +
      '</p>' +
      (more ? '<p class="bl-more">' + more + '</p>' : '') +
      seats() +
      '<div class="bl-acts">' +
      acts +
      '</div>' +
      '</section>'
    );
  }

  /* ------------------------------------------------------------ plans */
  function planAction(ctx, key) {
    var p = plan();
    var end = ending(ctx);
    var cur = paidKey();
    if (end) {
      return key === end
        ? '<p class="small muted">Your plan until ' + PAID_TO + '.</p>'
        : '<p class="small muted">Keep ' +
            planName(end) +
            ' first if you’d rather switch than cancel.</p>';
    }
    if (p === 'trial') {
      return (
        '<button class="btn' +
        (key === 'small' ? '' : ' primary') +
        '" type="button" data-act="plan" data-plan="' +
        key +
        '">Choose ' +
        planName(key) +
        '</button><span class="small faint">' +
        STRIPE +
        ' to add a card. The first payment is on ' +
        esc(B.trialEnds.replace(' 2026', '')) +
        ', when the trial ends.</span>'
      );
    }
    if (p === 'cancelled') {
      return (
        '<button class="btn' +
        (key === 'pro' ? ' primary' : '') +
        '" type="button" data-act="plan" data-plan="' +
        key +
        '">Restart on ' +
        planName(key) +
        '</button><span class="small faint">' +
        STRIPE +
        '. Everything is editable again once the payment goes through.' +
        (key === 'pro' ? ' You were on Pro.' : '') +
        '</span>'
      );
    }
    if (key === cur) {
      return (
        '<p class="small muted">Next payment ' + esc(nextDate(ctx)) + '.</p>'
      );
    }
    if (key === 'small') {
      return '<button class="btn" type="button" data-act="plan" data-plan="small">Switch to Small</button><span class="small faint">Prorated by Stripe. Policies, training, onboarding and staff records become read-only. Nothing is deleted.</span>';
    }
    return '<button class="btn primary" type="button" data-act="plan" data-plan="pro">Upgrade to Pro</button><span class="small faint">Starts straight away. Stripe charges the difference for the rest of this month.</span>';
  }

  function planColumn(ctx, key) {
    var pl = PLANS[key];
    var p = plan();
    var cur = ending(ctx) || paidKey();
    var mark = '';
    if (key === cur) mark = ui.chip('Your plan', 'you');
    else if (p === 'trial' && key === 'small')
      mark = ui.chip('Your trial matches this', 'line');
    var feats =
      key === 'pro'
        ? '<li class="plus">' +
          MS.icon('plus', 'sm') +
          '<span>Everything in Small, for up to 100 people</span></li>'
        : '';
    feats += pl.features
      .map(function (f) {
        return (
          '<li>' + MS.icon('check', 'sm') + '<span>' + esc(f) + '</span></li>'
        );
      })
      .join('');
    return (
      '<div class="bl-plan" aria-label="' +
      pl.name +
      ' plan">' +
      '<div class="row between"><h3>' +
      pl.name +
      '</h3>' +
      mark +
      '</div>' +
      '<div class="bl-price"><b>$' +
      pl.price +
      '</b><span class="muted">a month</span></div>' +
      '<div class="small muted">' +
      pl.who +
      ', one price for the business</div>' +
      '<ul class="bl-feat">' +
      feats +
      '</ul>' +
      '<div class="bl-act">' +
      planAction(ctx, key) +
      '</div>' +
      '</div>'
    );
  }

  function plansSection(ctx) {
    var p = plan();
    var end = ending(ctx);
    var cancel;
    if (p === 'trial')
      cancel =
        '<span class="small muted" data-note="cancel">There’s nothing to cancel on a trial. It ends by itself on ' +
        esc(B.trialEnds.replace(' 2026', '')) +
        ' unless you choose a plan.</span>';
    else if (p === 'cancelled')
      cancel =
        '<span class="small muted" data-note="cancel">Your data is kept while you decide. Restarting picks up where you left off.</span>';
    else if (end)
      cancel =
        '<span class="small muted" data-note="cancel">Cancelled. ' +
        planName(end) +
        ' works until ' +
        PAID_TO +
        '.</span>';
    else
      cancel =
        '<button class="btn" type="button" data-act="cancel" data-note="cancel">Cancel subscription</button>';
    return (
      '<section class="section" id="bl-plans" aria-labelledby="bl-plans-h">' +
      '<div class="section-head"><h2 id="bl-plans-h" tabindex="-1">Plans</h2><span class="sh-sub">AUD, billed monthly, per business not per person</span></div>' +
      '<div class="sheet bl-plans" data-note="plans">' +
      planColumn(ctx, 'small') +
      planColumn(ctx, 'pro') +
      '</div>' +
      '<div class="bl-terms">' +
      (p === 'cancelled'
        ? ''
        : '<span>No lock-in. Change or cancel any time.</span>') +
      cancel +
      '</div>' +
      (p === 'trial'
        ? ''
        : '<p class="small faint">Every new business starts with 14 days free, no card needed. The trial includes everything in Small.</p>') +
      '</section>'
    );
  }

  /* ------------------------------------------------------------ card and details */
  function cardBox() {
    var p = plan();
    var body;
    if (p === 'trial') {
      body =
        '<div class="bl-card"><span class="bc-ico">' +
        MS.icon('card') +
        '</span><div><div class="strong">No card yet</div><div class="small muted">You add one on Stripe’s page when you choose a plan.</div></div></div>';
    } else {
      var status = '';
      if (p === 'pastdue')
        status =
          '<div style="margin-top:4px">' +
          ui.chip('Declined ' + B.failedOn, 'pen', 'alert') +
          '</div>';
      else if (p === 'cancelled')
        status =
          '<div class="small muted">Not charged since your subscription ended.</div>';
      body =
        '<div class="bl-card"><span class="bc-ico">' +
        MS.icon('card') +
        '</span><div><div class="strong">' +
        esc(cardText()) +
        '</div><div class="small muted">Expires ' +
        esc(B.card.exp) +
        '</div>' +
        status +
        '</div></div>' +
        '<div class="bl-acts"><button class="btn sm" type="button" data-act="card">Update card</button><span class="small faint">' +
        STRIPE +
        '</span></div>';
    }
    return (
      '<div class="sheet pad stack lg" data-note="stripe"><h3>Payment method</h3>' +
      body +
      '<p class="small faint">Minishift never sees or stores card numbers. Stripe keeps them.</p></div>'
    );
  }

  function detailField(id, label, value, err, opts) {
    opts = opts || {};
    return (
      '<div class="field"><label for="' +
      id +
      '">' +
      label +
      '</label>' +
      '<input class="input" id="' +
      id +
      '" type="' +
      (opts.type || 'text') +
      '" value="' +
      esc(value) +
      '"' +
      (opts.auto ? ' autocomplete="' + opts.auto + '"' : '') +
      (opts.mode ? ' inputmode="' + opts.mode + '"' : '') +
      (err
        ? ' aria-invalid="true" aria-describedby="' + id + '-err"'
        : opts.hint
          ? ' aria-describedby="' + id + '-hint"'
          : '') +
      '>' +
      (err
        ? '<span class="f-err" id="' + id + '-err">' + err + '</span>'
        : opts.hint
          ? '<span class="f-hint" id="' + id + '-hint">' + opts.hint + '</span>'
          : '') +
      '</div>'
    );
  }

  function detailsBox(ctx) {
    var d = B.details;
    var L = ctx.local;
    if (L.editing) {
      var v = L.draft || d;
      var e = L.errors || {};
      return (
        '<form class="sheet pad stack lg" data-submit="save-details" novalidate data-note="details" aria-labelledby="bd-h">' +
        '<h3 id="bd-h">Billing details</h3>' +
        detailField('bd-name', 'Business name', v.name, e.name, {
          auto: 'organization',
          hint: 'As it should appear on invoices.',
        }) +
        detailField('bd-abn', 'ABN', v.abn, e.abn, {
          mode: 'numeric',
          hint: '11 digits, shown on every invoice.',
        }) +
        detailField('bd-email', 'Billing email', v.email, e.email, {
          type: 'email',
          auto: 'email',
          hint: 'Invoices and receipts go here.',
        }) +
        '<div class="row"><button class="btn primary" type="submit">Save details</button><button class="btn quiet" type="button" data-act="edit-cancel">Cancel</button></div>' +
        '</form>'
      );
    }
    return (
      '<div class="sheet pad stack lg" data-note="details"><div class="row between"><h3>Billing details</h3><button class="btn sm" type="button" data-act="edit">' +
      MS.icon('edit', 'sm') +
      'Edit</button></div>' +
      '<dl class="bl-dl"><dt>Business</dt><dd>' +
      esc(d.name) +
      '</dd><dt>ABN</dt><dd class="num">' +
      esc(d.abn) +
      '</dd><dt>Billing email</dt><dd>' +
      esc(d.email) +
      '</dd></dl>' +
      '<p class="small faint">Saved to Stripe too, so the next invoice shows the change.</p></div>'
    );
  }

  /* ------------------------------------------------------------ invoices */
  function invoiceList() {
    var p = plan();
    if (p === 'trial') return [];
    return B.invoices
      .filter(function (i) {
        /* the subscription ended on 14 Sep, so no September invoice was raised */
        return !(p === 'cancelled' && i.no === 'MS-2026-0914');
      })
      .map(function (i) {
        var o = {
          no: i.no,
          date: i.date,
          plan: i.plan,
          amount: i.amount,
          status: i.status,
        };
        if (p === 'small') {
          o.plan = 'Small';
          o.amount = '29.00';
        }
        if (p === 'pastdue' && i.no === 'MS-2026-0914') o.status = 'Declined';
        return o;
      });
  }

  function invoicesSection() {
    var list = invoiceList();
    var body;
    if (!list.length) {
      body =
        '<div class="sheet">' +
        ui.empty(
          'No invoices yet',
          'Your first invoice arrives when you choose a plan. Each one is emailed to ' +
            esc(B.details.email) +
            ' and listed here.',
        ) +
        '</div>';
    } else {
      body =
        '<div class="sheet table-wrap" data-note="invoices"><table class="table"><thead><tr><th>Invoice</th><th>Date</th><th>Plan</th><th class="r">Amount</th><th>Status</th><th class="r"><span class="sr">Actions</span></th></tr></thead><tbody>' +
        list
          .map(function (i) {
            var st =
              i.status === 'Paid'
                ? ui.chip('Paid', 'go', 'check')
                : ui.chip('Declined', 'pen', 'alert') +
                  '<div class="xsmall faint" style="margin-top:2px">Retrying ' +
                  esc(B.retryOn) +
                  '</div>';
            return (
              '<tr><td class="num strong nowrap">' +
              esc(i.no) +
              '</td><td class="nowrap">' +
              esc(i.date) +
              '</td><td>' +
              esc(i.plan) +
              '</td><td class="r num">$' +
              esc(i.amount) +
              '</td><td>' +
              st +
              '</td><td class="r"><button class="btn sm quiet" type="button" data-act="invoice" data-no="' +
              esc(i.no) +
              '">View invoice</button></td></tr>'
            );
          })
          .join('') +
        '</tbody></table></div>';
    }
    return (
      '<section class="section"><div class="section-head"><h2>Invoices</h2><span class="sh-sub">Also emailed to ' +
      esc(B.details.email) +
      '</span></div>' +
      body +
      '<p class="small muted" data-note="gst">Minishift isn’t registered for GST yet, so invoices don’t include GST and there’s none to claim back.</p>' +
      '</section>'
    );
  }

  /* ------------------------------------------------------------ owner page */
  function ownerView(ctx) {
    return (
      '<div class="page">' +
      ui.ph({ title: 'Billing' }) +
      lead(ctx) +
      plansSection(ctx) +
      '<div class="section"><div class="cols even">' +
      cardBox() +
      detailsBox(ctx) +
      '</div></div>' +
      invoicesSection() +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ everyone else */
  function pausedLists(role) {
    var still = [
      'See shifts that were already published',
      'Read policies you’ve already signed',
      'Your details, availability and history are all kept',
    ];
    var paused;
    if (role === 'manager')
      paused = [
        'Building and publishing rosters',
        'Approving swaps and pickups',
        'Publishing policies and training',
        'Inviting new people',
      ];
    else if (role === 'tl')
      paused = [
        'Editing the roster',
        'Approving floor-team swaps',
        'Swapping or picking up your own shifts',
        'Changing your availability',
      ];
    else
      paused = [
        'Swapping shifts',
        'Picking up open shifts',
        'Changing your availability',
        'Signing policies',
      ];
    function list(items, icon) {
      return (
        '<ul>' +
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
      '<div class="bl-staff-lists" data-note="paused"><div><h3>You can still</h3>' +
      list(still, 'check') +
      '</div><div><h3>Paused until ' +
      esc(MS.first('tess')) +
      ' restarts it</h3>' +
      list(paused, 'pause') +
      '</div></div>'
    );
  }

  function staffView(ctx) {
    var p = plan();
    var role = ctx.role;
    var tess = MS.person('tess');
    var body = '';
    if (p === 'cancelled') {
      /* the core banner already says Minishift is paused; this page says what that means for this person */
      body =
        '<h2>What this means for you</h2><p class="muted" style="max-width:60ch">You can still see shifts that were published, but swaps, pickups and roster changes are paused until ' +
        esc(tess.first) +
        ' restarts it. Nothing has been deleted.</p>' +
        pausedLists(role);
    } else if (p === 'pastdue' && role === 'manager') {
      body = ui.callout(
        'wait',
        'clock',
        'A payment didn’t go through',
        esc(tess.first) +
          ' has been told, and Stripe will try again on ' +
          esc(B.retryOn) +
          '. Nothing changes for you or the team in the meantime. If staff ask, everything is working as normal.',
      );
    } else if (p === 'trial' && role === 'manager') {
      body = ui.callout(
        '',
        'info',
        esc(D.company.name) +
          ' is on a free trial until ' +
          esc(B.trialEnds.replace(' 2026', '')),
        esc(tess.first) +
          ' will choose a plan before then. Rostering works as normal, and policies and training are part of Pro.',
      );
    } else if (p === 'small' && role !== 'employee') {
      body = ui.callout(
        '',
        'info',
        esc(D.company.name) + ' is on Small',
        'Small covers rostering, swaps and pickups. Policies, training and staff records are part of Pro, so they’re switched off. Ask ' +
          esc(tess.first) +
          ' if the team needs them.',
      );
    } else {
      body =
        '<p class="muted" style="max-width:60ch">Everything is working as normal. There’s nothing for you to do here.</p>';
    }
    return (
      '<div class="page narrow">' +
      ui.ph({
        title: 'Billing',
        sub:
          'Billing for ' +
          esc(D.company.name) +
          ' is handled by ' +
          esc(MS.name('tess')) +
          ', the owner.',
      }) +
      '<div class="stack xl">' +
      '<div class="sheet pad row between" data-note="owner">' +
      ui.who('tess', 'Owner. Looks after the plan, the card and invoices.') +
      '<span class="row" style="gap:8px"><span class="small" style="user-select:all">' +
      esc(tess.email) +
      '</span><button class="btn sm" type="button" data-act="copy-email" data-email="' +
      esc(tess.email) +
      '">' +
      MS.icon('copy', 'sm') +
      'Copy email</button></span></div>' +
      '<div class="stack lg" data-note="state">' +
      body +
      '</div>' +
      '<div class="row"><a class="btn" href="' +
      MS.link('roster') +
      '">See your shifts</a><a class="btn quiet" href="' +
      MS.link('today') +
      '">Back to Today</a></div>' +
      '</div></div>'
    );
  }

  /* ------------------------------------------------------------ modals */
  function planModal(ctx, key) {
    var p = plan();
    var pl = PLANS[key];
    var title;
    var items = [];
    var warn = '';
    var n = team();
    if (p === 'trial') {
      title = 'Choose ' + pl.name;
      items.push([
        '$' +
          pl.price +
          ' a month, first payment ' +
          B.trialEnds.replace(' 2026', ''),
        'Your remaining trial days aren’t lost. Stripe takes the first payment when the trial ends.',
      ]);
      items.push([
        'You add a card on Stripe’s page',
        'Minishift never sees the card number. You come back here when it’s done.',
      ]);
      if (key === 'small')
        items.push([
          'Rostering carries on as it is',
          'Policies, training and staff records are part of Pro. You can upgrade later.',
        ]);
      else
        items.push([
          'Policies, training and staff records switch on',
          'Straight away, for up to 100 people.',
        ]);
    } else if (p === 'cancelled') {
      title = 'Restart on ' + pl.name;
      items.push([
        '$' + pl.price + ' a month from today',
        'Next payment ' + RESTART_NEXT + '.',
      ]);
      items.push([
        'Everything is editable again',
        'Your rosters, people and history are exactly as you left them.',
      ]);
      if (key === 'small')
        items.push([
          'Policies, training and staff records stay read-only',
          'They’re part of Pro. Nothing in them is deleted.',
        ]);
    } else if (key === 'small') {
      title = 'Switch to Small';
      items.push([
        '$29 a month from today',
        'Stripe works out what’s left of this month on Pro and takes it off your next invoice.',
      ]);
      items.push([
        'Policies, training, onboarding and staff records become read-only',
        'Staff stop getting reminders. Nothing is deleted, and it all comes back if you move to Pro again.',
      ]);
      items.push([
        n + ' people fits under the 25-person limit',
        'You’d have ' + (25 - n) + ' places left for new invites.',
      ]);
    } else {
      title = 'Upgrade to Pro';
      items.push([
        '$69 a month from today',
        'Stripe charges the difference for the rest of this month on your next invoice.',
      ]);
      items.push([
        'Policies, training, onboarding and staff records switch on',
        'Straight away. Up to 100 people.',
      ]);
    }
    if (n > pl.cap)
      warn = ui.callout(
        'pen',
        'alert',
        'Too many people for ' + pl.name,
        'You have ' +
          n +
          ' people and ' +
          pl.name +
          ' allows ' +
          pl.cap +
          '. Remove people who have left first.',
      );
    MS.modal({
      title: title,
      sub: '$' + pl.price + ' a month, ' + pl.who.toLowerCase(),
      body:
        '<ul class="list">' +
        items
          .map(function (it) {
            return (
              '<li><span class="li-main"><span class="li-title" style="display:block">' +
              esc(it[0]) +
              '</span><span class="li-sub">' +
              esc(it[1]) +
              '</span></span></li>'
            );
          })
          .join('') +
        '</ul>' +
        warn,
      foot:
        '<span class="mf-left">' +
        STRIPE +
        '</span><button class="btn" type="button" data-act="close">Not now</button><button class="btn primary" type="button" data-act="plan-go" data-plan="' +
        key +
        '"' +
        (warn ? ' disabled' : '') +
        '>Continue to Stripe</button>',
    });
  }

  function setPlan(key) {
    MS.state.plan = key;
    MS.save();
    if (MS.syncProto) MS.syncProto();
  }

  MS.page('billing', {
    roles: ['admin', 'manager', 'tl', 'employee'],
    title: 'Billing',
    render: function (ctx) {
      if (ctx.role === 'admin') return ownerView(ctx);
      return staffView(ctx);
    },
    mount: function (ctx) {
      if (ctx.role === 'admin' && MS.tour) MS.tour.mark('billing-seen');
    },
    actions: {
      'copy-email': function (ctx, el) {
        var email = el.getAttribute('data-email');
        function fallback() {
          MS.toast('Copy this address: ' + email);
        }
        try {
          navigator.clipboard.writeText(email).then(function () {
            MS.toast('Email address copied');
          }, fallback);
        } catch (e) {
          fallback();
        }
      },
      'to-plans': function () {
        var h = document.getElementById('bl-plans-h');
        if (!h) return;
        h.scrollIntoView({ block: 'start', behavior: 'smooth' });
        h.focus({ preventScroll: true });
      },
      plan: function (ctx, el) {
        planModal(ctx, el.getAttribute('data-plan'));
      },
      'plan-go': function (ctx, el) {
        var key = el.getAttribute('data-plan');
        var was = plan();
        setPlan(key);
        ctx.local.ending = null;
        if (was === 'trial') ctx.local.next = { plan: key, date: B.trialEnds };
        else if (was === 'cancelled')
          ctx.local.next = { plan: key, date: RESTART_NEXT };
        else ctx.local.next = null;
        MS.closeLayer();
        MS.render();
        var msg;
        if (was === 'trial')
          msg =
            'Back from Stripe. You’re on ' +
            planName(key) +
            '. The first payment is on ' +
            B.trialEnds.replace(' 2026', '') +
            '.';
        else if (was === 'cancelled')
          msg =
            'Restarted on ' +
            planName(key) +
            '. Everything is editable again and the team has been told.';
        else if (key === 'small')
          msg =
            'Switched to Small. Stripe takes the unused part of Pro off your next invoice.';
        else
          msg =
            'Upgraded to Pro. Policies, training and staff records are switched on.';
        MS.toast(msg);
      },
      card: function () {
        var p = plan();
        MS.modal({
          title: 'Update your card',
          sub: STRIPE,
          body:
            '<p>Stripe asks for the new card details on its own page. Minishift never sees the card number. You come back here when it’s done.</p>' +
            (p === 'pastdue'
              ? ui.callout(
                  'wait',
                  'refresh',
                  'The $69.00 is retried as soon as the card is saved',
                  'You don’t have to wait for ' +
                    esc(B.retryOn) +
                    '. If the new card is declined too, Stripe tells you on the spot.',
                )
              : ''),
          foot: '<button class="btn" type="button" data-act="close">Not now</button><button class="btn primary" type="button" data-act="card-go">Continue to Stripe</button>',
        });
      },
      'card-go': function () {
        var was = plan();
        B.card = {
          brand: NEW_CARD.brand,
          last4: NEW_CARD.last4,
          exp: NEW_CARD.exp,
        };
        if (was === 'pastdue') setPlan('pro');
        MS.closeLayer();
        MS.render();
        MS.toast(
          was === 'pastdue'
            ? 'Card updated. The $69.00 went through, so you’re all paid up.'
            : 'Card updated. Future payments use ' + cardText() + '.',
        );
      },
      cancel: function (ctx) {
        var p = plan();
        var now = p === 'pastdue';
        var what = [
          now
            ? [
                'Minishift goes read-only as soon as you cancel',
                'The month from ' +
                  B.failedOn +
                  ' wasn’t paid, so there’s no paid time left to run out.',
              ]
            : [
                'Everything keeps working until ' + PAID_TO,
                'That’s the end of the month you’ve paid for. You won’t be charged again.',
              ],
          [
            'Then it’s read-only',
            'Staff can still sign in and see shifts that were already published. Nobody can change the roster, swap or pick up shifts.',
          ],
          [
            'Nothing is deleted',
            'Rosters, people, policies and signatures stay. If you restart later, everything carries on where it stopped.',
          ],
        ];
        MS.modal({
          title: 'Cancel your subscription',
          sub:
            (paidKey() === 'small' ? 'Small' : 'Pro') +
            ', $' +
            (paidKey() === 'small' ? 29 : 69) +
            ' a month',
          body:
            '<ul class="list">' +
            what
              .map(function (w) {
                return (
                  '<li><span class="li-main"><span class="li-title" style="display:block">' +
                  esc(w[0]) +
                  '</span><span class="li-sub">' +
                  esc(w[1]) +
                  '</span></span></li>'
                );
              })
              .join('') +
            '</ul>' +
            '<fieldset class="bl-reasons"><legend>Why are you cancelling? (optional)</legend>' +
            REASONS.map(function (r) {
              return (
                '<label class="check"><input type="radio" name="bl-reason" value="' +
                r[0] +
                '"> <span>' +
                esc(r[1]) +
                '</span></label>'
              );
            }).join('') +
            '</fieldset>' +
            '<div class="field"><label for="bl-reason-note">Anything you’d like us to know? (optional)</label><textarea class="textarea" id="bl-reason-note" style="min-height:72px"></textarea></div>',
          foot: '<button class="btn" type="button" data-act="close">Go back</button><button class="btn danger" type="button" data-act="cancel-go">Cancel subscription</button>',
        });
      },
      'cancel-go': function (ctx) {
        var p = plan();
        MS.closeLayer();
        if (p === 'pastdue') {
          setPlan('cancelled');
          MS.render();
          MS.toast(
            'Cancelled. Minishift is read-only now, and your data is kept.',
          );
          return;
        }
        ctx.local.ending = p;
        MS.render();
        MS.toast(
          'Cancelled. ' + planName(p) + ' keeps working until ' + PAID_TO + '.',
          function () {
            ctx.local.ending = null;
            MS.render();
          },
        );
      },
      resume: function (ctx) {
        var p = ctx.local.ending;
        ctx.local.ending = null;
        MS.render();
        MS.toast(
          'You’re staying on ' +
            planName(p) +
            '. Next payment ' +
            B.nextDate +
            '.',
        );
      },
      edit: function (ctx) {
        ctx.local.editing = true;
        ctx.local.errors = null;
        ctx.local.draft = null;
        MS.render();
        var f = document.getElementById('bd-name');
        if (f) f.focus();
      },
      'edit-cancel': function (ctx) {
        ctx.local.editing = false;
        ctx.local.errors = null;
        ctx.local.draft = null;
        MS.render();
      },
      'save-details': function (ctx) {
        var v = {
          name: (document.getElementById('bd-name') || {}).value || '',
          abn: (document.getElementById('bd-abn') || {}).value || '',
          email: (document.getElementById('bd-email') || {}).value || '',
        };
        v.name = v.name.trim();
        v.email = v.email.trim();
        var e = {};
        if (!v.name) e.name = 'Enter the business name for your invoices.';
        var digits = v.abn.replace(/\s+/g, '');
        if (digits && !/^\d{11}$/.test(digits))
          e.abn =
            'An ABN has 11 digits. You’ve entered ' +
            digits.replace(/\D/g, '').length +
            '.';
        else if (digits && !abnValid(digits))
          e.abn =
            'That isn’t a valid ABN. Check the digits against your record on ABN Lookup.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email))
          e.email = 'Enter an email address like accounts@yourcafe.com.au.';
        if (Object.keys(e).length) {
          ctx.local.draft = v;
          ctx.local.errors = e;
          MS.render();
          var first = document.querySelector('[aria-invalid="true"]');
          if (first) first.focus();
          return;
        }
        B.details = {
          name: v.name,
          abn: digits
            ? digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3 $4')
            : '',
          email: v.email,
        };
        ctx.local.editing = false;
        ctx.local.errors = null;
        ctx.local.draft = null;
        MS.render();
        MS.toast('Billing details saved. The next invoice will show them.');
      },
      invoice: function (ctx, el) {
        MS.toast(
          'Opens invoice ' +
            el.getAttribute('data-no') +
            ' on Stripe’s secure page, ready to download as a PDF',
        );
      },
    },
    notes: function (ctx) {
      if (ctx.role !== 'admin') {
        var p = plan();
        var n = [
          {
            at: '[data-note="owner"]',
            title: 'Billing belongs to the owner',
            body: 'Only Tess can change the plan or the card, so everyone else gets a short page that says who looks after it, instead of a screen of disabled buttons.',
          },
        ];
        if (p === 'cancelled') {
          n.push({
            at: '[data-note="paused"]',
            title: 'Said in their terms',
            body: 'A paused account is explained by what this person can and can’t do today, written for their role. A manager’s list is about publishing, a barista’s is about swaps.',
          });
        } else if (p === 'pastdue') {
          n.push({
            at: '[data-note="state"]',
            title:
              ctx.role === 'manager'
                ? 'Managers hear about a failed payment'
                : 'Staff aren’t told about a failed payment',
            body:
              ctx.role === 'manager'
                ? 'Nothing changes yet, but staff will ask the manager if anything looks wrong, so the manager knows the date Stripe tries again.'
                : 'It changes nothing for them unless the retry fails, and it’s the owner’s business. The core banner follows the same rule.',
          });
        } else {
          n.push({
            at: '[data-note="state"]',
            title: 'Nothing to do is an answer too',
            body: 'Staff who end up here are usually checking whether something is wrong. The page says plainly that it isn’t.',
          });
        }
        n.push({
          at: '[data-act="copy-email"]',
          title: 'A way to reach the owner',
          body: 'The one useful action for a non-owner is contacting the person who can fix things, so it sits next to her name.',
        });
        return n;
      }
      var plan2 = plan();
      var notes = [
        {
          at: '[data-note="plan"]',
          title: 'A sentence, not a pricing grid',
          body: 'Owners open Billing to answer one question: what am I paying, and when. The page answers it in one sentence with the amount, the date and the card, then shows the plans for anyone who wants to change.',
        },
      ];
      if (plan2 === 'small')
        notes.push({
          at: '[data-note="seats"]',
          title: 'Amber with 8 places left',
          body: 'The shared meter turns amber at 85%, which on Small is 22 people. That’s too late for a café hiring casuals for summer, so this one turns amber with 8 places left and says why Pro matters.',
        });
      else if (plan2 === 'trial')
        notes.push({
          at: '[data-note="plan"] .bl-more',
          title: 'No card until you choose',
          body: 'The trial asks for nothing. The banner and this page give the end date and what happens after, so the decision isn’t sprung on anyone on day 14.',
        });
      else if (plan2 === 'pastdue')
        notes.push({
          at: '[data-note="plan"] .bl-more',
          title: 'One problem, one fix',
          body: 'A failed payment gets the amount, the date and when Stripe tries again, with Update card as the only primary button. Staff aren’t told: nothing changes for them unless the retry fails.',
        });
      else if (plan2 === 'cancelled')
        notes.push({
          at: '[data-note="plan"] .bl-more',
          title: 'Read-only, not locked out',
          body: 'The page says what still works and that nothing has been deleted, so restarting feels like picking up where you left off rather than starting again.',
        });
      else
        notes.push({
          at: '[data-note="seats"]',
          title: 'People, not seats',
          body: 'The price is per business, so the meter only matters near the cap. It counts everyone with a login, including Ellie and Omar, who haven’t started yet.',
        });
      notes.push({
        at: '[data-note="plans"]',
        title: 'Two plans, and no Premium',
        body: 'Small and Pro are the whole offer. Premium only existed to sell Monitor, which can’t legally ship yet, and a plan nobody can buy doesn’t belong on a price list, even as “coming soon”.',
      });
      notes.push({
        at: '[data-note="cancel"]',
        title: 'Cancelling is as easy to find as upgrading',
        body: 'The cancel button sits beside the plans at the same size as the switch buttons. Its modal says when access ends, what still works and that nothing is deleted. The reason is optional, and nobody is asked if they’re sure they want to lose their team.',
      });
      notes.push({
        at: '[data-note="stripe"]',
        title: 'Say it before leaving the site',
        body: 'Checkout and card changes happen on Stripe’s hosted pages, so card numbers never touch Minishift. Every button that goes there says so first, so the jump to another site isn’t a surprise.',
      });
      notes.push({
        at: '[data-note="gst"]',
        title: 'Why GST gets a sentence',
        body: 'Owners doing their BAS look for a GST line to claim. Saying there isn’t one, and why, saves them an email to support.',
      });
      return notes;
    },
  });

  /* the ATO check: subtract 1 from the first digit, weight, and the sum divides by 89 */
  function abnValid(digits) {
    var w = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
    var sum = 0;
    for (var i = 0; i < 11; i++) {
      var d = +digits.charAt(i) - (i === 0 ? 1 : 0);
      sum += d * w[i];
    }
    return sum % 89 === 0;
  }
})();
