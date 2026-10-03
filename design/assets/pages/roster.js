/* Roster. Managers and team leaders build the week here, and the
   auto-scheduler runs inside it (Fill open shifts) so its suggestions land on
   the grid they affect. Staff see their own shifts first and the team's week
   with their row highlighted. */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var F = MS.fmt;
  var Q = MS.q;
  var ui = MS.ui;
  var esc = MS.esc;

  MS.css(
    'roster',
    [
      '.rt-bar{display:flex;gap:10px 16px;align-items:center;flex-wrap:wrap;margin-bottom:14px}',
      '.rt-week{display:flex;align-items:baseline;gap:10px}',
      '.rt-week strong{font-size:var(--t-lg);font-stretch:82%;font-weight:700}',
      '.rt-state{display:inline-flex;align-items:center;gap:6px;font-size:var(--t-sm);font-weight:600;color:var(--ink-2)}',
      '.rt-state .pencil-dot{width:10px;height:10px;border:1.5px dashed var(--ink-3);border-radius:2px}',
      '.rt-state .ink-dot{width:10px;height:10px;background:var(--ink);border-radius:2px}',
      '.roster-wrap{overflow:auto;border:1px solid var(--rule);border-radius:var(--r-3);background:var(--sheet);max-height:calc(100% - 4px)}',
      '.roster{border-collapse:separate;border-spacing:0;width:100%;min-width:980px;table-layout:fixed}',
      '.roster th,.roster td{border-bottom:1px solid var(--rule);border-right:1px solid var(--rule);padding:6px;vertical-align:top}',
      '.roster thead th{position:sticky;top:0;z-index:2;background:var(--sheet-2);text-align:left;font-weight:600;font-size:var(--t-sm);color:var(--ink-2);padding:8px 8px 7px}',
      '.roster thead th .d-num{font-size:var(--t-lg);font-weight:700;font-stretch:78%;color:var(--ink);margin-right:5px}',
      '.roster thead th.today{box-shadow:inset 0 -2px 0 var(--ink)}',
      '.roster thead th .d-note{display:block;font-size:var(--t-xs);color:var(--wait);font-weight:600}',
      '.roster .who-col{width:188px;position:sticky;left:0;z-index:1;background:var(--sheet)}',
      '.roster thead .who-col{z-index:3;background:var(--sheet-2)}',
      '.roster .hrs-col{width:86px;text-align:right}',
      '.roster tbody th{font-weight:500;text-align:left}',
      '.roster .grp th{background:var(--sheet-2);font-weight:700;font-size:var(--t-sm);color:var(--ink);padding:6px 8px;position:sticky;left:0}',
      '.roster .grp td{background:var(--sheet-2)}',
      '.roster .cell{display:flex;flex-direction:column;gap:4px;min-height:40px}',
      '.roster .add{opacity:0;border:1px dashed var(--rule-2);background:transparent;border-radius:var(--r-1);height:24px;color:var(--ink-3);font-size:var(--t-xs);width:100%}',
      '.roster td:hover .add,.roster .add:focus{opacity:1}',
      '.roster .unav{font-size:var(--t-xs);color:var(--ink-3);padding:4px 2px}',
      '.roster .p-name{display:flex;align-items:center;gap:8px;min-width:0}',
      '.roster .p-name .nm{font-weight:600;white-space:nowrap}',
      /* with the suggestions panel open the grid keeps its width and scrolls, rather than squeezing shift times */
      '.rt-layout.with-panel .roster{min-width:1120px}',
      '.roster .p-sub{font-size:var(--t-xs);color:var(--ink-3);margin:2px 0 4px 30px}',
      '.roster .p-meter{margin-left:30px;max-width:120px}',
      '.roster tr.me th,.roster tr.me td{background:var(--hi-soft)}',
      '.roster tr.me .p-sub,.roster tr.me .unav{color:var(--ink-2)}',
      '.roster .tot td,.roster .tot th{background:var(--sheet-2);font-size:var(--t-sm);font-weight:600;color:var(--ink-2)}',
      '.shift.suggest{border:1.5px dashed var(--blue);background:var(--blue-soft);color:var(--ink)}',
      '.shift.suggest .s-meta{color:var(--blue);font-weight:600}',
      '.rt-layout{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;align-items:start}',
      '.rt-layout.with-panel{grid-template-columns:minmax(0,1fr) 340px}',
      '.fill-panel{position:sticky;top:0}',
      '.fill-panel .sheet-head{background:var(--sheet-2)}',
      '.sug{display:flex;flex-direction:column;gap:6px;padding:12px 16px;border-bottom:1px solid var(--rule)}',
      '.sug:last-child{border-bottom:0}',
      '.sug .why{font-size:var(--t-sm);color:var(--ink-2)}',
      '.sug .when{font-size:var(--t-sm);font-weight:650}',
      '.day-strip{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-bottom:14px}',
      '.day-strip a{display:flex;flex-direction:column;align-items:center;padding:6px 0;border-radius:var(--r-2);text-decoration:none;border:1px solid transparent;font-size:var(--t-xs);color:var(--ink-2)}',
      '.day-strip a b{font-size:var(--t-lg);font-stretch:78%;color:var(--ink)}',
      '.day-strip a[aria-current="true"]{border-color:var(--ink);background:var(--sheet)}',
      '.day-strip a .dots{height:6px;display:flex;gap:2px;margin-top:2px}',
      '.day-strip a .dots i{width:5px;height:5px;border-radius:50%;background:var(--ink-3)}',
      '.day-strip a .dots i.o{background:transparent;border:1px solid var(--ink-3)}',
      '.day-strip a .dots i.b{background:var(--pen)}',
      '.day-list .grp-h{font-weight:700;font-size:var(--t-sm);color:var(--ink-2);margin:14px 0 6px}',
      '.day-row{display:grid;grid-template-columns:118px minmax(0,1fr);gap:10px;align-items:center;padding:6px 0}',
      '.day-row .shift{max-width:none}',
      '.tl{position:relative;border:1px solid var(--rule);border-radius:var(--r-3);background:var(--sheet);overflow-x:auto}',
      '.tl-inner{min-width:760px;position:relative;padding:8px 12px 12px}',
      '.tl-hours{display:grid;grid-template-columns:150px repeat(17,minmax(0,1fr));font-size:var(--t-xs);color:var(--ink-3);border-bottom:1px solid var(--rule);padding-bottom:4px;margin-bottom:6px}',
      '.tl-row{display:grid;grid-template-columns:150px minmax(0,1fr);align-items:center;min-height:34px}',
      '.tl-track{position:relative;height:26px;background-image:linear-gradient(90deg,var(--rule) 1px,transparent 1px);background-size:calc(100% / 17) 100%}',
      '.tl-bar{position:absolute;top:2px;bottom:2px;border-radius:var(--r-1);border:1px solid var(--rule-2);background:var(--sheet-2);font-size:var(--t-xs);font-weight:600;padding:3px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.tl-bar.open{border-style:dashed;background-image:repeating-linear-gradient(135deg,var(--hatch) 0 1.5px,transparent 1.5px 7px)}',
      '.tl-bar.mine{background:var(--hi);border-color:var(--hi);color:var(--hi-ink)}',
      '.tl-now{position:absolute;top:0;bottom:0;width:2px;background:var(--ink)}',
      '.tl-now span{position:absolute;top:-2px;left:4px;font-size:var(--t-xs);font-weight:700;color:var(--ink);background:var(--sheet);padding:0 4px;border-radius:2px;white-space:nowrap}',
      '.month{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-top:1px solid var(--rule);border-left:1px solid var(--rule);background:var(--sheet);border-radius:var(--r-3);overflow:hidden}',
      '.month > div{border-right:1px solid var(--rule);border-bottom:1px solid var(--rule);min-height:92px;padding:6px 8px;font-size:var(--t-sm)}',
      '.month .mh{min-height:0;background:var(--sheet-2);font-weight:600;color:var(--ink-2)}',
      '.month .mn{font-weight:700;font-stretch:78%;font-size:var(--t-md)}',
      '.month .out{background:var(--sheet-2);color:var(--ink-3)}',
      '.month .today .mn{background:var(--ink);color:var(--sheet);border-radius:3px;padding:0 4px}',
      '.my-shift{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:14px;align-items:center;padding:14px 0;border-bottom:1px solid var(--rule)}',
      '.my-shift .ms-day{display:flex;flex-direction:column;line-height:1.05}',
      '.my-shift .ms-day b{font-size:30px;font-stretch:72%;font-weight:800}',
      '.my-shift .ms-day span{font-size:var(--t-sm);color:var(--ink-2);font-weight:600}',
      '.my-shift .ms-time{font-size:var(--t-lg);font-weight:700;font-stretch:80%}',
      '.my-shift.past{opacity:.55}',
      '.tpl-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center}',
      '@container app (max-width:760px){.rt-layout.with-panel{grid-template-columns:minmax(0,1fr)}.fill-panel{position:static}.my-shift{grid-template-columns:52px minmax(0,1fr)}.my-shift .ms-act{grid-column:2}.my-shift .ms-day b{font-size:26px}}',
    ].join('\n'),
  );

  var POS = D.company.positions;
  var NOTE = {
    '2026-10-04': 'Clocks go forward 2am',
    '2026-10-05': 'Labour Day, holiday hours',
  };

  /* the auto-scheduler's answer for next week's open shifts */
  var PLAN = [
    {
      date: '2026-10-05',
      tpl: 'B2',
      person: 'alex',
      why: 'Asked for more hours. Free all Monday.',
    },
    {
      date: '2026-10-05',
      tpl: 'F2',
      person: 'chloe',
      why: 'Chloe bid on this shift.',
    },
    {
      date: '2026-10-07',
      tpl: 'B2',
      person: 'alex',
      why: 'Alex bid on this shift. 29.5 hours next week with it.',
    },
    {
      date: '2026-10-08',
      tpl: 'B2',
      person: 'sara',
      why: 'Available, part-time. Takes Sara to 30 hours.',
    },
    {
      date: '2026-10-10',
      tpl: 'BD',
      person: 'jordan',
      why: 'Holds an RSA and is free Saturday night. Priya was skipped: she opens Sunday at 7am.',
    },
    {
      date: '2026-10-11',
      tpl: 'F2',
      person: 'grace',
      why: 'Available. 11 hours rest after Saturday dinner.',
    },
  ];
  var UNFILLED = [
    {
      date: '2026-10-05',
      tpl: 'K2',
      why: 'Hamish, Noah and Josh have marked Labour Day as unavailable. Omar can’t be rostered until onboarding is done.',
    },
    {
      date: '2026-10-10',
      tpl: 'B3',
      why: 'No barista is free Saturday 9am to 1pm. Ellie could take it once onboarding is done; she has 4 things left.',
    },
  ];

  function week(ctx) {
    var p = ctx.p1;
    if (p === 'this' || p === 'next') return p;
    if (ctx.staff) return 'this';
    return 'next';
  }
  function canEdit(ctx, wk) {
    if (MS.readOnly()) return false;
    if (ctx.role === 'employee') return false;
    return true;
  }
  function weekLabel(wk) {
    var d = Q.weekDates(wk);
    if (d[0].slice(5, 7) !== d[6].slice(5, 7))
      return F.short(d[0]) + ' to ' + F.short(d[6]);
    return F.dnum(d[0]) + ' to ' + F.dnum(d[6]) + ' October';
  }
  function weekShifts(wk) {
    return D.shifts.filter(function (s) {
      return s.week === wk;
    });
  }
  function isDraft(wk) {
    return weekShifts(wk).some(function (s) {
      return s.state === 'draft';
    });
  }
  function breaches(wk) {
    return weekShifts(wk).filter(function (s) {
      return s.breach;
    });
  }
  function openCount(wk) {
    return weekShifts(wk).filter(function (s) {
      return !s.person;
    }).length;
  }

  function sugFor(ctx, s) {
    var list = ctx.local.suggest || [];
    for (var i = 0; i < list.length; i++)
      if (list[i].id === s.id) return list[i];
    return null;
  }

  function block(ctx, s, opts) {
    opts = opts || {};
    var sug = sugFor(ctx, s);
    if (sug) {
      return (
        '<button type="button" class="shift suggest" data-act="shift" data-id="' +
        s.id +
        '" aria-label="Suggested: ' +
        esc(MS.name(sug.person)) +
        ', ' +
        F.range(s) +
        '"><span class="s-time">' +
        F.range(s) +
        '</span><span class="s-meta">' +
        esc(MS.short(sug.person)) +
        '?</span></button>'
      );
    }
    return ui.shift(s, {
      act: 'shift',
      markMine: true,
      showName: opts.showName,
      meta: opts.meta,
    });
  }

  /* ------------------------------------------------------------ week grid */
  function grid(ctx, wk) {
    var dates = Q.weekDates(wk);
    var edit = canEdit(ctx, wk);
    var shifts = weekShifts(wk);
    var posOrder = POS.slice();
    if (ctx.role === 'tl') posOrder = ['Floor', 'Barista', 'Kitchen'];
    var filter = ctx.local.pos || 'all';
    var head =
      '<thead><tr><th class="who-col" scope="col">' +
      (ctx.staff ? 'Team' : 'Person') +
      '</th>' +
      dates
        .map(function (d) {
          return (
            '<th scope="col" class="' +
            (d === D.now.date ? 'today' : '') +
            '"><span class="d-num">' +
            F.dnum(d) +
            '</span>' +
            F.dow(d) +
            (NOTE[d] ? '<span class="d-note">' + NOTE[d] + '</span>' : '') +
            '</th>'
          );
        })
        .join('') +
      '<th class="hrs-col" scope="col">Week</th></tr></thead>';

    var rows = '';
    posOrder.forEach(function (pos) {
      if (filter !== 'all' && filter !== pos) return;
      rows +=
        '<tr class="grp"><th colspan="9" scope="rowgroup">' +
        pos +
        '</th></tr>';
      var opens = shifts.filter(function (s) {
        return s.position === pos && !s.person;
      });
      if (opens.length || (ctx.local.suggest && ctx.local.suggest.length)) {
        var anyHere = opens.length;
        if (anyHere) {
          rows +=
            '<tr' +
            (pos === 'Barista' ? ' data-note="open-row"' : '') +
            '><th class="who-col" scope="row"><div class="p-name"><span class="av" style="background:transparent;border:1.5px dashed var(--ink-3)" aria-hidden="true"></span><span class="nm">Open shifts</span></div><div class="p-sub">Anyone in ' +
            pos.toLowerCase() +
            ' can pick these up</div></th>' +
            dates
              .map(function (d) {
                var here = opens.filter(function (s) {
                  return s.date === d;
                });
                return (
                  '<td><div class="cell">' +
                  here
                    .map(function (s) {
                      return block(ctx, s);
                    })
                    .join('') +
                  '</div></td>'
                );
              })
              .join('') +
            '<td class="hrs-col faint small">' +
            opens.length +
            ' open</td></tr>';
        }
      }
      var people = D.people.filter(function (p) {
        return p.position === pos;
      });
      people.forEach(function (p) {
        var mine = ctx.me.id === p.id;
        var wh = Q.hours(p.id, { week: wk });
        var mh = Q.hours(p.id, { month: '2026-10' });
        var sub =
          p.type +
          (p.status === 'onboarding'
            ? ', starting ' + F.short(p.start)
            : p.status === 'leaving'
              ? ', last day ' + F.short(p.lastDay)
              : '');
        rows +=
          '<tr' +
          (mine ? ' class="me"' : '') +
          '><th class="who-col" scope="row"><div class="p-name">' +
          ui.av(p.id, 'sm') +
          '<span class="nm">' +
          (mine
            ? '<span class="hl">' + esc(MS.short(p.id)) + '</span>'
            : ctx.manager
              ? '<a href="' +
                MS.link('people', 'person', p.id) +
                '">' +
                esc(MS.short(p.id)) +
                '</a>'
              : esc(MS.short(p.id))) +
          '</span></div><div class="p-sub">' +
          esc(sub) +
          '</div>' +
          (ctx.manager
            ? '<div class="p-meter" title="October: ' +
              F.h(mh) +
              ' of 152 hours">' +
              ui.meter(mh, 152, 'October: ' + F.h(mh) + ' of 152 hours') +
              '</div>'
            : '') +
          '</th>' +
          dates
            .map(function (d) {
              var here = shifts.filter(function (s) {
                return s.person === p.id && s.date === d;
              });
              var un = MS.unavailable(p.id, d);
              var inner = here
                .map(function (s) {
                  return block(ctx, s, { meta: s.label });
                })
                .join('');
              if (!here.length && un)
                inner = '<span class="unav">' + esc(un) + '</span>';
              else if (!here.length && edit && p.status === 'active')
                inner =
                  '<button type="button" class="add" data-act="add-shift" data-person="' +
                  p.id +
                  '" data-date="' +
                  d +
                  '" aria-label="Add a shift for ' +
                  esc(MS.name(p.id)) +
                  ' on ' +
                  F.day(d) +
                  '">+ Add</button>';
              return '<td><div class="cell">' + inner + '</div></td>';
            })
            .join('') +
          '<td class="hrs-col num"><strong>' +
          (wh ? F.h(wh) : '–') +
          '</strong></td></tr>';
      });
    });
    var totals =
      '<tr class="tot"><th class="who-col" scope="row">Hours rostered</th>' +
      dates
        .map(function (d) {
          var h = 0;
          var o = 0;
          shifts.forEach(function (s) {
            if (s.date !== d) return;
            if (s.person) h += F.hours(s);
            else o += 1;
          });
          return (
            '<td class="num">' +
            F.h(h) +
            (o ? ' <span class="faint">+' + o + ' open</span>' : '') +
            '</td>'
          );
        })
        .join('') +
      '<td class="hrs-col num">' +
      F.h(
        shifts.reduce(function (a, s) {
          return a + (s.person ? F.hours(s) : 0);
        }, 0),
      ) +
      '</td></tr>';
    return (
      '<div class="roster-wrap" data-note="grid" data-tour="grid"><table class="roster"><caption class="sr">Roster for ' +
      weekLabel(wk) +
      '</caption>' +
      head +
      '<tbody>' +
      rows +
      totals +
      '</tbody></table></div>'
    );
  }

  /* ------------------------------------------------------------ day list (phones) */
  function dayList(ctx, wk) {
    var dates = Q.weekDates(wk);
    var sel =
      ctx.local['day-' + wk] ||
      (dates.indexOf(D.now.date) !== -1 ? D.now.date : dates[0]);
    var strip =
      '<div class="day-strip" role="tablist" aria-label="Day">' +
      dates
        .map(function (d) {
          var ds = Q.shiftsOn(d);
          var dots = '';
          var o = ds.filter(function (s) {
            return !s.person;
          }).length;
          var b = ds.filter(function (s) {
            return s.breach;
          }).length;
          var mine = ds.filter(function (s) {
            return s.person === ctx.me.id;
          }).length;
          if (mine)
            dots +=
              '<i style="background:var(--hi);border:1px solid var(--ink-3)"></i>';
          if (o) dots += '<i class="o"></i>';
          if (b) dots += '<i class="b"></i>';
          return (
            '<a href="#" role="tab" data-act="pick-day" data-date="' +
            d +
            '" data-wk="' +
            wk +
            '" aria-current="' +
            (d === sel) +
            '" aria-selected="' +
            (d === sel) +
            '">' +
            F.dow(d) +
            '<b>' +
            F.dnum(d) +
            '</b><span class="dots">' +
            dots +
            '</span></a>'
          );
        })
        .join('') +
      '</div>';
    var ds = Q.shiftsOn(sel);
    var body =
      '<div class="day-list">' +
      (NOTE[sel]
        ? ui.callout(
            'wait',
            'info',
            NOTE[sel],
            sel === '2026-10-05'
              ? 'Public holiday in NSW. Opening hours are 7am to 2pm.'
              : 'Daylight saving starts. No shifts run across 2am, so nothing changes on the roster.',
          )
        : '');
    POS.forEach(function (pos) {
      var list = ds.filter(function (s) {
        return s.position === pos;
      });
      if (!list.length) return;
      list.sort(function (a, b) {
        return a.start.localeCompare(b.start);
      });
      body += '<div class="grp-h">' + pos + '</div>';
      list.forEach(function (s) {
        body +=
          '<div class="day-row"><span class="small">' +
          (s.person
            ? s.person === ctx.me.id
              ? '<span class="hl">' + esc(MS.short(s.person)) + '</span>'
              : esc(MS.short(s.person))
            : '<span class="faint">Open</span>') +
          '</span>' +
          block(ctx, s, { meta: s.label }) +
          '</div>';
      });
    });
    body += '</div>';
    return strip + body;
  }

  /* ------------------------------------------------------------ day timeline */
  function dayTimeline(ctx, wk) {
    var dates = Q.weekDates(wk);
    var sel =
      ctx.p2 && dates.indexOf(ctx.p2) !== -1
        ? ctx.p2
        : dates.indexOf(D.now.date) !== -1
          ? D.now.date
          : dates[0];
    var ds = Q.shiftsOn(sel)
      .slice()
      .sort(function (a, b) {
        return (a.position + a.start).localeCompare(b.position + b.start);
      });
    function pct(t) {
      var p = t.split(':');
      var m = +p[0] * 60 + +p[1];
      return Math.max(0, Math.min(100, ((m - 360) / (17 * 60)) * 100));
    }
    var hours = '';
    for (var h = 6; h < 23; h++)
      hours +=
        '<span>' +
        (h === 12 ? '12pm' : h > 12 ? h - 12 + 'pm' : h + 'am') +
        '</span>';
    var nowLine =
      sel === D.now.date
        ? '<div class="tl-now" style="left:calc(150px + (100% - 150px) * ' +
          (pct(D.now.time) / 100).toFixed(4) +
          ')"><span>Now ' +
          F.time(D.now.time) +
          '</span></div>'
        : '';
    var rows = ds
      .map(function (s) {
        var cls =
          'tl-bar' +
          (!s.person ? ' open' : s.person === ctx.me.id ? ' mine' : '');
        var l = pct(s.start);
        var w = pct(s.end) - l;
        return (
          '<div class="tl-row"><span class="small">' +
          (s.person
            ? esc(MS.short(s.person))
            : '<span class="faint">Open</span>') +
          '<span class="faint xsmall" style="display:block">' +
          esc(s.label) +
          '</span></span><div class="tl-track"><button type="button" class="' +
          cls +
          '" data-act="shift" data-id="' +
          s.id +
          '" style="left:' +
          l +
          '%;width:' +
          w +
          '%">' +
          F.range(s) +
          '</button></div></div>'
        );
      })
      .join('');
    var strip =
      '<div class="seg" role="group" aria-label="Day" style="margin-bottom:12px;flex-wrap:wrap">' +
      dates
        .map(function (d) {
          return (
            '<a href="' +
            MS.link('roster', wk, d) +
            '"' +
            (d === sel ? ' aria-current="page"' : '') +
            '>' +
            F.dow(d) +
            ' ' +
            F.dnum(d) +
            '</a>'
          );
        })
        .join('') +
      '</div>';
    return (
      strip +
      '<div class="tl"><div class="tl-inner"><div class="tl-hours"><span></span>' +
      hours +
      '</div><div style="position:relative">' +
      rows +
      nowLine +
      '</div></div></div>'
    );
  }

  /* ------------------------------------------------------------ month */
  function month() {
    var cells = '';
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(function (d) {
      cells += '<div class="mh">' + d + '</div>';
    });
    var start = '2026-09-28';
    for (var i = 0; i < 35; i++) {
      var d = F.addDays(start, i);
      var inMonth = d.slice(0, 7) === '2026-10';
      var ds = Q.shiftsOn(d);
      var open = ds.filter(function (s) {
        return !s.person;
      }).length;
      var info = ds.length
        ? '<div class="small">' +
          ds.length +
          ' shifts</div>' +
          (open
            ? '<div class="small" style="color:var(--wait)">' +
              open +
              ' open</div>'
            : '') +
          (ds.some(function (s) {
            return s.breach;
          })
            ? '<div class="small" style="color:var(--pen)">1 rule breach</div>'
            : '')
        : d > '2026-10-11'
          ? '<div class="small faint">Not rostered yet</div>'
          : '';
      cells +=
        '<div class="' +
        (inMonth ? '' : 'out') +
        (d === D.now.date ? ' today' : '') +
        '"><span class="mn">' +
        F.dnum(d) +
        '</span>' +
        info +
        '</div>';
    }
    return (
      '<div class="month">' +
      cells +
      '</div><p class="small faint" style="margin-top:10px">Weeks after 11 October haven’t been rostered. Apply a template to start one.</p>'
    );
  }

  /* ------------------------------------------------------------ fill panel */
  function fillPanel(ctx) {
    var st = ctx.local.fill;
    if (!st) return '';
    var body;
    if (st === 'running') {
      body =
        '<div style="padding:18px" class="stack"><strong>Checking 17 people</strong><span class="small muted">Availability, positions, the 10-hour rest rule and the 12 and 152-hour caps.</span><div class="meter"><span style="width:62%"></span></div></div>';
    } else {
      var list = ctx.local.suggest || [];
      body =
        (list.length
          ? list
              .map(function (sg) {
                var s = Q.shift(sg.id);
                return (
                  '<div class="sug"><span class="when">' +
                  F.day(s.date) +
                  ', ' +
                  esc(s.label) +
                  ', ' +
                  F.range(s) +
                  '</span><span class="row" style="gap:8px">' +
                  ui.av(sg.person, 'sm') +
                  '<strong>' +
                  esc(MS.name(sg.person)) +
                  '</strong></span><span class="why">' +
                  esc(sg.why) +
                  '</span><span class="row"><button class="btn sm" type="button" data-act="accept" data-id="' +
                  s.id +
                  '">Accept</button><button class="btn sm quiet" type="button" data-act="shift" data-id="' +
                  s.id +
                  '">Pick someone else</button></span></div>'
                );
              })
              .join('')
          : '<div class="sug"><span class="why">All suggestions handled.</span></div>') +
        (ctx.local.unfilled && ctx.local.unfilled.length
          ? '<div class="sug" style="background:var(--sheet-2)"><span class="when">Couldn’t fill ' +
            ctx.local.unfilled.length +
            '</span>' +
            ctx.local.unfilled
              .map(function (u) {
                var s = D.findShift(u.date, u.tpl);
                return (
                  '<div class="stack" style="gap:2px;margin-top:6px"><span class="small strong">' +
                  F.day(s.date) +
                  ', ' +
                  esc(s.label) +
                  ', ' +
                  F.range(s) +
                  '</span><span class="why">' +
                  esc(u.why) +
                  '</span></div>'
                );
              })
              .join('') +
            '<span class="small muted" style="margin-top:6px">These stay open on the roster, and staff can pick them up once it’s published.</span></div>'
          : '');
    }
    return (
      '<aside class="fill-panel sheet" data-note="fill-panel" aria-label="Suggestions">' +
      '<div class="sheet-head"><h3>Suggestions for open shifts</h3><button class="icon-btn" type="button" data-act="fill-close" aria-label="Close suggestions">' +
      MS.icon('x') +
      '</button></div>' +
      body +
      (st === 'done' && ctx.local.suggest && ctx.local.suggest.length
        ? '<div class="modal-foot" style="justify-content:space-between"><button class="btn quiet" type="button" data-act="discard">Discard all</button><button class="btn primary" type="button" data-act="accept-all">Accept all ' +
          ctx.local.suggest.length +
          '</button></div>'
        : '') +
      '</aside>'
    );
  }

  /* ------------------------------------------------------------ manager view */
  function managerView(ctx) {
    var wk = week(ctx);
    var view = ctx.local.view || 'week';
    if (ctx.p1 === 'fill' && !ctx.local.fill && !MS.readOnly()) {
      wk = 'next';
      startFill(ctx, true);
    }
    var draft = isDraft(wk);
    var br = breaches(wk);
    var open = openCount(wk);
    var edit = canEdit(ctx, wk);
    var manager = ctx.manager;
    var actions = '';
    if (wk === 'next' && edit) {
      actions +=
        '<a class="btn quiet" href="' +
        MS.link('roster', 'templates') +
        '">Templates</a>';
      if (manager)
        actions +=
          '<button class="btn" type="button" data-act="fill" data-tour="fill" data-note="fill-btn"' +
          (open ? '' : ' disabled') +
          '>Fill open shifts</button>';
      if (manager)
        actions +=
          '<button class="btn primary" type="button" data-act="publish" data-tour="publish">' +
          (draft ? 'Publish next week' : 'Published') +
          '</button>';
      else
        actions +=
          '<span class="small faint" style="max-width:24ch">A manager publishes the roster when it’s ready</span>';
    } else if (wk === 'this' && edit) {
      actions +=
        '<a class="btn quiet" href="' +
        MS.link('roster', 'templates') +
        '">Templates</a><a class="btn" href="' +
        MS.link('roster', 'next') +
        '">Go to next week</a>';
    }
    var sub =
      wk === 'next'
        ? draft
          ? 'Draft. Staff can’t see it until you publish.'
          : 'Published. Staff can see it.'
        : 'Published. Changes you make now are sent to the people affected.';
    var state =
      '<span class="rt-state">' +
      (draft
        ? '<span class="pencil-dot"></span>In pencil until published'
        : '<span class="ink-dot"></span>In ink: published') +
      '</span>';

    var issues = '';
    if (br.length && wk === 'next') {
      var b = br[0];
      issues += ui.callout(
        'pen',
        'alert',
        '1 shift breaks a rule. Fix it before publishing.',
        esc(MS.first(b.person)) +
          ', ' +
          F.day(b.date) +
          ' ' +
          F.range(b) +
          '. ' +
          esc(b.breach.text),
        '<button class="btn sm" type="button" data-act="shift" data-id="' +
          b.id +
          '">Fix it</button>',
      );
    }
    if (wk === 'next' && open && !ctx.local.fill) {
      issues += ui.callout(
        '',
        'info',
        open + ' open shifts',
        manager
          ? 'Fill open shifts suggests someone for each one. Anything left over is offered to staff once you publish.'
          : 'Open shifts are offered to staff once a manager publishes.',
        '',
      );
    }

    var bar =
      '<div class="rt-bar">' +
      '<span class="seg" role="group" aria-label="Week"><a href="' +
      MS.link('roster', 'this') +
      '"' +
      (wk === 'this' ? ' aria-current="page"' : '') +
      '>This week</a><a href="' +
      MS.link('roster', 'next') +
      '"' +
      (wk === 'next' ? ' aria-current="page"' : '') +
      '>Next week</a></span>' +
      '<span class="rt-week"><strong>' +
      weekLabel(wk) +
      '</strong>' +
      state +
      '</span>' +
      '<span class="grow"></span>' +
      '<span class="seg hide-phone" role="group" aria-label="View"><button type="button" data-act="view" data-v="day" aria-pressed="' +
      (view === 'day') +
      '">Day</button><button type="button" data-act="view" data-v="week" aria-pressed="' +
      (view === 'week') +
      '">Week</button><button type="button" data-act="view" data-v="month" aria-pressed="' +
      (view === 'month') +
      '">Month</button></span>' +
      '<label class="sr" for="pos-filter">Position</label><select class="select hide-phone" id="pos-filter" data-change="pos" style="width:auto;height:36px"><option value="all">All positions</option>' +
      POS.map(function (p) {
        return (
          '<option' +
          (ctx.local.pos === p ? ' selected' : '') +
          '>' +
          p +
          '</option>'
        );
      }).join('') +
      '</select></div>';

    var legend =
      '<div class="shift-legend" style="margin-top:12px" data-note="legend"><span><span class="shift" aria-hidden="true"></span>Published</span><span><span class="shift pencil" aria-hidden="true"></span>Pencilled in</span><span><span class="shift open" aria-hidden="true"></span>Open</span><span><span class="shift suggest" aria-hidden="true"></span>Suggested</span><span><span class="shift breach" aria-hidden="true" style="text-align:center"><span class="s-time" style="font-size:11px">9–5</span></span>Breaks a rule</span><span>' +
      MS.icon('repeat', 'sm') +
      ' Swap in progress</span></div>';

    var main;
    if (view === 'month') main = month();
    else if (view === 'day')
      main =
        '<div class="hide-phone">' +
        dayTimeline(ctx, wk) +
        '</div><div class="show-phone">' +
        dayList(ctx, wk) +
        '</div>';
    else
      main =
        '<div class="hide-phone">' +
        grid(ctx, wk) +
        legend +
        '</div><div class="show-phone">' +
        dayList(ctx, wk) +
        '</div>';

    return (
      '<div class="page wide">' +
      ui.ph({ title: 'Roster', sub: sub, actions: actions }) +
      (issues
        ? '<div class="stack" style="margin-bottom:14px">' + issues + '</div>'
        : '') +
      bar +
      '<div class="rt-layout' +
      (ctx.local.fill ? ' with-panel' : '') +
      '"><div style="min-width:0">' +
      main +
      '</div>' +
      fillPanel(ctx) +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ staff view */
  function staffView(ctx) {
    var tab = ctx.p1 === 'team' ? 'team' : 'mine';
    var me = ctx.me.id;
    var tabs = ui.tabs(
      [
        { key: 'mine', label: 'My shifts', href: MS.link('roster') },
        { key: 'team', label: 'Whole team', href: MS.link('roster', 'team') },
      ],
      tab,
    );
    var body;
    /* staff only ever see published weeks; next week appears here the moment it's published */
    var nextOut = !isDraft('next');
    var teamWk = nextOut && ctx.p2 === 'next' ? 'next' : 'this';
    if (tab === 'team') {
      body =
        (nextOut
          ? '<div class="rt-bar"><span class="seg" role="group" aria-label="Week"><a href="' +
            MS.link('roster', 'team') +
            '"' +
            (teamWk === 'this' ? ' aria-current="page"' : '') +
            '>This week</a><a href="' +
            MS.link('roster', 'team', 'next') +
            '"' +
            (teamWk === 'next' ? ' aria-current="page"' : '') +
            '>Next week</a></span><span class="small muted">' +
            weekLabel(teamWk) +
            '. Your shifts are highlighted.</span></div>'
          : '<p class="muted" style="margin-bottom:12px">This week, ' +
            weekLabel('this') +
            '. Your shifts are highlighted. Next week\u2019s roster isn\u2019t out yet.</p>') +
        '<div class="hide-phone">' +
        grid(ctx, teamWk) +
        '</div><div class="show-phone">' +
        dayList(ctx, teamWk) +
        '</div>';
    } else {
      var now = D.now.date + 'T' + D.now.time;
      var row = function (s) {
        var past = s.date + 'T' + s.end < now;
        var sw = s.swap ? Q.swap(s.swap) : null;
        var co = Q.coworkers(s);
        return (
          '<div class="my-shift' +
          (past ? ' past' : '') +
          '"><div class="ms-day"><b>' +
          F.dnum(s.date) +
          '</b><span>' +
          F.dow(s.date) +
          '</span></div>' +
          '<div style="min-width:0"><div class="ms-time"><span class="hl">' +
          F.range(s) +
          '</span></div><div class="small muted">' +
          esc(s.label) +
          ', ' +
          F.h(F.hours(s)) +
          '</div>' +
          (co.length
            ? '<div class="row small faint" style="margin-top:4px;gap:6px"><span class="avs">' +
              co
                .slice(0, 4)
                .map(function (id) {
                  return ui.av(id, 'sm');
                })
                .join('') +
              '</span>With ' +
              co.slice(0, 3).map(MS.first).join(', ') +
              (co.length > 3 ? ' and ' + (co.length - 3) + ' more' : '') +
              '</div>'
            : '') +
          (sw && sw.stage === 'owner'
            ? '<div style="margin-top:6px">' +
              ui.chip(MS.first(sw.to) + ' offered a swap', 'blue', 'repeat') +
              '</div>'
            : '') +
          '</div>' +
          '<div class="ms-act">' +
          (past
            ? '<span class="small faint">Done</span>'
            : sw && sw.stage !== 'done'
              ? '<a class="btn sm" href="' +
                MS.link('market') +
                '">See swap</a>'
              : MS.readOnly()
                ? ''
                : '<a class="btn sm" href="' +
                  MS.link('market', 'post', s.id) +
                  '">Swap</a>') +
          '</div></div>'
        );
      };
      var wh = Q.hours(me, { week: 'this' });
      var mh =
        Q.hours(me, { month: '2026-10' }) -
        (nextOut ? 0 : Q.hours(me, { week: 'next' }));
      var nextList = Q.shiftsFor(me, 'next');
      body =
        '<div class="cols side"><div>' +
        '<div class="section-head" style="margin-bottom:4px"><h2>This week</h2><span class="sh-sub">' +
        weekLabel('this') +
        '</span></div>' +
        Q.shiftsFor(me, 'this').map(row).join('') +
        (nextOut
          ? '<div class="section-head" style="margin:28px 0 4px"><h2>Next week</h2><span class="sh-sub">' +
            weekLabel('next') +
            ', just published</span></div>' +
            (nextList.length
              ? nextList.map(row).join('')
              : '<p class="muted" style="padding:12px 0">You\u2019re not rostered next week. Open shifts you can pick up are on Swaps.</p>')
          : '<div class="callout" style="margin-top:20px">' +
            MS.icon('clock') +
            '<div class="c-body"><div class="c-title">Next week isn\u2019t published yet</div>Jordan usually publishes by Friday afternoon. You\u2019ll get a notification when it\u2019s out.</div></div>') +
        '</div><div class="stack lg">' +
        '<div class="sheet pad stack"><span class="small muted">Hours this week</span><span style="font-size:32px;font-weight:800;font-stretch:72%" class="num">' +
        F.h(wh) +
        '</span>' +
        '<span class="small muted">October ' +
        (nextOut ? 'rostered so far' : 'so far') +
        '</span>' +
        ui.meter(mh, 152) +
        '<span class="small faint num">' +
        F.h(mh) +
        ' of the 152 hour monthly limit</span></div>' +
        '<div class="sheet pad stack"><strong>See shifts in your calendar</strong><span class="small muted">Subscribe once and your shifts appear in Google, Apple or Outlook calendar, including swaps.</span><a class="btn sm" href="' +
        MS.link('settings', 'calendar') +
        '" style="align-self:flex-start">Set up calendar</a></div>' +
        '</div></div>';
    }
    return (
      '<div class="page">' +
      ui.ph({
        title: 'Roster',
        sub:
          tab === 'mine'
            ? 'Your shifts, with who you’re working with.'
            : 'Everyone’s published shifts.',
        actions:
          '<a class="btn" href="' +
          MS.link('availability') +
          '">Change availability</a>',
      }) +
      tabs +
      body +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ templates */
  function templates(ctx) {
    var tpls = [
      {
        name: 'Standard week',
        detail: 'Café 7 days, dinner Friday and Saturday',
        shifts: 54,
        hours: 371,
        used: 'Used for 5 to 11 Oct',
      },
      {
        name: 'Public holiday',
        detail: 'Short day, 7am to 2pm, 6 shifts',
        shifts: 6,
        hours: 38,
        used: 'Used for Mon 5 Oct',
      },
      {
        name: 'Christmas to New Year',
        detail: 'Closed 25 and 26 Dec, short days to 2 Jan',
        shifts: 31,
        hours: 196,
        used: 'Draft, not used yet',
        draft: true,
      },
    ];
    return (
      '<div class="page">' +
      ui.ph({
        crumbs: '<a href="' + MS.link('roster') + '">Roster</a> / Templates',
        title: 'Templates',
        sub:
          'A template is a week of shifts without names. Apply one to a new week, then fill it.' +
          (MS.readOnly()
            ? ' Templates can’t be applied while Minishift is paused.'
            : ''),
        actions: MS.readOnly()
          ? ''
          : '<button class="btn" type="button" data-act="save-tpl">Save next week as a template</button>',
      }) +
      '<ul class="list sheet in-sheet">' +
      tpls
        .map(function (t) {
          return (
            '<li class="tpl-row"><div class="li-main"><div class="li-title">' +
            esc(t.name) +
            (t.draft ? ' ' + ui.chip('Draft', 'line') : '') +
            '</div><div class="li-sub">' +
            esc(t.detail) +
            '. ' +
            t.shifts +
            ' shifts, ' +
            t.hours +
            ' hours. ' +
            esc(t.used) +
            '.</div></div>' +
            (MS.readOnly()
              ? ''
              : '<div class="row"><button class="btn sm" type="button" data-act="apply-tpl" data-name="' +
                esc(t.name) +
                '">Apply to a week</button><button class="btn sm quiet" type="button" data-act="toast" data-msg="Opens the template in the week grid, with no names">Edit</button></div>') +
            '</li>'
          );
        })
        .join('') +
      '</ul></div>'
    );
  }

  function startFill(ctx, silent) {
    ctx.local.fill = 'running';
    ctx.local.suggest = [];
    ctx.local.unfilled = [];
    setTimeout(
      function () {
        ctx.local.fill = 'done';
        ctx.local.suggest = PLAN.map(function (p) {
          var s = D.findShift(p.date, p.tpl);
          return s && !s.person
            ? { id: s.id, person: p.person, why: p.why }
            : null;
        }).filter(Boolean);
        ctx.local.unfilled = UNFILLED.filter(function (u) {
          var s = D.findShift(u.date, u.tpl);
          return s && !s.person;
        });
        if (MS.ctx.page === 'roster') MS.render();
        if (MS.tour) MS.tour.mark('fill-run');
      },
      silent ? 50 : 900,
    );
  }

  function shiftDrawer(ctx, s) {
    var sug = sugFor(ctx, s);
    var edit = canEdit(ctx, s.week);
    var who = s.person ? MS.name(s.person) : 'Open shift';
    var body =
      '<div class="stack"><div class="row" style="gap:10px">' +
      ui.shift(s, { tag: 'div', markMine: true, meta: s.label }) +
      '</div>';
    body +=
      '<dl class="stack" style="gap:6px;margin:0"><div class="row between"><dt class="muted">When</dt><dd style="margin:0">' +
      F.dayLong(s.date) +
      ', ' +
      F.range(s) +
      ' (' +
      F.h(F.hours(s)) +
      ')</dd></div><div class="row between"><dt class="muted">Position</dt><dd style="margin:0">' +
      esc(s.position) +
      ', ' +
      esc(s.label) +
      '</dd></div><div class="row between"><dt class="muted">Status</dt><dd style="margin:0">' +
      (s.state === 'draft' ? 'Pencilled in, not published' : 'Published') +
      '</dd></div></dl></div>';
    if (s.breach) {
      body += ui.callout(
        'pen',
        'alert',
        'Breaks the 10-hour rest rule',
        esc(s.breach.text),
      );
      if (edit)
        body +=
          '<div class="sheet pad stack"><strong>Suggested fix</strong><span class="small muted">Swap Josh and Leo on Saturday. Leo opens the kitchen at 7am (he finishes Friday at 2:30pm) and Josh takes Saturday dinner. Both stay under 12 hours.</span><button class="btn primary sm" type="button" data-act="fix-breach" data-id="' +
          s.id +
          '" style="align-self:flex-start">Swap Josh and Leo</button></div>';
    }
    if (sug) {
      body +=
        '<div class="sheet pad stack"><strong>Suggested: ' +
        esc(MS.name(sug.person)) +
        '</strong><span class="small muted">' +
        esc(sug.why) +
        '</span><div class="row"><button class="btn sm primary" type="button" data-act="accept" data-id="' +
        s.id +
        '">Accept</button></div></div>';
    }
    if (!s.person && s.bids.length) {
      body +=
        '<div class="stack"><strong>' +
        s.bids.length +
        ' want this shift</strong><ul class="list">' +
        s.bids
          .map(function (b) {
            var p = MS.person(b);
            var note =
              p.status === 'leaving'
                ? 'Last day ' + F.short(p.lastDay) + ', can’t take it'
                : F.h(Q.hours(b, { week: s.week })) + ' that week so far';
            return (
              '<li>' +
              ui.who(b, esc(note)) +
              (edit && p.status !== 'leaving'
                ? '<button class="btn sm" type="button" data-act="assign" data-id="' +
                  s.id +
                  '" data-person="' +
                  b +
                  '">Give it to ' +
                  esc(p.first) +
                  '</button>'
                : '') +
              '</li>'
            );
          })
          .join('') +
        '</ul></div>';
    }
    if (edit) {
      var options = D.people
        .filter(function (p) {
          return p.position === s.position && p.status === 'active';
        })
        .map(function (p) {
          var un = MS.unavailable(p.id, s.date);
          var clash = Q.shiftsOn(s.date).some(function (o) {
            return o.person === p.id && o.id !== s.id;
          });
          var note = un
            ? un
            : clash
              ? 'Already working that day'
              : F.h(Q.hours(p.id, { week: s.week })) + ' that week';
          return (
            '<option value="' +
            p.id +
            '"' +
            (s.person === p.id ? ' selected' : '') +
            (un ? ' disabled' : '') +
            '>' +
            esc(MS.name(p.id)) +
            ' (' +
            esc(note) +
            ')</option>'
          );
        })
        .join('');
      body +=
        '<div class="field"><label for="assign-sel">Who’s working it</label><select class="select" id="assign-sel"><option value="">Nobody yet (open shift)</option>' +
        options +
        '</select><span class="f-hint">Only people in ' +
        s.position.toLowerCase() +
        ' are listed. Anyone who would break a rule is flagged before you save.</span></div>';
    }
    MS.drawer({
      title: esc(who),
      sub: F.day(s.date) + ', ' + F.range(s),
      body: body,
      foot: edit
        ? '<button class="btn danger quiet" type="button" data-act="delete-shift" data-id="' +
          s.id +
          '" style="margin-right:auto">Delete shift</button><button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="save-shift" data-id="' +
          s.id +
          '">Save</button>'
        : '<button class="btn" type="button" data-act="close">Close</button>',
    });
  }

  MS.page('roster', {
    roles: ['admin', 'manager', 'tl', 'employee'],
    title: 'Roster',
    render: function (ctx) {
      if (ctx.p1 === 'templates' && ctx.role !== 'employee')
        return templates(ctx);
      if (ctx.role === 'employee') return staffView(ctx);
      return managerView(ctx);
    },
    actions: {
      view: function (ctx, el) {
        ctx.local.view = el.getAttribute('data-v');
        MS.render();
      },
      pos: function (ctx, el) {
        ctx.local.pos = el.value;
        MS.render();
      },
      'pick-day': function (ctx, el, e) {
        e.preventDefault();
        ctx.local['day-' + el.getAttribute('data-wk')] =
          el.getAttribute('data-date');
        MS.render();
      },
      shift: function (ctx, el) {
        var s = Q.shift(el.getAttribute('data-id'));
        if (s) shiftDrawer(ctx, s);
      },
      fill: function (ctx) {
        startFill(ctx);
        MS.render();
      },
      'fill-close': function (ctx) {
        ctx.local.fill = null;
        ctx.local.suggest = [];
        if (ctx.p1 === 'fill')
          location.hash = MS.link('roster', 'next').slice(1);
        else MS.render();
      },
      accept: function (ctx, el) {
        var id = el.getAttribute('data-id');
        var sg = sugFor(ctx, { id: id });
        if (!sg) return;
        var s = Q.shift(id);
        s.person = sg.person;
        s.bids = [];
        ctx.local.suggest = ctx.local.suggest.filter(function (x) {
          return x.id !== id;
        });
        MS.closeLayer();
        MS.render();
        MS.toast(
          MS.first(sg.person) + ' pencilled in for ' + F.day(s.date),
          function () {
            s.person = null;
            ctx.local.suggest.push(sg);
            MS.render();
          },
        );
      },
      'accept-all': function (ctx) {
        var n = ctx.local.suggest.length;
        ctx.local.suggest.forEach(function (sg) {
          var s = Q.shift(sg.id);
          s.person = sg.person;
          s.bids = [];
        });
        ctx.local.suggest = [];
        MS.render();
        MS.toast(n + ' shifts pencilled in. Publish when you’re ready.');
      },
      discard: function (ctx) {
        ctx.local.suggest = [];
        ctx.local.fill = null;
        MS.render();
        MS.toast('Suggestions discarded. Nothing on the roster changed.');
      },
      assign: function (ctx, el) {
        var s = Q.shift(el.getAttribute('data-id'));
        var p = el.getAttribute('data-person');
        s.person = p;
        s.bids = [];
        MS.closeLayer();
        MS.render();
        MS.toast(
          MS.first(p) + ' gets the shift. The others who asked are told.',
        );
      },
      'save-shift': function (ctx, el) {
        var s = Q.shift(el.getAttribute('data-id'));
        var sel = document.getElementById('assign-sel');
        if (sel) s.person = sel.value || null;
        MS.closeLayer();
        MS.render();
        MS.toast(
          s.state === 'draft'
            ? 'Saved in pencil'
            : 'Saved. ' +
                (s.person ? MS.first(s.person) : 'Staff') +
                ' will be told.',
        );
      },
      'delete-shift': function (ctx, el) {
        var id = el.getAttribute('data-id');
        var idx = -1;
        D.shifts.forEach(function (s, i) {
          if (s.id === id) idx = i;
        });
        if (idx === -1) return;
        var removed = D.shifts.splice(idx, 1)[0];
        MS.closeLayer();
        MS.render();
        MS.toast('Shift deleted', function () {
          D.shifts.splice(idx, 0, removed);
          MS.render();
        });
      },
      'fix-breach': function () {
        var a = D.findShift('2026-10-10', 'K1');
        var b = D.findShift('2026-10-10', 'KD');
        var tmp = a.person;
        a.person = b.person;
        b.person = tmp;
        a.breach = null;
        D.issues.forEach(function (i) {
          if (i.id === 'i1') i.open = false;
        });
        MS.closeLayer();
        MS.render();
        MS.toast(
          'Swapped. Leo opens Saturday, Josh takes dinner. No rule breaches left.',
        );
      },
      'add-shift': function (ctx, el) {
        var pid = el.getAttribute('data-person');
        var date = el.getAttribute('data-date');
        var p = MS.person(pid);
        MS.modal({
          title: 'Add a shift',
          sub: esc(MS.name(pid)) + ', ' + F.dayLong(date),
          body:
            '<div class="field"><label for="add-tpl">Shift</label><select class="select" id="add-tpl">' +
            Object.keys({
              B1: 1,
              B2: 1,
              B3: 1,
              K1: 1,
              K2: 1,
              K3: 1,
              KD: 1,
              F1: 1,
              F2: 1,
              F3: 1,
              FD: 1,
              BD: 1,
            })
              .filter(function (k) {
                return (
                  { B: 'Barista', K: 'Kitchen', F: 'Floor' }[k.charAt(0)] ===
                    p.position ||
                  (k === 'BD' && p.position === 'Floor')
                );
              })
              .map(function (k) {
                var labels = {
                  B1: 'Open, front bar',
                  B2: 'Mid, front bar',
                  B3: 'Brunch rush',
                  K1: 'Chef',
                  K2: 'Kitchen hand',
                  K3: 'Cook',
                  KD: 'Dinner, kitchen',
                  F1: 'Open, floor',
                  F2: 'Close, floor',
                  F3: 'Brunch, floor',
                  FD: 'Dinner, floor',
                  BD: 'Bar (needs RSA)',
                };
                return '<option value="' + k + '">' + labels[k] + '</option>';
              })
              .join('') +
            '<option value="custom">Custom times</option></select></div>' +
            '<div class="row" style="gap:12px"><div class="field grow"><label for="add-start">Starts</label><input class="input" id="add-start" type="time" value="08:00"></div><div class="field grow"><label for="add-end">Ends</label><input class="input" id="add-end" type="time" value="15:30"></div></div>' +
            ui.callout(
              'go',
              'check',
              'Passes every rule',
              esc(p.first) +
                ' has no other shift that day and at least 10 hours rest either side.',
            ),
          foot:
            '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="add-confirm" data-person="' +
            pid +
            '" data-date="' +
            date +
            '">Add shift</button>',
        });
      },
      'add-confirm': function (ctx, el) {
        var pid = el.getAttribute('data-person');
        var date = el.getAttribute('data-date');
        var st = document.getElementById('add-start').value || '08:00';
        var en = document.getElementById('add-end').value || '15:30';
        var p = MS.person(pid);
        D.shifts.push({
          id: 's' + (D.shifts.length + 100),
          week: date >= '2026-10-05' ? 'next' : 'this',
          date: date,
          start: st,
          end: en,
          tpl: 'X',
          position: p.position,
          label: 'Added by hand',
          person: pid,
          state: date >= '2026-10-05' ? 'draft' : 'published',
          bids: [],
        });
        MS.closeLayer();
        MS.render();
        MS.toast('Shift added for ' + p.first);
      },
      publish: function (ctx) {
        var wk = 'next';
        var br = breaches(wk);
        var open = openCount(wk);
        var shifts = weekShifts(wk).filter(function (s) {
          return s.person;
        });
        var people = {};
        shifts.forEach(function (s) {
          people[s.person] = 1;
        });
        var n = Object.keys(people).length;
        if (!isDraft(wk)) {
          MS.toast('Next week is already published');
          return;
        }
        if (br.length) {
          MS.modal({
            title: 'Fix 1 rule breach first',
            sub: 'A roster that breaks the rest or hours rules can’t be published.',
            body: ui.callout(
              'pen',
              'alert',
              esc(MS.name(br[0].person)) + ', ' + F.day(br[0].date),
              esc(br[0].breach.text),
            ),
            foot:
              '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="shift" data-id="' +
              br[0].id +
              '">Show me the fix</button>',
          });
          return;
        }
        MS.modal({
          title: 'Publish next week',
          sub: weekLabel(wk),
          body:
            '<ul class="list"><li><span class="li-main"><span class="li-title">' +
            shifts.length +
            ' shifts for ' +
            n +
            ' people</span><span class="li-sub" style="display:block">Each person gets a notification and a notification with their shifts.</span></span></li>' +
            (open
              ? '<li><span class="li-main"><span class="li-title">' +
                open +
                ' open shifts</span><span class="li-sub" style="display:block">Offered to everyone who can work them. You choose who gets each one.</span></span></li>'
              : '') +
            '<li><span class="li-main"><span class="li-title">Every shift passes the rules</span><span class="li-sub" style="display:block">12 hours a day, 152 a month, 10 hours rest.</span></span>' +
            MS.icon('check') +
            '</li></ul>' +
            '<div class="field"><label for="pub-msg">Message to the team (optional)</label><textarea class="textarea" id="pub-msg" placeholder="e.g. Labour Day Monday is short hours, 7am to 2pm."></textarea></div>',
          foot:
            '<button class="btn" type="button" data-act="close">Not yet</button><button class="btn primary" type="button" data-act="publish-confirm">Publish and notify ' +
            n +
            ' people</button>',
        });
      },
      'publish-confirm': function (ctx) {
        var n = 0;
        var seen = {};
        weekShifts('next').forEach(function (s) {
          s.state = 'published';
          if (s.person && !seen[s.person]) {
            seen[s.person] = 1;
            n += 1;
          }
        });
        MS.closeLayer();
        MS.render();
        MS.toast('Published. ' + n + ' people notified.');
        if (MS.tour) MS.tour.mark('published');
      },
      'save-tpl': function () {
        MS.toast('Saved as “Week of 5 October”. Names are left out.');
      },
      'apply-tpl': function (ctx, el) {
        MS.modal({
          title: 'Apply “' + esc(el.getAttribute('data-name')) + '”',
          body: '<div class="field"><label for="tpl-week">To the week starting</label><select class="select" id="tpl-week"><option>Mon 12 Oct</option><option>Mon 19 Oct</option><option>Mon 26 Oct</option></select></div><p class="small muted">Shifts are added in pencil, all open. Use Fill open shifts to suggest people, then publish.</p>',
          foot: '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="apply-confirm">Apply template</button>',
        });
      },
      'apply-confirm': function () {
        MS.closeLayer();
        MS.toast('Template applied. 54 open shifts added in pencil.');
      },
      toast: function (ctx, el) {
        MS.toast(el.getAttribute('data-msg'));
      },
    },
    notes: function (ctx) {
      var narrow = MS.narrow();
      if (ctx.role === 'employee') {
        if (ctx.p1 === 'team') {
          return [
            {
              at: '[data-note="grid"], .day-strip',
              title: 'Your row is highlighted',
              body: 'Staff look for themselves first on a printed roster. Here their row and shifts carry the highlighter, so they can see who they overlap with without hunting for their name.',
            },
            {
              at: '.callout, .ph-sub',
              title: 'Drafts stay out of sight',
              body: 'Next week is being built in pencil, so staff only see the published week. Showing half-finished rosters would start arguments about shifts that may still change.',
            },
          ];
        }
        return [
          {
            at: '.my-shift',
            title: 'Your shifts first, the team second',
            body: 'Staff open the roster to answer one question: when am I working? So the first tab is a list of their shifts, with who they’re working with. The team grid is one tap away.',
          },
          {
            at: '.my-shift .hl',
            title: 'The highlighter means "yours"',
            body: 'People used to find their name on the printed roster and run a highlighter through it. The one bright colour in the product does that job, and nothing else.',
          },
          {
            at: '.meter',
            title: 'Hours against the monthly limit',
            body: 'Casuals often want to know how many hours they have. Showing the 152-hour limit here explains why a pickup might be refused before it happens.',
          },
        ];
      }
      if (ctx.p1 === 'templates') {
        return [
          {
            at: '.tpl-row',
            title: 'A template is a week without names',
            body: 'Applying one adds every shift in pencil, all open. Fill open shifts then suggests people, so a template never assigns someone who has since changed their availability.',
          },
          !MS.readOnly() && {
            at: '[data-act="save-tpl"]',
            title: 'Save from a real week',
            body: 'Owners rarely build a template from scratch. Saving next week as a template captures a roster that already works.',
          },
        ].filter(Boolean);
      }
      var wk = ctx.p1 === 'fill' ? 'next' : week(ctx);
      var view = ctx.local.view || 'week';
      var list = [];
      if (view === 'month') {
        return [
          {
            at: '.month',
            title: 'Month view is for spotting gaps',
            body: 'It shows counts, open shifts and breaches per day rather than names. Planning happens in the week view; the month view answers "which weeks still need work?"',
          },
        ];
      }
      list.push({
        at: '[data-note="grid"], .day-strip, .tl',
        title: 'Pencil until published, ink after',
        body: 'Shifts staff can’t see yet have a dashed outline, like pencil on a printed roster. Publishing turns the whole week to ink. You can tell at a glance whether staff have seen a change.',
      });
      if (openCount(wk))
        list.push({
          at: '[data-note="open-row"], .day-list .shift.open, .tl-bar.open, .day-strip .dots i.o',
          title: 'Open shifts are holes, not a colour',
          body: 'Unfilled shifts are hatched, so they read as gaps. Each position has its own open row at the top, which keeps them in front of you.',
        });
      if (breaches(wk).length)
        list.push({
          at: '.shift.breach, .day-strip .dots i.b',
          title: 'Red pen is only for rule breaches',
          body: 'A wavy red underline and a red dot mark a shift that breaks the 12-hour, 152-hour or 10-hour rest rule. Positions are not colour-coded, so red always means the same thing.',
        });
      if (ctx.manager && wk === 'next' && !MS.readOnly())
        list.push({
          at: '[data-note="fill-btn"]',
          title: 'The auto-scheduler lives inside the roster',
          body: 'It used to be its own page. Now Fill open shifts pencils suggestions onto this grid, each with a reason, and lists anything it couldn’t fill. You accept or change each one where you can see the rest of the week.',
        });
      if (ctx.local.fill === 'done')
        list.push({
          at: '[data-note="fill-panel"]',
          title: 'Every suggestion has a reason',
          body: 'A suggestion without a reason asks the manager to trust a black box. Each one says why that person, and the shifts it couldn’t fill say which rule got in the way.',
        });
      if (ctx.manager && !narrow && view === 'week')
        list.push({
          at: '.p-meter',
          title: 'Monthly hours next to each name',
          body: 'The 152-hour monthly limit is the one people forget. A small bar under each name fills up as the month goes on and turns amber near the limit.',
        });
      if (ctx.role === 'tl')
        list.push({
          at: '.ph-actions, .ph-sub',
          title: 'Team leaders edit, managers publish',
          body: 'Sam can fix the floor team’s shifts, but publishing notifies everyone, so it stays with the manager. The page says so instead of showing a disabled button.',
        });
      list.push({
        at: '.rt-state',
        title: 'The state of the week, in words',
        body: 'A draft and a published week look different and say what they are. The publish button says exactly what it will do: publish and notify how many people.',
      });
      return list;
    },
  });
})();
