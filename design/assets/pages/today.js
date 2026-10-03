/* Today. The home screen, and the place the roles differ most. Staff see
   their next shift first, then a short to-do list with a deadline on every
   item. Managers and the owner see who is on the floor right now and one
   ordered list of what needs them. Team leaders see their team's day, the
   swaps they can approve and their own next shift.
   This file also holds the shift rule checks (MS.shiftKit) that Requests and
   Swaps reuse, so all three pages agree on who can take a shift. */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var F = MS.fmt;
  var Q = MS.q;
  var ui = MS.ui;
  var esc = MS.esc;

  /* ------------------------------------------------------------ shared shift rules
     today.js loads before requests.js and market.js, so the kit is defined
     here once. The guard keeps a second definition from replacing it. */
  MS.shiftKit =
    MS.shiftKit ||
    (function () {
      var R = D.rules;
      var DOWS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      var MONTHS = [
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

      function minutes(t) {
        var p = t.split(':');
        return +p[0] * 60 + +p[1];
      }
      function endOfDay(s) {
        var a = minutes(s.start);
        var b = minutes(s.end);
        return b <= a ? b + 1440 : b;
      }
      /* minutes from midnight today, so shifts on different days compare */
      function startAt(s) {
        return F.daysFrom(s.date) * 1440 + minutes(s.start);
      }
      function endAt(s) {
        return F.daysFrom(s.date) * 1440 + endOfDay(s);
      }
      function nowAt() {
        return minutes(D.now.time);
      }
      function started(s) {
        return startAt(s) <= nowAt();
      }
      function finished(s) {
        return endAt(s) <= nowAt();
      }
      function hours(n) {
        var t = F.h(n).slice(0, -1);
        return t + (t === '1' ? ' hour' : ' hours');
      }
      function monthName(date) {
        return MONTHS[+date.slice(5, 7) - 1];
      }
      /* "Close, floor" -> "close", "Bar (needs RSA)" -> "bar" */
      function short(s) {
        return s.label
          .split(',')[0]
          .replace(/\s*\(.*\)$/, '')
          .toLowerCase();
      }
      function dayIndex(date) {
        return DOWS.indexOf(F.dow(date));
      }
      /* 2 available, 1 prefer not, 0 can't, null when there's no pattern */
      function fit(pid, s) {
        var a = D.availability[pid];
        if (!a || !a.pattern) return null;
        var row = a.pattern[dayIndex(s.date)];
        var from = Math.max(0, Math.floor(minutes(s.start) / 60) - 6);
        var to = Math.min(17, Math.ceil(endOfDay(s) / 60) - 6);
        var worst = 2;
        for (var i = from; i < to; i++) worst = Math.min(worst, row[i]);
        return worst;
      }

      /* Could this person work this shift? Checks the same rules the roster
         enforces: availability on the day, position, RSA for the bar, clashes,
         10 hours rest between days, 12 hours a day and 152 hours a month.
         opts.skip lists shifts to leave out (the one they give away in a swap). */
      function check(pid, s, opts) {
        opts = opts || {};
        var skip = [s.id].concat(opts.skip || []);
        var p = MS.person(pid);
        var own = F.hours(s);
        var out = {
          ok: false,
          problems: [],
          prev: null,
          next: null,
          restBefore: null,
          restAfter: null,
          day: own,
          week: own,
          month: own,
          fit: fit(pid, s),
        };
        if (!p) return out;
        var un = MS.unavailable(pid, s.date);
        if (un) {
          out.problems.push({
            rule: 'unavailable',
            text:
              un === 'Unavailable'
                ? 'Marked ' + F.day(s.date) + ' as unavailable'
                : un === 'Not ready yet'
                  ? 'Still onboarding, starts ' + F.day(p.start)
                  : 'Last day is ' + F.day(p.lastDay),
          });
        }
        if (p.position !== s.position)
          out.problems.push({
            rule: 'position',
            text:
              'Works ' +
              p.position.toLowerCase() +
              ', not ' +
              s.position.toLowerCase(),
          });
        if (
          s.needsRsa &&
          !(p.certs || []).some(function (c) {
            return c.kind === 'RSA';
          })
        )
          out.problems.push({
            rule: 'rsa',
            text: 'Needs an RSA card for the bar',
          });
        var s0 = startAt(s);
        var e0 = endAt(s);
        var clash = null;
        D.shifts.forEach(function (o) {
          if (o.person !== pid || skip.indexOf(o.id) !== -1) return;
          var a = startAt(o);
          var b = endAt(o);
          var h = F.hours(o);
          if (o.week === s.week) out.week += h;
          if (o.date.slice(0, 7) === s.date.slice(0, 7)) out.month += h;
          if (o.date === s.date) out.day += h;
          if (a < e0 && b > s0) {
            clash = o;
            return;
          }
          /* a split shift on the same day counts towards the day, not the rest rule */
          if (o.date === s.date) return;
          if (b <= s0 && (!out.prev || b > endAt(out.prev))) out.prev = o;
          if (a >= e0 && (!out.next || a < startAt(out.next))) out.next = o;
        });
        out.clash = clash;
        if (clash)
          out.problems.push({
            rule: 'clash',
            text: 'Already working ' + F.range(clash) + ' that day',
          });
        if (out.prev) out.restBefore = (s0 - endAt(out.prev)) / 60;
        if (out.next) out.restAfter = (startAt(out.next) - e0) / 60;
        if (out.restBefore !== null && out.restBefore < R.minRest)
          out.problems.push({
            rule: 'rest',
            text:
              'Only ' +
              hours(out.restBefore) +
              ' rest after finishing ' +
              F.dowLong(out.prev.date) +
              ' at ' +
              F.time(out.prev.end),
          });
        if (out.restAfter !== null && out.restAfter < R.minRest)
          out.problems.push({
            rule: 'rest',
            text:
              'Only ' +
              hours(out.restAfter) +
              ' rest before starting ' +
              F.dowLong(out.next.date) +
              ' at ' +
              F.time(out.next.start),
          });
        if (!clash && out.day > R.maxDay)
          out.problems.push({
            rule: 'day',
            text:
              hours(out.day) +
              ' that day, over the ' +
              R.maxDay +
              '-hour limit',
          });
        if (out.month > R.maxMonth)
          out.problems.push({
            rule: 'month',
            text:
              hours(out.month) +
              ' in ' +
              monthName(s.date) +
              ', over the ' +
              R.maxMonth +
              '-hour limit',
          });
        out.ok = !out.problems.length;
        return out;
      }

      /* who could take a shift instead, fewest hours that week first.
         Managers and the owner are left out: they're the ones deciding. */
      function candidates(s, opts) {
        opts = opts || {};
        var exclude = opts.exclude || [];
        return D.people
          .filter(function (p) {
            return (
              p.position === s.position &&
              p.id !== s.person &&
              exclude.indexOf(p.id) === -1 &&
              p.role !== 'admin' &&
              p.role !== 'manager'
            );
          })
          .map(function (p) {
            return { id: p.id, r: check(p.id, s) };
          })
          .filter(function (c) {
            return c.r.ok;
          })
          .sort(function (a, b) {
            return a.r.week - b.r.week;
          });
      }

      /* one line on why someone fits: "Free on Saturday, 14.5 hours rest after Friday. 38.5h that week with it." */
      function why(s, r) {
        var parts = [];
        parts.push(
          r.day === F.hours(s)
            ? 'Free on ' + F.dowLong(s.date)
            : 'Also works that day, ' + F.h(r.day) + ' in total',
        );
        if (r.restBefore !== null && r.restBefore < 24)
          parts.push(
            hours(r.restBefore) + ' rest after ' + F.dowLong(r.prev.date),
          );
        return (
          parts.join(', ') +
          '. ' +
          F.h(r.week) +
          ' that week with it' +
          (r.fit === 1 ? ', and prefers not to work then.' : '.')
        );
      }

      function names(ids, you) {
        var list = ids.map(function (id) {
          return id === you ? 'you' : MS.first(id);
        });
        if (list.length < 2) return list.join('');
        return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
      }

      /* the person who started it, and the person who has to say yes.
         askedBy is set when a manager asks someone on the owner's behalf. */
      function parties(sw) {
        if (sw.askedBy) return { init: sw.askedBy, acc: sw.to || null };
        var init = sw.noteBy || sw.from;
        return { init: init, acc: init === sw.from ? sw.to || null : sw.from };
      }

      function title(sw, viewer) {
        var s = Q.shift(sw.shift);
        function who(pid) {
          return pid === viewer ? 'you' : MS.first(pid);
        }
        function whose(pid) {
          return pid === viewer ? 'your' : MS.first(pid) + '’s';
        }
        function what(sh) {
          return F.day(sh.date) + ' ' + short(sh);
        }
        function cap(t) {
          return t.charAt(0).toUpperCase() + t.slice(1);
        }
        if (sw.kind === 'swap' && sw.offered && sw.to) {
          return (
            cap(who(sw.from)) +
            ' and ' +
            who(sw.to) +
            ' swap ' +
            what(s) +
            ' for ' +
            what(Q.shift(sw.offered))
          );
        }
        if (sw.to)
          return (
            cap(who(sw.to)) +
            (sw.to === viewer ? ' take ' : ' takes ') +
            whose(sw.from) +
            ' ' +
            what(s)
          );
        return (
          cap(whose(sw.from)) +
          ' ' +
          what(s) +
          (sw.kind === 'swap' ? ', up for a swap' : ', up for grabs')
        );
      }

      function blocked(sw) {
        return (sw.checks || []).some(function (c) {
          return c.ok === false;
        });
      }
      function failing(sw) {
        var c = (sw.checks || []).filter(function (x) {
          return x.ok === false;
        })[0];
        return c ? c.text : '';
      }
      /* a { hoursFor } check becomes "Ruby: 35 of 152 hours in October after this" */
      function checkLine(c, sw) {
        if (!c.hoursFor) return { ok: c.ok, text: c.text };
        var s = Q.shift(sw.shift);
        var n =
          Q.hours(c.hoursFor, { month: s.date.slice(0, 7) }) +
          (s.person === c.hoursFor ? 0 : F.hours(s));
        return {
          ok: n <= R.maxMonth,
          text:
            MS.first(c.hoursFor) +
            ': ' +
            F.h(n).slice(0, -1) +
            ' of ' +
            R.maxMonth +
            ' hours in ' +
            monthName(s.date) +
            ' after this',
        };
      }
      function checks(sw) {
        return (
          '<ul class="kit-checks">' +
          (sw.checks || [])
            .map(function (c) {
              var line = checkLine(c, sw);
              return (
                '<li class="' +
                (line.ok ? 'ok' : 'bad') +
                '">' +
                MS.icon(line.ok ? 'check' : 'alert', 'sm') +
                '<span>' +
                esc(line.text) +
                '<span class="sr">' +
                (line.ok ? ', passes' : ', breaks a rule') +
                '</span></span></li>'
              );
            })
            .join('') +
          '</ul>'
        );
      }

      /* Floor swaps that don't involve Sam can be approved by him or Jordan */
      function approver(sw) {
        var s = Q.shift(sw.shift);
        var lead = D.people.filter(function (p) {
          return p.role === 'tl' && p.team === s.position;
        })[0];
        if (
          lead &&
          sw.from !== lead.id &&
          sw.to !== lead.id &&
          D.rules.swapApprover === 'manager-or-lead'
        )
          return lead.first + ' or ' + MS.first('jordan');
        return MS.first('jordan');
      }

      /* the four-step tracker: posted, accepted, approved, done */
      function steps(sw, viewer, approveLabel) {
        var at = { posted: 1, owner: 1, manager: 2, done: 4 }[sw.stage];
        if (at === undefined) return '';
        var p = parties(sw);
        var second =
          at > 1
            ? p.acc === viewer
              ? 'You accepted'
              : 'Accepted by ' + (p.acc ? MS.first(p.acc) : 'someone')
            : p.acc === viewer
              ? 'Your answer'
              : p.acc
                ? 'Waiting on ' + MS.first(p.acc)
                : 'Waiting for someone';
        var labels = [
          p.init === viewer ? 'You posted it' : 'Posted by ' + MS.first(p.init),
          second,
          approveLabel || approver(sw) + ' approves',
          'Done',
        ];
        return (
          '<ol class="steps kit-steps" aria-label="Where this is up to">' +
          labels
            .map(function (l, i) {
              var cls = i < at ? 'done' : i === at ? 'now' : '';
              return (
                '<li class="' +
                cls +
                '"' +
                (i === at ? ' aria-current="step"' : '') +
                '><span class="s-dot">' +
                (i < at ? MS.icon('check') : '') +
                '</span>' +
                esc(l) +
                '</li>'
              );
            })
            .join('') +
          '</ol>'
        );
      }

      /* "Uni assessment due Friday", Priya */
      function note(sw) {
        if (!sw.note) return '';
        var by = sw.noteBy || sw.from;
        return (
          '<blockquote class="kit-note"><p>“' +
          esc(sw.note) +
          '”</p><cite>' +
          esc(MS.first(by)) +
          '</cite></blockquote>'
        );
      }

      function live(sw) {
        return (
          sw.stage === 'posted' ||
          sw.stage === 'owner' ||
          sw.stage === 'manager'
        );
      }

      /* the checks list stored on a new swap, in the same shape as the fixtures */
      function checksFor(pid, s, opts) {
        var r = check(pid, s, opts);
        var nm = MS.first(pid);
        function find(rule) {
          return r.problems.filter(function (x) {
            return x.rule === rule;
          })[0];
        }
        function lower(t) {
          return t.charAt(0).toLowerCase() + t.slice(1);
        }
        var busy = find('unavailable') || find('clash');
        var pos = find('position') || find('rsa');
        var rest = find('rest');
        var day = find('day');
        var out = [];
        out.push(
          busy
            ? { ok: false, text: nm + ': ' + lower(busy.text) }
            : {
                ok: true,
                text:
                  nm +
                  ' is free ' +
                  (r.day === F.hours(s)
                    ? 'all of ' + F.dowLong(s.date)
                    : 'for this shift'),
              },
        );
        out.push(
          pos
            ? { ok: false, text: nm + ': ' + lower(pos.text) }
            : {
                ok: true,
                text:
                  nm +
                  ' works ' +
                  MS.person(pid).position +
                  ', same as the shift',
              },
        );
        out.push(
          rest
            ? {
                ok: false,
                text:
                  'Breaks the ' +
                  R.minRest +
                  '-hour rest rule. ' +
                  nm +
                  ' would have ' +
                  lower(rest.text) +
                  '.',
              }
            : { ok: true, text: R.minRest + '-hour rest either side' },
        );
        if (day)
          out.push({
            ok: false,
            text:
              'Breaks the ' + R.maxDay + '-hour day rule: ' + day.text + '.',
          });
        out.push({ ok: true, hoursFor: pid });
        return out;
      }

      return {
        minutes: minutes,
        startAt: startAt,
        endAt: endAt,
        started: started,
        finished: finished,
        hours: hours,
        monthName: monthName,
        short: short,
        dayIndex: dayIndex,
        fit: fit,
        check: check,
        candidates: candidates,
        why: why,
        names: names,
        parties: parties,
        title: title,
        blocked: blocked,
        failing: failing,
        checkLine: checkLine,
        checks: checks,
        approver: approver,
        steps: steps,
        note: note,
        live: live,
        checksFor: checksFor,
      };
    })();
  var K = MS.shiftKit;

  MS.css(
    'shift-kit',
    [
      '.kit-checks{display:flex;flex-direction:column;gap:6px;font-size:var(--t-sm)}',
      '.kit-checks li{display:grid;grid-template-columns:18px minmax(0,1fr);gap:8px;align-items:start;color:var(--ink-2)}',
      '.kit-checks li svg{margin-top:2px}',
      '.kit-checks li.ok svg{color:var(--go)}',
      '.kit-checks li.bad{color:var(--ink);font-weight:600}',
      '.kit-checks li.bad svg{color:var(--pen)}',
      '.kit-note{margin:0;padding:0 0 0 14px;border-left:2px solid var(--rule-2);color:var(--ink);display:flex;flex-direction:column;gap:2px}',
      '.kit-note p{font-size:var(--t-base)}',
      '.kit-note cite{font-style:normal;font-size:var(--t-sm);color:var(--ink-3)}',
      '.kit-steps{row-gap:6px}',
      '@container app (max-width:760px){.kit-steps li + li::before{width:10px;margin:0 6px}}',
    ].join('\n'),
  );

  MS.css(
    'today',
    [
      '.td-grid{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:32px;align-items:start}',
      '.td-grid > div{display:flex;flex-direction:column;gap:32px;min-width:0}',
      '.td-section{display:flex;flex-direction:column;gap:12px;min-width:0}',
      /* next shift */
      '.td-next{padding:18px 20px;display:flex;flex-direction:column;gap:14px}',
      '.td-next h2{font-size:var(--t-md)}',
      '.td-next-when{display:flex;flex-direction:column;gap:6px}',
      '.td-rel{font-weight:650;color:var(--ink-2)}',
      '.td-time{font-size:46px;font-weight:800;font-stretch:72%;line-height:1;letter-spacing:-0.01em;font-variant-numeric:tabular-nums}',
      '.td-time .hl{padding:0 6px;margin:0 -2px}',
      '.td-what{color:var(--ink-2)}',
      '.td-with{display:flex;align-items:center;gap:8px;font-size:var(--t-sm);color:var(--ink-2);flex-wrap:wrap}',
      '.td-acts{display:flex;gap:8px;flex-wrap:wrap}',
      '.td-then{border-top:1px solid var(--rule);padding-top:12px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;align-items:center;font-size:var(--t-sm)}',
      '.td-then .td-then-t{font-weight:650;font-size:var(--t-base)}',
      /* lists with a date column: to-dos and needs-you */
      '.td-do > li{display:grid;grid-template-columns:84px minmax(0,1fr) auto;gap:4px 14px;align-items:center;padding:12px 0;border-bottom:1px solid var(--rule)}',
      '.td-do > li:first-child{padding-top:4px}',
      '.td-do > li:last-child{border-bottom:0}',
      '.td-due{font-size:var(--t-sm);font-weight:650;color:var(--ink-2);font-variant-numeric:tabular-nums}',
      '.td-due.none{color:var(--ink-3);font-weight:500}',
      '.td-do-t{font-weight:600}',
      '.td-do-t .chip{margin-left:6px;vertical-align:1px}',
      /* this week strip */
      '.td-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}',
      '.td-week li{display:flex;flex-direction:column;gap:6px;padding:8px 6px;border:1px solid var(--rule);border-radius:var(--r-2);background:var(--sheet);min-height:92px;font-size:var(--t-xs);color:var(--ink-2);min-width:0}',
      '.td-week li.today{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}',
      '.td-week li.past{background:transparent}',
      '.td-wk-d{display:flex;flex-direction:column;line-height:1.1}',
      '.td-wk-d b{font-size:var(--t-lg);font-stretch:78%;font-weight:700;color:var(--ink)}',
      '.td-wk-s{display:flex;flex-direction:column;background:var(--hi);color:var(--hi-ink);border-radius:var(--r-1);padding:3px 4px;line-height:1.15;font-stretch:72%;font-variant-numeric:tabular-nums;font-size:12.5px}',
      '.td-wk-s b{font-weight:750;font-size:13.5px}',
      '.td-week li.past .td-wk-s{background:var(--sheet-3);color:var(--ink-2)}',
      '.td-wk-off{color:var(--ink-3)}',
      '.td-wk-today{font-weight:700;color:var(--ink)}',
      /* hours */
      '.td-hours{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 18px;align-items:end}',
      '.td-big{font-size:34px;font-weight:800;font-stretch:72%;line-height:1;font-variant-numeric:tabular-nums}',
      /* floor timeline (same scale as the roster day view, own class names) */
      '.td-tl{--td-lab:176px;border:1px solid var(--rule);border-radius:var(--r-3);background:var(--sheet);overflow-x:auto}',
      '.td-tl-inner{min-width:760px;position:relative;padding:30px 12px 10px}',
      '.td-hrs{display:grid;grid-template-columns:var(--td-lab) repeat(17,minmax(0,1fr));font-size:var(--t-xs);color:var(--ink-3);border-bottom:1px solid var(--rule);padding-bottom:4px;margin-bottom:4px}',
      '.td-rows{position:relative}',
      '.td-row{display:grid;grid-template-columns:var(--td-lab) minmax(0,1fr);align-items:center;min-height:38px}',
      '.td-who{display:flex;flex-direction:column;line-height:1.2;font-size:var(--t-sm);font-weight:600;min-width:0;padding-right:8px}',
      '.td-who a{text-decoration-color:transparent}',
      '.td-who a:hover{text-decoration-color:var(--ink)}',
      '.td-pos{font-size:var(--t-xs);font-weight:500;color:var(--ink-3)}',
      '.td-track{position:relative;height:28px;background-image:linear-gradient(90deg,var(--rule) 1px,transparent 1px);background-size:calc(100% / 17) 100%}',
      '.td-bar{position:absolute;top:2px;bottom:2px;border-radius:var(--r-1);border:1px solid var(--rule-2);background:var(--sheet-2);font-size:var(--t-xs);font-weight:650;padding:4px 7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums;color:var(--ink)}',
      '.td-bar.open{border-style:dashed;background-image:repeating-linear-gradient(135deg,var(--hatch) 0 1.5px,transparent 1.5px 7px)}',
      '.td-bar.mine{background:var(--hi);border-color:var(--hi);color:var(--hi-ink)}',
      '.td-bar.over{color:var(--ink-3);background:var(--sheet)}',
      '.td-now{position:absolute;top:8px;bottom:10px;width:2px;background:var(--ink);pointer-events:none}',
      '.td-now span{position:absolute;top:-2px;left:6px;font-size:var(--t-xs);font-weight:700;color:var(--ink);background:var(--sheet);padding:0 4px;border-radius:2px;white-space:nowrap;line-height:18px}',
      '.td-cover{color:var(--ink-2);max-width:72ch}',
      '.td-floor-list .td-state{font-size:var(--t-sm);font-weight:650;white-space:nowrap}',
      '.td-floor-list .td-state.over{color:var(--ink-3);font-weight:500}',
      /* next week at a glance */
      '.td-glance{border:1.5px dashed var(--ink-3);border-radius:var(--r-3);background:var(--sheet-2)}',
      '.td-glance.inked{border-style:solid;border-color:var(--rule);background:var(--sheet)}',
      '.td-glance li + li{border-top:1px solid var(--rule)}',
      '.td-glance a{display:grid;grid-template-columns:84px 62px minmax(0,1fr) auto;gap:8px;align-items:center;padding:8px 12px;text-decoration:none;font-size:var(--t-sm);color:var(--ink-2);min-height:40px}',
      '.td-glance a:hover{background:var(--sheet-3)}',
      '.td-g-d{font-weight:650;color:var(--ink);font-variant-numeric:tabular-nums}',
      '.td-g-n{font-variant-numeric:tabular-nums}',
      '.td-g-s{display:flex;gap:4px 8px;align-items:center;flex-wrap:wrap;min-width:0}',
      '.td-g-open{border:1px dashed var(--ink-3);border-radius:3px;padding:0 5px;background-color:var(--sheet);background-image:repeating-linear-gradient(135deg,var(--hatch) 0 1.5px,transparent 1.5px 6px);color:var(--ink);font-weight:650;font-size:var(--t-xs);line-height:1.6}',
      '.td-g-hol{color:var(--wait);font-weight:650;font-size:var(--t-xs)}',
      /* owner */
      '.td-biz{display:flex;flex-direction:column;gap:10px}',
      '.td-cap{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;align-items:center;font-size:var(--t-sm)}',
      '.td-cap .meter{grid-column:1 / -1}',
      '@container app (max-width:760px){',
      '.td-grid{grid-template-columns:minmax(0,1fr);gap:28px}',
      '.td-grid > div{gap:28px}',
      '.td-next{padding:16px}',
      '.td-time{font-size:40px}',
      '.td-do > li{grid-template-columns:minmax(0,1fr);gap:4px}',
      '.td-do > li .btn{justify-self:start;margin-top:6px}',
      '.td-week li{padding:6px 3px;min-height:84px}',
      '.td-wk-s{padding:2px 2px;font-size:11px;font-stretch:68%}',
      '.td-wk-s b{font-size:12px}',
      '.td-glance a{grid-template-columns:76px 56px minmax(0,1fr) auto;padding:8px 10px;min-height:44px}',
      '.td-then{grid-template-columns:minmax(0,1fr)}',
      '.td-then .btn{justify-self:start}',
      '}',
    ].join('\n'),
  );

  var POS = D.company.positions;

  function nowStamp() {
    return D.now.date + 'T' + D.now.time;
  }
  function openToday() {
    var dow = F.dow(D.now.date);
    var h = D.company.hours.filter(function (x) {
      return x.day === dow;
    })[0];
    return h ? 'Open ' + F.time(h.open) + ' to ' + F.time(h.close) + '.' : '';
  }
  function upcoming(pid) {
    var now = nowStamp();
    return Q.shiftsFor(pid).filter(function (s) {
      return s.state === 'published' && s.date + 'T' + s.end > now;
    });
  }
  function liveSwap(s) {
    var sw = s && s.swap ? Q.swap(s.swap) : null;
    return sw && K.live(sw) ? sw : null;
  }
  function plural(n, one, many) {
    return n + ' ' + (n === 1 ? one : many);
  }
  function toSecs(m) {
    var p = String(m).split(':');
    return +p[0] * 60 + +(p[1] || 0);
  }
  function roLine() {
    var role = MS.state.role;
    if (role === 'employee' || role === 'tl')
      return (
        '<p class="small muted">Minishift is paused for ' +
        esc(D.company.name) +
        ', so shifts can’t be swapped or changed right now.</p>'
      );
    return (
      '<p class="small muted">Read-only while the subscription is off, so nothing can be approved or published. ' +
      (role === 'admin'
        ? 'Restart it in Billing.'
        : esc(MS.name('tess')) + ' can restart it.') +
      '</p>'
    );
  }

  /* a list with a date column, ordered by that date */
  function doList(items, cls) {
    return (
      '<ol class="td-do' +
      (cls ? ' ' + cls : '') +
      '">' +
      items
        .map(function (it) {
          return (
            '<li><span class="td-due' +
            (it.due ? '' : ' none') +
            '">' +
            (it.due ? (it.by ? 'By ' : '') + F.day(it.due) : 'No date') +
            '</span>' +
            '<div class="li-main"><div class="td-do-t">' +
            it.title +
            '</div>' +
            (it.sub ? '<div class="li-sub">' + it.sub + '</div>' : '') +
            '</div>' +
            '<a class="btn sm' +
            (it.primary ? ' primary' : '') +
            '" href="' +
            it.href +
            '">' +
            esc(it.btn) +
            '</a></li>'
          );
        })
        .join('') +
      '</ol>'
    );
  }
  function byDue(a, b) {
    return (a.due || '9999').localeCompare(b.due || '9999');
  }

  /* ============================================================ employee */
  function nextPanel(ctx) {
    var me = ctx.me.id;
    var list = upcoming(me);
    var s = list[0];
    if (!s) {
      return (
        '<section class="sheet td-next" data-tour="next-shift" data-note="next" aria-labelledby="td-next-h"><h2 id="td-next-h">Your next shift</h2>' +
        ui.empty(
          'No shifts coming up',
          'Next week’s roster isn’t out yet. You’ll get a notification when it is.',
        ) +
        '</section>'
      );
    }
    var co = Q.coworkers(s);
    var sw = liveSwap(s);
    var ro = MS.readOnly();
    var shown = co.length > 5 ? co.slice(0, 4) : co;
    var with_ = co.length
      ? '<div class="td-with"><span class="avs">' +
        co
          .slice(0, 5)
          .map(function (id) {
            return ui.av(id, 'sm');
          })
          .join('') +
        '</span><span>With ' +
        (shown.length < co.length
          ? shown.map(MS.first).join(', ') +
            ' and ' +
            plural(co.length - shown.length, 'other', 'others')
          : K.names(shown)) +
        '</span></div>'
      : '<div class="td-with">Nobody else is rostered then.</div>';
    var swapLine = sw
      ? '<div>' +
        ui.chip(
          sw.stage === 'owner' && sw.from === me
            ? MS.first(K.parties(sw).init) + ' offered a swap'
            : 'Swap in progress',
          'blue',
          'repeat',
        ) +
        ' <a class="small" href="' +
        MS.link('market') +
        '">See it in Swaps</a></div>'
      : '';
    var then = '';
    var s2 = list[1];
    if (s2) {
      var sw2 = liveSwap(s2);
      var offer = sw2 && sw2.stage === 'owner' && sw2.from === me;
      then =
        '<div class="td-then"><div><div class="td-then-t">Then ' +
        F.day(s2.date) +
        ', <span class="hl">' +
        F.range(s2) +
        '</span></div>' +
        '<div class="muted">' +
        esc(s2.label) +
        (offer
          ? '. ' +
            esc(MS.first(K.parties(sw2).init)) +
            ' wants this one and offers you ' +
            F.day(Q.shift(sw2.offered).date) +
            ' ' +
            K.short(Q.shift(sw2.offered)) +
            ' for it.'
          : sw2
            ? '. Swap in progress.'
            : '') +
        '</div>' +
        (sw2
          ? '<div style="margin-top:6px">' +
            ui.chip(
              offer ? 'Waiting on your answer' : 'Swap in progress',
              'blue',
              'repeat',
            ) +
            '</div>'
          : '') +
        '</div>' +
        (offer
          ? '<a class="btn sm" href="' +
            MS.link('market') +
            '">See ' +
            esc(MS.first(K.parties(sw2).init)) +
            '’s offer</a>'
          : '') +
        '</div>';
    }
    return (
      '<section class="sheet td-next" data-tour="next-shift" data-note="next" aria-labelledby="td-next-h">' +
      '<div class="td-next-when"><h2 id="td-next-h">Your next shift</h2><span class="td-rel">' +
      F.rel(s.date) +
      ', ' +
      F.dayLong(s.date) +
      '</span>' +
      '<span class="td-time"><span class="hl">' +
      F.range(s) +
      '</span></span>' +
      '<span class="td-what">' +
      esc(s.label) +
      '. ' +
      K.hours(F.hours(s)) +
      '.</span></div>' +
      with_ +
      swapLine +
      '<div class="td-acts">' +
      (ro || sw
        ? '<button class="btn" type="button" disabled>Swap or give it away</button>'
        : '<a class="btn" href="' +
          MS.link('market', 'post', s.id) +
          '">Swap or give it away</a>') +
      '<a class="btn quiet" href="' +
      MS.link('settings', 'calendar') +
      '">' +
      MS.icon('calendar', 'sm') +
      'Add to calendar</a></div>' +
      (ro
        ? roLine()
        : sw
          ? '<p class="small muted">This shift already has a swap in progress.</p>'
          : '') +
      then +
      '</section>'
    );
  }

  function todos(ctx) {
    var me = ctx.me.id;
    var list = [];
    D.swaps.forEach(function (sw) {
      if (sw.stage !== 'owner' || sw.from !== me) return;
      var s = Q.shift(sw.shift);
      var who = MS.first(K.parties(sw).init);
      var o = sw.offered ? Q.shift(sw.offered) : null;
      list.push({
        due: s.date,
        by: true,
        title: 'Answer ' + esc(who) + '’s swap offer',
        sub:
          esc(who) +
          ' wants your ' +
          F.day(s.date) +
          ' ' +
          K.short(s) +
          (o
            ? ' and offers you ' + F.day(o.date) + ' ' + K.short(o) + ' for it'
            : '') +
          '. Jordan checks it after you say yes.',
        btn: 'Answer ' + who,
        href: MS.link('market'),
      });
    });
    if (MS.planHas('hr')) {
      Q.pendingPolicies(me).forEach(function (p) {
        var r = p.receipts[me];
        var left = Math.max(
          1,
          Math.round(p.readMins * (1 - (r.readPct || 0) / 100)),
        );
        list.push({
          due: p.due,
          by: true,
          title:
            (p.require === 'sign' ? 'Sign ' : 'Read ') +
            esc(p.title) +
            (p.version > 1 ? ', version ' + p.version : ''),
          sub:
            r.s === 'o'
              ? 'You’re ' +
                (r.readPct || 0) +
                '% through, about ' +
                left +
                ' min left.'
              : r.s === 'old'
                ? 'It changed since you signed version ' +
                  r.v +
                  '. About ' +
                  p.readMins +
                  ' min.'
                : 'About ' + p.readMins + ' min to read.',
          btn: r.s === 'o' ? 'Keep reading' : 'Read it',
          href: MS.link('policies', 'read', p.id),
        });
      });
      Q.requiredVideos(me).forEach(function (v) {
        var w = Q.watched(me, v.id);
        if (w >= 100) return;
        var pol = v.policy ? Q.policy(v.policy) : null;
        var left = Math.max(
          1,
          Math.round((toSecs(v.mins) * (1 - w / 100)) / 60),
        );
        list.push({
          due: pol ? pol.due : null,
          by: true,
          title: 'Watch “' + esc(v.title) + '”',
          sub:
            (w
              ? 'You’ve watched ' + w + '%, about ' + left + ' min left.'
              : v.mins + ' long.') +
            ' Required for ' +
            esc(v.required.who.toLowerCase()) +
            '.',
          btn: w ? 'Keep watching' : 'Watch it',
          href: MS.link('training', 'watch', v.id),
        });
      });
    }
    list.sort(byDue);
    if (list.length) list[0].primary = true;
    return list;
  }

  function weekStrip(ctx) {
    var me = ctx.me.id;
    var mine = Q.shiftsFor(me, 'this');
    return (
      '<ol class="td-week" aria-label="Your week">' +
      Q.weekDates('this')
        .map(function (d) {
          var here = mine.filter(function (s) {
            return s.date === d;
          });
          var today = d === D.now.date;
          var inner = here.length
            ? here
                .map(function (s) {
                  return (
                    '<span class="td-wk-s" aria-label="' +
                    F.range(s) +
                    '"><b>' +
                    F.time(s.start) +
                    '</b><span>' +
                    F.time(s.end) +
                    '</span></span>'
                  );
                })
                .join('')
            : '<span class="td-wk-off">Off</span>';
          return (
            '<li class="' +
            (d < D.now.date ? 'past' : '') +
            (today ? ' today' : '') +
            '"' +
            (today ? ' aria-current="date"' : '') +
            '><span class="td-wk-d">' +
            (today ? '<span class="td-wk-today">Today</span>' : F.dow(d)) +
            '<b>' +
            F.dnum(d) +
            '</b></span>' +
            inner +
            '</li>'
          );
        })
        .join('') +
      '</ol>'
    );
  }

  function pickable(ctx) {
    var me = ctx.me.id;
    var now = nowStamp();
    return D.shifts.filter(function (s) {
      return (
        !s.person &&
        s.state === 'published' &&
        s.position === ctx.me.position &&
        s.date + 'T' + s.start > now &&
        K.check(me, s).ok
      );
    });
  }

  function employeeView(ctx) {
    var me = ctx.me.id;
    var items = todos(ctx);
    var wh = Q.hours(me, { week: 'this' });
    var mh = Q.hours(me, { month: '2026-10' }) - Q.hours(me, { week: 'next' });
    var opens = pickable(ctx);
    var todo =
      '<section class="td-section" data-note="todo" aria-labelledby="td-todo-h"><div class="section-head"><h2 id="td-todo-h">To do' +
      (items.length ? ' (' + items.length + ')' : '') +
      '</h2><span class="sh-sub">Soonest first</span></div>' +
      (items.length
        ? doList(items)
        : ui.empty(
            'Nothing to do',
            'You’re up to date. Swap offers and anything you need to read or watch will show up here.',
          )) +
      '</section>';
    var week =
      '<section class="td-section" data-note="week" aria-labelledby="td-week-h"><div class="section-head"><h2 id="td-week-h">This week</h2><span class="sh-sub">28 Sep to 4 Oct, ' +
      K.hours(wh) +
      '</span></div>' +
      weekStrip(ctx) +
      '<a class="small stand-link" href="' +
      MS.link('roster') +
      '">See who you’re working with each day</a></section>';
    var open =
      '<section class="td-section" data-note="open" aria-labelledby="td-open-h"><div class="section-head"><h2 id="td-open-h">Shifts you could pick up</h2></div>' +
      (opens.length
        ? '<ul class="list">' +
          opens
            .map(function (s) {
              var others = s.bids.filter(function (b) {
                return b !== me;
              }).length;
              var asked = s.bids.indexOf(me) !== -1;
              return (
                '<li><span class="li-main"><span class="li-title" style="display:block">' +
                F.day(s.date) +
                ', ' +
                F.range(s) +
                '</span><span class="li-sub">' +
                esc(s.label) +
                ', ' +
                F.h(F.hours(s)) +
                (asked
                  ? '. You’ve asked for it.'
                  : others
                    ? '. ' +
                      plural(others, 'other person has', 'others have') +
                      ' asked.'
                    : '. Nobody has asked yet.') +
                '</span></span><a class="btn sm" href="' +
                MS.link('market') +
                '">' +
                (asked ? 'See it' : 'Ask for it') +
                '</a></li>'
              );
            })
            .join('') +
          '</ul><p class="small muted">Only shifts that fit around yours and stay inside the rules are listed. Jordan chooses who gets each one.</p>'
        : '<p class="muted">Nothing open that fits around your shifts right now. You’ll get a notification when something comes up.</p>') +
      '</section>';
    var hours =
      '<section class="td-section" data-note="hours" aria-labelledby="td-hours-h"><div class="section-head"><h2 id="td-hours-h">Your hours</h2></div>' +
      '<div class="td-hours"><span class="td-big">' +
      F.h(wh) +
      '</span><span class="small muted">this week</span></div>' +
      '<div class="stack" style="gap:6px"><span class="small muted">October so far, rostered</span>' +
      ui.meter(
        mh,
        D.rules.maxMonth,
        'October: ' + F.h(mh) + ' of ' + D.rules.maxMonth + ' hours',
      ) +
      '<span class="small faint num">' +
      F.h(mh) +
      ' of the ' +
      D.rules.maxMonth +
      '-hour monthly limit</span></div></section>';
    return (
      '<div class="page">' +
      ui.ph({ title: 'Today', sub: D.now.label + '.' }) +
      '<div class="td-grid"><div>' +
      nextPanel(ctx) +
      todo +
      week +
      '</div><div>' +
      open +
      hours +
      '</div></div>' +
      '</div>'
    );
  }

  /* ============================================================ floor timeline */
  function team(ctx) {
    return ctx.role === 'tl' ? ctx.me.team || ctx.me.position : null;
  }
  function todayShifts(ctx) {
    var t = team(ctx);
    var list = Q.shiftsOn(D.now.date).slice();
    list.sort(function (a, b) {
      var pa = POS.indexOf(a.position);
      var pb = POS.indexOf(b.position);
      if (t) {
        if (a.position === t) pa = -1;
        if (b.position === t) pb = -1;
      }
      return pa - pb || a.start.localeCompare(b.start);
    });
    if (t && !ctx.local.everyone) {
      list = list.filter(function (s) {
        return s.position === t;
      });
    }
    return list;
  }
  function pct(t) {
    return Math.max(0, Math.min(100, ((K.minutes(t) - 360) / 1020) * 100));
  }
  function stateOf(s) {
    var n = K.minutes(D.now.time);
    if (K.minutes(s.end) <= n) return 'over';
    if (K.minutes(s.start) > n) return 'later';
    return 'now';
  }
  function whoLabel(ctx, s) {
    if (!s.person) return '<span class="faint">Open shift</span>';
    if (s.person === ctx.me.id)
      return (
        '<span><span class="hl">' + esc(MS.short(s.person)) + '</span></span>'
      );
    if (ctx.manager)
      return (
        '<a href="' +
        MS.link('people', 'person', s.person) +
        '">' +
        esc(MS.short(s.person)) +
        '</a>'
      );
    return '<span>' + esc(MS.short(s.person)) + '</span>';
  }
  function timeline(ctx, list) {
    var hrs = '';
    for (var h = 6; h < 23; h++)
      hrs +=
        '<span>' +
        (h === 12 ? '12pm' : h > 12 ? h - 12 + 'pm' : h + 'am') +
        '</span>';
    var rows = list
      .map(function (s) {
        var st = stateOf(s);
        var cls =
          'td-bar' +
          (!s.person ? ' open' : s.person === ctx.me.id ? ' mine' : '') +
          (st === 'over' ? ' over' : '');
        var l = pct(s.start);
        var w = pct(s.end) - l;
        return (
          '<div class="td-row"><span class="td-who">' +
          whoLabel(ctx, s) +
          '<span class="td-pos">' +
          esc(s.position) +
          '</span></span><div class="td-track"><span class="' +
          cls +
          '" style="left:' +
          l.toFixed(2) +
          '%;width:' +
          w.toFixed(2) +
          '%" title="' +
          esc(s.label) +
          '">' +
          F.range(s) +
          '</span></div></div>'
        );
      })
      .join('');
    var nowLine =
      '<div class="td-now" style="left:calc(12px + var(--td-lab) + (100% - 24px - var(--td-lab)) * ' +
      (pct(D.now.time) / 100).toFixed(4) +
      ')" aria-hidden="true"><span>Now ' +
      F.time(D.now.time) +
      '</span></div>';
    return (
      '<div class="td-tl hide-phone" role="img" aria-label="' +
      esc(coverage(ctx, list)) +
      '"><div class="td-tl-inner"><div class="td-hrs"><span></span>' +
      hrs +
      '</div>' +
      '<div class="td-rows">' +
      (rows ||
        '<p class="small faint" style="padding:10px 0">Nobody is rostered today.</p>') +
      '</div>' +
      nowLine +
      '</div></div>'
    );
  }
  function floorList(ctx, list) {
    return (
      '<ul class="list td-floor-list show-phone">' +
      list
        .map(function (s) {
          var st = stateOf(s);
          var txt =
            st === 'now'
              ? 'On until ' + F.time(s.end)
              : st === 'later'
                ? 'Starts ' + F.time(s.start)
                : 'Finished';
          return (
            '<li><span class="li-main"><span class="li-title" style="display:block">' +
            whoLabel(ctx, s) +
            '</span><span class="li-sub">' +
            esc(s.position) +
            ', ' +
            F.range(s) +
            '</span></span><span class="td-state ' +
            st +
            '">' +
            txt +
            '</span></li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }
  function posWords(pos, n) {
    if (pos === 'Barista') return plural(n, 'barista', 'baristas');
    if (pos === 'Kitchen') return n + ' in the kitchen';
    return n + ' on the floor';
  }
  function coverage(ctx, list) {
    var on = list.filter(function (s) {
      return s.person && stateOf(s) === 'now';
    });
    var later = list.filter(function (s) {
      return stateOf(s) === 'later';
    });
    var open = list.filter(function (s) {
      return !s.person && stateOf(s) !== 'over';
    }).length;
    if (!list.length) return 'Nobody is rostered today.';
    var text;
    if (!on.length) {
      text = 'Nobody is on right now.';
    } else if (on.length <= 3) {
      var ids = on.map(function (s) {
        return s.person;
      });
      var who = K.names(ids, ctx.me.id);
      text =
        who.charAt(0).toUpperCase() +
        who.slice(1) +
        (ids.length === 1 && ids[0] !== ctx.me.id ? ' is' : ' are') +
        ' on now.';
    } else {
      var parts = [];
      var shown = team(ctx) && !ctx.local.everyone ? [team(ctx)] : POS;
      shown.forEach(function (pos) {
        var n = on.filter(function (s) {
          return s.position === pos;
        }).length;
        parts.push(
          n
            ? posWords(pos, n)
            : pos === 'Barista'
              ? 'no barista'
              : 'nobody ' +
                (pos === 'Kitchen' ? 'in the kitchen' : 'on the floor'),
        );
      });
      text =
        on.length +
        ' people on now: ' +
        parts.slice(0, -1).join(', ') +
        (parts.length > 1 ? ' and ' : '') +
        parts[parts.length - 1] +
        '.';
    }
    var staffed = list.filter(function (s) {
      return s.person && stateOf(s) !== 'over';
    });
    if (staffed.length > 1) {
      var first = staffed.slice().sort(function (a, b) {
        return a.end.localeCompare(b.end);
      })[0];
      var last = staffed.slice().sort(function (a, b) {
        return b.end.localeCompare(a.end);
      })[0];
      text +=
        ' ' +
        (first.person === ctx.me.id
          ? 'You leave'
          : MS.first(first.person) + ' leaves') +
        ' first, at ' +
        F.time(first.end) +
        ', and ' +
        (last.person === ctx.me.id
          ? 'you finish'
          : MS.first(last.person) + ' finishes') +
        ' last, at ' +
        F.time(last.end) +
        '.';
    }
    if (later.length)
      text +=
        ' ' +
        plural(later.length, 'shift starts', 'shifts start') +
        ' later today.';
    if (open)
      text += ' ' + plural(open, 'shift is', 'shifts are') + ' still open.';
    return text;
  }
  function floor(ctx) {
    var list = todayShifts(ctx);
    var t = team(ctx);
    var toggle = t
      ? '<span class="seg" role="group" aria-label="Who to show"><button type="button" data-act="floor-team" data-v="team" aria-pressed="' +
        !ctx.local.everyone +
        '">' +
        esc(t) +
        ' team</button><button type="button" data-act="floor-team" data-v="all" aria-pressed="' +
        !!ctx.local.everyone +
        '">Everyone</button></span>'
      : '<a class="small" href="' +
        MS.link('roster', 'this') +
        '">Open this week’s roster</a>';
    return (
      '<section class="td-section" data-tour="floor" data-note="floor" aria-labelledby="td-floor-h"><div class="section-head"><h2 id="td-floor-h">' +
      (t ? 'Your team today' : 'On the floor now') +
      '</h2>' +
      toggle +
      '</div>' +
      timeline(ctx, list) +
      floorList(ctx, list) +
      '<p class="td-cover" data-note="cover">' +
      esc(coverage(ctx, list)) +
      '</p></section>'
    );
  }

  /* ============================================================ manager and owner */
  function needs(ctx) {
    var items = [];
    var waiting = D.swaps.filter(function (sw) {
      return sw.stage === 'manager';
    });
    if (waiting.length) {
      var stuck = waiting.filter(K.blocked);
      var firstDate = waiting
        .map(function (sw) {
          return Q.shift(sw.shift).date;
        })
        .sort()[0];
      items.push({
        due: firstDate,
        title:
          plural(waiting.length, 'swap is', 'swaps are') +
          ' waiting for you' +
          (stuck.length ? ' ' + ui.chip('Breaks a rule', 'pen') : ''),
        sub: stuck.length
          ? stuck
              .map(function (sw) {
                return (
                  esc(MS.first(sw.from)) +
                  '’s can’t be approved because ' +
                  (/rest/.test(K.failing(sw))
                    ? 'it breaks the 10-hour rest rule'
                    : 'it breaks a rule')
                );
              })
              .join('. ') +
            '.' +
            (waiting.length > stuck.length
              ? ' The other passes every check.'
              : '')
          : 'Every check passes. Approving tells both people straight away.',
        btn: 'Review swaps',
        href: MS.link('requests'),
      });
    }
    var picks = D.shifts
      .filter(function (s) {
        return !s.person && s.bids.length;
      })
      .sort(function (a, b) {
        return a.date.localeCompare(b.date);
      });
    if (picks.length) {
      var p0 = picks[0];
      items.push({
        due: p0.date,
        title:
          plural(picks.length, 'open shift has', 'open shifts have') +
          ' people asking for ' +
          (picks.length === 1 ? 'it' : 'them'),
        sub:
          esc(K.names(p0.bids)) +
          (p0.bids.length === 1
            ? ' wants '
            : p0.bids.length === 2
              ? ' both want '
              : ' want ') +
          F.day(p0.date) +
          ' ' +
          esc(p0.label.toLowerCase()) +
          (/^(Today|Tomorrow|In )/.test(F.rel(p0.date))
            ? ', ' + F.rel(p0.date).toLowerCase()
            : '') +
          '.',
        btn: 'Choose who gets them',
        href: MS.link('requests', 'pickups'),
      });
    }
    var next = D.shifts.filter(function (s) {
      return s.week === 'next';
    });
    if (
      next.some(function (s) {
        return s.state === 'draft';
      })
    ) {
      var open = next.filter(function (s) {
        return !s.person;
      }).length;
      var br = next.filter(function (s) {
        return s.breach;
      }).length;
      items.push({
        due: '2026-10-02',
        by: true,
        title:
          'Next week’s roster isn’t published' +
          (br ? ' ' + ui.chip('Breaks a rule', 'pen') : ''),
        sub:
          (open || br
            ? plural(open, 'open shift', 'open shifts') +
              (br ? ' and ' + plural(br, 'rule breach', 'rule breaches') : '') +
              ' to sort out first. '
            : 'Every shift is filled. ') + 'Staff expect it by Friday.',
        btn: 'Open the roster',
        href: MS.link('roster'),
      });
    }
    var leaving = D.people.filter(function (p) {
      return p.status === 'leaving' && D.offboarding[p.id];
    });
    if (MS.planHas('hr')) {
      D.policies.forEach(function (p) {
        if (p.status !== 'live' || p.require !== 'sign' || !p.due) return;
        var st = Q.policyStats(p);
        var waitingN = st.total - st.signed;
        if (!waitingN) return;
        items.push({
          due: p.due,
          by: true,
          title:
            plural(waitingN, 'person hasn’t', 'people haven’t') +
            ' signed ' +
            esc(p.title),
          sub:
            'Version ' +
            p.version +
            ' is due ' +
            F.day(p.due) +
            '. ' +
            st.opened +
            ' opened it but didn’t sign, ' +
            st.none +
            ' haven’t opened it.',
          btn: 'See who',
          href: MS.link('policies', 'receipts', p.id),
        });
      });
      var review = D.training.filter(function (v) {
        return v.status === 'review';
      });
      if (review.length) {
        items.push({
          due: null,
          title:
            plural(
              review.length,
              'staff training video',
              'staff training videos',
            ) + ' to check',
          sub:
            review
              .map(function (v) {
                return '“' + esc(v.title) + '” from ' + esc(MS.first(v.by));
              })
              .join(', and ') + '. Nobody else sees them until you publish.',
          btn: 'Review videos',
          href: MS.link('training', 'review'),
        });
      }
      var starting = D.people
        .filter(function (p) {
          return p.status === 'onboarding' && D.onboarding[p.id];
        })
        .sort(function (a, b) {
          return a.start.localeCompare(b.start);
        });
      if (starting.length) {
        var s0 = starting[0];
        /* only the items that block rostering, so the count matches the starter's own checklist */
        var left = D.onboarding[s0.id].tasks.filter(function (t) {
          return !t.done && t.required;
        });
        var docs = left
          .filter(function (t) {
            return t.kind === 'Documents';
          })
          .map(function (t) {
            return t.title.replace(' competency', '');
          });
        var sign = left.filter(function (t) {
          return t.kind === 'Read and sign';
        }).length;
        var watch = left.filter(function (t) {
          return t.kind === 'Watch';
        }).length;
        var bits = docs
          .concat(sign ? [plural(sign, 'policy', 'policies') + ' to sign'] : [])
          .concat(
            watch ? [plural(watch, 'video', 'videos') + ' to watch'] : [],
          );
        items.push({
          due: s0.start,
          title:
            esc(s0.first) +
            ' starts ' +
            F.day(s0.start) +
            (left.length
              ? ', ' +
                plural(left.length, 'thing', 'things') +
                ' to finish before rostering'
              : ' and is ready to roster'),
          sub:
            (bits.length
              ? 'Still to do: ' +
                esc(
                  bits.slice(0, -1).join(', ') +
                    (bits.length > 1 ? ' and ' : '') +
                    bits[bits.length - 1],
                ) +
                '.'
              : '') +
            starting
              .slice(1)
              .map(function (p) {
                return ' ' + esc(p.first) + ' starts ' + F.day(p.start) + '.';
              })
              .join(''),
          btn: 'See onboarding',
          href: MS.link('people', 'starting'),
        });
      }
      leaving.forEach(function (p) {
        var left = D.offboarding[p.id].tasks.filter(function (t) {
          return !t.done;
        });
        if (!left.length) return;
        items.push({
          due: p.lastDay,
          title: esc(p.first) + '’s last shift is ' + F.day(p.lastDay),
          sub:
            plural(left.length, 'offboarding task', 'offboarding tasks') +
            ' left, starting with “' +
            esc(left[0].title.toLowerCase()) +
            '”.',
          btn: 'See what’s left',
          href: MS.link('people', 'leaving'),
        });
      });
    }
    items.sort(byDue);
    return items;
  }

  function glance(ctx) {
    var dates = Q.weekDates('next');
    var shifts = D.shifts.filter(function (s) {
      return s.week === 'next';
    });
    var draft = shifts.some(function (s) {
      return s.state === 'draft';
    });
    var cells = dates
      .map(function (d) {
        var ds = shifts.filter(function (s) {
          return s.date === d;
        });
        var open = ds.filter(function (s) {
          return !s.person;
        }).length;
        var br = ds.filter(function (s) {
          return s.breach;
        }).length;
        var hol = d === '2026-10-05';
        var label =
          F.day(d) +
          ': ' +
          plural(ds.length, 'shift', 'shifts') +
          (open ? ', ' + open + ' open' : ', all filled') +
          (br
            ? ', ' + plural(br, 'shift breaks', 'shifts break') + ' a rule'
            : '') +
          (hol ? ', Labour Day' : '');
        return (
          '<li><a href="' +
          MS.link('roster', 'next') +
          '" aria-label="' +
          esc(label) +
          '"><span class="td-g-d" aria-hidden="true">' +
          F.day(d) +
          '</span>' +
          '<span class="td-g-n" aria-hidden="true">' +
          ds.length +
          ' shifts</span>' +
          '<span class="td-g-s" aria-hidden="true">' +
          (open
            ? '<span class="td-g-open">' + open + ' open</span>'
            : '<span class="faint">Filled</span>') +
          (hol ? '<span class="td-g-hol">Labour Day</span>' : '') +
          '</span>' +
          (br
            ? '<span aria-hidden="true">' +
              ui.chip('Breaks a rule', 'pen') +
              '</span>'
            : '<span></span>') +
          '</a></li>'
        );
      })
      .join('');
    return (
      '<section class="td-section" data-note="glance" aria-labelledby="td-glance-h"><div class="section-head"><h2 id="td-glance-h">Next week at a glance</h2><span class="sh-sub">' +
      (draft ? 'In pencil, not published' : 'Published') +
      '</span></div>' +
      '<ol class="td-glance' +
      (draft ? '' : ' inked') +
      '">' +
      cells +
      '</ol>' +
      '<div class="row between"><span class="small faint">' +
      (draft
        ? 'Dashed like pencil: staff can’t see it yet.'
        : 'Staff can see it.') +
      '</span><a class="btn sm" href="' +
      MS.link('roster') +
      '">Open the roster</a></div></section>'
    );
  }

  function business() {
    var plan = MS.state.plan;
    var b = D.billing;
    var staff = D.people.length;
    var line;
    var cap = null;
    var capName = '';
    var btn = 'Billing';
    if (plan === 'pro' || plan === 'small') {
      var pl = b.plans[plan];
      line =
        'You’re on ' +
        pl.name +
        ', $' +
        pl.price +
        ' a month. The next payment is ' +
        b.nextDate +
        ', on the ' +
        b.card.brand +
        ' ending ' +
        b.card.last4 +
        '.';
      cap = pl.cap;
      capName = pl.name;
    } else if (plan === 'trial') {
      line =
        'Free trial, ' +
        b.trialDaysLeft +
        ' days left. It ends ' +
        b.trialEnds +
        '. No card is needed until you choose a plan.';
      cap = b.plans.small.cap;
      capName = 'the trial';
      btn = 'Choose a plan';
    } else if (plan === 'pastdue') {
      line =
        'You’re on Pro, $' +
        b.plans.pro.price +
        ' a month. The payment on ' +
        b.failedOn +
        ' didn’t go through, and Stripe tries again on ' +
        b.retryOn +
        '.';
      cap = b.plans.pro.cap;
      capName = 'Pro';
      btn = 'Update card';
    } else {
      line =
        'Your subscription ended on ' +
        b.cancelledOn +
        '. Everything is read-only, and your data is still here.';
      btn = 'Restart subscription';
    }
    return (
      '<section class="td-section td-biz" data-note="business" aria-labelledby="td-biz-h"><div class="section-head"><h2 id="td-biz-h">Business</h2></div>' +
      '<p>' +
      esc(line) +
      '</p>' +
      (cap
        ? '<div class="td-cap"><span>' +
          staff +
          ' of ' +
          cap +
          ' people on ' +
          esc(capName) +
          '</span><span class="small faint num">' +
          (cap - staff) +
          ' spaces left</span>' +
          ui.meter(staff, cap, staff + ' of ' + cap + ' people') +
          '</div>'
        : '') +
      (plan === 'trial'
        ? '<p class="small muted">Setup isn’t finished. <a href="' +
          MS.link('setup') +
          '">Pick up where you left off</a>.</p>'
        : '') +
      '<div><a class="btn sm" href="' +
      MS.link('billing') +
      '">' +
      btn +
      '</a></div></section>'
    );
  }

  function managerView(ctx) {
    var items = needs(ctx);
    var needsHtml =
      '<section class="td-section" data-note="needs" aria-labelledby="td-needs-h"><div class="section-head"><h2 id="td-needs-h">Needs you' +
      (items.length ? ' (' + items.length + ')' : '') +
      '</h2><span class="sh-sub">Soonest first</span></div>' +
      (MS.readOnly() ? roLine() : '') +
      (items.length
        ? doList(items)
        : ui.empty(
            'Nothing needs you',
            'Swaps, pickups, next week’s roster and anything due will show up here.',
          )) +
      '</section>';
    var side = glance(ctx) + (ctx.role === 'admin' ? business() : '');
    return (
      '<div class="page">' +
      ui.ph({ title: 'Today', sub: D.now.label + '. ' + openToday() }) +
      '<div class="stack xl">' +
      floor(ctx) +
      '<div class="td-grid"><div>' +
      needsHtml +
      '</div><div>' +
      side +
      '</div></div></div>' +
      '</div>'
    );
  }

  /* ============================================================ team leader */
  function tlNeeds(ctx) {
    var t = team(ctx);
    var me = ctx.me.id;
    return D.swaps
      .filter(function (sw) {
        return (
          sw.stage === 'manager' &&
          Q.shift(sw.shift).position === t &&
          sw.from !== me &&
          sw.to !== me
        );
      })
      .map(function (sw) {
        var s = Q.shift(sw.shift);
        return {
          due: s.date,
          title: esc(K.title(sw, me)),
          sub: K.blocked(sw)
            ? esc(K.failing(sw))
            : 'Every check passes. It’s a ' +
              esc(t.toLowerCase()) +
              ' team swap, so it’s yours to approve.',
          btn: 'Review swap',
          href: MS.link('requests'),
        };
      });
  }

  function tlShifts(ctx) {
    var me = ctx.me.id;
    var list = upcoming(me).slice(0, 3);
    var rows = list
      .map(function (s) {
        var st = K.started(s) ? 'now' : 'later';
        var sw = liveSwap(s);
        var extra = '';
        if (sw && K.blocked(sw)) {
          var cands = K.candidates(s, { exclude: [sw.to] });
          extra =
            ui.callout(
              'pen',
              'alert',
              esc(MS.first('jordan')) +
                ' can’t approve your swap with ' +
                esc(MS.first(sw.to)),
              esc(K.failing(sw)) +
                ' ' +
                (cands.length
                  ? esc(
                      K.names(
                        cands.map(function (c) {
                          return c.id;
                        }),
                      ),
                    ) +
                    (cands.length === 1 ? ' is' : ' are') +
                    ' free that morning and can take it.'
                  : 'Nobody else in the team is free that morning.'),
            ) +
            (MS.readOnly()
              ? ''
              : '<div><a class="btn sm primary" href="' +
                MS.link('market', 'post', s.id) +
                '">Offer it to someone else</a></div>');
        } else if (sw) {
          extra =
            '<div>' +
            ui.chip(
              sw.stage === 'manager'
                ? 'Waiting on ' + K.approver(sw)
                : 'Waiting on ' + MS.first(K.parties(sw).acc || sw.to || me),
              'blue',
              'repeat',
            ) +
            '</div>';
        }
        return (
          '<li class="stack" style="align-items:stretch;gap:8px"><div class="row between"><div><div class="li-title">' +
          (st === 'now' ? 'On now' : F.rel(s.date) + ', ' + F.day(s.date)) +
          ', <span class="hl">' +
          F.range(s) +
          '</span></div><div class="li-sub">' +
          esc(s.label) +
          (st === 'now' ? ', until ' + F.time(s.end) : '') +
          '</div></div>' +
          (st === 'later' && !sw && !MS.readOnly()
            ? '<a class="btn sm" href="' +
              MS.link('market', 'post', s.id) +
              '">Swap</a>'
            : '') +
          '</div>' +
          extra +
          '</li>'
        );
      })
      .join('');
    return (
      '<section class="td-section" data-note="mine" aria-labelledby="td-mine-h"><div class="section-head"><h2 id="td-mine-h">Your shifts</h2><a class="small" href="' +
      MS.link('market') +
      '">Swaps</a></div>' +
      (rows
        ? '<ul class="list">' + rows + '</ul>'
        : '<p class="muted">No more shifts this week. Next week isn’t published yet.</p>') +
      '</section>'
    );
  }

  function tlView(ctx) {
    var items = tlNeeds(ctx);
    var me = ctx.me.id;
    var now = upcoming(me)[0];
    var sub =
      D.now.label +
      '. ' +
      (now && K.started(now)
        ? 'You’re on until ' + F.time(now.end) + '.'
        : openToday());
    var needsHtml =
      '<section class="td-section" data-note="needs" aria-labelledby="td-needs-h"><div class="section-head"><h2 id="td-needs-h">Needs you' +
      (items.length ? ' (' + items.length + ')' : '') +
      '</h2></div>' +
      (MS.readOnly() ? roLine() : '') +
      (items.length
        ? doList(items)
        : ui.empty(
            'Nothing needs you',
            'Swaps in the ' +
              esc(team(ctx).toLowerCase()) +
              ' team that need approving will show up here.',
          )) +
      '<p class="small faint">Swaps outside the ' +
      esc(team(ctx).toLowerCase()) +
      ' team, and any you’re part of, go to ' +
      esc(MS.first('jordan')) +
      '.</p></section>';
    return (
      '<div class="page">' +
      ui.ph({ title: 'Today', sub: sub }) +
      '<div class="stack xl">' +
      floor(ctx) +
      '<div class="td-grid"><div>' +
      needsHtml +
      '</div><div>' +
      tlShifts(ctx) +
      '</div></div></div>' +
      '</div>'
    );
  }

  /* ============================================================ page */
  MS.page('today', {
    roles: ['admin', 'manager', 'tl', 'employee'],
    title: 'Today',
    render: function (ctx) {
      if (ctx.role === 'employee') return employeeView(ctx);
      if (ctx.role === 'tl') return tlView(ctx);
      return managerView(ctx);
    },
    mount: function (ctx) {
      if (!MS.tour) return;
      if (ctx.role === 'employee') MS.tour.mark('next-seen');
      else MS.tour.mark('floor-seen');
    },
    actions: {
      'floor-team': function (ctx, el) {
        ctx.local.everyone = el.getAttribute('data-v') === 'all';
        MS.render();
      },
    },
    notes: function (ctx) {
      if (ctx.role === 'employee') {
        return [
          {
            at: '[data-note="next"]',
            title: 'The next shift leads',
            body: 'Staff open the app to answer one question: when am I working next? So the answer is the first thing on the screen, in the biggest type in the product, with who they’re working with. The shift after it sits underneath, because that’s where Alex’s swap offer is.',
          },
          {
            at: '[data-note="todo"]',
            title: 'A to-do list, not a dashboard',
            body: 'Staff don’t need stats about themselves. Every item here has a deadline and one button that goes to where it’s done. Finished items disappear rather than being ticked off, so an empty list means there’s nothing to do.',
          },
          {
            at: '[data-note="week"]',
            title: 'The week as one strip',
            body: 'Seven days in a row fits a phone and shows the shape of the week: which days are on, which are off, and where today is. Your shifts carry the highlighter, the same as on the roster.',
          },
          {
            at: '[data-note="open"]',
            title: 'Only shifts you can actually take',
            body: 'Open shifts that clash with yours, break the rest rule or go over 152 hours are left off Today, so a tap never ends in a refusal. Swaps lists the rest, with the reason each one is out.',
          },
          {
            at: '[data-note="hours"]',
            title: 'Hours without the stats',
            body: 'One number for the week and one bar for the month. Casuals ask "how many hours have I got?" more than anything else, and the bar explains a refused pickup before it happens.',
          },
        ];
      }
      if (ctx.role === 'tl') {
        return [
          {
            at: '[data-note="floor"]',
            title: 'Your team first',
            body: 'Sam leads the floor, so the timeline starts with the floor team. Everyone else is one tap away, because a kitchen running behind still lands on him.',
          },
          {
            at: '[data-note="needs"]',
            title: 'Only what he can approve',
            body: 'Team leaders approve swaps inside their own team. Anything else, and any swap he’s part of, goes to Jordan. The line under the list says so, so nothing seems to be missing.',
          },
          {
            at: '[data-note="mine"]',
            title: 'A blocked swap says why and what next',
            body: 'Sam’s swap with Grace breaks the rest rule. He sees the reason in plain words, who could take the shift instead, and one button to offer it again, not a red "Rejected".',
          },
          {
            at: '[data-note="cover"]',
            title: 'Coverage in a sentence',
            body: 'Under the timeline, one line says who’s on and who leaves first. That’s what a lead reads before sending someone on a break.',
          },
        ];
      }
      var notes = [
        {
          at: '[data-note="floor"]',
          title: 'Who’s on, not a row of tiles',
          body: 'The first thing a manager checks walking in is whether the floor is covered. A timeline with a line at the current time answers that faster than counts of staff, hours or open shifts, so there’s no KPI row.',
        },
        {
          at: '[data-note="cover"]',
          title: 'Coverage in one sentence',
          body: 'How many are on per position, who leaves first and who finishes last. That’s the sentence a manager needs before a break or a delivery.',
        },
        {
          at: '[data-note="needs"]',
          title: 'One list, ordered by date',
          body: 'Swaps, pickups, the unpublished roster, unsigned policies, videos to check and people starting or leaving used to live on separate pages. Here each is one sentence and one button that goes to where it’s fixed, and it drops off the list when it’s done.',
        },
        {
          at: '[data-note="glance"]',
          title: 'Next week before it’s published',
          body: 'Seven small days show where the open shifts and the rule breach are. The dashed outline is the same pencil as the roster, so a draft can’t be mistaken for the published week.',
        },
      ];
      if (ctx.role === 'admin')
        notes.push({
          at: '[data-note="business"]',
          title: 'The business, kept modest',
          body: 'Owners care about the plan, but not every morning. One sentence about the next payment and one bar for the staff cap, below the day’s work.',
        });
      return notes;
    },
  });
})();
