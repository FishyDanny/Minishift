/* Requests. One queue for everything staff ask a manager to decide: swaps
   and giveaways the other person has already agreed to, and open shifts
   people have asked for. It replaces the separate trading and bidding
   approval screens. Every request arrives with its rule checks done, so the
   decision is reading a result, not working one out. Team leaders see the
   swaps in their own team and nothing else.
   Rule checks come from MS.shiftKit, defined in today.js. */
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
    'requests',
    [
      '.rq-section{display:flex;flex-direction:column;gap:12px}',
      '.rq-section + .rq-section{margin-top:32px}',
      '.rq-cards{display:flex;flex-direction:column;gap:16px}',
      '.rq-card{overflow:hidden}',
      '.rq-head{display:flex;gap:12px;align-items:flex-start;padding:16px 18px 0;flex-wrap:wrap}',
      '.rq-head h3{font-size:var(--t-md)}',
      '.rq-head .grow{min-width:200px}',
      '.rq-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px 28px;padding:14px 18px 16px}',
      '.rq-label{font-size:var(--t-sm);font-weight:650;color:var(--ink-2);margin-bottom:8px}',
      '.rq-shifts{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-bottom:14px}',
      '.rq-sh{display:flex;flex-direction:column;gap:4px;width:176px;max-width:100%}',
      '.rq-sh-l{font-size:var(--t-xs);color:var(--ink-3);font-weight:600}',
      '.rq-x{color:var(--ink-3);padding-bottom:10px}',
      '.rq-to{display:flex;flex-direction:column;gap:4px;padding-bottom:2px}',
      '.rq-foot{display:flex;gap:12px 20px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:12px 18px;border-top:1px solid var(--rule);background:var(--sheet-2)}',
      '.rq-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center}',
      '.rq-why{display:flex;gap:8px;align-items:flex-start;font-weight:600;font-size:var(--t-sm);max-width:62ch}',
      '.rq-why svg{color:var(--pen);margin-top:1px}',
      '.rq-alt{border-top:1px solid var(--rule);padding:14px 18px 16px;display:flex;flex-direction:column;gap:8px}',
      '.rq-alt h4{font-size:var(--t-base);font-weight:650}',
      '.rq-alt .list > li{padding:8px 0}',
      '.rq-err{color:var(--pen);font-size:var(--t-sm);font-weight:600}',
      '.rq-quiet .li-title{font-weight:550}',
      '.rq-pick{overflow:hidden}',
      '.rq-pick-head{display:grid;grid-template-columns:150px minmax(0,1fr) auto;gap:10px 18px;align-items:center;padding:14px 18px;border-bottom:1px solid var(--rule)}',
      '.rq-pick-head h3{font-size:var(--t-md)}',
      '.rq-pick .list > li{padding:12px 18px}',
      '.rq-pick .list > li:first-child{padding-top:12px}',
      '.rq-rank{width:22px;font-weight:700;color:var(--ink-3);font-variant-numeric:tabular-nums;flex:none}',
      '.rq-none{padding:12px 18px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:var(--sheet-2);border-top:1px solid var(--rule);font-size:var(--t-sm)}',
      '.rq-hist .li-title{font-weight:500}',
      '.rq-to .who,.rq-alt .who,.rq-pick .who{display:flex;align-items:center;gap:10px;min-width:0;flex:1}',
      '@container app (max-width:760px){',
      '.rq-body{grid-template-columns:minmax(0,1fr)}',
      '.rq-foot{flex-direction:column;align-items:stretch}',
      '.rq-pick-head{grid-template-columns:minmax(0,1fr)}',
      '.rq-pick .list > li{flex-wrap:wrap}',
      '.rq-pick .list > li .btn{margin-left:34px}',
      '.rq-alt .list > li{flex-wrap:wrap}',
      '.rq-alt .list > li .btn{margin-left:38px}',
      '.rq-sh{width:150px}',
      '}',
    ].join('\n'),
  );

  var NOW = D.now.date + 'T' + D.now.time;

  function team(ctx) {
    return ctx.role === 'tl' ? ctx.me.team || ctx.me.position : null;
  }
  function inScope(ctx, sw) {
    var t = team(ctx);
    return !t || Q.shift(sw.shift).position === t;
  }
  /* swaps this person may decide: managers decide all of them, a team leader
     decides their own team's, but never one they're part of */
  function decides(ctx, sw) {
    if (sw.stage !== 'manager' || !inScope(ctx, sw)) return false;
    if (ctx.role === 'tl') return sw.from !== ctx.me.id && sw.to !== ctx.me.id;
    return true;
  }
  function actionable(ctx) {
    return D.swaps
      .filter(function (sw) {
        return decides(ctx, sw);
      })
      .sort(function (a, b) {
        return (
          Number(K.blocked(a)) - Number(K.blocked(b)) ||
          a.posted.localeCompare(b.posted)
        );
      });
  }
  function ownWaiting(ctx) {
    if (ctx.role !== 'tl') return [];
    return D.swaps.filter(function (sw) {
      return (
        sw.stage === 'manager' &&
        inScope(ctx, sw) &&
        (sw.from === ctx.me.id || sw.to === ctx.me.id)
      );
    });
  }
  function onStaff(ctx) {
    return D.swaps.filter(function (sw) {
      return (
        (sw.stage === 'owner' || sw.stage === 'posted') && inScope(ctx, sw)
      );
    });
  }
  function pickups() {
    return D.shifts
      .filter(function (s) {
        return !s.person && s.bids.length;
      })
      .sort(function (a, b) {
        return (a.date + a.start).localeCompare(b.date + b.start);
      });
  }
  function pair(sw) {
    return K.names([sw.from, sw.to].filter(Boolean));
  }
  function what(s) {
    return F.day(s.date) + ' ' + K.short(s);
  }
  function historyText(sw, ok) {
    var s = Q.shift(sw.shift);
    if (sw.kind === 'swap' && sw.offered) {
      var o = Q.shift(sw.offered);
      return (
        (ok ? 'Approved: ' : 'Declined: ') +
        MS.first(sw.from) +
        ' and ' +
        MS.first(sw.to) +
        (ok ? ' swapped ' : ' to swap ') +
        what(s) +
        ' and ' +
        what(o)
      );
    }
    return (
      (ok ? 'Approved: ' : 'Declined: ') +
      MS.first(sw.to) +
      (ok ? ' took ' : ' to take ') +
      MS.first(sw.from) +
      '’s ' +
      what(s)
    );
  }
  function addHistory(text) {
    D.swapHistory.unshift({
      text: text,
      by: MS.ctx.me.id,
      when: 'Today, ' + F.time(D.now.time),
      today: true,
    });
  }

  /* why the blocked swap breaks a rule, worded for the people who get the decline */
  function suggestedReason(sw) {
    var s = Q.shift(sw.shift);
    var r = K.check(sw.to, s);
    var rest = r.problems.filter(function (x) {
      return x.rule === 'rest';
    })[0];
    var text = rest
      ? 'This breaks the 10-hour rest rule: ' +
        MS.first(sw.to) +
        ' would have ' +
        rest.text.charAt(0).toLowerCase() +
        rest.text.slice(1) +
        '.'
      : K.failing(sw);
    var c = K.candidates(s, { exclude: [sw.to] });
    if (c.length)
      text +=
        ' ' +
        K.names(
          c.slice(0, 2).map(function (x) {
            return x.id;
          }),
        ) +
        (c.length === 1 ? ' is' : ' are') +
        ' free that morning and could take it.';
    return text;
  }

  /* ------------------------------------------------------------ swap card */
  function shiftsHtml(ctx, sw) {
    var s = Q.shift(sw.shift);
    if (sw.kind === 'swap' && sw.offered) {
      var o = Q.shift(sw.offered);
      return (
        '<div class="rq-shifts"><div class="rq-sh"><span class="rq-sh-l">' +
        esc(MS.first(sw.from)) +
        '’s now, ' +
        esc(MS.first(sw.to)) +
        ' takes it</span>' +
        ui.shift(s, { tag: 'div', meta: F.day(s.date) + ', ' + esc(s.label) }) +
        '</div>' +
        '<span class="rq-x">' +
        MS.icon('repeat') +
        '</span>' +
        '<div class="rq-sh"><span class="rq-sh-l">' +
        esc(MS.first(sw.to)) +
        '’s now, ' +
        esc(MS.first(sw.from)) +
        ' takes it</span>' +
        ui.shift(o, { tag: 'div', meta: F.day(o.date) + ', ' + esc(o.label) }) +
        '</div></div>'
      );
    }
    var wk = Q.hours(sw.to, { week: s.week });
    return (
      '<div class="rq-shifts"><div class="rq-sh"><span class="rq-sh-l">' +
      esc(MS.first(sw.from)) +
      '’s shift</span>' +
      ui.shift(s, { tag: 'div', meta: F.day(s.date) + ', ' + esc(s.label) }) +
      '</div>' +
      '<span class="rq-x">' +
      MS.icon('arrow-right') +
      '</span>' +
      '<div class="rq-to"><span class="rq-sh-l">Goes to</span>' +
      ui.who(sw.to, F.h(wk) + ' that week so far', { link: ctx.manager }) +
      '</div></div>'
    );
  }

  function alternatives(ctx, sw) {
    var s = Q.shift(sw.shift);
    var c = K.candidates(s, { exclude: [sw.to] }).slice(0, 3);
    var ro = MS.readOnly();
    return (
      '<div class="rq-alt" data-note="alt"><h4>Who could take it instead</h4>' +
      (c.length
        ? '<ul class="list">' +
          c
            .map(function (x) {
              return (
                '<li>' +
                ui.who(x.id, esc(K.why(s, x.r)), { link: ctx.manager }) +
                '<button class="btn sm" type="button" data-act="suggest" data-id="' +
                sw.id +
                '" data-person="' +
                x.id +
                '"' +
                (ro ? ' disabled' : '') +
                '>Ask ' +
                esc(MS.first(x.id)) +
                ' instead</button></li>'
              );
            })
            .join('') +
          '</ul><p class="small faint">This declines ' +
          esc(MS.first(sw.to)) +
          ' with the reason, and asks ' +
          (c.length === 1 ? esc(MS.first(c[0].id)) : 'them') +
          ' to take the shift. If they say yes, it comes back to you.</p>'
        : '<p class="small muted">Nobody else in ' +
          esc(s.position.toLowerCase()) +
          ' is free then without breaking a rule. Decline with the reason, and ' +
          esc(MS.first(sw.from)) +
          ' keeps the shift.</p>') +
      '</div>'
    );
  }

  function card(ctx, sw, first) {
    var block = K.blocked(sw);
    var ro = MS.readOnly();
    var me = ctx.me.id;
    var approveLabel = 'Your approval';
    var head =
      '<div class="rq-head"><span class="avs">' +
      ui.av(sw.from) +
      ui.av(sw.to) +
      '</span>' +
      '<div class="grow"><h3>' +
      esc(K.title(sw, me)) +
      '</h3><div class="small muted">' +
      (sw.kind === 'swap' ? 'Swap' : 'Giveaway') +
      ', asked ' +
      F.stamp(sw.posted) +
      '</div></div>' +
      (block
        ? ui.chip('Breaks a rule', 'pen', 'alert')
        : ui.chip('Passes every check', 'go', 'check')) +
      '</div>';
    var body =
      '<div class="rq-body"><div>' +
      shiftsHtml(ctx, sw) +
      K.note(sw) +
      '</div>' +
      '<div><div class="rq-label">Checks</div>' +
      K.checks(sw) +
      '</div></div>';
    var acts;
    if (block) {
      acts =
        '<div class="stack" style="gap:10px"><p class="rq-why" data-note="blocked">' +
        MS.icon('alert', 'sm') +
        '<span>Can’t be approved: it breaks the 10-hour rest rule. Decline it, or ask someone who’s free.</span></p>' +
        '<div class="rq-acts"><button class="btn primary" type="button" data-act="decline" data-id="' +
        sw.id +
        '"' +
        (ro ? ' disabled' : '') +
        '>Decline and explain</button></div></div>';
    } else {
      acts =
        '<div class="rq-acts"><button class="btn primary" type="button" data-act="approve" data-id="' +
        sw.id +
        '"' +
        (ro ? ' disabled' : '') +
        '>Approve swap</button>' +
        '<button class="btn" type="button" data-act="decline" data-id="' +
        sw.id +
        '"' +
        (ro ? ' disabled' : '') +
        '>Decline</button></div>';
    }
    return (
      '<article class="sheet rq-card"' +
      (first ? ' data-tour="swap-card"' : '') +
      ' aria-label="' +
      esc(K.title(sw, me)) +
      '">' +
      head +
      body +
      '<div class="rq-foot"><div' +
      (first ? ' data-note="tracker"' : '') +
      '>' +
      K.steps(sw, me, approveLabel) +
      '</div>' +
      acts +
      '</div>' +
      (block ? alternatives(ctx, sw) : '') +
      '</article>'
    );
  }

  function quietRow(ctx, sw, sub, link) {
    return (
      '<li><span class="avs">' +
      ui.av(sw.from, 'sm') +
      (sw.to ? ui.av(sw.to, 'sm') : '') +
      '</span><span class="li-main"><span class="li-title" style="display:block">' +
      esc(K.title(sw, ctx.me.id)) +
      '</span><span class="li-sub">' +
      sub +
      '</span></span>' +
      (link || '') +
      '</li>'
    );
  }

  function swapsTab(ctx) {
    var act = actionable(ctx);
    var own = ownWaiting(ctx);
    var waiting = onStaff(ctx);
    var t = team(ctx);
    var html =
      '<section class="rq-section" data-note="swap" aria-labelledby="rq-act-h"><div class="section-head"><h2 id="rq-act-h">' +
      (t ? 'Yours to approve' : 'Waiting for you') +
      (act.length ? ' (' + act.length + ')' : '') +
      '</h2><span class="sh-sub">Checked against the rest and hours rules</span></div>' +
      (act.length
        ? '<div class="rq-cards">' +
          act
            .map(function (sw, i) {
              return card(ctx, sw, i === 0);
            })
            .join('') +
          '</div>'
        : ui.empty(
            'No swaps waiting',
            'When someone asks to swap or give away a shift and the other person agrees, it lands here with the rule checks already done.',
          )) +
      (t
        ? '<p class="small faint">Swaps outside the ' +
          esc(t.toLowerCase()) +
          ' team go to ' +
          esc(MS.first('jordan')) +
          '.</p>'
        : '') +
      '</section>';
    /* swaps the team-leader rule approved on its own: shown so nobody is surprised, reversible until the shift starts */
    var autos = D.swaps.filter(function (sw) {
      if (!sw.auto || sw.stage !== 'done') return false;
      if (ctx.role === 'tl')
        return (
          Q.shift(sw.shift).position === t &&
          sw.from !== ctx.me.id &&
          sw.to !== ctx.me.id
        );
      return true;
    });
    if (autos.length) {
      html +=
        '<section class="rq-section" data-note="auto" data-tour="auto-approved" aria-labelledby="rq-auto-h"><div class="section-head"><h2 id="rq-auto-h">Approved automatically</h2><span class="sh-sub">' +
        (ctx.role === 'tl' ? 'Your team' : 'Team-leader rule') +
        '</span></div><ul class="list rq-quiet">' +
        autos
          .map(function (sw) {
            var s0 = Q.shift(sw.shift);
            var started =
              s0.date + 'T' + s0.start <= D.now.date + 'T' + D.now.time;
            return quietRow(
              ctx,
              sw,
              'Approved ' +
                F.stamp(sw.decided) +
                '. It’s a ' +
                esc(s0.position.toLowerCase()) +
                ' swap and every check passed, so it didn’t need anyone. ' +
                (started
                  ? 'The shift has started.'
                  : 'It can be reversed until the shift starts.'),
              started || MS.readOnly()
                ? ''
                : '<button class="btn sm" type="button" data-act="reverse-auto" data-id="' +
                    sw.id +
                    '">Reverse</button>',
            );
          })
          .join('') +
        '</ul></section>';
    }
    if (own.length) {
      html +=
        '<section class="rq-section" data-note="own" aria-labelledby="rq-own-h"><div class="section-head"><h2 id="rq-own-h">Your own request</h2></div><ul class="list rq-quiet">' +
        own
          .map(function (sw) {
            return quietRow(
              ctx,
              sw,
              (K.blocked(sw) ? esc(K.failing(sw)) + ' ' : '') +
                esc(MS.first('jordan')) +
                ' decides on swaps you’re part of.',
              '<a class="btn sm" href="' +
                MS.link('market') +
                '">See it in Swaps</a>',
            );
          })
          .join('') +
        '</ul></section>';
    }
    if (waiting.length) {
      html +=
        '<section class="rq-section" data-note="waiting" aria-labelledby="rq-wait-h"><div class="section-head"><h2 id="rq-wait-h">Waiting on staff</h2><span class="sh-sub">Nothing to do yet</span></div><ul class="list rq-quiet">' +
        waiting
          .map(function (sw) {
            var p = K.parties(sw);
            return quietRow(
              ctx,
              sw,
              (p.init === ctx.me.id ? 'You' : esc(MS.first(p.init))) +
                ' asked ' +
                F.stamp(sw.posted) +
                '. Waiting on ' +
                (p.acc ? esc(MS.first(p.acc)) : 'someone') +
                ' to say yes, then it comes to ' +
                (ctx.role === 'tl' &&
                (sw.from === ctx.me.id || sw.to === ctx.me.id)
                  ? esc(MS.first('jordan'))
                  : 'you') +
                '.',
            );
          })
          .join('') +
        '</ul></section>';
    }
    return html;
  }

  /* ------------------------------------------------------------ pickups */
  function pendingGain(pid, s) {
    var hit = null;
    D.swaps.forEach(function (sw) {
      if (hit || !K.live(sw)) return;
      var gain =
        sw.to === pid
          ? Q.shift(sw.shift)
          : sw.kind === 'swap' && sw.from === pid && sw.offered
            ? Q.shift(sw.offered)
            : null;
      if (!gain || gain.date !== s.date) return;
      if (K.startAt(gain) < K.endAt(s) && K.endAt(gain) > K.startAt(s))
        hit = { sw: sw, shift: gain };
    });
    return hit;
  }
  function bidNote(c, s) {
    if (!c.r.ok) return esc(c.r.problems[0].text) + ', so can’t take it';
    var parts = [F.h(c.r.week - F.hours(s)) + ' that week so far'];
    if (c.r.fit === 1) parts.push('prefers not to work then');
    if (c.r.fit === 0) parts.push('outside their availability');
    var txt = parts.join(', ') + '.';
    var g = pendingGain(c.id, s);
    if (g)
      txt +=
        ' Also waiting on a swap into ' +
        esc(MS.first(g.shift.person)) +
        '’s ' +
        what(g.shift) +
        ', which overlaps.';
    return txt.charAt(0).toUpperCase() + txt.slice(1);
  }
  function pickupCard(ctx, s, flags) {
    var ranked = s.bids
      .map(function (b) {
        return { id: b, r: K.check(b, s) };
      })
      .sort(function (a, b) {
        return (
          Number(b.r.ok) - Number(a.r.ok) ||
          Number(!!pendingGain(a.id, s)) - Number(!!pendingGain(b.id, s)) ||
          a.r.week - b.r.week
        );
      });
    var okCount = ranked.filter(function (c) {
      return c.r.ok;
    }).length;
    var draft = s.state === 'draft';
    var ro = MS.readOnly();
    var noteAttr = '';
    if (!flags.pickup) {
      noteAttr = ' data-note="pickup"';
      flags.pickup = true;
    }
    var rows = ranked
      .map(function (c, i) {
        var attr = '';
        if (!c.r.ok && !flags.ineligible) {
          attr = ' data-note="ineligible"';
          flags.ineligible = true;
        }
        return (
          '<li' +
          attr +
          '><span class="rq-rank">' +
          (c.r.ok ? i + 1 : '–') +
          '</span>' +
          ui.who(c.id, bidNote(c, s), { link: ctx.manager }) +
          (c.r.ok
            ? '<button class="btn sm' +
              (i === 0 ? ' primary' : '') +
              '" type="button" data-act="assign" data-id="' +
              s.id +
              '" data-person="' +
              c.id +
              '"' +
              (ro ? ' disabled' : '') +
              '>Give it to ' +
              esc(MS.first(c.id)) +
              '</button>'
            : '') +
          '</li>'
        );
      })
      .join('');
    var pencilAttr = '';
    if (draft && !flags.pencil) {
      pencilAttr = ' data-note="pencil"';
      flags.pencil = true;
    }
    return (
      '<article class="sheet rq-pick"' +
      noteAttr +
      ' aria-label="' +
      esc(F.day(s.date) + ', ' + s.label) +
      '">' +
      '<div class="rq-pick-head">' +
      ui.shift(s, { tag: 'div', meta: draft ? 'Open, in pencil' : 'Open' }) +
      '<div><h3>' +
      F.dayLong(s.date) +
      ', ' +
      esc(s.label.toLowerCase()) +
      '</h3><div class="small muted"' +
      pencilAttr +
      '>' +
      esc(s.position) +
      ', ' +
      K.hours(F.hours(s)) +
      '. ' +
      (draft
        ? 'Next week’s draft: whoever you choose is pencilled in and sees it when the week is published.'
        : 'Published. Whoever you choose is told straight away.') +
      '</div></div>' +
      '<span class="small faint">' +
      (s.bids.length === 1
        ? '1 person asked'
        : s.bids.length + ' people asked') +
      '</span></div>' +
      '<ul class="list">' +
      rows +
      '</ul>' +
      (okCount
        ? ''
        : '<div class="rq-none"><span>No one who asked can take it. Leave it open for others to ask, or fill it from the roster.</span><a class="btn sm" href="' +
          MS.link('roster', draft ? 'next' : 'this') +
          '">Open the roster</a></div>') +
      '</article>'
    );
  }
  function pickupsTab(ctx) {
    var list = pickups();
    var flags = {};
    var openNoBids = D.shifts.filter(function (s) {
      return !s.person && !s.bids.length;
    }).length;
    return (
      '<section class="rq-section" aria-labelledby="rq-pick-h"><div class="section-head"><h2 id="rq-pick-h">Open shifts people have asked for</h2><span class="sh-sub">Soonest first. People who can take it come first, then the fewest hours</span></div>' +
      (list.length
        ? '<div class="rq-cards">' +
          list
            .map(function (s) {
              return pickupCard(ctx, s, flags);
            })
            .join('') +
          '</div>'
        : ui.empty(
            'No one is asking for open shifts',
            'When staff ask for an open shift it shows up here, with their hours that week and anything that stops them taking it.',
            '<a class="btn" href="' +
              MS.link('roster') +
              '">Open the roster</a>',
          )) +
      (openNoBids
        ? '<p class="small faint">' +
          openNoBids +
          ' other open ' +
          (openNoBids === 1 ? 'shift has' : 'shifts have') +
          ' no one asking yet. Fill open shifts on the roster suggests someone for each.</p>'
        : '') +
      '</section>'
    );
  }

  /* ------------------------------------------------------------ history */
  function historyTab() {
    var list = D.swapHistory;
    return (
      '<section class="rq-section" aria-labelledby="rq-hist-h"><div class="section-head"><h2 id="rq-hist-h">Decided</h2><span class="sh-sub">Newest first</span></div>' +
      (list.length
        ? '<ul class="list rq-hist" data-note="history">' +
          list
            .map(function (h) {
              var m = /^(Approved|Declined|Given|Pencilled in): /.exec(h.text);
              var kind = m ? m[1] : '';
              var text = m ? h.text.slice(m[0].length) : h.text;
              var chip =
                kind === 'Declined' || kind === 'Pencilled in'
                  ? ui.chip(kind, 'line')
                  : kind
                    ? ui.chip(kind, 'go', 'check')
                    : '';
              return (
                '<li class="' +
                (kind === 'Declined' ? 'declined' : '') +
                '"><span class="li-main"><span class="li-title" style="display:block">' +
                esc(text) +
                '</span><span class="li-sub">' +
                (h.by === 'auto'
                  ? 'Approved automatically, every check passed'
                  : esc(MS.name(h.by))) +
                ', ' +
                esc(h.when) +
                '</span></span>' +
                chip +
                '</li>'
              );
            })
            .join('') +
          '</ul>'
        : ui.empty(
            'Nothing decided yet',
            'Approved and declined swaps, and who got each open shift, are kept here.',
          )) +
      '</section>'
    );
  }

  function tabOf(ctx) {
    if (ctx.p1 === 'history') return 'history';
    if (ctx.p1 === 'pickups' && ctx.manager) return 'pickups';
    return 'swaps';
  }

  MS.page('requests', {
    roles: ['admin', 'manager', 'tl'],
    title: 'Requests',
    whyHidden:
      'Staff ask for swaps and open shifts on the Swaps page. Requests is where a manager or team leader decides on them.',
    render: function (ctx) {
      var tab = tabOf(ctx);
      var t = team(ctx);
      var items = [
        {
          key: 'swaps',
          label: 'Swaps',
          count: actionable(ctx).length,
          href: MS.link('requests'),
        },
      ];
      if (ctx.manager)
        items.push({
          key: 'pickups',
          label: 'Open shift pickups',
          count: pickups().length,
          href: MS.link('requests', 'pickups'),
        });
      items.push({
        key: 'history',
        label: 'History',
        count: D.swapHistory.length,
        href: MS.link('requests', 'history'),
      });
      var body =
        tab === 'pickups'
          ? pickupsTab(ctx)
          : tab === 'history'
            ? historyTab()
            : swapsTab(ctx);
      return (
        '<div class="page">' +
        ui.ph({
          title: 'Requests',
          sub: t
            ? 'Swaps in the ' +
              esc(t.toLowerCase()) +
              ' team that need a yes or no. Each one has been checked against the rest and hours rules before it gets here.'
            : 'Swaps and open-shift pickups that need a yes or no. Each one has been checked against the rest and hours rules before it gets here.',
        }) +
        (MS.readOnly()
          ? '<div style="margin-bottom:16px">' +
            ui.callout(
              '',
              'lock',
              'Read-only',
              'The subscription ended on ' +
                esc(D.billing.cancelledOn) +
                '. You can see every request, but nothing can be approved, declined or given out until it restarts.' +
                (ctx.role === 'admin'
                  ? ''
                  : ' ' + esc(MS.name('tess')) + ' can restart it.'),
              ctx.role === 'admin'
                ? '<a class="btn sm" href="' +
                    MS.link('billing') +
                    '">Restart subscription</a>'
                : '',
            ) +
            '</div>'
          : '') +
        '<div data-note="tabs">' +
        ui.tabs(items, tab) +
        '</div>' +
        body +
        '</div>'
      );
    },
    mount: function (ctx, view) {
      if (view.querySelector('[data-tour="auto-approved"]') && MS.tour)
        MS.tour.mark('auto-seen');
    },
    actions: {
      'reverse-auto': function (ctx, el) {
        var sw = Q.swap(el.getAttribute('data-id'));
        var sh = Q.shift(sw.shift);
        sh.person = sw.from;
        sw.stage = 'reversed';
        D.swapHistory.unshift({
          text:
            'Declined: ' +
            MS.first(sw.to) +
            ' taking ' +
            MS.first(sw.from) +
            '’s ' +
            F.day(sh.date) +
            ' ' +
            sh.label.toLowerCase() +
            ', reversed after it was approved automatically',
          by: ctx.me.id,
          when: 'Today, ' + F.time(D.now.time),
          today: true,
        });
        MS.render();
        MS.toast(
          'Reversed. ' +
            MS.first(sw.from) +
            ' has the shift back, and both have been told.',
        );
      },
      approve: function (ctx, el) {
        if (MS.readOnly()) return;
        var sw = Q.swap(el.getAttribute('data-id'));
        if (!sw || K.blocked(sw)) return;
        var s = Q.shift(sw.shift);
        var o = sw.kind === 'swap' && sw.offered ? Q.shift(sw.offered) : null;
        var before = {
          stage: sw.stage,
          person: s.person,
          swap: s.swap,
          oPerson: o ? o.person : null,
          oSwap: o ? o.swap : null,
          bids: [],
        };
        if (o) {
          var tmp = s.person;
          s.person = o.person;
          o.person = tmp;
          o.swap = null;
        } else {
          s.person = sw.to;
        }
        s.swap = null;
        sw.stage = 'done';
        sw.decidedBy = ctx.me.id;
        /* a bid that now clashes with the shift someone just took is withdrawn */
        D.shifts.forEach(function (x) {
          if (x.person || !x.bids.length) return;
          x.bids.slice().forEach(function (b) {
            if (b !== s.person && !(o && b === o.person)) return;
            var clash = K.check(b, x).problems.some(function (p) {
              return p.rule === 'clash';
            });
            if (clash) {
              before.bids.push({ shift: x, person: b, at: x.bids.indexOf(b) });
              x.bids.splice(x.bids.indexOf(b), 1);
            }
          });
        });
        addHistory(historyText(sw, true));
        MS.render();
        MS.toast('Approved. ' + pair(sw) + ' have been told.', function () {
          sw.stage = before.stage;
          s.person = before.person;
          s.swap = before.swap;
          if (o) {
            o.person = before.oPerson;
            o.swap = before.oSwap;
          }
          before.bids.forEach(function (b) {
            b.shift.bids.splice(b.at, 0, b.person);
          });
          D.swapHistory.shift();
          MS.render();
        });
        if (MS.tour) MS.tour.mark('swap-decided');
      },
      decline: function (ctx, el) {
        if (MS.readOnly()) return;
        var sw = Q.swap(el.getAttribute('data-id'));
        if (!sw) return;
        var pre = K.blocked(sw) ? suggestedReason(sw) : '';
        MS.modal({
          title: K.blocked(sw) ? 'Decline and explain' : 'Decline this swap',
          sub: esc(K.title(sw, ctx.me.id)),
          body:
            '<div class="field"><label for="rq-reason">Reason</label><textarea class="textarea" id="rq-reason" aria-describedby="rq-reason-hint rq-reason-err" required>' +
            esc(pre) +
            '</textarea>' +
            '<span class="f-hint" id="rq-reason-hint">' +
            esc(pair(sw)) +
            ' both see this, so they know what to try next.' +
            (pre ? ' It’s written for you; change it if you like.' : '') +
            '</span>' +
            '<span class="rq-err" id="rq-reason-err" role="alert" hidden>Add a reason before declining. ' +
            esc(pair(sw)) +
            ' see it, and it helps them sort out the shift another way.</span></div>',
          foot:
            '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="decline-go" data-id="' +
            sw.id +
            '">Decline swap</button>',
        });
      },
      'decline-go': function (ctx, el) {
        var sw = Q.swap(el.getAttribute('data-id'));
        var box = document.getElementById('rq-reason');
        var reason = box ? box.value.trim() : '';
        if (!reason) {
          var err = document.getElementById('rq-reason-err');
          if (err) err.hidden = false;
          if (box) {
            box.setAttribute('aria-invalid', 'true');
            box.focus();
          }
          return;
        }
        var s = Q.shift(sw.shift);
        sw.stage = 'declined';
        sw.reason = reason;
        sw.decidedBy = ctx.me.id;
        s.swap = null;
        if (sw.offered) Q.shift(sw.offered).swap = null;
        D.issues.forEach(function (i) {
          if (
            i.source === 'Swap request' &&
            i.person === sw.to &&
            i.date === s.date
          )
            i.open = false;
        });
        addHistory(historyText(sw, false) + '. ' + reason);
        MS.closeLayer();
        MS.render();
        MS.toast('Declined. ' + pair(sw) + ' have been told why.');
        if (MS.tour) MS.tour.mark('swap-decided');
      },
      suggest: function (ctx, el) {
        if (MS.readOnly()) return;
        var sw = Q.swap(el.getAttribute('data-id'));
        var pid = el.getAttribute('data-person');
        if (!sw || !pid) return;
        var s = Q.shift(sw.shift);
        var reason =
          suggestedReason(sw).replace(
            / [^.]* free that morning and could take it\.$/,
            '',
          ) +
          ' ' +
          MS.first(pid) +
          ' has been asked instead.';
        sw.stage = 'declined';
        sw.reason = reason;
        sw.decidedBy = ctx.me.id;
        D.issues.forEach(function (i) {
          if (
            i.source === 'Swap request' &&
            i.person === sw.to &&
            i.date === s.date
          )
            i.open = false;
        });
        var n = {
          id: 'sw' + (D.swaps.length + 1) + 'r',
          kind: 'giveaway',
          shift: s.id,
          from: sw.from,
          to: pid,
          note: null,
          stage: 'posted',
          posted: NOW,
          askedBy: ctx.me.id,
          checks: K.checksFor(pid, s),
        };
        D.swaps.push(n);
        s.swap = n.id;
        addHistory(
          historyText(sw, false) + '. ' + MS.first(pid) + ' asked instead',
        );
        MS.render();
        MS.toast(
          'Declined, and ' +
            MS.first(pid) +
            ' has been asked. ' +
            MS.first(sw.from) +
            ' and ' +
            MS.first(sw.to) +
            ' have been told why.',
        );
        if (MS.tour) MS.tour.mark('swap-decided');
      },
      assign: function (ctx, el) {
        if (MS.readOnly()) return;
        var s = Q.shift(el.getAttribute('data-id'));
        var pid = el.getAttribute('data-person');
        if (!s || s.person) return;
        var bids = s.bids.slice();
        var others = bids.filter(function (b) {
          return b !== pid;
        });
        var draft = s.state === 'draft';
        s.person = pid;
        s.bids = [];
        D.swapHistory.unshift({
          text:
            (draft ? 'Pencilled in: ' : 'Given: ') +
            F.day(s.date) +
            ' ' +
            s.label.toLowerCase() +
            ' to ' +
            MS.first(pid),
          by: ctx.me.id,
          when: 'Today, ' + F.time(D.now.time),
          today: true,
        });
        MS.render();
        MS.toast(
          draft
            ? MS.first(pid) +
                ' is pencilled in for ' +
                F.day(s.date) +
                ' and sees it when next week is published.'
            : MS.first(pid) +
                ' gets the shift.' +
                (others.length
                  ? ' ' +
                    K.names(others) +
                    (others.length === 1 ? ' has' : ' have') +
                    ' been told it’s gone.'
                  : ''),
          function () {
            s.person = null;
            s.bids = bids;
            D.swapHistory.shift();
            MS.render();
          },
        );
      },
    },
    notes: function (ctx) {
      var tab = tabOf(ctx);
      var tabsNote = ctx.manager
        ? {
            at: '[data-note="tabs"]',
            title: 'One queue instead of two screens',
            body: 'Approving trades and approving bids used to be separate pages. Both are "someone wants a shift changed, you decide", so they’re now tabs in one Requests queue, with one count in the navigation.',
          }
        : {
            at: '[data-note="tabs"]',
            title: 'No pickups tab for team leaders',
            body: 'Choosing who gets an open shift affects hours and wages across the café, so it stays with managers. A team leader’s Requests is swaps in their team, and the history.',
          };
      if (tab === 'history') {
        var notes = [
          tabsNote,
          {
            at: '[data-note="history"]',
            title: 'A record of every decision',
            body: 'Who decided, when, and what changed hands. Useful when someone says they never agreed to a swap, or asks why they didn’t get a shift.',
          },
        ];
        if (
          D.swapHistory.some(function (h) {
            return /^Declined/.test(h.text);
          })
        )
          notes.push({
            at: '.rq-hist li.declined',
            title: 'Declines keep their reason',
            body: 'A decline always has a reason, and the reason stays on the record. Approvals don’t need one: the checks they passed are the reason.',
          });
        else
          notes.push({
            at: '.tabs',
            title: 'History is shared',
            body: 'Managers and team leaders see the same record, so a decision made on the floor is visible in the office.',
          });
        return notes;
      }
      if (tab === 'pickups') {
        var list = pickups();
        var n = [
          tabsNote,
          {
            at: '[data-note="pickup"]',
            title: 'Ranked, with one fact each',
            body: 'People asking are listed in the order a manager would probably choose: those who can take it first, then the fewest hours that week. Each name carries the one fact that matters for this shift.',
          },
        ];
        var hasIneligible = list.some(function (s) {
          return s.bids.some(function (b) {
            return !K.check(b, s).ok;
          });
        });
        if (hasIneligible)
          n.push({
            at: '[data-note="ineligible"]',
            title: 'Say who can’t, and why',
            body: 'Ben asked for Thu 8 Oct, but his last day is Sun 4 Oct. His request isn’t hidden: it says why it can’t go to him, so nobody wonders whether he was overlooked.',
          });
        if (
          list.some(function (s) {
            return s.state === 'draft';
          })
        )
          n.push({
            at: '[data-note="pencil"]',
            title: 'Next week’s pickups go in pencil',
            body: 'Giving someone a shift on next week’s draft pencils them in, like any other change to the draft. They hear about it when the week is published, not before.',
          });
        if (n.length < 3)
          n.push({
            at: '.page h1',
            title: 'Pickups and swaps, one page',
            body: 'Both tabs share one count in the navigation, so a manager has one place to check, not two.',
          });
        return n;
      }
      var out = [];
      var act = actionable(ctx);
      if (ctx.role === 'tl') {
        out.push({
          at: '[data-note="auto"]',
          title: 'Passing swaps approve themselves',
          body: 'A floor swap that passes every check doesn’t wait for anyone: it’s approved straight away and listed here, and Sam can reverse it until the shift starts. Only swaps that need judgement reach a person.',
        });
        out.push({
          at: '[data-note="swap"]',
          title: 'Team leaders approve inside their team',
          body: 'Floor swaps that pass every check approve themselves; anything that needs a decision inside the floor team comes to Sam. Anything outside it goes to Jordan, and the page says so instead of leaving him to wonder where it went.',
        });
        if (ownWaiting(ctx).length)
          out.push({
            at: '[data-note="own"]',
            title: 'Nobody approves their own swap',
            body: 'Sam’s request to give his Saturday open to Grace is a floor swap, but he’s part of it, so Jordan decides. It sits here without buttons so the count in the navigation adds up.',
          });
      } else {
        out.push({
          at: '[data-note="swap"]',
          title: 'Checks first, decision second',
          body: 'Every request arrives with its checks done: free that day, same position, 10 hours rest either side and hours for the month. The manager reads a result instead of opening the roster to work it out.',
        });
      }
      if (act.length)
        out.push({
          at: '[data-note="tracker"]',
          title: 'Where it’s up to',
          body: 'Posted, accepted, approved, done. Staff see the same four steps on their side, so "has Jordan seen my swap?" has an answer without having to ask.',
        });
      if (act.some(K.blocked)) {
        out.push({
          at: '[data-note="blocked"]',
          title: 'A swap that breaks a rule can’t be approved',
          body: 'Grace would get 8.5 hours rest. There’s no Approve button to press by mistake: declining is the main action, the reason is written for you, and the people who could take the shift instead are listed underneath.',
        });
        out.push({
          at: '[data-note="alt"]',
          title: 'Offer a way forward',
          body: 'A decline on its own leaves Sam with a shift he can’t work. Asking Priya, who is free and well rested, turns a no into a fix in one click.',
        });
      }
      if (onStaff(ctx).length)
        out.push({
          at: '[data-note="waiting"]',
          title: 'Waiting on staff, but visible',
          body: 'Swaps still waiting on the other person aren’t yours to act on yet. They sit in a quiet list with no buttons, so you know they’re coming.',
        });
      if (out.length < 3) out.push(tabsNote);
      return out.slice(0, 6);
    },
  });
})();
