/* Swaps ("Swap or pick up a shift"). The staff side of every shift change:
   answer an offer someone made you, see where your own requests are up to,
   ask for an open shift, or post one of yours. Trading and bidding used to
   be two pages. To staff they're one job, changing who works a shift, so
   they're one page here. Rule checks come from MS.shiftKit (today.js). */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var F = MS.fmt;
  var Q = MS.q;
  var ui = MS.ui;
  var esc = MS.esc;
  var K = MS.shiftKit;

  MS.css(
    'market',
    [
      '.mk-section{display:flex;flex-direction:column;gap:12px}',
      '.mk-section + .mk-section{margin-top:32px}',
      '.mk-cards{display:flex;flex-direction:column;gap:14px}',
      '.mk-card{overflow:hidden}',
      '.mk-head{display:flex;gap:12px;align-items:flex-start;padding:16px 18px 0}',
      '.mk-head h3{font-size:var(--t-md)}',
      '.mk-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px 28px;padding:14px 18px 16px}',
      '.mk-label{font-size:var(--t-sm);font-weight:650;color:var(--ink-2);margin-bottom:8px}',
      '.mk-trade{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:end;margin-bottom:12px;max-width:390px}',
      '.mk-trade.one{grid-template-columns:minmax(0,1fr);max-width:190px}',
      '.mk-sh{display:flex;flex-direction:column;gap:4px;min-width:0}',
      '.mk-sh-l{font-size:var(--t-xs);color:var(--ink-3);font-weight:600}',
      '.mk-x{color:var(--ink-3);padding-bottom:10px}',
      '.mk-effect{font-size:var(--t-sm);color:var(--ink-2);margin-bottom:12px}',
      '.mk-foot{display:flex;gap:12px 20px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:12px 18px;border-top:1px solid var(--rule);background:var(--sheet-2)}',
      '.mk-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center}',
      '.mk-req{padding:16px 18px;display:flex;flex-direction:column;gap:12px}',
      '.mk-req h3{font-size:var(--t-md)}',
      '.mk-open > li{display:grid;grid-template-columns:150px minmax(0,1fr) auto;gap:8px 16px;align-items:center}',
      '.mk-open .mk-why{display:flex;gap:6px;align-items:flex-start;font-size:var(--t-sm);color:var(--ink-2)}',
      '.mk-open .mk-why svg{margin-top:2px;color:var(--ink-3)}',
      '.mk-open li.no .shift{opacity:.6}',
      '.mk-open li.no .li-title{color:var(--ink-2)}',
      '.kit-checks li.warn svg{color:var(--wait)}',
      '.mk-form{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:28px;align-items:start}',
      '.mk-form fieldset{border:0;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;min-width:0}',
      '.mk-form legend{font-weight:700;font-size:var(--t-md);font-stretch:82%;margin-bottom:8px;padding:0}',
      '.mk-steps{display:flex;flex-direction:column;gap:26px}',
      '.mk-people{display:flex;flex-direction:column;gap:6px;padding:4px 0 0 28px}',
      '.mk-people .check{align-items:center}',
      '.mk-people .check.off{color:var(--ink-3)}',
      '.mk-side{position:sticky;top:0;display:flex;flex-direction:column;gap:14px}',
      '.mk-side .sheet{padding:16px}',
      '.mk-side h3{font-size:var(--t-base);margin-bottom:10px}',
      '.mk-err{color:var(--pen);font-size:var(--t-sm);font-weight:600}',
      '.option.disabled{opacity:.6;cursor:not-allowed}',
      '@container app (max-width:760px){',
      '.mk-body{grid-template-columns:minmax(0,1fr)}',
      '.mk-foot{flex-direction:column;align-items:stretch}',
      '.mk-open > li{grid-template-columns:minmax(0,1fr)}',
      '.mk-open > li .shift{max-width:180px}',
      '.mk-open > li .btn{justify-self:start}',
      '.mk-form{grid-template-columns:minmax(0,1fr)}',
      '.mk-side{position:static}',
      '.mk-open > li .shift{display:none}',
      '.mk-head{flex-wrap:wrap}',
      '}',
    ].join('\n'),
  );

  var NOW = D.now.date + 'T' + D.now.time;

  function what(s) {
    return F.day(s.date) + ' ' + K.short(s);
  }
  function plural(n, one, many) {
    return n + ' ' + (n === 1 ? one : many);
  }
  function posPlural(pos) {
    return pos === 'Barista'
      ? 'baristas'
      : pos === 'Kitchen'
        ? 'kitchen staff'
        : 'floor staff';
  }
  function cap(t) {
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function roNote() {
    return ui.callout(
      '',
      'lock',
      'Swaps are paused',
      'Minishift is paused for ' +
        esc(D.company.name) +
        ', so nothing can be swapped, offered or asked for. ' +
        esc(MS.name('tess')) +
        ' can restart it.',
    );
  }

  /* swaps where I'm the one who has to say yes */
  function waitingOnMe(ctx) {
    var me = ctx.me.id;
    return D.swaps.filter(function (sw) {
      return (
        (sw.stage === 'owner' || sw.stage === 'posted') &&
        K.parties(sw).acc === me
      );
    });
  }
  /* my own requests: live ones I'm part of, plus anything that changed this session */
  function myRequests(ctx) {
    var me = ctx.me.id;
    var wait = waitingOnMe(ctx);
    return D.swaps.filter(function (sw) {
      if (wait.indexOf(sw) !== -1) return false;
      if (sw.from !== me && sw.to !== me) return false;
      return K.live(sw) || sw.session;
    });
  }
  /* a shift I'd gain from a swap still in progress, if it overlaps s */
  function pendingGain(me, s) {
    var hit = null;
    D.swaps.forEach(function (sw) {
      if (hit || !K.live(sw)) return;
      var gain =
        sw.to === me
          ? Q.shift(sw.shift)
          : sw.kind === 'swap' && sw.from === me && sw.offered
            ? Q.shift(sw.offered)
            : null;
      if (
        gain &&
        gain.date === s.date &&
        K.startAt(gain) < K.endAt(s) &&
        K.endAt(gain) > K.startAt(s)
      )
        hit = { sw: sw, shift: gain };
    });
    return hit;
  }

  /* ------------------------------------------------------------ offers to me */
  function offerCard(ctx, sw, first) {
    var me = ctx.me.id;
    var p = K.parties(sw);
    var s = Q.shift(sw.shift);
    var o = sw.kind === 'swap' && sw.offered ? Q.shift(sw.offered) : null;
    var mineIsShift = sw.from === me;
    var ro = MS.readOnly();
    var title;
    var trade;
    var give = mineIsShift ? s : o;
    var get = mineIsShift ? o : s;
    if (mineIsShift && o)
      title =
        esc(MS.first(p.init)) +
        ' wants your ' +
        what(s) +
        ' and offers you ' +
        what(o) +
        ' for it';
    else if (mineIsShift)
      title = esc(MS.first(p.init)) + ' wants to take your ' + what(s);
    else if (sw.askedBy)
      title =
        esc(MS.first(sw.askedBy)) +
        ' asked if you can take ' +
        esc(MS.first(sw.from)) +
        '’s ' +
        what(s);
    else
      title =
        esc(MS.first(p.init)) +
        ' wants you to take ' +
        (sw.from === p.init ? 'their' : esc(MS.first(sw.from)) + '’s') +
        ' ' +
        what(s);
    trade =
      '<div class="mk-trade' +
      (give && get ? '' : ' one') +
      '">' +
      (give
        ? '<div class="mk-sh"><span class="mk-sh-l">You give</span>' +
          ui.shift(give, {
            tag: 'div',
            mine: true,
            meta: F.day(give.date) + ', ' + esc(give.label),
          }) +
          '</div>'
        : '') +
      (give && get
        ? '<span class="mk-x">' + MS.icon('repeat') + '</span>'
        : '') +
      (get
        ? '<div class="mk-sh"><span class="mk-sh-l">You get</span>' +
          ui.shift(get, {
            tag: 'div',
            meta: F.day(get.date) + ', ' + esc(get.label),
          }) +
          '</div>'
        : '') +
      '</div>';
    var wk = Q.hours(me, { week: s.week });
    var after = wk - (give ? F.hours(give) : 0) + (get ? F.hours(get) : 0);
    var effect =
      '<p class="mk-effect">' +
      (after === wk
        ? 'Your hours this week stay at ' + F.h(wk) + '.'
        : 'Your hours this week go from ' +
          F.h(wk) +
          ' to ' +
          F.h(after) +
          '.') +
      '</p>';
    return (
      '<article class="sheet mk-card"' +
      (first ? ' data-tour="offer"' : '') +
      ' aria-label="' +
      esc(title.replace(/&[^;]+;/g, '')) +
      '">' +
      '<div class="mk-head">' +
      ui.av(p.init) +
      '<div class="grow"><h3>' +
      title +
      '</h3><div class="small muted">Asked ' +
      F.stamp(sw.posted) +
      '. Answer before ' +
      F.day((give || s).date) +
      '.</div></div></div>' +
      '<div class="mk-body"><div>' +
      trade +
      effect +
      K.note(sw) +
      '</div><div><div class="mk-label">Checks</div>' +
      K.checks(sw) +
      '</div></div>' +
      '<div class="mk-foot">' +
      K.steps(sw, me, K.approver(sw) + ' approves') +
      '<div class="mk-acts"><button class="btn primary" type="button" data-act="accept" data-id="' +
      sw.id +
      '"' +
      (ro ? ' disabled' : '') +
      '>Accept swap</button><button class="btn" type="button" data-act="decline-offer" data-id="' +
      sw.id +
      '"' +
      (ro ? ' disabled' : '') +
      '>Decline</button></div></div>' +
      '</article>'
    );
  }

  /* ------------------------------------------------------------ my requests */
  function requestCard(ctx, sw, noted) {
    var me = ctx.me.id;
    var s = Q.shift(sw.shift);
    var ro = MS.readOnly();
    var status = '';
    var actions = '';
    var extra = '';
    var steps = K.steps(sw, me, K.approver(sw) + ' approves');
    if (sw.stage === 'manager' && K.blocked(sw)) {
      var cands = K.candidates(s, { exclude: [sw.to, me] });
      extra = ui.callout(
        'pen',
        'alert',
        esc(K.approver(sw)) + ' can’t approve this',
        esc(K.failing(sw)) +
          ' ' +
          (cands.length
            ? esc(
                K.names(
                  cands.slice(0, 2).map(function (c) {
                    return c.id;
                  }),
                ),
              ) +
              (cands.length === 1 ? ' is' : ' are') +
              ' free then and can take it.'
            : 'Nobody else is free then without breaking a rule. Talk to ' +
              esc(MS.first('jordan')) +
              '.'),
      );
      actions = ro
        ? ''
        : '<a class="btn sm primary" href="' +
          MS.link('market', 'post', s.id) +
          '">Offer it to someone else</a><button class="btn sm" type="button" data-act="withdraw" data-id="' +
          sw.id +
          '">Withdraw request</button>';
    } else if (sw.stage === 'manager') {
      status =
        'Waiting on ' +
        esc(K.approver(sw)) +
        ' to check it. You’ll both get a notification.';
      actions =
        ro || sw.from !== me
          ? ''
          : '<button class="btn sm" type="button" data-act="withdraw" data-id="' +
            sw.id +
            '">Withdraw request</button>';
    } else if (sw.stage === 'posted' || sw.stage === 'owner') {
      var acc = K.parties(sw).acc;
      status = acc
        ? 'Waiting on ' + esc(MS.first(acc)) + ' to say yes.'
        : 'Sent to ' +
          esc(K.names(sw.audience || [])) +
          '. Waiting for one of them to say yes.';
      actions =
        ro || sw.from !== me
          ? ''
          : '<button class="btn sm" type="button" data-act="withdraw" data-id="' +
            sw.id +
            '">Withdraw request</button>';
    } else if (sw.stage === 'done') {
      steps = K.steps(sw, me);
      status =
        'Approved. ' +
        (s.person === me ? 'It’s yours now.' : 'It’s off your roster.');
    } else if (sw.stage === 'declined') {
      steps = '';
      status =
        'Declined' +
        (sw.decidedBy
          ? ' by ' + esc(sw.decidedBy === me ? 'you' : MS.first(sw.decidedBy))
          : '') +
        '.' +
        (sw.reason ? ' “' + esc(sw.reason) + '”' : '') +
        ' You keep the shift.';
    } else if (sw.stage === 'cancelled') {
      steps = '';
      status = sw.replaced
        ? 'Withdrawn when you offered the shift again.'
        : 'Withdrawn. Nobody else sees it now.';
    }
    var chip =
      sw.stage === 'done'
        ? ui.chip('Approved', 'go', 'check')
        : sw.stage === 'declined'
          ? ui.chip('Declined', 'line')
          : sw.stage === 'cancelled'
            ? ui.chip('Withdrawn', 'line')
            : K.blocked(sw)
              ? ui.chip('Breaks a rule', 'pen', 'alert')
              : ui.chip('In progress', 'blue', 'clock');
    return (
      '<article class="sheet mk-req"' +
      (noted ? ' data-note="mine"' : '') +
      '><div class="row between top"><div><h3>' +
      esc(K.title(sw, me)) +
      '</h3><div class="small muted">' +
      (sw.kind === 'swap' ? 'Swap' : 'Giveaway') +
      ', posted ' +
      F.stamp(sw.posted) +
      '</div></div>' +
      chip +
      '</div>' +
      steps +
      (status ? '<p class="small">' + status + '</p>' : '') +
      extra +
      (actions ? '<div class="mk-acts">' + actions + '</div>' : '') +
      '</article>'
    );
  }

  /* ------------------------------------------------------------ open shifts */
  function openShifts(ctx) {
    var me = ctx.me.id;
    var ro = MS.readOnly();
    var list = D.shifts
      .filter(function (s) {
        return (
          !s.person &&
          s.state === 'published' &&
          s.position === ctx.me.position &&
          s.date + 'T' + s.start > NOW
        );
      })
      .sort(function (a, b) {
        return (a.date + a.start).localeCompare(b.date + b.start);
      });
    if (!list.length) {
      return (
        '<p class="muted">No open ' +
        esc(ctx.me.position.toLowerCase()) +
        ' shifts right now. When one comes up you’ll get a notification, and it shows here.</p>'
      );
    }
    return (
      '<ul class="list mk-open">' +
      list
        .map(function (s) {
          var r = K.check(me, s);
          var asked = s.bids.indexOf(me) !== -1;
          var others = s.bids.filter(function (b) {
            return b !== me;
          }).length;
          var why;
          var btn;
          if (!r.ok) {
            var pr = r.problems[0];
            var reason =
              pr.rule === 'clash' && r.clash
                ? 'Clashes with your ' +
                  K.short(r.clash) +
                  ', ' +
                  F.range(r.clash)
                : pr.text;
            why =
              '<span class="mk-why" id="mk-why-' +
              s.id +
              '">' +
              MS.icon('x', 'sm') +
              '<span>Can’t take this: ' +
              esc(reason.charAt(0).toLowerCase() + reason.slice(1)) +
              '.</span></span>';
            btn =
              '<button class="btn sm" type="button" disabled aria-describedby="mk-why-' +
              s.id +
              '">I’d like this shift</button>';
          } else if (asked) {
            why =
              '<span class="mk-why">' +
              MS.icon('clock', 'sm') +
              '<span>' +
              ui.chip('You asked', 'blue') +
              ' ' +
              esc(MS.first('jordan')) +
              ' chooses who gets it. You’ll get a notification either way.</span></span>';
            btn =
              '<button class="btn sm" type="button" data-act="unbid" data-id="' +
              s.id +
              '"' +
              (ro ? ' disabled' : '') +
              '>Withdraw</button>';
          } else {
            var g = pendingGain(me, s);
            why =
              '<span class="mk-why">' +
              MS.icon('check', 'sm') +
              '<span>You’d be on ' +
              F.h(r.week) +
              ' that week. ' +
              (others
                ? plural(others, 'other person has', 'others have') + ' asked.'
                : 'Nobody has asked yet.') +
              (g
                ? ' If ' +
                  esc(MS.first('jordan')) +
                  ' approves your swap with ' +
                  esc(
                    MS.first(
                      K.parties(g.sw).init === me
                        ? g.sw.to
                        : K.parties(g.sw).init,
                    ),
                  ) +
                  ', this overlaps the ' +
                  what(g.shift) +
                  ' you’d get.'
                : '') +
              (r.fit === 1 ? ' You marked this time as prefer not.' : '') +
              '</span></span>';
            btn =
              '<button class="btn sm primary" type="button" data-act="bid" data-id="' +
              s.id +
              '"' +
              (ro ? ' disabled' : '') +
              '>I’d like this shift</button>';
          }
          return (
            '<li class="' +
            (r.ok ? '' : 'no') +
            '">' +
            ui.shift(s, { tag: 'div', meta: esc(s.label) }) +
            '<div class="li-main"><div class="li-title">' +
            F.dayLong(s.date) +
            ', ' +
            F.range(s) +
            '</div>' +
            why +
            '</div>' +
            btn +
            '</li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }

  function mainView(ctx) {
    var offers = waitingOnMe(ctx);
    var mine = myRequests(ctx);
    var ro = MS.readOnly();
    var head = ui.ph({
      title: 'Swap or pick up a shift',
      sub:
        'Swap with someone, give a shift away, or ask for an open one. The other person says yes first, then ' +
        esc(MS.first('jordan')) +
        ' checks it against the rules.',
      actions: ro
        ? '<button class="btn primary" type="button" disabled>Swap one of your shifts</button>'
        : '<a class="btn primary" href="' +
          MS.link('market', 'post') +
          '" data-tour="post-swap">' +
          MS.icon('repeat', 'sm') +
          'Swap one of your shifts</a>',
    });
    return (
      '<div class="page">' +
      '<div data-note="merged">' +
      head +
      '</div>' +
      (ro ? '<div style="margin-bottom:20px">' + roNote() + '</div>' : '') +
      '<section class="mk-section" data-note="offer" aria-labelledby="mk-off-h"><div class="section-head"><h2 id="mk-off-h">Waiting on you' +
      (offers.length ? ' (' + offers.length + ')' : '') +
      '</h2></div>' +
      (offers.length
        ? '<div class="mk-cards">' +
          offers
            .map(function (sw, i) {
              return offerCard(ctx, sw, i === 0);
            })
            .join('') +
          '</div>'
        : '<p class="muted">Nothing waiting on you. When someone offers you a swap, it shows up here and you get a notification.</p>') +
      '</section>' +
      '<section class="mk-section" aria-labelledby="mk-mine-h"><div class="section-head"><h2 id="mk-mine-h">Your requests</h2></div>' +
      (mine.length
        ? '<div class="mk-cards">' +
          mine
            .map(function (sw, i) {
              return requestCard(ctx, sw, i === 0);
            })
            .join('') +
          '</div>'
        : '<p class="muted" data-note="mine">Nothing posted. Swaps and giveaways you post show up here, with where each one is up to.</p>') +
      '</section>' +
      '<section class="mk-section" data-note="open" aria-labelledby="mk-open-h"><div class="section-head"><h2 id="mk-open-h">Open shifts you can pick up</h2><span class="sh-sub">' +
      esc(ctx.me.position) +
      ', published</span></div>' +
      openShifts(ctx) +
      '</section>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ post a swap */
  function postable(ctx) {
    return Q.shiftsFor(ctx.me.id).filter(function (s) {
      return s.state === 'published' && !K.started(s);
    });
  }
  /* why a shift can't be posted: someone already made an offer for it */
  function lockedBy(ctx, s) {
    var sw = s.swap ? Q.swap(s.swap) : null;
    if (!sw || !K.live(sw)) return null;
    return K.parties(sw).acc === ctx.me.id ? sw : null;
  }
  function form(ctx) {
    var L = ctx.local;
    /* keyed by person too: switching persona keeps the route, not the draft */
    var key = 'post-' + ctx.me.id + '-' + (ctx.p2 || '');
    if (L.key !== key) {
      var pre = ctx.p2 ? Q.shift(ctx.p2) : null;
      L.key = key;
      L.post = {
        shift:
          pre && pre.person === ctx.me.id && !lockedBy(ctx, pre)
            ? pre.id
            : null,
        kind: 'give',
        who: 'anyone',
        picks: [],
        msg: '',
        err: '',
      };
    }
    return L.post;
  }
  function postView(ctx) {
    var me = ctx.me.id;
    var f = form(ctx);
    var list = postable(ctx);
    var s = f.shift ? Q.shift(f.shift) : null;
    var ro = MS.readOnly();
    var pos = ctx.me.position;
    var shiftOpts = list.length
      ? list
          .map(function (x) {
            var lock = lockedBy(ctx, x);
            var mineLive =
              x.swap && Q.swap(x.swap) && K.live(Q.swap(x.swap)) && !lock
                ? Q.swap(x.swap)
                : null;
            var sub =
              esc(x.label) +
              ', ' +
              F.h(F.hours(x)) +
              '. ' +
              F.rel(x.date) +
              '.';
            if (lock)
              sub =
                esc(MS.first(K.parties(lock).init)) +
                ' has offered a swap for this one. Answer that first.';
            else if (mineLive)
              sub +=
                ' Posting again withdraws your ' +
                (mineLive.to
                  ? 'request to ' + esc(MS.first(mineLive.to))
                  : 'earlier request') +
                '.';
            return (
              '<label class="option' +
              (lock ? ' disabled' : '') +
              '"><input type="radio" name="mk-shift" id="mk-s-' +
              x.id +
              '" value="' +
              x.id +
              '" data-change="pick-shift"' +
              (f.shift === x.id ? ' checked' : '') +
              (lock || ro ? ' disabled' : '') +
              '>' +
              '<span><span class="o-title" style="display:block">' +
              F.day(x.date) +
              ', <span class="hl">' +
              F.range(x) +
              '</span></span><span class="o-sub">' +
              sub +
              '</span>' +
              (lock
                ? ' <a class="small" href="' +
                  MS.link('market') +
                  '">See the offer</a>'
                : '') +
              '</span></label>'
            );
          })
          .join('')
      : '<p class="muted">You have no published shifts coming up. Next week’s shifts can be swapped once the roster is published.</p>';
    var cands = s ? K.candidates(s, { exclude: [me] }) : [];
    var people = s
      ? D.people
          .filter(function (p) {
            return (
              p.position === pos &&
              p.id !== me &&
              p.role !== 'admin' &&
              p.role !== 'manager'
            );
          })
          .map(function (p) {
            var r = K.check(p.id, s);
            var on = f.picks.indexOf(p.id) !== -1;
            var note = r.ok
              ? 'Free, ' + F.h(r.week) + ' that week with it'
              : r.problems[0].text;
            return (
              '<label class="check' +
              (r.ok ? '' : ' off') +
              '"><input type="checkbox" id="mk-p-' +
              p.id +
              '" value="' +
              p.id +
              '" data-change="pick-person"' +
              (on ? ' checked' : '') +
              (r.ok && !ro ? '' : ' disabled') +
              '> <span>' +
              esc(MS.name(p.id)) +
              '<span class="c-sub">' +
              esc(note) +
              '</span></span></label>'
            );
          })
          .join('')
      : '';
    var steps =
      '<fieldset data-note="pick"><legend>Which shift</legend>' +
      shiftOpts +
      '</fieldset>' +
      '<fieldset data-note="kind"' +
      (s ? '' : ' disabled') +
      '><legend>What do you want to do</legend>' +
      '<label class="option"><input type="radio" name="mk-kind" id="mk-k-give" value="give" data-change="pick-kind"' +
      (f.kind === 'give' ? ' checked' : '') +
      '><span><span class="o-title" style="display:block">Give it away</span><span class="o-sub">Someone else works it and you lose the hours.</span></span></label>' +
      '<label class="option"><input type="radio" name="mk-kind" id="mk-k-swap" value="swap" data-change="pick-kind"' +
      (f.kind === 'swap' ? ' checked' : '') +
      '><span><span class="o-title" style="display:block">Swap for one of theirs</span><span class="o-sub">They offer one of their shifts back, and you choose whether to accept.</span></span></label></fieldset>' +
      '<fieldset data-note="who"' +
      (s ? '' : ' disabled') +
      '><legend>Who can see it</legend>' +
      '<label class="option"><input type="radio" name="mk-who" id="mk-w-any" value="anyone" data-change="pick-who"' +
      (f.who === 'anyone' ? ' checked' : '') +
      '><span><span class="o-title" style="display:block">Anyone in ' +
      esc(pos.toLowerCase()) +
      ' who can take it</span><span class="o-sub">' +
      (s
        ? cands.length
          ? esc(
              cap(
                K.names(
                  cands.map(function (c) {
                    return c.id;
                  }),
                ),
              ),
            ) +
            (cands.length === 1 ? ' is' : ' are') +
            ' free and wouldn’t break a rule.'
          : 'Nobody in ' +
            esc(pos.toLowerCase()) +
            ' is free then without breaking a rule.'
        : 'Choose a shift first.') +
      '</span></span></label>' +
      '<label class="option"><input type="radio" name="mk-who" id="mk-w-pick" value="pick" data-change="pick-who"' +
      (f.who === 'pick' ? ' checked' : '') +
      '><span><span class="o-title" style="display:block">Specific people</span><span class="o-sub">Only the people you choose get a notification.</span></span></label>' +
      (f.who === 'pick' && s
        ? '<div class="mk-people" role="group" aria-label="People to ask">' +
          people +
          '</div>'
        : '') +
      '</fieldset>' +
      '<div class="field"><label for="mk-msg">Message (optional)</label><textarea class="textarea" id="mk-msg" data-input="msg" placeholder="e.g. Family thing Saturday morning, happy to take a Sunday instead.">' +
      esc(f.msg) +
      '</textarea><span class="f-hint">Whoever you ask sees this, and so does ' +
      esc(MS.first('jordan')) +
      '.</span></div>';
    var recipients =
      f.who === 'pick'
        ? f.picks
        : cands.map(function (c) {
            return c.id;
          });
    var checks = '';
    if (s) {
      var hoursAway = (K.startAt(s) - K.minutes(D.now.time)) / 60;
      var items = [];
      items.push(
        cands.length
          ? {
              cls: 'ok',
              icon: 'check',
              text:
                plural(cands.length, 'person', 'people') +
                ' in ' +
                pos.toLowerCase() +
                ' can take it without breaking a rule',
            }
          : {
              cls: 'bad',
              icon: 'alert',
              text:
                'Nobody in ' +
                pos.toLowerCase() +
                ' can take it without breaking a rule. Talk to ' +
                MS.first('jordan') +
                ' before you post.',
            },
      );
      items.push(
        hoursAway < 24
          ? {
              cls: 'warn',
              icon: 'clock',
              text:
                'It starts in ' +
                K.hours(Math.floor(hoursAway)) +
                '. ' +
                MS.first('jordan') +
                ' may not see it in time, so call the manager on shift too.',
            }
          : {
              cls: 'ok',
              icon: 'check',
              text:
                'It starts in ' +
                (hoursAway < 48
                  ? K.hours(Math.floor(hoursAway))
                  : plural(Math.floor(hoursAway / 24), 'day', 'days')) +
                ', so there’s time to sort it out',
            },
      );
      items.push({
        cls: 'ok',
        icon: 'check',
        text:
          'Whoever says yes is checked for the ' +
          D.rules.minRest +
          '-hour rest and ' +
          D.rules.maxDay +
          '-hour day rules before it reaches ' +
          MS.first('jordan'),
      });
      items.push({
        cls: 'ok',
        icon: 'check',
        text:
          'You keep the shift until ' +
          K.approver({ shift: s.id, from: me, to: null }) +
          ' approves it',
      });
      checks =
        '<ul class="kit-checks">' +
        items
          .map(function (i) {
            return (
              '<li class="' +
              i.cls +
              '">' +
              MS.icon(i.icon, 'sm') +
              '<span>' +
              esc(i.text) +
              '</span></li>'
            );
          })
          .join('') +
        '</ul>';
    }
    var label = !s
      ? 'Post'
      : !recipients.length
        ? f.who === 'pick'
          ? 'Choose who to send it to'
          : 'Post it anyway'
        : recipients.length <= 2
          ? 'Send to ' + K.names(recipients)
          : 'Post to ' + recipients.length + ' ' + posPlural(pos);
    var side =
      '<aside class="mk-side"><div class="sheet" data-note="checks"><h3>Before you post</h3>' +
      (s
        ? '<div style="margin-bottom:12px">' +
          ui.shift(s, {
            tag: 'div',
            mine: true,
            meta: F.day(s.date) + ', ' + esc(s.label),
          }) +
          '</div>' +
          checks
        : '<p class="small muted">Choose a shift and the rule checks show here.</p>') +
      '</div>' +
      '<div class="row"><a class="btn quiet" href="' +
      MS.link('market') +
      '">Cancel</a><button class="btn primary" type="submit"' +
      (ro || !list.length ? ' disabled' : '') +
      '>' +
      esc(label) +
      '</button></div>' +
      (f.err ? '<p class="mk-err" role="alert">' + esc(f.err) + '</p>' : '') +
      (recipients.length && s
        ? '<p class="small faint">' +
          esc(cap(K.names(recipients))) +
          ' will get a notification. ' +
          (recipients.length === 1
            ? f.kind === 'swap'
              ? esc(MS.first(recipients[0])) +
                ' can offer one of their shifts back.'
              : 'If ' +
                esc(MS.first(recipients[0])) +
                ' says yes, it goes to ' +
                MS.first('jordan') +
                '.'
            : f.kind === 'swap'
              ? 'Each can offer one of their shifts back.'
              : 'The first to say yes goes to ' + MS.first('jordan') + '.') +
          '</p>'
        : '') +
      '</aside>';
    return (
      '<div class="page">' +
      ui.ph({
        crumbs: '<a href="' + MS.link('market') + '">Swaps</a> / Swap a shift',
        title: 'Swap one of your shifts',
        sub:
          'Pick the shift, choose who can see it, and post. Nothing changes on the roster until ' +
          esc(MS.first('jordan')) +
          ' approves it.',
      }) +
      (ro ? '<div style="margin-bottom:20px">' + roNote() + '</div>' : '') +
      '<form class="mk-form" data-submit="post" novalidate><div class="mk-steps">' +
      steps +
      '</div>' +
      side +
      '</form>' +
      '</div>'
    );
  }

  /* re-render, then put focus back on the control that was used */
  function rerender(ctx, id) {
    MS.render();
    var el = id ? document.getElementById(id) : null;
    if (el) el.focus({ preventScroll: true });
  }

  MS.page('market', {
    roles: ['employee', 'tl'],
    title: 'Swap or pick up a shift',
    whyHidden:
      'Managers and the owner decide on swaps and pickups in Requests.',
    render: function (ctx) {
      if (ctx.p1 === 'post') return postView(ctx);
      return mainView(ctx);
    },
    actions: {
      accept: function (ctx, el) {
        if (MS.readOnly()) return;
        var sw = Q.swap(el.getAttribute('data-id'));
        if (!sw) return;
        sw.stage = 'manager';
        sw.session = true;
        MS.render();
        MS.toast(
          'Accepted. ' +
            K.approver(sw) +
            ' will check it and let you both know.',
        );
        if (MS.tour) MS.tour.mark('offer-answered');
      },
      'decline-offer': function (ctx, el) {
        if (MS.readOnly()) return;
        var sw = Q.swap(el.getAttribute('data-id'));
        if (!sw) return;
        var who = MS.first(K.parties(sw).init);
        MS.modal({
          title: 'Decline ' + esc(who) + '’s offer',
          sub: 'You keep your shift. ' + esc(who) + ' gets a notification.',
          body:
            '<div class="field"><label for="mk-decline-msg">Message to ' +
            esc(who) +
            ' (optional)</label><textarea class="textarea" id="mk-decline-msg" placeholder="e.g. Sorry, I need the hours this week."></textarea></div>',
          foot:
            '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="decline-offer-go" data-id="' +
            sw.id +
            '">Decline offer</button>',
        });
      },
      'decline-offer-go': function (ctx, el) {
        var sw = Q.swap(el.getAttribute('data-id'));
        var box = document.getElementById('mk-decline-msg');
        var msg = box ? box.value.trim() : '';
        var who = MS.first(K.parties(sw).init);
        sw.stage = 'declined';
        sw.reason = msg;
        sw.decidedBy = ctx.me.id;
        sw.session = true;
        Q.shift(sw.shift).swap = null;
        if (sw.offered) Q.shift(sw.offered).swap = null;
        MS.closeLayer();
        MS.render();
        MS.toast(
          'Declined. ' +
            who +
            ' has been told' +
            (msg ? ', with your message.' : '.'),
        );
        if (MS.tour) MS.tour.mark('offer-answered');
      },
      withdraw: function (ctx, el) {
        if (MS.readOnly()) return;
        var sw = Q.swap(el.getAttribute('data-id'));
        if (!sw) return;
        var s = Q.shift(sw.shift);
        var prev = sw.stage;
        sw.stage = 'cancelled';
        sw.session = true;
        if (s.swap === sw.id) s.swap = null;
        D.issues.forEach(function (i) {
          if (
            i.source === 'Swap request' &&
            i.person === sw.to &&
            i.date === s.date
          )
            i.open = false;
        });
        MS.render();
        MS.toast('Withdrawn. You keep the shift.', function () {
          sw.stage = prev;
          s.swap = sw.id;
          MS.render();
        });
      },
      bid: function (ctx, el) {
        if (MS.readOnly()) return;
        var s = Q.shift(el.getAttribute('data-id'));
        if (!s || s.bids.indexOf(ctx.me.id) !== -1) return;
        s.bids.push(ctx.me.id);
        MS.render();
        MS.toast(
          'Asked for ' +
            F.day(s.date) +
            ' ' +
            s.label.toLowerCase() +
            '. ' +
            MS.first('jordan') +
            ' chooses, and you’ll get a notification either way.',
        );
      },
      unbid: function (ctx, el) {
        var s = Q.shift(el.getAttribute('data-id'));
        if (!s) return;
        s.bids = s.bids.filter(function (b) {
          return b !== ctx.me.id;
        });
        MS.render();
        MS.toast(
          'Withdrawn. Your name is off ' +
            F.day(s.date) +
            ' ' +
            s.label.toLowerCase() +
            '.',
        );
      },
      'pick-shift': function (ctx, el) {
        var f = form(ctx);
        f.shift = el.value;
        f.picks = [];
        f.err = '';
        rerender(ctx, el.id);
      },
      'pick-kind': function (ctx, el) {
        form(ctx).kind = el.value;
        rerender(ctx, el.id);
      },
      'pick-who': function (ctx, el) {
        var f = form(ctx);
        f.who = el.value;
        f.err = '';
        rerender(ctx, el.id);
      },
      'pick-person': function (ctx, el) {
        var f = form(ctx);
        var id = el.value;
        f.picks = el.checked
          ? f.picks.concat([id])
          : f.picks.filter(function (p) {
              return p !== id;
            });
        f.err = '';
        rerender(ctx, el.id);
      },
      msg: function (ctx, el) {
        form(ctx).msg = el.value;
      },
      post: function (ctx) {
        if (MS.readOnly()) return;
        var me = ctx.me.id;
        var f = form(ctx);
        var s = f.shift ? Q.shift(f.shift) : null;
        if (!s) {
          f.err = 'Choose which shift you want to swap or give away.';
          var firstOpt = postable(ctx).filter(function (x) {
            return !lockedBy(ctx, x);
          })[0];
          rerender(ctx, firstOpt ? 'mk-s-' + firstOpt.id : null);
          return;
        }
        if (f.who === 'pick' && !f.picks.length) {
          f.err =
            'Choose at least one person, or post it to anyone in ' +
            ctx.me.position.toLowerCase() +
            ' who can take it.';
          rerender(ctx, 'mk-w-pick');
          return;
        }
        var cands = K.candidates(s, { exclude: [me] }).map(function (c) {
          return c.id;
        });
        var audience = f.who === 'pick' ? f.picks.slice() : cands;
        var to = audience.length === 1 ? audience[0] : null;
        /* posting again replaces any earlier request for the same shift */
        D.swaps.forEach(function (sw) {
          if (sw.shift === s.id && sw.from === me && K.live(sw)) {
            sw.stage = 'cancelled';
            sw.replaced = true;
            sw.session = true;
            D.issues.forEach(function (i) {
              if (
                i.source === 'Swap request' &&
                i.person === sw.to &&
                i.date === s.date
              )
                i.open = false;
            });
          }
        });
        var n = {
          id: 'sw' + (D.swaps.length + 1) + 'p',
          kind: f.kind === 'swap' ? 'swap' : 'giveaway',
          shift: s.id,
          from: me,
          to: to,
          audience: audience,
          note: f.msg.trim() || null,
          stage: 'posted',
          posted: D.now.date + 'T' + D.now.time,
          session: true,
          checks: to
            ? K.checksFor(to, s)
            : [
                {
                  ok: cands.length > 0,
                  text: cands.length
                    ? plural(cands.length, 'person', 'people') +
                      ' can take it without breaking a rule'
                    : 'Nobody can take it without breaking a rule',
                },
              ],
        };
        D.swaps.push(n);
        s.swap = n.id;
        ctx.local.key = null;
        location.hash = MS.link('market').slice(1);
        MS.toast(
          audience.length
            ? 'Posted. ' +
                cap(K.names(audience)) +
                (audience.length === 1 ? ' has' : ' have') +
                ' been asked.'
            : 'Posted. Nobody can take it yet, so ' +
                MS.first('jordan') +
                ' has been told too.',
        );
        if (MS.tour) MS.tour.mark('swap-posted');
      },
    },
    notes: function (ctx) {
      if (ctx.p1 === 'post') {
        return [
          {
            at: '[data-note="pick"]',
            title: 'Start from the shift',
            body: 'Everything else depends on which shift it is, so it’s the first choice. A shift someone has already made an offer on is locked until you answer, so one shift can’t be promised twice.',
          },
          {
            at: '[data-note="kind"]',
            title: 'Give away, or swap',
            body: 'Most requests are "can someone take this?", so giving it away comes first. A swap asks the other person to offer one of their shifts back, and you choose.',
          },
          {
            at: '[data-note="who"]',
            title: 'Who can see it, and who’s free',
            body: 'Posting to everyone who can take it is the default, so nobody gets asked who would have to say no. Choosing people shows each person’s hours, or the rule that rules them out.',
          },
          {
            at: '[data-note="checks"]',
            title: 'The checks run before you post',
            body: 'The same rules a manager checks are shown as you fill this in. A shift starting in under a day gets a warning to call the manager on shift too, because a notification can be missed.',
          },
        ];
      }
      var notes = [
        {
          at: '[data-note="merged"]',
          title: 'Swapping and picking up, one page',
          body: 'Trading and bidding used to be separate pages. To staff they’re the same job, changing who works a shift, so it’s one page with one place in the menu. Managers get the matching single queue in Requests.',
        },
        {
          at: '[data-note="offer"]',
          title: 'Your answer first, then the manager',
          body: 'A swap needs the other person to say yes before a manager sees it. The offer shows both shifts side by side, what it does to your hours and the checks it already passes, so you can answer without opening the roster.',
        },
        {
          at: '[data-note="mine"]',
          title: 'The same tracker the manager sees',
          body: 'Posted, accepted, approved, done. When a request is stuck, it says why and what to do next, rather than just "pending".',
        },
        {
          at: '[data-note="open"]',
          title: 'Clashes are shown, not hidden',
          body: 'An open shift you can’t take is greyed out with the reason, like the Saturday brunch rush that overlaps Mia’s open. Hiding it would leave people wondering why nobody offered it to them.',
        },
      ];
      if (ctx.role === 'tl') {
        notes[1] = {
          at: '[data-note="offer"]',
          title: 'Offers wait here first',
          body: 'When someone offers Sam a swap or asks him to take a shift, it lands here with both shifts, the effect on his hours and the checks, before any manager sees it. Team leaders answer offers the same way as everyone else.',
        };
        notes[2] = {
          at: '[data-note="mine"]',
          title: 'A blocked request has a way out',
          body: 'Grace can’t take Sam’s Saturday open under the rest rule. He sees the rule in plain words, who is free to take it instead, and one button to offer it again.',
        };
        notes[3] = {
          at: '[data-note="open"]',
          title: 'An empty list says what happens next',
          body: 'There are no open floor shifts this week. Rather than a blank space, the page says he’ll get a notification when one comes up, so he doesn’t need to keep checking.',
        };
      }
      return notes;
    },
  });
})();
