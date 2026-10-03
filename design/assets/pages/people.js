/* People. Replaces the old Employees page and the HR Center: a small business
   thinks about "my people", not "HR". The directory and invites are on every
   plan. Starting, leaving, issues and the record parts of a person's page
   (documents, policies, training) are Pro. */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var F = MS.fmt;
  var Q = MS.q;
  var ui = MS.ui;
  var esc = MS.esc;

  MS.css(
    'people',
    [
      '[data-row][hidden],.app[data-page="people"] [hidden],.modal[data-invite] [hidden]{display:none !important}',
      '.app[data-page="people"] .who{display:flex;align-items:center;gap:10px;min-width:0}',
      '.pe-tools{display:flex;gap:10px 14px;align-items:center;flex-wrap:wrap;margin-bottom:12px}',
      '.pe-search{position:relative;flex:1;min-width:200px;max-width:320px}',
      '.pe-search > svg{position:absolute;left:11px;top:50%;transform:translateY(-50%);color:var(--ink-3);pointer-events:none}',
      '.pe-search .input{padding-left:34px}',
      '.pe-cap{font-size:var(--t-sm);color:var(--ink-2);margin-left:auto}',
      '.tabs .t-lock{color:var(--ink-3);display:inline-flex}',
      '.dir td{vertical-align:top}',
      '.dir .who .li-sub{white-space:nowrap}',
      '.dir .hrs{min-width:128px}',
      '.dir .hrs .meter{margin-top:6px;max-width:116px}',
      '.dir .sub{display:block;font-size:var(--t-xs);color:var(--ink-3);margin-top:3px;white-space:nowrap}',
      '.dir .chip{margin-bottom:2px}',
      '.dir-list > li{align-items:flex-start}',
      '.dir-list .dl-right{display:flex;flex-direction:column;align-items:flex-end;gap:4px;text-align:right}',
      '.av.pending{background:transparent;border:1.5px dashed var(--ink-3);color:var(--ink-2)}',
      '.inv-row{display:flex;gap:12px;align-items:flex-start}',
      /* invite */
      '.modal[data-invite] > .modal-body > .seg{align-self:flex-start;flex:none}',
      '.inv-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 14px}',
      '.inv-grid.three{grid-template-columns:repeat(3,minmax(0,1fr))}',
      '.inv-levels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
      '.inv-levels .option{height:100%}',
      '.option.off{opacity:.55;cursor:not-allowed}',
      '.f-error{color:var(--pen);font-size:var(--t-sm);font-weight:600}',
      '.f-error:empty{display:none}',
      '.input[aria-invalid="true"],.textarea[aria-invalid="true"]{border-color:var(--pen);outline-color:var(--pen)}',
      '.inv-head{font-weight:650;font-size:var(--t-sm);margin-bottom:6px}',
      '.inv-preview li{display:flex;gap:10px;align-items:baseline;padding:6px 0;border-bottom:1px solid var(--rule);font-size:var(--t-sm)}',
      '.inv-preview li:last-child{border-bottom:0}',
      '.inv-preview .bad{color:var(--pen);font-weight:600}',
      '.code-big{font-size:44px;font-weight:800;font-stretch:72%;letter-spacing:.08em;font-variant-numeric:tabular-nums;line-height:1;user-select:all;-webkit-user-select:all}',
      '.code-box{display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:18px 20px;border:1.5px solid var(--ink);border-radius:var(--r-3);background:var(--sheet)}',
      '.steps-ol{list-style:decimal;padding-left:1.3em;display:flex;flex-direction:column;gap:4px;color:var(--ink-2)}',
      /* starting */
      '.list > li.starter,.list > li.leaver{display:grid;grid-template-columns:250px minmax(0,1fr);gap:14px 32px;align-items:start;padding:20px 0}',
      '.list > li.starter:first-child,.list > li.leaver:first-child{padding-top:8px}',
      '.st-facts{display:flex;flex-direction:column;gap:2px;margin-top:10px;font-size:var(--t-sm);color:var(--ink-2)}',
      '.ready{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:var(--t-lg);font-weight:700;font-stretch:82%;line-height:1.2}',
      '.ready-sub{color:var(--ink-2);margin-top:4px}',
      '.og-list{margin-top:14px;border-top:1px solid var(--rule)}',
      '.og{display:grid;grid-template-columns:112px 92px 52px minmax(0,1fr);gap:4px 14px;align-items:center;padding:7px 0;border-bottom:1px solid var(--rule);font-size:var(--t-sm)}',
      '.og-name{font-weight:600}',
      '.og-count{color:var(--ink-2);font-variant-numeric:tabular-nums}',
      '.og-left{color:var(--ink-2);min-width:0}',
      '.pips{display:flex;gap:3px;flex-wrap:wrap}',
      '.pips i{width:11px;height:11px;border-radius:2px;border:1.5px solid var(--rule-2);display:block}',
      '.pips i.d{background:var(--ink-2);border-color:var(--ink-2)}',
      '.pips i.g{border-color:var(--ink);border-width:2px}',
      '.need{font-size:var(--t-xs);font-weight:700;color:var(--wait);white-space:nowrap}',
      '.og-left .lbl{font-weight:650;color:var(--ink)}',
      '.ob-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:var(--t-xs);color:var(--ink-3);margin-top:8px}',
      '.ob-legend span{display:inline-flex;gap:5px;align-items:center}',
      /* leaving */
      '.off-list{border:1px solid var(--rule);border-radius:var(--r-3);background:var(--sheet)}',
      '.off-list li{padding:10px 16px;border-bottom:1px solid var(--rule)}',
      '.off-list li:last-child{border-bottom:0}',
      '.off-list .check{min-height:24px}',
      '.off-list li.done .o-t{color:var(--ink-3);text-decoration:line-through;text-decoration-color:var(--rule-2)}',
      '.off-auto{display:flex;gap:10px;align-items:flex-start;color:var(--ink-2)}',
      '.off-head{display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:8px;flex-wrap:wrap}',
      /* issues */
      '.list > li.issue{display:grid;grid-template-columns:118px minmax(0,1fr);gap:6px 18px;align-items:start;padding:16px 0}',
      '.sev{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:var(--r-1);font-size:12.5px;font-weight:700;white-space:nowrap;border:1.5px solid transparent;line-height:1.45}',
      '.sev svg.i{width:13px;height:13px;stroke-width:2.4;vertical-align:-2px}',
      '.sev.breach{background:var(--pen);border-color:var(--pen);color:var(--sheet)}',
      '.sev.blocked{background:transparent;border-color:var(--pen);color:var(--pen)}',
      '.sev.warning{background:var(--wait-soft);color:var(--wait)}',
      '.sev.resolved{background:var(--sheet-3);color:var(--ink-2)}',
      '.is-title{font-weight:650;font-size:var(--t-md);line-height:1.3}',
      '.issue.breach.open .is-title{text-decoration:underline wavy var(--pen);text-decoration-thickness:1.5px;text-underline-offset:4px}',
      '.is-meta{font-size:var(--t-sm);color:var(--ink-3);margin-top:2px}',
      '.issue.breach.open .is-meta{margin-top:8px}',
      '.is-detail{margin:6px 0 10px;color:var(--ink-2);max-width:70ch}',
      '.is-done{font-size:var(--t-sm);color:var(--ink-2);margin-bottom:8px}',
      '.res-form{display:flex;flex-direction:column;gap:8px;max-width:520px;margin-top:4px}',
      '.res-form .textarea{min-height:64px}',
      /* person */
      '.pp-head{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px 20px;align-items:start;margin:8px 0 22px}',
      '.pp-name{display:flex;gap:10px;align-items:center;flex-wrap:wrap}',
      '.pp-name h1{font-size:var(--t-2xl)}',
      '.pp-title{color:var(--ink-2);font-size:var(--t-md);margin-top:2px}',
      '.pp-facts{display:flex;flex-wrap:wrap;gap:12px 30px;margin:4px 0 0;grid-column:2 / -1}',
      '.pp-facts > div{min-width:0}',
      '.pp-facts dt{font-size:var(--t-xs);color:var(--ink-3);font-weight:600}',
      '.pp-facts dd{margin:0;display:flex;align-items:center;gap:2px;min-height:30px}',
      '.sel{user-select:all;-webkit-user-select:all;overflow-wrap:anywhere}',
      '.copy-btn{width:30px;height:30px}',
      '.pp-shift{display:grid;grid-template-columns:46px minmax(0,1fr);gap:12px;align-items:center;padding:5px 0}',
      '.pp-shift .ps-day{display:flex;flex-direction:column;line-height:1.05}',
      '.pp-shift .ps-day b{font-size:24px;font-stretch:72%;font-weight:800}',
      '.pp-shift .ps-day span{font-size:var(--t-xs);color:var(--ink-2);font-weight:600}',
      '.pp-shift a.shift{text-decoration:none;max-width:300px}',
      '.lim{display:flex;flex-direction:column;gap:2px;padding:12px 0;border-bottom:1px solid var(--rule)}',
      '.lim:first-of-type{padding-top:0}',
      '.lim:last-child{border-bottom:0;padding-bottom:0}',
      '.lim .l-big{font-size:28px;font-weight:800;font-stretch:72%;line-height:1.1;font-variant-numeric:tabular-nums}',
      '.lim .l-of{font-size:var(--t-md);font-weight:600;color:var(--ink-2);font-stretch:85%}',
      '.lim.bad .l-big{color:var(--pen)}',
      '.lim .meter{margin:4px 0 2px}',
      '.task-list li{display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:10px;align-items:start;padding:8px 0;border-bottom:1px solid var(--rule)}',
      '.task-list li:last-child{border-bottom:0}',
      '.task-list .t-mark{width:18px;height:18px;border-radius:50%;border:1.5px solid var(--rule-2);display:grid;place-items:center;margin-top:2px}',
      '.task-list .t-mark.d{background:var(--go);border-color:var(--go);color:var(--sheet)}',
      '.task-list .t-mark.d svg{width:12px;height:12px;stroke-width:3}',
      '.task-list .t-mark.g{border-color:var(--ink);border-width:2px}',
      '.task-grp{font-weight:700;font-size:var(--t-sm);color:var(--ink-2);margin:14px 0 2px}',
      '.task-grp:first-child{margin-top:0}',
      '.av-grid{display:grid;grid-template-columns:40px repeat(17,minmax(0,1fr));gap:2px;font-size:var(--t-xs);color:var(--ink-3);align-items:center}',
      '.av-grid i{display:block;height:16px;border-radius:2px;background:var(--sheet-3)}',
      '.av-grid i.a2{background:var(--ink-2)}',
      '.av-grid i.a1{background-color:var(--sheet-3);background-image:repeating-linear-gradient(135deg,var(--ink-3) 0 1.5px,transparent 1.5px 5px)}',
      '.av-grid .h{grid-column:span 3}',
      '.av-days li{display:grid;grid-template-columns:110px minmax(0,1fr);gap:12px;padding:8px 0;border-bottom:1px solid var(--rule)}',
      '.av-days li:last-child{border-bottom:0}',
      '.av-key{display:flex;gap:16px;flex-wrap:wrap;font-size:var(--t-sm);color:var(--ink-2)}',
      '.av-key span{display:inline-flex;align-items:center;gap:6px}',
      '.av-key i{width:14px;height:14px;border-radius:2px;display:inline-block;background:var(--sheet-3)}',
      '.av-key i.a2{background:var(--ink-2)}',
      '.av-key i.a1{background-image:repeating-linear-gradient(135deg,var(--ink-3) 0 1.5px,transparent 1.5px 5px)}',
      '.hist li{display:grid;grid-template-columns:108px 92px minmax(0,1fr);gap:4px 16px;padding:11px 0;border-bottom:1px solid var(--rule);align-items:baseline}',
      '.hist li:last-child{border-bottom:0}',
      '.hist .h-date{font-size:var(--t-sm);color:var(--ink-2);font-variant-numeric:tabular-nums}',
      '.hist .h-kind{font-size:var(--t-xs);font-weight:650;color:var(--ink-3)}',
      '.hist .h-by{font-size:var(--t-sm);color:var(--ink-3)}',
      '@container app (max-width:760px){' +
        '.pe-cap{margin-left:0;flex-basis:100%}.pe-search{max-width:none}' +
        '.list > li.starter,.list > li.leaver,.list > li.issue{grid-template-columns:minmax(0,1fr);gap:10px}' +
        '.og{grid-template-columns:minmax(0,1fr) auto auto}.og-left{grid-column:1 / -1}' +
        '.inv-grid,.inv-grid.three,.inv-levels{grid-template-columns:minmax(0,1fr)}' +
        '.pp-head{grid-template-columns:auto minmax(0,1fr)}.pp-head .pp-act{grid-column:1 / -1;order:5}.pp-head .pp-facts{grid-column:1 / -1;gap:4px 20px}' +
        '.list > li.inv-li{flex-direction:column;align-items:stretch}' +
        '.pp-name h1{font-size:26px}.copy-btn{width:44px;height:44px}' +
        '.hist li{grid-template-columns:minmax(0,1fr) auto}.hist .h-text{grid-column:1 / -1}' +
        '.av-days li{grid-template-columns:minmax(0,1fr)}.av-grid{grid-template-columns:30px repeat(17,minmax(0,1fr))}' +
        '.code-big{font-size:36px}' +
        '}',
    ].join('\n'),
  );

  var NOW = D.now.date + 'T' + D.now.time;
  var POS = D.company.positions;
  /* Settings can add positions; new invites can use them straight away */
  function positionNames() {
    return D.positionSettings
      ? D.positionSettings.map(function (p) {
          return p.name;
        })
      : POS;
  }
  var TYPES = ['Casual', 'Part-time', 'Full-time'];
  var GROUPS = [
    'Your details',
    'Documents',
    'Read and sign',
    'Watch',
    'Availability',
  ];
  var TABS = [
    'overview',
    'documents',
    'policies',
    'training',
    'availability',
    'history',
  ];
  var HR_TABS = ['documents', 'policies', 'training'];
  var LEVELS = [
    {
      key: 'employee',
      label: 'Employee',
      can: 'Sees their own shifts and the team roster. Swaps shifts, sets their availability, reads policies and watches training.',
    },
    {
      key: 'tl',
      label: 'Team leader',
      can: 'Everything an employee can do, plus approving swaps in their own team and editing the draft roster. A manager still publishes it.',
    },
    {
      key: 'manager',
      label: 'Manager',
      can: 'Builds and publishes the roster, approves any swap, invites people, writes policies and sees staff records. No billing.',
    },
    {
      key: 'admin',
      label: 'Owner',
      can: 'Everything, including billing, business details and closing the account. Usually just you and a business partner.',
    },
  ];

  /* ------------------------------------------------------------ fixtures this page adds */
  D.invites = D.invites || [
    {
      id: 'inv1',
      first: 'Kai',
      contact: 'kai.brennan@gmail.com',
      position: 'Kitchen',
      type: 'Casual',
      role: 'employee',
      start: '2026-10-19',
      sent: '2026-09-30T16:05',
      method: 'link',
      by: 'jordan',
    },
  ];
  D.issues.forEach(function (i) {
    if (!i.open && !i.resolvedAt) {
      i.resolvedAt = '2026-10-01T00:00';
      i.resolvedNote = 'Closed on its own when September ended.';
    }
  });
  D.personHistory = D.personHistory || {
    tess: [
      {
        date: '2024-05-06',
        kind: 'note',
        text: 'Wrote the first version of Allergen handling.',
      },
    ],
    jordan: [
      {
        date: '2024-02-14',
        kind: 'doc',
        by: 'tess',
        text: 'Food Safety Supervisor certificate renewed. Valid to 14 Feb 2029.',
      },
    ],
    sam: [
      {
        date: '2024-07-01',
        kind: 'access',
        by: 'tess',
        text: 'Access changed from Employee to Team leader. Leads the floor team.',
      },
      {
        date: '2026-10-01',
        kind: 'swap',
        text: 'Asked to give his Sat 3 Oct open to Grace. Blocked by the 10-hour rest rule.',
      },
    ],
    mia: [
      {
        date: '2025-06-02',
        kind: 'note',
        by: 'sara',
        text: 'Signed off to open the café on her own.',
      },
      {
        date: '2026-09-13',
        kind: 'swap',
        by: 'sam',
        text: 'Swap approved: Mia and Sara swapped the Tue 15 Sep and Thu 17 Sep opens.',
      },
      {
        date: '2026-09-15',
        kind: 'note',
        by: 'jordan',
        text: 'Uni exams 2 to 13 Nov. Weekends only then; she has added it to her availability.',
      },
      {
        date: '2026-09-30',
        kind: 'swap',
        text: 'Alex offered his Sun 4 Oct mid for her Sat 3 Oct open. Waiting for Mia to answer.',
      },
    ],
    sara: [
      {
        date: '2026-05-02',
        kind: 'note',
        text: 'Uploaded “Steaming milk for latte art”. Now required for baristas.',
      },
      {
        date: '2026-09-13',
        kind: 'swap',
        by: 'sam',
        text: 'Swap approved: Sara and Mia swapped the Tue 15 Sep and Thu 17 Sep opens.',
      },
    ],
    alex: [
      {
        date: '2026-09-22',
        kind: 'swap',
        by: 'jordan',
        text: 'Swap approved: took Hamish’s Wed 23 Sep kitchen shift.',
      },
      {
        date: '2026-09-30',
        kind: 'note',
        by: 'jordan',
        text: 'Finished September on 148 of 152 hours. Asked for more hours in October.',
      },
    ],
    ben: [
      {
        date: '2026-09-27',
        kind: 'leave',
        by: 'jordan',
        text: 'Gave notice. Moving to Melbourne, last day Sun 4 Oct.',
      },
      {
        date: '2026-09-29',
        kind: 'note',
        by: 'jordan',
        text: 'Exit chat done. Would come back for summer casual work.',
      },
    ],
    ellie: [
      {
        date: '2026-09-25',
        kind: 'note',
        by: 'tess',
        text: 'Reference check: spoke to the manager at The Grounds, Alexandria.',
      },
      {
        date: '2026-09-28',
        kind: 'access',
        by: 'tess',
        text: 'Invited by email, with employee access.',
      },
      {
        date: '2026-09-28',
        kind: 'doc',
        by: 'tess',
        text: 'Right to work: Australian passport sighted.',
      },
    ],
    leo: [
      {
        date: '2026-09-22',
        kind: 'note',
        by: 'jordan',
        text: 'Owns the Allergen handling policy. Staff questions go to him.',
      },
    ],
    josh: [
      {
        date: '2026-09-27',
        kind: 'note',
        text: 'Opened Allergen handling version 4 and stopped after 30 seconds.',
      },
    ],
    hamish: [
      {
        date: '2026-09-22',
        kind: 'swap',
        by: 'jordan',
        text: 'Swap approved: Alex took his Wed 23 Sep kitchen shift.',
      },
      {
        date: '2026-09-30',
        kind: 'note',
        text: 'Uploaded “Running the dishwasher, and descaling it”. Waiting for a manager to check it.',
      },
    ],
    omar: [
      {
        date: '2026-09-29',
        kind: 'access',
        by: 'jordan',
        text: 'Invited by email, with employee access.',
      },
    ],
    priya: [
      {
        date: '2026-09-30',
        kind: 'swap',
        text: 'Asked to give her Fri 2 Oct close to Ruby. Waiting for a manager.',
      },
    ],
    ruby: [
      {
        date: '2025-12-01',
        kind: 'note',
        by: 'jordan',
        text: 'Under 18, so not rostered on bar shifts.',
      },
    ],
    chloe: [
      {
        date: '2026-09-17',
        kind: 'swap',
        by: 'jordan',
        text: 'Swap declined: Grace’s Sat 19 Sep bar shift. Chloe was already on 12 hours that day.',
      },
    ],
    grace: [
      {
        date: '2026-09-17',
        kind: 'swap',
        by: 'jordan',
        text: 'Swap declined: her Sat 19 Sep bar shift to Chloe.',
      },
      {
        date: '2026-10-01',
        kind: 'swap',
        text: 'Offered to take Sam’s Sat 3 Oct open. Blocked: she finishes Friday dinner at 10:30pm.',
      },
    ],
  };

  /* ------------------------------------------------------------ small helpers */
  function hrOn() {
    /* a cancelled Pro account keeps its records, read-only */
    return MS.planHas('hr') || MS.readOnly();
  }
  function capFor() {
    var p = MS.state.plan;
    return p === 'small' || p === 'trial' ? 25 : 100;
  }
  function planWord() {
    var p = MS.state.plan;
    if (p === 'small') return 'Small';
    if (p === 'trial') return 'the free trial';
    return 'Pro';
  }
  function pending() {
    return D.invites.filter(function (i) {
      return !i.cancelled;
    });
  }
  function roomLeft() {
    return capFor() - D.people.length - pending().length;
  }
  function plural(n, one, many) {
    return n + ' ' + (n === 1 ? one : many || one + 's');
  }
  function joinAnd(list) {
    if (list.length < 2) return list.join('');
    return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
  }
  function isMobile(s) {
    return /^(\+?61|0)4\d{8}$/.test(String(s).replace(/[\s()-]/g, ''));
  }
  function isEmail(s) {
    return /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(String(s).trim());
  }
  function inDays(d) {
    var n = F.daysFrom(d);
    if (n === 0) return 'today';
    if (n === 1) return 'tomorrow';
    if (n > 1) return 'in ' + n + ' days';
    if (n === -1) return 'yesterday';
    return -n + ' days ago';
  }
  /* the phone frame swaps some layouts, so a few note anchors depend on it */
  function onPhone() {
    return !!(MS.el && MS.el.device && MS.el.device.clientWidth <= 760);
  }
  /* the generated receipts in data.js date some signatures before the person
     started; nobody signs before their first day, so this page shows the start date */
  function signedOn(r, p) {
    var d = r.at.slice(0, 10);
    return d < p.start ? p.start : d;
  }
  function canWrite() {
    return !MS.readOnly();
  }
  function her(p) {
    if (p && p.pronouns === 'she/her') return 'her';
    if (p && p.pronouns === 'he/him') return 'his';
    return 'their';
  }
  function copyText(text, what) {
    function done() {
      MS.toast(what + ' copied');
    }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      ta.remove();
      MS.toast(
        ok
          ? what + ' copied'
          : 'Couldn’t copy. Select the text and copy it yourself.',
      );
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }
  function copyBtn(text, what) {
    return (
      '<button class="icon-btn copy-btn" type="button" data-act="copy" data-text="' +
      esc(text) +
      '" data-what="' +
      esc(what) +
      '" aria-label="Copy ' +
      esc(what.toLowerCase()) +
      '" title="Copy">' +
      MS.icon('copy', 'sm') +
      '</button>'
    );
  }
  function initials(name) {
    return (
      '<span class="av pending" aria-hidden="true">' +
      esc((name || '?').charAt(0).toUpperCase()) +
      '</span>'
    );
  }
  function certChip(c) {
    var n = F.daysFrom(c.expires);
    if (n < 0)
      return ui.chip(c.kind + ' expired ' + F.short(c.expires), 'pen', 'alert');
    if (n <= 30)
      return ui.chip(
        c.kind + ' expires ' + F.short(c.expires),
        'wait',
        'clock',
      );
    return '';
  }
  function certLine(c) {
    var dt = c.expires.split('-');
    var mon = [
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
    ][+dt[1] - 1];
    return c.kind + ' to ' + mon + ' ' + dt[0];
  }

  /* ------------------------------------------------------------ onboarding maths */
  function gateKey(t) {
    if (t.id === 'rsa') return 'rsa-bar';
    if (t.id === 'rights') return 'rights';
    if (t.id === 'emergency') return 'emergency';
    if (t.kind === 'Read and sign' && t.required) return 'policies';
    if (t.kind === 'Watch' && t.required) return 'training';
    return null;
  }
  function gates(t) {
    var k = gateKey(t);
    return !!k && D.rules.newStarterGate.indexOf(k) !== -1;
  }
  function obStats(pid) {
    var ob = D.onboarding[pid];
    if (!ob) return null;
    var done = ob.tasks.filter(function (t) {
      return t.done;
    }).length;
    var missing = ob.tasks.filter(function (t) {
      return gates(t) && !t.done;
    });
    return {
      ob: ob,
      done: done,
      total: ob.tasks.length,
      missing: missing,
      ready: !missing.length,
    };
  }
  function needsText(missing) {
    var parts = [];
    var pol = 0;
    var vid = 0;
    missing.forEach(function (t) {
      var k = gateKey(t);
      if (k === 'rsa-bar') parts.push('an RSA card');
      else if (k === 'rights') parts.push('right to work checked');
      else if (k === 'emergency') parts.push('an emergency contact');
      else if (k === 'policies') pol += 1;
      else if (k === 'training') vid += 1;
    });
    if (pol) parts.push(plural(pol, 'policy', 'policies') + ' signed');
    if (vid) parts.push(plural(vid, 'video') + ' watched');
    return 'Needs ' + joinAnd(parts) + '.';
  }
  function readyLine(st) {
    return (
      '<div class="ready">Ready to roster: ' +
      (st.ready
        ? ui.chip('Yes', 'go', 'check')
        : ui.chip('Not yet', 'wait', 'clock')) +
      '</div>' +
      '<div class="ready-sub">' +
      (st.ready
        ? 'Everything that’s required is done. The other items can wait.'
        : esc(needsText(st.missing))) +
      '</div>'
    );
  }
  function groupRows(st) {
    return (
      '<div class="og-list">' +
      GROUPS.map(function (g) {
        var list = st.ob.tasks.filter(function (t) {
          return t.kind === g;
        });
        if (!list.length) return '';
        var done = list.filter(function (t) {
          return t.done;
        }).length;
        var must = list.filter(function (t) {
          return !t.done && gates(t);
        });
        var later = list.filter(function (t) {
          return !t.done && !gates(t);
        });
        var pips = list
          .map(function (t) {
            return (
              '<i class="' + (t.done ? 'd' : gates(t) ? 'g' : '') + '"></i>'
            );
          })
          .join('');
        function titles(ts) {
          return ts
            .map(function (t) {
              return esc(t.title);
            })
            .join(', ');
        }
        var leftHtml = '';
        if (must.length)
          leftHtml +=
            '<span class="need">Needed to roster:</span> <span class="lbl">' +
            titles(must) +
            '</span>';
        if (later.length)
          leftHtml +=
            (must.length ? '. ' : '') +
            '<span class="faint">Can wait:</span> ' +
            titles(later);
        if (!leftHtml) leftHtml = '<span class="faint">All done</span>';
        return (
          '<div class="og"><span class="og-name">' +
          esc(g) +
          '</span><span class="pips" aria-hidden="true">' +
          pips +
          '</span><span class="og-count">' +
          done +
          ' of ' +
          list.length +
          '</span><span class="og-left">' +
          leftHtml +
          '</span></div>'
        );
      }).join('') +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ hours maths */
  /* wall-clock maths in UTC so the answer doesn't depend on the viewer's time zone;
     the one daylight saving change in the data is handled on purpose below */
  var DST_START = '2026-10-04T02:00';
  function at(date, time) {
    var d = date.split('-');
    var t = time.split(':');
    return Date.UTC(+d[0], +d[1] - 1, +d[2], +t[0], +t[1]);
  }
  function longestDay(pid, week) {
    var byDay = {};
    Q.shiftsFor(pid, week).forEach(function (s) {
      byDay[s.date] = (byDay[s.date] || 0) + F.hours(s);
    });
    var best = { h: 0, date: null };
    Object.keys(byDay).forEach(function (d) {
      if (byDay[d] > best.h) best = { h: byDay[d], date: d };
    });
    return best;
  }
  function shortestRest(pid) {
    var list = Q.shiftsFor(pid);
    var best = null;
    for (var i = 1; i < list.length; i++) {
      var a = list[i - 1];
      var b = list[i];
      var end = at(a.date, a.end);
      if (a.end <= a.start) end += 86400000;
      var gap = (at(b.date, b.start) - end) / 3600000;
      var dst =
        a.date + 'T' + a.end < DST_START && b.date + 'T' + b.start > DST_START;
      if (dst) gap -= 1;
      if (!best || gap < best.gap) best = { gap: gap, a: a, b: b, dst: dst };
    }
    return best;
  }

  /* ------------------------------------------------------------ shared header and tabs */
  function counts() {
    return {
      everyone: D.people.length,
      starting: Object.keys(D.onboarding).length,
      leaving: Object.keys(D.offboarding).length,
      issues: D.issues.filter(function (i) {
        return i.open;
      }).length,
    };
  }
  function peopleTabs(cur) {
    var c = counts();
    var lock = !hrOn();
    var items = [
      ['everyone', 'Everyone', MS.link('people'), c.everyone, false],
      ['starting', 'Starting', MS.link('people', 'starting'), c.starting, true],
      ['leaving', 'Leaving', MS.link('people', 'leaving'), c.leaving, true],
      ['issues', 'Issues', MS.link('people', 'issues'), c.issues, true],
    ];
    return (
      '<nav class="tabs" aria-label="People" data-note="tabs">' +
      items
        .map(function (it) {
          var locked = lock && it[4];
          return (
            '<a href="' +
            it[2] +
            '"' +
            (it[0] === cur ? ' aria-current="page"' : '') +
            '>' +
            it[1] +
            (locked
              ? '<span class="t-lock" title="Pro plan">' +
                MS.icon('lock', 'sm') +
                '<span class="sr"> (Pro plan)</span></span>'
              : ' <span class="t-count">' + it[3] + '</span>') +
            '</a>'
          );
        })
        .join('') +
      '</nav>'
    );
  }
  function inviteBtn() {
    return (
      '<button class="btn primary" type="button" data-act="invite" data-tour="invite" data-note="invite-btn"' +
      (canWrite() ? '' : ' disabled') +
      '>' +
      MS.icon('user-plus', 'sm') +
      'Invite someone</button>'
    );
  }
  function header(ctx, tab) {
    var actions = '';
    if (tab === 'leaving' && hrOn())
      actions +=
        '<button class="btn" type="button" data-act="offboard"' +
        (canWrite() ? '' : ' disabled') +
        '>Start offboarding someone</button>';
    actions += inviteBtn();
    return ui.ph({
      title: 'People',
      sub:
        'Everyone at ' +
        esc(D.company.name) +
        ', who’s starting, who’s leaving, and anything that needs a look.',
      actions: actions,
    });
  }
  function capLine() {
    var inv = pending().length;
    var base =
      D.people.length + ' of ' + capFor() + ' people on ' + planWord() + '.';
    if (MS.readOnly())
      return (
        D.people.length +
        ' people. Read-only while the subscription is stopped, so nobody new can join.'
      );
    if (MS.state.plan === 'small' || MS.state.plan === 'trial') {
      var room = roomLeft();
      return (
        base +
        (inv ? ' ' + plural(inv, 'invite') + ' waiting.' : '') +
        (room > 0
          ? ' Room for ' + room + ' more.'
          : ' No room for more people.')
      );
    }
    return base + (inv ? ' ' + plural(inv, 'invite') + ' waiting.' : '');
  }

  /* ------------------------------------------------------------ directory */
  function searchText(p) {
    return [
      p.first,
      p.last,
      p.title,
      p.position,
      p.type,
      MS.ROLE_LABEL[p.role],
      p.phone.replace(/\s/g, ''),
      p.email,
    ]
      .join(' ')
      .toLowerCase();
  }
  function matches(p, q, pos) {
    return (
      (!q || searchText(p).indexOf(q) !== -1) &&
      (pos === 'all' || p.position === pos)
    );
  }
  function statusCell(p) {
    if (p.status === 'onboarding') {
      var st = hrOn() ? obStats(p.id) : null;
      return (
        ui.chip('Starting ' + F.day(p.start), 'blue') +
        (st
          ? '<span class="sub">' +
            st.done +
            ' of ' +
            st.total +
            ' done' +
            (st.ready ? ', ready to roster' : '') +
            '</span>'
          : '')
      );
    }
    if (p.status === 'leaving')
      return (
        ui.chip('Leaving', '') +
        '<span class="sub">Last day ' +
        F.day(p.lastDay) +
        '</span>'
      );
    return '<span class="muted">Active</span>';
  }
  function certCell(p) {
    var out = (p.certs || [])
      .map(function (c) {
        return (
          certChip(c) ||
          '<span class="small" style="display:block">' +
            esc(certLine(c)) +
            '</span>'
        );
      })
      .join('');
    var ob = D.onboarding[p.id];
    if (ob) {
      ob.tasks.forEach(function (t) {
        if (t.id === 'rsa' && !t.done)
          out +=
            '<span class="small faint" style="display:block">RSA card to come</span>';
      });
    }
    return out || '<span class="faint">–</span>';
  }
  function directory(ctx) {
    var L = ctx.local;
    var q = (L.q || '').trim().toLowerCase();
    var pos = L.pos || 'all';
    var hr = hrOn();
    var shown = D.people.filter(function (p) {
      return matches(p, q, pos);
    }).length;
    var rows = D.people
      .map(function (p) {
        var wh = Q.hours(p.id, { week: 'this' });
        var mh = Q.hours(p.id, { month: '2026-10' });
        var max = D.rules.maxMonth;
        return (
          '<tr data-row data-id="' +
          p.id +
          '"' +
          (matches(p, q, pos) ? '' : ' hidden') +
          '>' +
          '<td>' +
          ui.who(p.id, esc(p.title), { link: true }) +
          '</td>' +
          '<td>' +
          esc(p.position) +
          '</td>' +
          '<td class="nowrap">' +
          esc(p.type) +
          '</td>' +
          '<td class="nowrap">' +
          esc(MS.ROLE_LABEL[p.role]) +
          '</td>' +
          '<td class="num r">' +
          (wh ? F.h(wh) : '<span class="faint">–</span>') +
          '</td>' +
          '<td class="hrs"><span class="num small">' +
          F.h(mh) +
          ' of ' +
          max +
          '</span>' +
          ui.meter(mh, max, 'October: ' + F.h(mh) + ' of ' + max + ' hours') +
          '</td>' +
          '<td>' +
          statusCell(p) +
          '</td>' +
          (hr ? '<td>' + certCell(p) + '</td>' : '') +
          '</tr>'
        );
      })
      .join('');
    var cards = D.people
      .map(function (p) {
        var wh = Q.hours(p.id, { week: 'this' });
        var warn = (p.certs || []).map(certChip).join('');
        var right =
          p.status === 'active'
            ? '<span class="small num muted">' +
              (wh ? F.h(wh) + ' this week' : 'No shifts this week') +
              '</span>'
            : statusCell(p);
        return (
          '<li data-row data-id="' +
          p.id +
          '"' +
          (matches(p, q, pos) ? '' : ' hidden') +
          '>' +
          '<div class="grow">' +
          ui.who(p.id, esc(p.title) + ', ' + esc(p.type.toLowerCase()), {
            link: true,
          }) +
          '</div><div class="dl-right">' +
          right +
          (hr ? warn : '') +
          '</div></li>'
        );
      })
      .join('');
    var none = ui.empty(
      'Nobody matches',
      'Try a first name, a position or part of a phone number.',
      '<button class="btn sm" type="button" data-act="clear-search">Clear the search</button>',
    );
    var tools =
      '<div class="pe-tools">' +
      '<label class="sr" for="pe-q">Search people</label><span class="pe-search">' +
      MS.icon('search', 'sm') +
      '<input class="input" id="pe-q" type="search" placeholder="Search people" autocomplete="off" value="' +
      esc(L.q || '') +
      '" data-input="search"></span>' +
      '<label class="sr" for="pe-pos">Position</label><select class="select" id="pe-pos" data-change="pos" style="width:auto"><option value="all">All positions</option>' +
      POS.map(function (p) {
        return (
          '<option' +
          (pos === p ? ' selected' : '') +
          '>' +
          esc(p) +
          '</option>'
        );
      }).join('') +
      '</select>' +
      '<span class="pe-cap" data-note="cap">' +
      esc(capLine()) +
      (MS.state.plan === 'small' || MS.state.plan === 'trial'
        ? ctx.role === 'admin'
          ? ' <a href="' + MS.link('billing') + '">Compare plans</a>'
          : ''
        : '') +
      '</span>' +
      '</div>';
    var invites = pending();
    var inviteList = invites.length
      ? '<div class="section" style="margin-top:28px" data-note="invited"><div class="section-head"><h2>Invited, not joined yet</h2><span class="sh-sub">They join once they open the link or type the code</span></div>' +
        '<ul class="list sheet in-sheet">' +
        invites
          .map(function (inv) {
            var how =
              inv.method === 'code'
                ? 'Code <strong class="sel">' +
                  esc(inv.code) +
                  '</strong>, expires ' +
                  F.stamp(inv.expires)
                : (isEmail(inv.contact) ? 'Emailed ' : 'Link copied for ') +
                  esc(inv.contact) +
                  ', ' +
                  F.stamp(inv.sent) +
                  (inv.resent ? '. Sent again just now' : '. Not opened yet');
            return (
              '<li class="inv-li"><div class="inv-row grow">' +
              initials(inv.first) +
              '<div class="li-main"><div class="li-title">' +
              esc(inv.first) +
              '</div><div class="li-sub">' +
              esc(inv.position) +
              ', ' +
              esc(inv.type.toLowerCase()) +
              ', ' +
              esc(MS.ROLE_LABEL[inv.role].toLowerCase()) +
              ' access. Starts ' +
              F.day(inv.start) +
              '.</div><div class="li-sub">' +
              how +
              '</div></div></div>' +
              (canWrite()
                ? '<div class="row">' +
                  (inv.method === 'code'
                    ? copyBtn(inv.code, 'Code')
                    : '<button class="btn sm" type="button" data-act="inv-resend" data-id="' +
                      inv.id +
                      '">Send again</button>') +
                  '<button class="btn sm quiet danger" type="button" data-act="inv-cancel" data-id="' +
                  inv.id +
                  '">Cancel invite</button></div>'
                : '') +
              '</li>'
            );
          })
          .join('') +
        '</ul></div>'
      : '';
    return (
      tools +
      '<div data-note="dir"><div class="hide-phone"><div class="sheet table-wrap"><table class="table dir"><caption class="sr">Everyone at ' +
      esc(D.company.name) +
      '</caption><thead><tr><th>Person</th><th>Position</th><th>Type</th><th>Access</th><th class="r">This week</th><th>October</th><th>Status</th>' +
      (hr ? '<th>Certificates</th>' : '') +
      '</tr></thead><tbody>' +
      rows +
      '</tbody></table>' +
      '<div class="dir-none"' +
      (shown ? ' hidden' : '') +
      '>' +
      none +
      '</div></div>' +
      '<p class="small faint" style="margin-top:10px">October counts every shift on the roster this month, including next week’s draft, against the ' +
      D.rules.maxMonth +
      '-hour monthly limit. The bar turns amber near the limit.</p></div>' +
      '<div class="show-phone"><ul class="list dir-list">' +
      cards +
      '</ul><div class="dir-none"' +
      (shown ? ' hidden' : '') +
      '>' +
      none +
      '</div></div></div>' +
      inviteList
    );
  }
  function filterRows(view, q, pos) {
    var ids = {};
    var shown = 0;
    D.people.forEach(function (p) {
      var ok = matches(p, q, pos);
      ids[p.id] = ok;
      if (ok) shown += 1;
    });
    Array.prototype.forEach.call(
      view.querySelectorAll('[data-row]'),
      function (r) {
        r.hidden = !ids[r.getAttribute('data-id')];
      },
    );
    Array.prototype.forEach.call(
      view.querySelectorAll('.dir-none'),
      function (n) {
        n.hidden = shown > 0;
      },
    );
  }

  /* ------------------------------------------------------------ invite */
  function levelOptions(name, current, ctx, targetId) {
    return LEVELS.map(function (lv) {
      var off = lv.key === 'admin' && ctx.role !== 'admin';
      return (
        '<label class="option' +
        (off ? ' off' : '') +
        '"><input type="radio" name="' +
        name +
        '" value="' +
        lv.key +
        '"' +
        (lv.key === current ? ' checked' : '') +
        (off ? ' disabled' : '') +
        '><span><span class="o-title" style="display:block">' +
        lv.label +
        '</span><span class="o-sub">' +
        (off
          ? 'Only an owner can add another owner. Ask ' +
            esc(MS.first('tess')) +
            '.'
          : esc(lv.can)) +
        '</span></span></label>'
      );
    }).join('');
  }
  function selectOpts(list, cur) {
    return list
      .map(function (v) {
        return (
          '<option' +
          (v === cur ? ' selected' : '') +
          '>' +
          esc(v) +
          '</option>'
        );
      })
      .join('');
  }
  function capNote(ctx, extra) {
    var plan = MS.state.plan;
    if (plan !== 'small' && plan !== 'trial') return '';
    var room = roomLeft();
    var admin = ctx.role === 'admin';
    var who =
      D.people.length +
      ' people' +
      (pending().length
        ? ' and ' + plural(pending().length, 'invite') + ' waiting'
        : '');
    if (room <= 0) {
      return ui.callout(
        'wait',
        'lock',
        'You’ve reached ' +
          capFor() +
          ' people, the most ' +
          planWord() +
          ' covers',
        who +
          '. Pro covers up to 100 people for $69 a month. ' +
          (admin
            ? ''
            : 'Ask ' + esc(MS.name('tess')) + ' about moving to Pro.'),
        admin
          ? '<a class="btn sm" href="' +
              MS.link('billing') +
              '">Compare plans</a>'
          : '',
      );
    }
    return (
      '<p class="small muted" id="inv-cap">' +
      who +
      '. ' +
      (plan === 'trial' ? 'The free trial' : 'Small') +
      ' covers up to ' +
      capFor() +
      ', so ' +
      plural(room, 'more person', 'more people') +
      ' can join.' +
      (extra || '') +
      '</p>'
    );
  }
  function inviteBody(ctx) {
    var full = roomLeft() <= 0;
    return (
      (full
        ? ''
        : '<span class="seg" role="group" aria-label="How many people"><button type="button" data-act="inv-mode" data-v="one" aria-pressed="true">One person</button><button type="button" data-act="inv-mode" data-v="list" aria-pressed="false">Paste a list</button></span>') +
      capNote(ctx) +
      '<div id="inv-one" class="stack lg"' +
      (full ? ' hidden' : '') +
      '>' +
      '<div class="inv-grid">' +
      '<div class="field"><label for="inv-first">First name</label><input class="input" id="inv-first" autocomplete="off" autofocus aria-describedby="inv-first-err"><span class="f-error" id="inv-first-err" role="alert"></span></div>' +
      '<div class="field"><label for="inv-contact">Email, or a mobile</label><input class="input" id="inv-contact" autocomplete="off" placeholder="kai.brennan@gmail.com" aria-describedby="inv-contact-hint inv-contact-err"><span class="f-hint" id="inv-contact-hint">An email gets the link straight away. With a mobile, the link is copied for you to send in your usual messaging app. Minishift doesn’t send texts.</span><span class="f-error" id="inv-contact-err" role="alert"></span></div>' +
      '</div>' +
      '<div class="inv-grid three">' +
      '<div class="field"><label for="inv-pos">Position</label><select class="select" id="inv-pos">' +
      selectOpts(positionNames(), 'Barista') +
      '</select></div>' +
      '<div class="field"><label for="inv-type">Employment type</label><select class="select" id="inv-type">' +
      selectOpts(TYPES, 'Casual') +
      '</select></div>' +
      '<div class="field"><label for="inv-start">Start date</label><input class="input" id="inv-start" type="date" value="2026-10-12" min="' +
      D.now.date +
      '" aria-describedby="inv-start-err"><span class="f-error" id="inv-start-err" role="alert"></span></div>' +
      '</div>' +
      '<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="inv-head">Access level: what they can do</legend><div class="inv-levels">' +
      levelOptions('inv-level', 'employee', ctx) +
      '</div></fieldset>' +
      '<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="inv-head">How they get the invite</legend><div class="inv-levels">' +
      '<label class="option"><input type="radio" name="inv-how" value="link" checked data-change="inv-how"><span><span class="o-title" style="display:block">Email them a link ' +
      ui.chip('Recommended', 'line') +
      '</span><span class="o-sub">They tap it, set a password and land on their checklist. Sent by email if you gave an email.</span></span></label>' +
      '<label class="option"><input type="radio" name="inv-how" value="code" data-change="inv-how"><span><span class="o-title" style="display:block">Show a code</span><span class="o-sub">For when they’re standing next to you. They type an 8-character code at minishift.app/join. It works for 24 hours.</span></span></label>' +
      '</div></fieldset>' +
      '</div>' +
      '<div id="inv-list" class="stack lg" hidden>' +
      '<div class="field"><label for="inv-paste">One person per line: their name, then a mobile or email</label><textarea class="textarea" id="inv-paste" style="min-height:120px" placeholder="Kai Brennan, kai.brennan@gmail.com&#10;Zoe Park, zoe.park@gmail.com" data-input="inv-parse" aria-describedby="inv-paste-hint"></textarea><span class="f-hint" id="inv-paste-hint">Copy two columns from a spreadsheet and paste them here. Each person gets their own email with a link. Anyone with only a mobile gets a link for you to send.</span></div>' +
      '<div class="inv-grid three">' +
      '<div class="field"><label for="inv-lpos">Position for everyone</label><select class="select" id="inv-lpos">' +
      selectOpts(positionNames(), 'Barista') +
      '</select></div>' +
      '<div class="field"><label for="inv-ltype">Employment type</label><select class="select" id="inv-ltype">' +
      selectOpts(TYPES, 'Casual') +
      '</select></div>' +
      '<div class="field"><label for="inv-lstart">Start date</label><input class="input" id="inv-lstart" type="date" value="2026-10-12" min="' +
      D.now.date +
      '"></div>' +
      '</div>' +
      '<p class="small muted">Everyone on the list gets employee access. Change it for one person later from their page in People.</p>' +
      '<div id="inv-preview" class="inv-preview" aria-live="polite"></div>' +
      '</div>'
    );
  }
  function openInvite(ctx) {
    if (!canWrite()) return;
    var full = roomLeft() <= 0;
    MS.modal({
      title: 'Invite someone',
      sub: 'They get their own login and a checklist for their first shift.',
      wide: true,
      body: inviteBody(ctx),
      foot:
        '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="inv-send" id="inv-send"' +
        (full ? ' disabled' : '') +
        '>Send invite</button>',
      mount: function (m) {
        m.setAttribute('data-mode', 'one');
        m.setAttribute('data-invite', '');
      },
    });
  }
  function modalEl() {
    return document.querySelector('.layer .modal[data-invite]');
  }
  function fieldVal(id) {
    var el = document.getElementById(id);
    return el ? el.value : '';
  }
  function setErr(id, msg) {
    var input = document.getElementById(id);
    var err = document.getElementById(id + '-err');
    if (err) err.textContent = msg || '';
    if (input) {
      if (msg) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
  }
  function sendLabel() {
    var m = modalEl();
    var btn = document.getElementById('inv-send');
    if (!m || !btn) return;
    if (m.getAttribute('data-mode') === 'list') {
      var st = listState();
      btn.textContent = st.ok.length
        ? 'Send ' + plural(st.ok.length, 'invite')
        : 'Send invites';
      btn.disabled =
        !st.ok.length || st.bad.length > 0 || st.ok.length > roomLeft();
      return;
    }
    var how = (document.querySelector('input[name="inv-how"]:checked') || {})
      .value;
    btn.textContent = how === 'code' ? 'Show the code' : 'Send invite';
    btn.disabled = roomLeft() <= 0;
  }
  function parseList(text) {
    var out = [];
    text.split(/\r?\n/).forEach(function (line, i) {
      var raw = line.trim();
      if (!raw) return;
      var contact = '';
      var name = raw;
      var em = raw.match(/[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+/);
      var mob = raw.match(/(\+?61|0)4[\d\s()-]{8,13}/);
      if (em) contact = em[0];
      else if (mob && isMobile(mob[0])) contact = mob[0].trim();
      if (contact) name = raw.replace(contact, ' ');
      name = name
        .replace(/[,;\t]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      var problem = !name
        ? 'no name'
        : !contact
          ? 'no mobile number or email'
          : '';
      out.push({ line: i + 1, name: name, contact: contact, problem: problem });
    });
    return out;
  }
  function listState() {
    var rows = parseList(fieldVal('inv-paste'));
    return {
      rows: rows,
      ok: rows.filter(function (r) {
        return !r.problem;
      }),
      bad: rows.filter(function (r) {
        return r.problem;
      }),
    };
  }
  function drawPreview(ctx) {
    var box = document.getElementById('inv-preview');
    if (!box) return;
    var st = listState();
    var room = roomLeft();
    if (!st.rows.length) {
      box.innerHTML = '';
      sendLabel();
      return;
    }
    var html = '';
    if (st.ok.length > room) {
      html +=
        '<div style="margin-bottom:12px">' +
        ui.callout(
          'pen',
          'alert',
          'That’s more people than your plan covers',
          plural(st.ok.length, 'person', 'people') +
            ' on the list, and ' +
            planWord() +
            ' has room for ' +
            Math.max(0, room) +
            ' more. Take ' +
            (st.ok.length - Math.max(0, room)) +
            ' off the list, or move to Pro for up to 100 people.' +
            (ctx.role === 'admin'
              ? ''
              : ' Ask ' + esc(MS.name('tess')) + ' about Pro.'),
          ctx.role === 'admin'
            ? '<a class="btn sm" href="' +
                MS.link('billing') +
                '">Compare plans</a>'
            : '',
        ) +
        '</div>';
    }
    html +=
      '<div class="inv-head">' +
      plural(st.ok.length, 'person', 'people') +
      ' ready to invite' +
      (st.bad.length
        ? ', ' + plural(st.bad.length, 'line') + ' to fix before sending'
        : '') +
      '</div><ul>';
    st.rows.forEach(function (r) {
      html += r.problem
        ? '<li><span class="bad">Line ' +
          r.line +
          ': ' +
          r.problem +
          '.</span><span class="faint">' +
          esc(r.name || r.contact) +
          '</span></li>'
        : '<li><span class="strong">' +
          esc(r.name) +
          '</span><span class="muted">' +
          esc(r.contact) +
          '</span></li>';
    });
    html += '</ul>';
    box.innerHTML = html;
    sendLabel();
  }
  function nextCode() {
    var used = D.invites.filter(function (i) {
      return i.code;
    }).length;
    if (!used) return '7F3A9C21';
    var hex = '0123456789ABCDEF';
    var s = '';
    for (var i = 0; i < 8; i++) s += hex.charAt(Math.floor(Math.random() * 16));
    return s;
  }
  function leaveInviteRoute(ctx) {
    if (ctx.p1 === 'invite') history.replaceState(null, '', MS.link('people'));
  }
  function showCode(inv) {
    MS.modal({
      title: 'Code for ' + esc(inv.first),
      sub: 'Show them this screen, or read it out.',
      body:
        '<div class="code-box"><span class="code-big" aria-label="Code ' +
        esc(inv.code.split('').join(' ')) +
        '">' +
        esc(inv.code) +
        '</span><button class="btn" type="button" data-act="copy" data-text="' +
        esc(inv.code) +
        '" data-what="Code">' +
        MS.icon('copy', 'sm') +
        'Copy code</button></div>' +
        '<p class="muted">Expires ' +
        F.stamp(inv.expires) +
        '. After that, make a new one from People.</p>' +
        '<ol class="steps-ol"><li>On their phone, they go to <strong>minishift.app/join</strong>.</li><li>They type the code and set a password.</li><li>Their checklist opens, starting with their details.</li></ol>',
      foot: '<button class="btn primary" type="button" data-act="close">Done</button>',
    });
  }

  /* ------------------------------------------------------------ starting */
  function starting(ctx) {
    var ids = Object.keys(D.onboarding);
    if (!ids.length)
      return ui.empty(
        'Nobody is starting',
        'When you invite someone, their checklist shows up here until they’re ready to roster.',
        inviteBtn(),
      );
    var notReady = ids.filter(function (id) {
      return !obStats(id).ready;
    }).length;
    return (
      '<p class="muted" style="margin-bottom:6px">' +
      plural(ids.length, 'person', 'people') +
      ' starting. ' +
      (notReady
        ? notReady === ids.length
          ? (ids.length === 2 ? 'Neither' : 'None') + ' can be rostered yet.'
          : notReady + ' can’t be rostered yet.'
        : 'Everyone can be rostered.') +
      '</p>' +
      '<ul class="list" data-note="starting">' +
      ids
        .map(function (id) {
          var p = MS.person(id);
          var st = obStats(id);
          return (
            '<li class="starter"><div>' +
            ui.who(id, esc(p.title) + ', ' + esc(p.type.toLowerCase()), {
              link: true,
            }) +
            '<div class="st-facts"><span>Starts ' +
            F.day(st.ob.startDate) +
            ', ' +
            inDays(st.ob.startDate) +
            '</span><span>Invited ' +
            F.day(st.ob.invited) +
            '</span><span class="num">' +
            st.done +
            ' of ' +
            st.total +
            ' done</span>' +
            (st.ob.remindedAt
              ? '<span>Reminded ' + F.stamp(st.ob.remindedAt) + '</span>'
              : '') +
            '</div></div>' +
            '<div style="min-width:0"><div data-note="' +
            (id === ids[0] ? 'ready' : 'ready-' + id) +
            '">' +
            readyLine(st) +
            '</div>' +
            '<div' +
            (id === ids[0] ? ' data-note="groups"' : '') +
            '>' +
            groupRows(st) +
            '</div>' +
            '<div class="row" style="margin-top:12px">' +
            (canWrite() && !st.ready
              ? '<button class="btn sm" type="button" data-act="ob-remind" data-id="' +
                id +
                '">Send a reminder</button>'
              : '') +
            '<a class="btn sm quiet" href="' +
            MS.link('people', 'person', id) +
            '">Open ' +
            esc(p.first) +
            '’s checklist</a></div>' +
            '</div></li>'
          );
        })
        .join('') +
      '</ul>' +
      '<div class="ob-legend" aria-hidden="true"><span><span class="pips"><i class="d"></i></span>Done</span><span><span class="pips"><i class="g"></i></span>Needed before rostering</span><span><span class="pips"><i></i></span>Can wait</span></div>' +
      '<p class="small muted" style="margin-top:16px" data-note="gate-link">What a new starter has to finish before they can be rostered is the same for everyone. Change it in <a href="' +
      MS.link('settings', 'starters') +
      '">Settings, New starters</a>.</p>'
    );
  }

  /* ------------------------------------------------------------ leaving */
  function isAuto(t) {
    return /^Remove from Minishift/.test(t.title);
  }
  function offList(pid, ob) {
    return (
      '<ul class="off-list">' +
      ob.tasks
        .map(function (t, i) {
          if (isAuto(t)) {
            return (
              '<li><div class="off-auto">' +
              MS.icon('clock') +
              '<span><span class="o-t" style="display:block;color:var(--ink)">' +
              esc(t.title) +
              '</span><span class="small faint">Automatic. ' +
              esc(t.note || '') +
              '</span></span></div></li>'
            );
          }
          return (
            '<li class="' +
            (t.done ? 'done' : '') +
            '"><label class="check"><input type="checkbox" data-change="off-task" data-id="' +
            pid +
            '" data-i="' +
            i +
            '"' +
            (t.done ? ' checked' : '') +
            (canWrite() ? '' : ' disabled') +
            '> <span><span class="o-t">' +
            esc(t.title) +
            '</span>' +
            (t.note ? '<span class="c-sub">' + esc(t.note) + '</span>' : '') +
            '</span></label></li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }
  function offDone(ob) {
    var manual = ob.tasks.filter(function (t) {
      return !isAuto(t);
    });
    return {
      done: manual.filter(function (t) {
        return t.done;
      }).length,
      total: manual.length,
    };
  }
  function leaving(ctx) {
    var ids = Object.keys(D.offboarding);
    var body = ids.length
      ? '<ul class="list" data-note="leaving">' +
        ids
          .map(function (id) {
            var p = MS.person(id);
            var ob = D.offboarding[id];
            var st = offDone(ob);
            var left = Q.shiftsFor(id).filter(function (s) {
              return s.date + 'T' + s.end > NOW;
            });
            return (
              '<li class="leaver"><div>' +
              ui.who(id, esc(p.title) + ', ' + esc(p.type.toLowerCase()), {
                link: true,
              }) +
              '<div class="st-facts"><span><strong>Last day ' +
              F.day(ob.lastDay) +
              '</strong>, ' +
              inDays(ob.lastDay) +
              '</span><span>Reason: ' +
              esc(ob.reason) +
              '</span><span>' +
              (left.length
                ? plural(left.length, 'shift') +
                  ' left, the last on ' +
                  F.day(left[left.length - 1].date)
                : 'No shifts left') +
              '</span></div></div>' +
              '<div style="min-width:0"><div class="off-head"><strong>' +
              st.done +
              ' of ' +
              st.total +
              ' done</strong>' +
              (st.done === st.total
                ? ui.chip('All ticked off', 'go', 'check')
                : '') +
              '</div>' +
              offList(id, ob) +
              '</div></li>'
            );
          })
          .join('') +
        '</ul>'
      : ui.empty(
          'Nobody is leaving',
          'When someone gives notice, start their offboarding here. You get the standard checklist, and their shifts after the last day are opened up.',
          canWrite()
            ? '<button class="btn" type="button" data-act="offboard">Start offboarding someone</button>'
            : '',
        );
    return (
      body +
      '<div style="margin-top:20px;max-width:760px" data-note="records">' +
      ui.callout(
        '',
        'info',
        'Minishift keeps the record. It doesn’t remove access in other systems for you.',
        'Ticking “Remove till login and staff group chat” records that you did it, with your name and the time. Minishift only removes access to Minishift itself, the day after the last shift. Their history, signatures and documents stay on record.',
      ) +
      '</div>'
    );
  }
  function offboardModal(ctx, pid) {
    var choices = D.people.filter(function (p) {
      return p.status === 'active' && p.role !== 'admin' && p.id !== ctx.me.id;
    });
    MS.modal({
      title: 'Start offboarding',
      sub: 'Adds the standard checklist and opens up their shifts after the last day.',
      body:
        '<div class="field"><label for="off-person">Who’s leaving</label><select class="select" id="off-person">' +
        choices
          .map(function (p) {
            return (
              '<option value="' +
              p.id +
              '"' +
              (p.id === pid ? ' selected' : '') +
              '>' +
              esc(MS.name(p.id)) +
              ', ' +
              esc(p.title.toLowerCase()) +
              '</option>'
            );
          })
          .join('') +
        '</select></div>' +
        '<div class="inv-grid"><div class="field"><label for="off-day">Last day</label><input class="input" id="off-day" type="date" value="2026-10-18" min="' +
        D.now.date +
        '" aria-describedby="off-day-err"><span class="f-error" id="off-day-err" role="alert"></span></div>' +
        '<div class="field"><label for="off-reason">Reason</label><select class="select" id="off-reason"><option>Resigned</option><option>Moving away</option><option>End of casual work</option><option>Dismissed</option><option>Other</option></select></div></div>' +
        '<div><div class="inv-head">The checklist</div><ul class="list"><li class="small">Exit chat</li><li class="small">Last shift on the roster</li><li class="small">Return keys, uniform and apron</li><li class="small">Final pay sent to payroll. Minishift doesn’t run pay; this reminds you to tell whoever does.</li><li class="small">Remove till login and staff group chat</li><li class="small">Removed from Minishift the day after the last shift. Automatic.</li></ul></div>',
      foot: '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="offboard-go">Start offboarding</button>',
    });
  }

  /* ------------------------------------------------------------ issues */
  var SEV = {
    breach: { label: 'Rule breach', icon: 'alert' },
    blocked: { label: 'Blocked', icon: 'x' },
    warning: { label: 'Warning', icon: 'clock' },
  };
  function fixLink(i) {
    if (i.source === 'Roster')
      return (
        '<a class="btn sm" href="' +
        MS.link('roster', i.date >= '2026-10-05' ? 'next' : 'this') +
        '">Fix it on the roster</a>'
      );
    if (i.source === 'Swap request')
      return (
        '<a class="btn sm" href="' +
        MS.link('requests') +
        '">Open the swap request</a>'
      );
    if (i.source === 'Policies')
      return (
        '<a class="btn sm" href="' +
        MS.link('policies', 'receipts', 'allergen') +
        '">See who hasn’t signed</a>'
      );
    if (i.source === 'Certificates')
      return (
        '<a class="btn sm" href="' +
        MS.link('people', 'person', i.person, 'documents') +
        '">Open ' +
        esc(MS.first(i.person)) +
        '’s documents</a>'
      );
    if (i.source === 'Hours')
      return (
        '<a class="btn sm" href="' +
        MS.link('people', 'person', i.person) +
        '">See ' +
        esc(MS.first(i.person)) +
        '’s hours</a>'
      );
    return '';
  }
  function issueRow(ctx, i) {
    var sev = SEV[i.severity] || SEV.warning;
    var mark = i.open
      ? '<span class="sev ' +
        i.severity +
        '">' +
        MS.icon(sev.icon) +
        sev.label +
        '</span>'
      : '<span class="sev resolved">' + MS.icon('check') + 'Resolved</span>';
    var meta =
      esc(i.source) +
      ', <a href="' +
      MS.link('people', 'person', i.person) +
      '">' +
      esc(MS.name(i.person)) +
      '</a>, ' +
      F.day(i.date);
    var actions = '';
    if (i.open) {
      actions = '<div class="row">' + fixLink(i);
      if (i.severity === 'breach')
        actions +=
          '<span class="small faint">Closes itself once the roster is fixed</span>';
      else if (canWrite() && ctx.local.resolving !== i.id)
        actions +=
          '<button class="btn sm quiet" type="button" data-act="resolve-open" data-id="' +
          i.id +
          '">Mark resolved</button>';
      actions += '</div>';
      if (ctx.local.resolving === i.id) {
        actions +=
          '<form class="res-form" data-submit="resolve" data-id="' +
          i.id +
          '"><div class="field"><label for="res-note">Note (optional)</label><textarea class="textarea" id="res-note" placeholder="e.g. Talked to Josh. He’ll sign it before his Friday shift."></textarea><span class="f-hint">Kept with the issue, so anyone checking later knows why it was closed.</span></div>' +
          '<div class="row"><button class="btn sm primary" type="submit">Mark resolved</button><button class="btn sm quiet" type="button" data-act="resolve-cancel">Cancel</button></div></form>';
      }
    } else {
      actions =
        '<div class="is-done">' +
        (i.resolvedBy
          ? 'Resolved by ' +
            esc(MS.name(i.resolvedBy)) +
            ', ' +
            F.stamp(i.resolvedAt) +
            '.'
          : '') +
        (i.resolvedNote ? ' “' + esc(i.resolvedNote) + '”' : '') +
        '</div>' +
        (canWrite() && i.severity !== 'breach'
          ? '<button class="btn sm quiet" type="button" data-act="reopen" data-id="' +
            i.id +
            '">Reopen</button>'
          : '');
    }
    return (
      '<li class="issue ' +
      i.severity +
      (i.open ? ' open' : '') +
      '"><div>' +
      mark +
      '</div>' +
      '<div style="min-width:0"><div class="is-title">' +
      esc(i.title) +
      '</div><div class="is-meta">' +
      meta +
      '</div><p class="is-detail">' +
      esc(i.detail) +
      '</p>' +
      actions +
      '</div></li>'
    );
  }
  function issues(ctx) {
    var show = ctx.local.ifilter || 'open';
    var open = D.issues.filter(function (i) {
      return i.open;
    });
    var done = D.issues.filter(function (i) {
      return !i.open;
    });
    var order = { breach: 0, blocked: 1, warning: 2 };
    var list = (show === 'open' ? open : done).slice().sort(function (a, b) {
      return (
        order[a.severity] - order[b.severity] || a.date.localeCompare(b.date)
      );
    });
    return (
      '<div class="row between" style="margin-bottom:6px"><span class="seg" role="group" aria-label="Show"><button type="button" data-act="ifilter" data-v="open" aria-pressed="' +
      (show === 'open') +
      '">Open (' +
      open.length +
      ')</button><button type="button" data-act="ifilter" data-v="done" aria-pressed="' +
      (show === 'done') +
      '">Resolved (' +
      done.length +
      ')</button></span>' +
      '<span class="small faint">Worst first. Each one links to where it’s fixed.</span></div>' +
      (list.length
        ? '<ul class="list" data-note="issues">' +
          list
            .map(function (i) {
              return issueRow(ctx, i);
            })
            .join('') +
          '</ul>'
        : '<div data-note="issues">' +
          (show === 'open'
            ? ui.empty(
                'Nothing needs a look',
                'Rule breaches, blocked swaps, expiring certificates, hours near the limit and unsigned policies show up here as they happen.',
              )
            : ui.empty(
                'Nothing resolved yet',
                'Issues you close move here, with who closed them and why.',
              )) +
          '</div>')
    );
  }

  /* ------------------------------------------------------------ person page */
  function personTabs(p, cur) {
    var lock = !hrOn();
    var labels = {
      overview: 'Overview',
      documents: 'Documents',
      policies: 'Policies',
      training: 'Training',
      availability: 'Availability',
      history: 'History',
    };
    return (
      '<nav class="tabs" aria-label="' +
      esc(MS.name(p.id)) +
      '" data-note="pp-tabs">' +
      TABS.map(function (k) {
        var locked = lock && HR_TABS.indexOf(k) !== -1;
        return (
          '<a href="' +
          MS.link('people', 'person', p.id, k) +
          '"' +
          (k === cur ? ' aria-current="page"' : '') +
          '>' +
          labels[k] +
          (locked
            ? '<span class="t-lock" title="Pro plan">' +
              MS.icon('lock', 'sm') +
              '<span class="sr"> (Pro plan)</span></span>'
            : '') +
          '</a>'
        );
      }).join('') +
      '</nav>'
    );
  }
  function personHead(ctx, p) {
    var me = ctx.me.id === p.id;
    var sub =
      esc(p.title) +
      (p.title.toLowerCase().indexOf(p.position.toLowerCase()) === -1
        ? ', ' + esc(p.position.toLowerCase()) + ' team'
        : '');
    var started =
      p.status === 'onboarding'
        ? ['Starts', F.date(p.start)]
        : ['Started', F.date(p.start)];
    var facts = [
      ['Position', esc(p.position)],
      ['Employment', esc(p.type)],
      ['Access', esc(MS.ROLE_LABEL[p.role])],
      [started[0], started[1]],
      [
        'Mobile',
        '<span class="sel num">' +
          esc(p.phone) +
          '</span>' +
          copyBtn(p.phone, 'Mobile number'),
      ],
      [
        'Email',
        '<span class="sel">' +
          esc(p.email) +
          '</span>' +
          copyBtn(p.email, 'Email address'),
      ],
    ];
    if (p.status === 'leaving')
      facts.splice(4, 0, ['Last day', F.day(p.lastDay)]);
    return (
      '<nav class="crumbs" aria-label="Breadcrumb"><a href="' +
      MS.link('people') +
      '">People</a> / ' +
      esc(MS.name(p.id)) +
      '</nav>' +
      '<header class="pp-head" data-note="pp-head">' +
      ui.av(p.id, 'xl', { you: me }) +
      '<div style="min-width:0"><div class="pp-name"><h1>' +
      esc(MS.name(p.id)) +
      '</h1>' +
      (me ? ui.chip('You', 'you') : '') +
      (p.pronouns ? '<span class="faint">' + esc(p.pronouns) + '</span>' : '') +
      (p.status === 'onboarding'
        ? ui.chip('Starting ' + F.day(p.start), 'blue')
        : p.status === 'leaving'
          ? ui.chip('Leaving', '')
          : '') +
      '</div>' +
      '<div class="pp-title">' +
      sub +
      '</div></div>' +
      '<div class="pp-act"><button class="btn" type="button" data-act="person-menu" data-id="' +
      p.id +
      '" aria-haspopup="menu" data-note="pp-actions">Actions' +
      MS.icon('chev-down', 'sm') +
      '</button></div>' +
      '<dl class="pp-facts">' +
      facts
        .map(function (f) {
          return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>';
        })
        .join('') +
      '</dl>' +
      '</header>'
    );
  }
  function checklist(p, st) {
    var html = '';
    GROUPS.forEach(function (g) {
      var list = st.ob.tasks.filter(function (t) {
        return t.kind === g;
      });
      if (!list.length) return;
      html +=
        '<div class="task-grp">' + esc(g) + '</div><ul class="task-list">';
      list.forEach(function (t) {
        var link = '';
        if (t.link && t.kind === 'Read and sign')
          link =
            '<a class="small" href="' +
            MS.link('policies', 'receipts', t.link) +
            '">Receipt</a>';
        else if (t.link && t.kind === 'Watch')
          link =
            '<a class="small" href="' +
            MS.link('training', 'watch', t.link) +
            '">Video</a>';
        html +=
          '<li><span class="t-mark' +
          (t.done ? ' d' : gates(t) ? ' g' : '') +
          '" aria-hidden="true">' +
          (t.done ? MS.icon('check') : '') +
          '</span>' +
          '<span><span style="display:block' +
          (t.done ? ';color:var(--ink-2)' : '') +
          '">' +
          esc(t.title) +
          '<span class="sr">' +
          (t.done ? ', done' : ', not done') +
          '</span>' +
          (!t.done && gates(t)
            ? ' <span class="need">Needed to roster</span>'
            : '') +
          '</span>' +
          (t.note
            ? '<span class="small faint">' + esc(t.note) + '</span>'
            : '') +
          '</span>' +
          link +
          '</li>';
      });
      html += '</ul>';
    });
    return html;
  }
  function overview(ctx, p) {
    var main = '';
    var st = hrOn() ? obStats(p.id) : null;
    if (p.status === 'onboarding' && st) {
      main +=
        '<section class="section" data-note="pp-checklist"><div class="section-head"><h2>Onboarding checklist</h2><span class="sh-sub">' +
        st.done +
        ' of ' +
        st.total +
        ' done</span></div>' +
        readyLine(st) +
        '<div class="sheet pad" style="margin-top:6px">' +
        checklist(p, st) +
        '</div>' +
        (canWrite() && !st.ready
          ? '<div class="row"><button class="btn sm" type="button" data-act="ob-remind" data-id="' +
            p.id +
            '">Send a reminder</button><span class="small faint">' +
            (st.ob.remindedAt
              ? 'Reminded ' + F.stamp(st.ob.remindedAt)
              : 'By email and notification, listing what’s left') +
            '</span></div>'
          : '') +
        '</section>';
    } else if (p.status === 'onboarding') {
      main +=
        '<section class="section"><div class="section-head"><h2>Starting ' +
        F.day(p.start) +
        '</h2></div><p class="muted">Onboarding checklists are part of Pro, so ' +
        esc(p.first) +
        ' can be rostered from ' +
        F.day(p.start) +
        ' without one.</p></section>';
    }
    if (p.status === 'leaving' && D.offboarding[p.id] && hrOn()) {
      var off = offDone(D.offboarding[p.id]);
      main +=
        '<section class="section"><div class="section-head"><h2>Leaving</h2><span class="sh-sub">Last day ' +
        F.day(p.lastDay) +
        ', ' +
        inDays(p.lastDay) +
        '</span></div><p class="muted">' +
        esc(D.offboarding[p.id].reason) +
        '. ' +
        off.done +
        ' of ' +
        off.total +
        ' offboarding tasks done. <a href="' +
        MS.link('people', 'leaving') +
        '">Open the checklist</a></p></section>';
    }
    var next = Q.shiftsFor(p.id).filter(function (s) {
      return s.date + 'T' + s.end > NOW;
    });
    var anyDraft = next.some(function (s) {
      return s.state === 'draft';
    });
    main +=
      '<section class="section" data-note="pp-shifts"><div class="section-head"><h2>Next shifts</h2><span class="sh-sub">' +
      (anyDraft
        ? 'Dashed ones are on next week’s draft, not published yet'
        : next.length
          ? 'Published'
          : '') +
      '</span></div>' +
      (next.length
        ? '<div>' +
          next
            .slice(0, 7)
            .map(function (s) {
              return (
                '<div class="pp-shift"><span class="ps-day"><b>' +
                F.dnum(s.date) +
                '</b><span>' +
                F.dow(s.date) +
                '</span></span>' +
                ui.shift(s, {
                  tag: 'a',
                  href: MS.link('roster', s.week),
                  meta: esc(s.label) + (s.state === 'draft' ? ', draft' : ''),
                }) +
                '</div>'
              );
            })
            .join('') +
          '</div>'
        : '<p class="muted">' +
          (p.status === 'onboarding'
            ? 'Not on the roster yet. ' +
              (st
                ? esc(p.first) +
                  ' can be rostered once the checklist items marked “Needed to roster” are done.'
                : 'Add ' +
                  esc(p.first) +
                  ' to shifts from ' +
                  F.day(p.start) +
                  '.')
            : p.status === 'leaving'
              ? 'No shifts left before ' + her(p) + ' last day.'
              : 'Nothing on the roster yet.') +
          '</p>') +
      '</section>';
    var mine = D.issues.filter(function (i) {
      return i.person === p.id && i.open;
    });
    if (mine.length && hrOn()) {
      main +=
        '<section class="section"><div class="section-head"><h2>Needs a look</h2><a class="small" href="' +
        MS.link('people', 'issues') +
        '">All issues</a></div><ul class="list">' +
        mine
          .map(function (i) {
            var sev = SEV[i.severity];
            return (
              '<li><span class="sev ' +
              i.severity +
              '">' +
              MS.icon(sev.icon) +
              sev.label +
              '</span><span class="li-main"><span class="li-title" style="display:block">' +
              esc(i.title) +
              '</span><span class="li-sub">' +
              esc(i.source) +
              ', ' +
              F.day(i.date) +
              '</span></span></li>'
            );
          })
          .join('') +
        '</ul></section>';
    }

    /* hours against the limits */
    var R = D.rules;
    var wh = Q.hours(p.id, { week: 'this' });
    var nShifts = Q.shiftsFor(p.id, 'this').length;
    var ld = longestDay(p.id, 'this');
    var mh = Q.hours(p.id, { month: '2026-10' });
    var rest = shortestRest(p.id);
    var restBad = rest && rest.gap < R.minRest;
    if (!Q.shiftsFor(p.id).length) {
      var empty =
        '<div class="sheet pad stack" data-note="pp-hours"><h2 style="font-size:var(--t-md)">Hours and limits</h2><p class="muted">No shifts on the roster yet.</p><p class="small faint">From the first shift, ' +
        esc(p.first) +
        ' is checked against the same limits as everyone: ' +
        R.maxDay +
        ' hours a day, ' +
        R.maxMonth +
        ' a month and ' +
        R.minRest +
        ' hours rest between shifts.</p></div>';
      return (
        '<div class="cols side"><div class="stack xl" style="min-width:0">' +
        main +
        '</div><aside class="stack lg">' +
        empty +
        '</aside></div>'
      );
    }
    var side =
      '<div class="sheet pad" data-note="pp-hours"><h2 style="font-size:var(--t-md);margin-bottom:12px">Hours and limits</h2>' +
      '<div class="lim"><span class="small muted">This week</span><span class="l-big">' +
      F.h(wh) +
      '</span><span class="small faint">' +
      (nShifts
        ? plural(nShifts, 'shift') + ', 28 Sep to 4 Oct'
        : 'No shifts this week') +
      '</span></div>' +
      '<div class="lim' +
      (ld.h > R.maxDay ? ' bad' : '') +
      '"><span class="small muted">Longest day this week</span><span class="l-big">' +
      F.h(ld.h) +
      ' <span class="l-of">of ' +
      R.maxDay +
      '</span></span><span class="small faint">' +
      (ld.date ? F.day(ld.date) : 'No shifts') +
      '. Nobody works more than ' +
      R.maxDay +
      ' hours in a day.</span></div>' +
      '<div class="lim"><span class="small muted">October</span><span class="l-big">' +
      F.h(mh) +
      ' <span class="l-of">of ' +
      R.maxMonth +
      '</span></span>' +
      ui.meter(
        mh,
        R.maxMonth,
        'October: ' + F.h(mh) + ' of ' + R.maxMonth + ' hours',
      ) +
      '<span class="small faint">Includes next week’s draft. Turns amber near the limit.</span></div>' +
      '<div class="lim' +
      (restBad ? ' bad' : '') +
      '"><span class="small muted">Shortest break between shifts</span><span class="l-big">' +
      (rest ? F.h(rest.gap) : '–') +
      ' <span class="l-of">' +
      (rest ? 'at least ' + R.minRest : '') +
      '</span></span><span class="small ' +
      (restBad ? '' : 'faint') +
      '"' +
      (restBad ? ' style="color:var(--pen)"' : '') +
      '>' +
      (rest
        ? restBad
          ? 'Breaks the ' +
            R.minRest +
            '-hour rest rule: ' +
            F.day(rest.a.date) +
            ' to ' +
            F.day(rest.b.date) +
            (rest.b.state === 'draft' ? ', on next week’s draft.' : '.')
          : 'Between ' +
            F.day(rest.a.date) +
            ' and ' +
            F.day(rest.b.date) +
            '.' +
            (rest.dst && rest.gap < R.minRest + 3
              ? ' Clocks go forward at 2am that night, so it’s an hour shorter than the times suggest.'
              : '')
        : 'Fewer than two shifts on the roster.') +
      '</span></div>' +
      '</div>';
    return (
      '<div class="cols side"><div class="stack xl" style="min-width:0">' +
      main +
      '</div><aside class="stack lg">' +
      side +
      '</aside></div>'
    );
  }
  function documents(ctx, p) {
    var certs = p.certs || [];
    var ob = D.onboarding[p.id];
    var pendingRsa =
      ob &&
      ob.tasks.filter(function (t) {
        return t.id === 'rsa' && !t.done;
      })[0];
    var hasRsa = certs.some(function (c) {
      return c.kind === 'RSA';
    });
    var certRows = certs
      .map(function (c) {
        var n = F.daysFrom(c.expires);
        var chip =
          n < 0
            ? ui.chip('Expired', 'pen', 'alert')
            : n <= 30
              ? ui.chip('Expires in ' + plural(n, 'day'), 'wait', 'clock')
              : ui.chip('Current', 'go', 'check');
        return (
          '<li><span class="li-main"><span class="li-title" style="display:block">' +
          esc(
            c.kind === 'RSA' ? 'RSA competency card' : c.kind + ' certificate',
          ) +
          '</span><span class="li-sub">Expires ' +
          F.date(c.expires) +
          (n <= 30 && n >= 0 && p.status === 'leaving'
            ? '. ' +
              esc(p.first) +
              ' finishes on ' +
              F.day(p.lastDay) +
              ', so there’s nothing to do unless ' +
              esc(p.first) +
              ' comes back.'
            : '') +
          '</span></span>' +
          chip +
          '</li>'
        );
      })
      .join('');
    if (pendingRsa)
      certRows +=
        '<li><span class="li-main"><span class="li-title" style="display:block">RSA competency card</span><span class="li-sub">Waiting for ' +
        esc(p.first) +
        ' to upload it. ' +
        esc(pendingRsa.note || '') +
        '.</span></span>' +
        ui.chip('Not uploaded', 'line') +
        '</li>';
    var certEmpty =
      '<li><span class="li-main"><span class="li-title" style="display:block">No certificates on record</span><span class="li-sub">' +
      (p.position === 'Floor' && !hasRsa
        ? esc(p.first) + ' can’t be rostered on bar shifts without an RSA card.'
        : 'Nothing is required for ' +
          esc(p.position.toLowerCase()) +
          ' shifts.') +
      '</span></span></li>';
    var checks = D.screenings[p.id] || [];
    var checkRows = checks
      .map(function (c) {
        var chip =
          c.status === 'done'
            ? ui.chip('Done', 'go', 'check')
            : c.status === 'pending'
              ? ui.chip('In progress', 'blue', 'clock')
              : ui.chip('Not started', 'line');
        return (
          '<li><span class="li-main"><span class="li-title" style="display:block">' +
          esc(c.kind) +
          '</span><span class="li-sub">' +
          esc(c.note || 'Nothing recorded yet.') +
          '</span></span>' +
          chip +
          '</li>'
        );
      })
      .join('');
    return (
      '<div class="stack xl" style="max-width:820px">' +
      '<section class="section" data-note="pp-certs"><div class="section-head"><h2>Certificates</h2>' +
      (canWrite()
        ? '<button class="btn sm" type="button" data-act="toast" data-msg="Opens a form to upload a photo of the card and its expiry date">Add a certificate</button>'
        : '') +
      '</div>' +
      '<ul class="list sheet in-sheet">' +
      (certRows || certEmpty) +
      '</ul>' +
      '<p class="small faint">Reminders go to ' +
      esc(p.first) +
      ' and to managers 30 days before a certificate expires. An expired RSA card takes them off bar shifts until it’s renewed.</p></section>' +
      '<section class="section" data-note="pp-checks"><div class="section-head"><h2>Right to work and checks</h2>' +
      (canWrite()
        ? '<button class="btn sm" type="button" data-act="toast" data-msg="Opens a form: what you checked, when, and a note. No copies of passports are stored">Record a check</button>'
        : '') +
      '</div>' +
      (checkRows
        ? '<ul class="list sheet in-sheet">' + checkRows + '</ul>'
        : '<div class="sheet pad"><p class="strong">Nothing recorded in Minishift</p><p class="small muted">' +
          esc(p.first) +
          ' started before checks were kept here. Recording that you sighted their right to work keeps the evidence in one place.</p></div>') +
      '</section>' +
      '<p class="small faint">Only managers and the owner can see this tab. ' +
      esc(p.first) +
      ' sees ' +
      her(p) +
      ' own documents in My profile.</p>' +
      '</div>'
    );
  }
  function policiesTab(ctx, p) {
    var mine = D.policies.filter(function (pol) {
      return pol.status === 'live' && pol.receipts && pol.receipts[p.id];
    });
    var notFor = D.policies.filter(function (pol) {
      return pol.status === 'live' && (!pol.receipts || !pol.receipts[p.id]);
    });
    var rows = mine
      .map(function (pol) {
        var r = pol.receipts[p.id];
        var when =
          r.s === 's'
            ? 'Signed ' + F.date(signedOn(r, p))
            : r.s === 'old'
              ? 'Signed v' + r.v + ' on ' + F.date(signedOn(r, p))
              : r.s === 'o'
                ? 'Opened ' + F.stamp(r.at) + ', read ' + (r.readPct || 0) + '%'
                : 'Sent ' + F.stamp(r.sent || pol.published + 'T09:00');
        return (
          '<tr><td><a href="' +
          MS.link('policies', 'receipts', pol.id) +
          '" class="strong">' +
          esc(pol.title) +
          '</a><div class="small faint">Version ' +
          pol.version +
          ', ' +
          (pol.require === 'sign' ? 'read and sign' : 'read only') +
          (pol.due ? ' by ' + F.day(pol.due) : '') +
          '</div></td>' +
          '<td>' +
          ui.statusChip(r) +
          '</td><td class="small hide-phone">' +
          when +
          '</td>' +
          '<td class="r">' +
          (r.s !== 's' && canWrite()
            ? '<button class="btn sm" type="button" data-act="remind-pol" data-id="' +
              pol.id +
              '" data-person="' +
              p.id +
              '">' +
              (r.remindedNow ? 'Reminded' : 'Remind') +
              '</button>'
            : '') +
          '</td></tr>'
        );
      })
      .join('');
    return (
      '<div style="max-width:880px">' +
      (mine.length
        ? '<div class="sheet table-wrap" data-note="pp-pol"><table class="table"><thead><tr><th>Policy</th><th>Status</th><th class="hide-phone">When</th><th class="r"><span class="sr">Actions</span></th></tr></thead><tbody>' +
          rows +
          '</tbody></table></div>'
        : '<div data-note="pp-pol">' +
          ui.empty(
            'No policies sent yet',
            esc(p.first) +
              ' gets every policy for ' +
              her(p) +
              ' position when ' +
              (p.status === 'onboarding' ? 'they start.' : 'one is published.'),
          ) +
          '</div>') +
      (notFor.length
        ? '<p class="small faint" style="margin-top:10px">Not sent to ' +
          esc(p.first) +
          ': ' +
          notFor
            .map(function (pol) {
              return (
                esc(pol.title) +
                ', which is for ' +
                esc(
                  pol.audience.charAt(0).toLowerCase() + pol.audience.slice(1),
                )
              );
            })
            .join('; ') +
          '.</p>'
        : '') +
      '<p class="small faint" style="margin-top:6px">Select a policy to see every step for everyone: sent, opened, read to the end and signed.</p></div>'
    );
  }
  function withinText(w) {
    if (/^By /.test(w)) return 'by ' + w.slice(3);
    if (w === 'First week') return 'in their first week';
    return 'within ' + w.toLowerCase();
  }
  function trainingTab(ctx, p) {
    var req = Q.requiredVideos(p.id);
    var extra = D.training.filter(function (v) {
      return (
        v.status === 'live' &&
        req.indexOf(v) === -1 &&
        Q.watched(p.id, v.id) > 0
      );
    });
    function row(v, required) {
      var w = Q.watched(p.id, v.id);
      var chip =
        w >= 100
          ? ui.chip('Watched', 'go', 'check')
          : w > 0
            ? ui.chip(w + '% watched', 'wait', 'eye')
            : ui.chip('Not started', '', 'clock');
      return (
        '<li><span class="li-main"><a class="li-title" style="display:block" href="' +
        MS.link('training', 'watch', v.id) +
        '">' +
        esc(v.title) +
        '</a><span class="li-sub">' +
        esc(v.mins) +
        ' min' +
        (required
          ? '. Required for ' +
            esc(v.required.who.toLowerCase()) +
            ' ' +
            esc(withinText(v.required.within))
          : '') +
        '</span></span>' +
        chip +
        '</li>'
      );
    }
    var done = req.filter(function (v) {
      return Q.watched(p.id, v.id) >= 100;
    }).length;
    return (
      '<div class="stack xl" style="max-width:820px">' +
      '<section class="section" data-note="pp-train"><div class="section-head"><h2>Required</h2><span class="sh-sub">' +
      done +
      ' of ' +
      req.length +
      ' watched</span></div>' +
      (req.length
        ? '<ul class="list sheet in-sheet">' +
          req
            .map(function (v) {
              return row(v, true);
            })
            .join('') +
          '</ul>'
        : '<p class="muted">Nothing is required for ' +
          esc(p.position.toLowerCase()) +
          ' right now.</p>') +
      '</section>' +
      (extra.length
        ? '<section class="section"><div class="section-head"><h2>Also watched</h2></div><ul class="list sheet in-sheet">' +
          extra
            .map(function (v) {
              return row(v, false);
            })
            .join('') +
          '</ul></section>'
        : '') +
      '<p class="small faint">A video counts as watched once ' +
      esc(p.first) +
      ' reaches the end. Skipping ahead doesn’t count.</p>' +
      '</div>'
    );
  }
  function slotRuns(day) {
    var runs = [];
    var cur = null;
    day.forEach(function (v, i) {
      if (cur && cur.v === v) cur.to = i + 1;
      else {
        cur = { v: v, from: i, to: i + 1 };
        runs.push(cur);
      }
    });
    return runs;
  }
  function hh(i) {
    return F.time(String(6 + i).padStart(2, '0') + ':00');
  }
  function availabilityTab(ctx, p) {
    var a = D.availability[p.id];
    var days = [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ];
    var away = Object.keys(D.availability.unavailableOn)
      .filter(function (d) {
        return D.availability.unavailableOn[d].indexOf(p.id) !== -1;
      })
      .sort();
    var body;
    if (a && a.pattern) {
      var grid =
        '<div class="av-grid" aria-hidden="true"><span></span>' +
        [0, 3, 6, 9, 12, 15]
          .map(function (i) {
            return (
              '<span class="h"' +
              (i === 15 ? ' style="grid-column:span 2"' : '') +
              '>' +
              hh(i) +
              '</span>'
            );
          })
          .join('') +
        a.pattern
          .map(function (day, di) {
            return (
              '<span>' +
              days[di].slice(0, 3) +
              '</span>' +
              day
                .map(function (v) {
                  return '<i class="a' + v + '"></i>';
                })
                .join('')
            );
          })
          .join('') +
        '</div>';
      var words = a.pattern
        .map(function (day, di) {
          var runs = slotRuns(day);
          var yes = runs.filter(function (r) {
            return r.v === 2;
          });
          var maybe = runs.filter(function (r) {
            return r.v === 1;
          });
          var txt = yes.length
            ? yes
                .map(function (r) {
                  return hh(r.from) + ' to ' + hh(r.to);
                })
                .join(' and ')
            : 'Not available';
          if (maybe.length)
            txt +=
              '. Rather not ' +
              maybe
                .map(function (r) {
                  return hh(r.from) + ' to ' + hh(r.to);
                })
                .join(' or ');
          return (
            '<li><span class="strong">' +
            days[di] +
            '</span><span class="muted">' +
            txt +
            '</span></li>'
          );
        })
        .join('');
      body =
        '<section class="section"><div class="section-head"><h2>Every week</h2><span class="sh-sub">Repeats ' +
        esc(a.repeat) +
        '</span></div>' +
        '<div class="sheet pad stack lg">' +
        grid +
        '<div class="av-key"><span><i class="a2"></i>Available</span><span><i class="a1"></i>Rather not</span><span><i></i>Can’t work</span></div></div>' +
        '<ul class="av-days">' +
        words +
        '</ul></section>' +
        '<section class="section"><div class="section-head"><h2>Exceptions</h2></div><ul class="list sheet in-sheet">' +
        a.exceptions
          .map(function (x) {
            return (
              '<li><span class="li-main"><span class="li-title" style="display:block">' +
              (x.from === x.to
                ? F.day(x.from)
                : F.day(x.from) + ' to ' + F.day(x.to)) +
              '</span><span class="li-sub">' +
              esc(x.text) +
              '</span></span></li>'
            );
          })
          .join('') +
        '</ul></section>';
    } else {
      body =
        '<section class="section"><div class="section-head"><h2>Every week</h2></div><div class="sheet pad"><p class="strong">No regular pattern set</p><p class="small muted">' +
        esc(p.first) +
        ' hasn’t marked any hours as unavailable, so ' +
        (p.pronouns === 'she/her' ? 'she' : 'they') +
        ' can be suggested for any shift while the café is open.</p></div></section>' +
        '<section class="section"><div class="section-head"><h2>Days off</h2></div>' +
        (away.length
          ? '<ul class="list sheet in-sheet">' +
            away
              .map(function (d) {
                return (
                  '<li><span class="li-main"><span class="li-title" style="display:block">' +
                  F.day(d) +
                  '</span><span class="li-sub">Unavailable all day' +
                  (d === '2026-10-05' ? ' (Labour Day)' : '') +
                  '</span></span></li>'
                );
              })
              .join('') +
            '</ul>'
          : '<p class="muted">None coming up.</p>') +
        '</section>';
    }
    return (
      '<div class="stack xl" style="max-width:760px">' +
      '<div data-note="pp-avail">' +
      ui.callout(
        '',
        'info',
        'Only ' + esc(p.first) + ' can change this',
        esc(p.first) +
          ' sets it from ' +
          her(p) +
          ' phone. If it looks wrong, ask ' +
          (p.pronouns === 'she/her' ? 'her' : 'them') +
          ' to update it before you build the roster.',
      ) +
      '</div>' +
      body +
      '</div>'
    );
  }
  var KIND_LABEL = {
    start: 'Started',
    access: 'Access',
    swap: 'Swap',
    note: 'Note',
    policy: 'Policy',
    doc: 'Document',
    leave: 'Leaving',
    invite: 'Invited',
  };
  function historyFor(p) {
    var out = (D.personHistory[p.id] || []).slice();
    if (p.status !== 'onboarding')
      out.push({
        date: p.start,
        kind: 'start',
        text:
          'Started as ' +
          p.title.toLowerCase() +
          ', ' +
          p.type.toLowerCase() +
          '.',
      });
    D.policies.forEach(function (pol) {
      var r = pol.receipts && pol.receipts[p.id];
      if (r && (r.s === 's' || r.s === 'old') && r.at)
        out.push({
          date: signedOn(r, p),
          kind: 'policy',
          text:
            (pol.require === 'sign' ? 'Signed ' : 'Read ') +
            pol.title +
            ', version ' +
            r.v +
            '.',
        });
    });
    return out.sort(function (a, b) {
      return b.date.localeCompare(a.date);
    });
  }
  function historyTab(ctx, p) {
    var list = historyFor(p);
    return (
      '<div style="max-width:860px"><div class="row between" style="margin-bottom:8px"><span class="small muted">' +
      plural(list.length, 'entry', 'entries') +
      ', newest first. Kept after ' +
      esc(p.first) +
      ' leaves.</span>' +
      (canWrite()
        ? '<button class="btn sm" type="button" data-act="note-add" data-id="' +
          p.id +
          '">' +
          MS.icon('plus', 'sm') +
          'Add a note</button>'
        : '') +
      '</div>' +
      '<ol class="hist sheet" style="padding:0 18px" data-note="pp-hist">' +
      list
        .map(function (h) {
          return (
            '<li><span class="h-date">' +
            F.date(h.date) +
            '</span><span class="h-kind">' +
            (KIND_LABEL[h.kind] || 'Note') +
            '</span><span class="h-text">' +
            esc(h.text) +
            (h.by
              ? ' <span class="h-by">' + esc(MS.name(h.by)) + '</span>'
              : '') +
            '</span></li>'
          );
        })
        .join('') +
      '</ol></div>'
    );
  }
  function personPage(ctx) {
    var p = MS.person(ctx.p2);
    if (!p)
      return (
        '<div class="page">' +
        ui.empty(
          'Person not found',
          'They may have been removed, or the link is from an older version of the prototype.',
          '<a class="btn" href="' + MS.link('people') + '">Back to People</a>',
        ) +
        '</div>'
      );
    var tab = TABS.indexOf(ctx.params[2]) !== -1 ? ctx.params[2] : 'overview';
    var body;
    if (HR_TABS.indexOf(tab) !== -1 && !hrOn()) {
      body =
        '<div data-note="locked">' +
        ui.locked(
          {
            documents: 'Document tracking',
            policies: 'Policy tracking',
            training: 'Training',
          }[tab],
        ) +
        '</div>';
    } else if (tab === 'documents') body = documents(ctx, p);
    else if (tab === 'policies') body = policiesTab(ctx, p);
    else if (tab === 'training') body = trainingTab(ctx, p);
    else if (tab === 'availability') body = availabilityTab(ctx, p);
    else if (tab === 'history') body = historyTab(ctx, p);
    else body = overview(ctx, p);
    return (
      '<div class="page">' +
      personHead(ctx, p) +
      personTabs(p, tab) +
      body +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ access level */
  function accessModal(ctx, p) {
    var me = ctx.me.id === p.id;
    var owner = p.role === 'admin';
    var blocked = me
      ? 'You can’t change your own access level.' +
        (ctx.role === 'admin'
          ? ' There has to be at least one owner.'
          : ' Ask ' + esc(MS.name('tess')) + '.')
      : owner && ctx.role !== 'admin'
        ? 'Only an owner can change another owner’s access.'
        : '';
    MS.modal({
      title: 'Change access level',
      sub:
        esc(MS.name(p.id)) +
        ' has ' +
        esc(MS.ROLE_LABEL[p.role].toLowerCase()) +
        ' access now.',
      body: blocked
        ? ui.callout('', 'lock', blocked, '')
        : '<fieldset style="border:0;padding:0;margin:0"><legend class="sr">Access level</legend><div class="stack">' +
          levelOptions('acc-level', p.role, ctx) +
          '</div></fieldset><p class="small muted">What each level can do is fixed. See the full list in <a href="' +
          MS.link('settings', 'permissions') +
          '">Settings, Permissions</a>.</p>',
      foot: blocked
        ? '<button class="btn" type="button" data-act="close">Close</button>'
        : '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="access-go" data-id="' +
          p.id +
          '">Change access</button>',
    });
  }

  /* ------------------------------------------------------------ page */
  var inviteShown = false;
  window.addEventListener('hashchange', function () {
    inviteShown = false;
  });

  MS.page('people', {
    roles: ['admin', 'manager'],
    whyHidden:
      'Staff see who they’re working with on the roster, and their own details in My profile.',
    title: function (ctx) {
      if (ctx.p1 === 'person' && MS.person(ctx.p2)) return MS.name(ctx.p2);
      return 'People';
    },
    render: function (ctx) {
      if (ctx.p1 === 'person') return personPage(ctx);
      var tab =
        ['starting', 'leaving', 'issues'].indexOf(ctx.p1) !== -1
          ? ctx.p1
          : 'everyone';
      var body;
      if (tab !== 'everyone' && !hrOn()) {
        body =
          '<div data-note="locked">' +
          ui.locked(
            {
              starting: 'Onboarding',
              leaving: 'Offboarding',
              issues: 'The issues feed',
            }[tab],
          ) +
          '</div>';
      } else if (tab === 'starting') body = starting(ctx);
      else if (tab === 'leaving') body = leaving(ctx);
      else if (tab === 'issues') body = issues(ctx);
      else body = directory(ctx);
      return (
        '<div class="page">' +
        header(ctx, tab) +
        peopleTabs(tab) +
        body +
        '</div>'
      );
    },
    mount: function (ctx, view) {
      if (ctx.p1 === 'invite' && !inviteShown && canWrite()) {
        inviteShown = true;
        setTimeout(function () {
          if (MS.ctx.page === 'people' && MS.ctx.p1 === 'invite' && !modalEl())
            openInvite(MS.ctx);
        }, 0);
      }
      if (ctx.local.resolving) {
        var ta = view.querySelector('#res-note');
        if (ta) ta.focus();
      }
    },
    actions: {
      search: function (ctx, el) {
        ctx.local.q = el.value;
        filterRows(
          MS.el.app,
          el.value.trim().toLowerCase(),
          ctx.local.pos || 'all',
        );
      },
      'clear-search': function (ctx) {
        ctx.local.q = '';
        ctx.local.pos = 'all';
        MS.render();
        var q = document.getElementById('pe-q');
        if (q) q.focus();
      },
      pos: function (ctx, el) {
        ctx.local.pos = el.value;
        MS.render();
        var sel = document.getElementById('pe-pos');
        if (sel) sel.focus();
      },
      copy: function (ctx, el) {
        copyText(
          el.getAttribute('data-text'),
          el.getAttribute('data-what') || 'Text',
        );
      },
      toast: function (ctx, el) {
        MS.toast(el.getAttribute('data-msg'));
      },

      /* invite */
      invite: function (ctx) {
        openInvite(ctx);
      },
      'inv-mode': function (ctx, el) {
        var m = modalEl();
        if (!m) return;
        var v = el.getAttribute('data-v');
        m.setAttribute('data-mode', v);
        Array.prototype.forEach.call(
          m.querySelectorAll('[data-act="inv-mode"]'),
          function (b) {
            b.setAttribute('aria-pressed', String(b === el));
          },
        );
        var one = document.getElementById('inv-one');
        var list = document.getElementById('inv-list');
        var full = roomLeft() <= 0;
        if (one) one.hidden = v !== 'one' || full;
        if (list) list.hidden = v !== 'list' || full;
        var h = m.querySelector('#modal-title');
        if (h)
          h.textContent =
            v === 'list' ? 'Invite several people' : 'Invite someone';
        if (v === 'list') drawPreview(ctx);
        else sendLabel();
        var first = document.getElementById(
          v === 'list' ? 'inv-paste' : 'inv-first',
        );
        if (first && !full) first.focus();
      },
      'inv-how': function () {
        sendLabel();
      },
      'inv-parse': function (ctx) {
        drawPreview(ctx);
      },
      'inv-send': function (ctx) {
        var m = modalEl();
        if (!m || !canWrite()) return;
        if (m.getAttribute('data-mode') === 'list') {
          var st = listState();
          if (!st.ok.length || st.bad.length || st.ok.length > roomLeft()) {
            drawPreview(ctx);
            return;
          }
          var pos = fieldVal('inv-lpos');
          var type = fieldVal('inv-ltype');
          var start = fieldVal('inv-lstart') || '2026-10-12';
          st.ok.forEach(function (r, i) {
            D.invites.push({
              id: 'inv' + Date.now() + i,
              first: r.name.split(' ')[0],
              contact: r.contact,
              position: pos,
              type: type,
              role: 'employee',
              start: start,
              sent: NOW,
              method: 'link',
              by: ctx.me.id,
            });
          });
          leaveInviteRoute(ctx);
          MS.closeLayer();
          MS.render();
          MS.toast(
            plural(st.ok.length, 'invite') +
              ' sent. Each person gets their own link.',
          );
          if (MS.tour) MS.tour.mark('invite-sent');
          return;
        }
        var first = fieldVal('inv-first').trim();
        var contact = fieldVal('inv-contact').trim();
        var startDate = fieldVal('inv-start');
        var ok = true;
        setErr('inv-first', '');
        setErr('inv-contact', '');
        setErr('inv-start', '');
        if (!first) {
          setErr(
            'inv-first',
            'Add their first name. It’s how the text greets them.',
          );
          ok = false;
        }
        if (!contact) {
          setErr(
            'inv-contact',
            'Add a mobile number or email so the invite reaches them.',
          );
          ok = false;
        } else if (!isMobile(contact) && !isEmail(contact)) {
          setErr(
            'inv-contact',
            'That isn’t a mobile number or an email. Mobiles start with 04, like 0412 345 678.',
          );
          ok = false;
        }
        if (!startDate || startDate < D.now.date) {
          setErr('inv-start', 'Pick a start date from today on.');
          ok = false;
        }
        if (!ok) {
          var bad = m.querySelector('[aria-invalid="true"]');
          if (bad) bad.focus();
          return;
        }
        if (roomLeft() <= 0) return;
        var how =
          (document.querySelector('input[name="inv-how"]:checked') || {})
            .value || 'link';
        var level =
          (document.querySelector('input[name="inv-level"]:checked') || {})
            .value || 'employee';
        var inv = {
          id: 'inv' + Date.now(),
          first: first,
          contact: contact,
          position: fieldVal('inv-pos'),
          type: fieldVal('inv-type'),
          role: level,
          start: startDate,
          sent: NOW,
          method: how,
          by: ctx.me.id,
        };
        if (how === 'code') {
          inv.code = nextCode();
          inv.expires = F.addDays(D.now.date, 1) + 'T' + D.now.time;
        }
        D.invites.push(inv);
        leaveInviteRoute(ctx);
        MS.closeLayer();
        MS.render();
        if (how === 'code') showCode(inv);
        else
          MS.toast(
            'Invite sent. ' +
              first +
              ' gets ' +
              (isEmail(contact)
                ? 'an email with a link.'
                : 'a link once you send it. It’s copied, ready to paste into a message.'),
          );
        if (MS.tour) MS.tour.mark('invite-sent');
      },
      'inv-resend': function (ctx, el) {
        var id = el.getAttribute('data-id');
        D.invites.forEach(function (i) {
          if (i.id === id) {
            i.sent = NOW;
            i.resent = true;
            MS.toast(
              'Sent again. ' +
                i.first +
                ' gets a new link; the old one stops working.',
            );
          }
        });
        MS.render();
      },
      'inv-cancel': function (ctx, el) {
        var id = el.getAttribute('data-id');
        var inv = null;
        D.invites.forEach(function (i) {
          if (i.id === id) inv = i;
        });
        if (!inv) return;
        inv.cancelled = true;
        MS.render();
        MS.toast(
          'Invite cancelled. The ' +
            (inv.method === 'code' ? 'code' : 'link') +
            ' no longer works.',
          function () {
            inv.cancelled = false;
            MS.render();
          },
        );
      },

      /* starting */
      'ob-remind': function (ctx, el) {
        var id = el.getAttribute('data-id');
        var st = obStats(id);
        if (!st) return;
        st.ob.remindedAt = NOW;
        MS.render();
        MS.toast(
          'Reminder sent to ' +
            MS.first(id) +
            ' by email and notification. It lists the ' +
            plural(st.missing.length, 'thing') +
            ' needed before ' +
            (MS.person(id).pronouns === 'she/her' ? 'she' : 'they') +
            ' can be rostered.',
        );
      },

      /* leaving */
      'off-task': function (ctx, el) {
        var ob = D.offboarding[el.getAttribute('data-id')];
        var t = ob && ob.tasks[+el.getAttribute('data-i')];
        if (!t) return;
        t.done = el.checked;
        t.doneBy = el.checked ? ctx.me.id : null;
        MS.render();
        MS.toast(
          el.checked ? 'Ticked off: ' + t.title : 'Unticked: ' + t.title,
        );
      },
      offboard: function (ctx, el) {
        offboardModal(ctx, el.getAttribute('data-id'));
      },
      'offboard-go': function (ctx) {
        var pid = fieldVal('off-person');
        var day = fieldVal('off-day');
        var reason = fieldVal('off-reason');
        var p = MS.person(pid);
        if (!p) return;
        if (!day || day < D.now.date) {
          setErr('off-day', 'Pick a last day from today on.');
          var d = document.getElementById('off-day');
          if (d) d.focus();
          return;
        }
        var after = Q.shiftsFor(pid).filter(function (s) {
          return s.date > day;
        }).length;
        D.offboarding[pid] = {
          lastDay: day,
          reason: reason,
          tasks: [
            { title: 'Exit chat with ' + MS.first(ctx.me.id), done: false },
            {
              title: 'Last shift on the roster',
              done: false,
              note: F.day(day),
            },
            { title: 'Return keys, uniform and apron', done: false },
            {
              title: 'Final pay sent to payroll',
              done: false,
              note: 'Minishift doesn’t run pay. Tick this once your payroll has it.',
            },
            { title: 'Remove till login and staff group chat', done: false },
            {
              title: 'Remove from Minishift after last shift',
              done: false,
              note:
                'Happens on ' +
                F.day(F.addDays(day, 1)) +
                '. Their history stays on record.',
            },
          ],
        };
        p.status = 'leaving';
        p.lastDay = day;
        D.personHistory[pid] = D.personHistory[pid] || [];
        var entry = {
          date: D.now.date,
          kind: 'leave',
          by: ctx.me.id,
          text:
            'Offboarding started. ' + reason + ', last day ' + F.day(day) + '.',
        };
        D.personHistory[pid].push(entry);
        MS.closeLayer();
        MS.render();
        MS.toast(
          'Offboarding started for ' +
            p.first +
            '.' +
            (after
              ? ' ' +
                plural(after, 'shift') +
                ' after ' +
                F.short(day) +
                ' will be opened up.'
              : ''),
          function () {
            delete D.offboarding[pid];
            p.status = 'active';
            delete p.lastDay;
            D.personHistory[pid] = D.personHistory[pid].filter(function (h) {
              return h !== entry;
            });
            MS.render();
          },
        );
      },

      /* issues */
      ifilter: function (ctx, el) {
        ctx.local.ifilter = el.getAttribute('data-v');
        ctx.local.resolving = null;
        MS.render();
      },
      'resolve-open': function (ctx, el) {
        ctx.local.resolving = el.getAttribute('data-id');
        MS.render();
      },
      'resolve-cancel': function (ctx) {
        ctx.local.resolving = null;
        MS.render();
      },
      resolve: function (ctx, el) {
        var id = el.getAttribute('data-id');
        var note = (document.getElementById('res-note') || {}).value || '';
        D.issues.forEach(function (i) {
          if (i.id !== id) return;
          i.open = false;
          i.resolvedBy = ctx.me.id;
          i.resolvedAt = NOW;
          i.resolvedNote = note.trim();
          ctx.local.resolving = null;
          MS.render();
          MS.toast(
            'Marked resolved. It’s under Resolved if you need it again.',
            function () {
              i.open = true;
              i.resolvedBy = null;
              i.resolvedNote = '';
              MS.render();
            },
          );
        });
      },
      reopen: function (ctx, el) {
        var id = el.getAttribute('data-id');
        D.issues.forEach(function (i) {
          if (i.id === id) {
            i.open = true;
            i.resolvedBy = null;
            i.resolvedNote = '';
          }
        });
        MS.render();
        MS.toast('Reopened. It’s back under Open.');
      },

      /* person */
      'person-menu': function (ctx, el) {
        var p = MS.person(el.getAttribute('data-id'));
        if (!p) return;
        var ro = !canWrite();
        var items = '';
        items +=
          '<button type="button" role="menuitem" data-act="access" data-id="' +
          p.id +
          '"' +
          (ro ? ' disabled' : '') +
          '>' +
          MS.icon('shield') +
          'Change access level</button>';
        if (p.status === 'onboarding') {
          items +=
            '<button type="button" role="menuitem" data-act="resend-start" data-id="' +
            p.id +
            '"' +
            (ro ? ' disabled' : '') +
            '>' +
            MS.icon('send') +
            'Resend invite</button>';
        }
        if (p.status === 'leaving')
          items +=
            '<a role="menuitem" href="' +
            MS.link('people', 'leaving') +
            '">' +
            MS.icon('logout') +
            'Offboarding checklist</a>';
        else if (
          p.status === 'active' &&
          p.role !== 'admin' &&
          p.id !== ctx.me.id &&
          hrOn()
        )
          items +=
            '<button type="button" role="menuitem" data-act="offboard" data-id="' +
            p.id +
            '"' +
            (ro ? ' disabled' : '') +
            '>' +
            MS.icon('logout') +
            'Start offboarding</button>';
        items +=
          '<hr><button type="button" role="menuitem" data-act="note-add" data-id="' +
          p.id +
          '"' +
          (ro ? ' disabled' : '') +
          '>' +
          MS.icon('edit') +
          'Add a note to their history</button>';
        MS.menu(el, items);
      },
      access: function (ctx, el) {
        var p = MS.person(el.getAttribute('data-id'));
        if (p) accessModal(ctx, p);
      },
      'access-go': function (ctx, el) {
        var p = MS.person(el.getAttribute('data-id'));
        var v = (
          document.querySelector('input[name="acc-level"]:checked') || {}
        ).value;
        if (!p || !v) return;
        MS.closeLayer();
        if (v === p.role) {
          MS.toast(
            'No change. ' +
              p.first +
              ' keeps ' +
              MS.ROLE_LABEL[v].toLowerCase() +
              ' access.',
          );
          return;
        }
        var was = p.role;
        p.role = v;
        D.personHistory[p.id] = D.personHistory[p.id] || [];
        var entry = {
          date: D.now.date,
          kind: 'access',
          by: ctx.me.id,
          text:
            'Access changed from ' +
            MS.ROLE_LABEL[was] +
            ' to ' +
            MS.ROLE_LABEL[v] +
            '.',
        };
        D.personHistory[p.id].push(entry);
        MS.render();
        MS.toast(
          'Changed. ' +
            p.first +
            ' now has ' +
            MS.ROLE_LABEL[v].toLowerCase() +
            ' access and gets a notification saying so.',
          function () {
            p.role = was;
            D.personHistory[p.id] = D.personHistory[p.id].filter(function (h) {
              return h !== entry;
            });
            MS.render();
          },
        );
      },
      'resend-start': function (ctx, el) {
        var id = el.getAttribute('data-id');
        MS.closeLayer();
        MS.toast(
          'Invite sent again to ' +
            MS.first(id) +
            ' at ' +
            MS.person(id).phone +
            '. The old link stops working.',
        );
      },
      'note-add': function (ctx, el) {
        var id = el.getAttribute('data-id');
        MS.modal({
          title: 'Add a note',
          sub:
            'Goes on ' +
            esc(MS.name(id)) +
            '’s history, with your name and today’s date. ' +
            esc(MS.first(id)) +
            ' can’t see notes.',
          body: '<div class="field"><label for="note-text">Note</label><textarea class="textarea" id="note-text" placeholder="e.g. Asked for fewer Sunday shifts until December." aria-describedby="note-text-err"></textarea><span class="f-error" id="note-text-err" role="alert"></span></div>',
          foot:
            '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="note-go" data-id="' +
            id +
            '">Add note</button>',
        });
      },
      'note-go': function (ctx, el) {
        var id = el.getAttribute('data-id');
        var text = fieldVal('note-text').trim();
        if (!text) {
          setErr('note-text', 'Write something first, or cancel.');
          return;
        }
        D.personHistory[id] = D.personHistory[id] || [];
        D.personHistory[id].push({
          date: D.now.date,
          kind: 'note',
          by: ctx.me.id,
          text: text,
        });
        MS.closeLayer();
        if (ctx.p1 === 'person' && ctx.params[2] !== 'history')
          location.hash = MS.link('people', 'person', id, 'history').slice(1);
        else MS.render();
        MS.toast('Note added to ' + MS.first(id) + '’s history');
      },
      'remind-pol': function (ctx, el) {
        var pol = Q.policy(el.getAttribute('data-id'));
        var pid = el.getAttribute('data-person');
        if (!pol || !pol.receipts[pid]) return;
        pol.receipts[pid].reminded = NOW;
        pol.receipts[pid].remindedNow = true;
        MS.render();
        MS.toast('Reminder sent to ' + MS.first(pid) + ' about ' + pol.title);
      },
    },
    notes: function (ctx) {
      if (ctx.p1 === 'person') {
        var p = MS.person(ctx.p2);
        if (!p) return [];
        var tab =
          TABS.indexOf(ctx.params[2]) !== -1 ? ctx.params[2] : 'overview';
        var head = {
          at: '[data-note="pp-head"]',
          title: 'Contact details you can copy',
          body: 'Managers ring staff about shifts all the time. The mobile and email are plain selectable text with a copy button, not hidden behind an Edit form or a click-to-reveal.',
        };
        var tabs = {
          at: '[data-note="pp-tabs"]',
          title: 'HR records live on the person',
          body: 'Documents, policies and training used to be separate HR Center screens you searched within. Here they are tabs on the person, because the question is always about someone: has Ben’s RSA expired, has Josh signed.',
        };
        var actions = {
          at: '[data-note="pp-actions"]',
          title: 'Rare, weighty actions go in a menu',
          body: 'Changing someone’s access or starting their offboarding happens a few times a year. They sit in Actions rather than as buttons beside the name, so they’re findable but never one stray tap away.',
        };
        if (HR_TABS.indexOf(tab) !== -1 && !hrOn())
          return [
            tabs,
            {
              at: '[data-note="locked"]',
              title: 'Locked tabs stay visible',
              body: 'On Small the record tabs show a lock instead of disappearing, so owners can see what Pro adds in the place they would use it.',
            },
            head,
          ];
        if (tab === 'documents') {
          return [
            {
              at: '[data-note="pp-certs"]',
              title: 'Expiry as a date and a state',
              body: 'Each certificate shows its expiry date and a chip: current, expiring within 30 days, or expired. Amber is “sort this out soon”; red is kept for an expired card, because that stops someone working the bar.',
            },
            {
              at: '[data-note="pp-checks"]',
              title: 'Record what you checked, not a copy',
              body: 'Right to work and reference checks are recorded as what was sighted, by whom and when. Storing passport scans is a risk most cafés don’t need.',
            },
            tabs,
          ];
        }
        if (tab === 'policies') {
          return [
            {
              at: '[data-note="pp-pol"]',
              title: 'The same chips as the receipts page',
              body: 'Signed, opened, not opened and signed an older version look identical here and on the policy’s receipts, so a manager learns them once. Each policy links back to its full receipts.',
            },
            tabs,
            head,
          ];
        }
        if (tab === 'training')
          return [
            {
              at: '[data-note="pp-train"]',
              title: 'Required first, the rest after',
              body: 'Videos required for this person’s position come first with their watched state. Optional videos they chose to watch sit underneath, because they show initiative but don’t gate anything.',
            },
            tabs,
            head,
          ];
        if (tab === 'availability')
          return [
            {
              at: '[data-note="pp-avail"]',
              title: 'Read-only for managers',
              body: 'Staff own their availability. Managers can see it but not change it, so nobody finds their availability quietly edited to fit a roster. The pattern is shown as a grid and in words, because the words are what you check against a shift.',
            },
            tabs,
            head,
          ];
        if (tab === 'history')
          return [
            {
              at: '[data-note="pp-hist"]',
              title: 'One timeline per person',
              body: 'Starting, access changes, swaps, signatures and managers’ notes in one dated list. When there’s a dispute, this is the page you open, and it stays after the person leaves.',
            },
            actions,
            tabs,
          ];
        var list = [head, tabs];
        if (p.status === 'onboarding' && hrOn())
          list.push({
            at: '[data-note="pp-checklist"]',
            title: 'The checklist the starter sees',
            body: 'The same groups and items as on the starter’s phone, so a manager and a new starter can talk about the same list. Items marked “Needed to roster” are the only ones that block shifts.',
          });
        list.push({
          at: '[data-note="pp-hours"]',
          title: 'Hours against the limits, not just totals',
          body: 'The longest day, the monthly total and the shortest break are each shown against the rule they’re checked by. A broken rule shows in red pen here, the same as on the roster.',
        });
        list.push(actions);
        return list;
      }
      var tab =
        ['starting', 'leaving', 'issues'].indexOf(ctx.p1) !== -1
          ? ctx.p1
          : 'everyone';
      var merge = {
        at: '[data-note="tabs"]',
        title: 'Employees and HR Center are now one place',
        body: 'Small businesses think of “my people”, not “HR”. Starting, leaving and issues are states people pass through, so they sit as tabs next to everyone, not in a separate HR section with its own navigation.',
      };
      if (tab !== 'everyone' && !hrOn())
        return [
          merge,
          {
            at: '[data-note="locked"]',
            title: 'Show what Pro adds, where it would be',
            body: 'On Small and the trial these tabs stay in place with a lock. Owners see what onboarding, offboarding and the issues feed would do for them in context, rather than on a pricing page.',
          },
          {
            at: '[data-note="invite-btn"]',
            title: 'Inviting is on every plan',
            body: 'The directory and invites work the same on Small. Only the record keeping is Pro.',
          },
        ];
      if (tab === 'starting') {
        return [
          {
            at: '[data-note="ready"]',
            title: '“Ready to roster” is the one line that matters',
            body: 'A manager opening this tab wants to know one thing: can I put Ellie on Saturday? So each starter leads with yes or not yet, and exactly what’s missing. Only the required items count; the rest can be done after the first shift.',
          },
          {
            at: '[data-note="groups"]',
            title: 'Grouped the way the starter sees it',
            body: 'Your details, documents, read and sign, watch and availability are the same groups as the starter’s own checklist. Filled squares are done; a heavy outline means it blocks rostering.',
          },
          {
            at: '[data-note="gate-link"]',
            title: 'What’s required is set once',
            body: 'What blocks rostering is one setting for the whole business, not a per-person decision. That keeps it fair, and the link explains where the rule comes from.',
          },
          merge,
        ];
      }
      if (tab === 'leaving') {
        return [
          {
            at: '[data-note="leaving"]',
            title: 'A short checklist, not a workflow',
            body: 'Leaving is six things, and most are done by a person in another system. A checklist with notes and a date is enough; there are no approval steps to get stuck in.',
          },
          {
            at: '[data-note="records"]',
            title: 'Honest about what Minishift does',
            body: 'Minishift can’t turn off a till login or remove someone from a group chat. It records that you did, with your name and the time, and says so plainly rather than implying it handled it.',
          },
          {
            at: '.off-auto',
            title: 'Automatic steps look different',
            body: 'Removing their Minishift access happens on its own the day after the last shift, so it has a clock instead of a tick box. It can’t be ticked early by mistake.',
          },
          merge,
        ];
      }
      if (tab === 'issues') {
        return [
          {
            at: '[data-note="issues"]',
            title: 'One feed for everything that needs a look',
            body: 'This is the unified violation feed from the HR spec: roster rule breaches, blocked swaps, expiring certificates, hours near the limit and unsigned policies, in one list, worst first.',
          },
          {
            at: '.issue .sev',
            title: 'Severity by form and colour',
            body: 'A rule breach is solid red pen, blocked is a red outline, a warning is amber. Each also says what it is in words, so they’re told apart without relying on colour.',
          },
          {
            at: '.is-title',
            title: 'Every issue links to where it’s fixed',
            body: 'The feed doesn’t try to fix things itself. Each issue opens the roster, the swap, the receipts or the person, and a roster breach closes itself once the roster no longer breaks the rule; it can’t be dismissed.',
          },
          merge,
        ];
      }
      return [
        merge,
        {
          at: '[data-note="dir"]',
          title: 'Hours next to every name',
          body: 'The October bar fills against the 152-hour monthly limit and turns amber near it, so a manager sees who can take more shifts before opening the roster.',
        },
        {
          at: '[data-note="invite-btn"]',
          title: 'The invite explains each access level',
          body: 'Choosing Employee, Team leader, Manager or Owner shows what that person will be able to do. Owners stop guessing what “Manager” means, and nobody gets billing access by accident.',
        },
        {
          at: '[data-note="cap"]',
          title: 'The plan limit, in words',
          body: 'People count against the plan, so the number sits beside the search: “17 of 100 people on Pro”. On Small it says how many more can join before it matters.',
        },
        {
          at: onPhone() ? '.dir-list .chip' : '.dir .chip',
          title: 'Status says what happens next',
          body: '“Starting Thu 8 Oct, 7 of 13 done” and “Last day Sun 4 Oct” replace a bare Onboarding or Offboarding label, so the list answers the follow-up question too.',
        },
      ];
    },
  });
})();
