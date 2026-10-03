/* Policies. Admins and managers write a policy here (rich text) or upload a
   PDF, choose who it's for and whether it needs a signature, and then see
   read receipts per person: sent, opened, read to the end, signed. Staff read
   on their phones and sign at the end with their typed name. */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var F = MS.fmt;
  var Q = MS.q;
  var ui = MS.ui;
  var esc = MS.esc;

  MS.css(
    'policies',
    [
      '.pol-attn{display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:16px 18px;border:1px solid var(--rule-2);border-radius:var(--r-3);background:var(--sheet);margin-bottom:22px}',
      '.pol-attn .pa-text{flex:1;min-width:240px}',
      '.pol-attn .pa-big{font-size:var(--t-xl);font-weight:750;font-stretch:80%}',
      '.pol-title{font-weight:650}',
      '.pol-title a{text-decoration:none}',
      '.pol-title a:hover{text-decoration:underline}',
      '.pol-sub{font-size:var(--t-sm);color:var(--ink-3)}',
      '.kind{font-size:var(--t-xs);font-weight:650;color:var(--ink-2);border:1px solid var(--rule-2);border-radius:3px;padding:0 4px;margin-left:6px;vertical-align:1px}',
      '.sig-col{min-width:170px}',
      '.choose{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;max-width:720px}',
      '.choose a{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:14px;align-items:center;padding:16px 18px;border:1px solid var(--rule-2);border-radius:var(--r-3);background:var(--sheet);text-decoration:none}',
      '.choose a:hover{border-color:var(--ink)}',
      '.choose .c-ico{width:44px;height:44px;border-radius:var(--r-2);background:var(--sheet-3);display:grid;place-items:center}',
      '.choose .c-t{font-weight:700;font-size:var(--t-md)}',
      '.choose .c-s{color:var(--ink-2);font-size:var(--t-sm)}',
      '.ed-wrap{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:24px;align-items:start}',
      '.ed-paper{background:var(--sheet);border:1px solid var(--rule);border-radius:var(--r-3);min-height:560px;display:flex;flex-direction:column}',
      '.ed-tools{position:sticky;top:0;z-index:2;display:flex;gap:2px;flex-wrap:wrap;align-items:center;padding:6px 8px;border-bottom:1px solid var(--rule);background:var(--sheet);border-radius:var(--r-3) var(--r-3) 0 0}',
      '.ed-tools .tb{width:34px;height:34px;border:0;background:transparent;border-radius:var(--r-1);display:inline-grid;place-items:center;color:var(--ink-2)}',
      '.ed-tools .tb:hover{background:var(--sheet-3);color:var(--ink)}',
      '.ed-tools .tb[aria-pressed="true"]{background:var(--ink);color:var(--sheet)}',
      '.ed-tools .sep{width:1px;height:20px;background:var(--rule);margin:0 6px}',
      '.ed-tools select{height:32px;border:1px solid var(--rule);border-radius:var(--r-1);background:var(--sheet);padding:0 6px;font-size:var(--t-sm)}',
      '.ed-body{padding:34px 48px 60px}',
      '.ed-title{width:100%;border:0;background:transparent;font-family:var(--f-doc);font-size:34px;font-weight:650;color:var(--ink);padding:0;margin-bottom:12px;outline:none}',
      '.ed-title::placeholder{color:var(--ink-3)}',
      '#pol-editor{outline:none;min-height:340px}',
      '#pol-editor:empty::before{content:attr(data-placeholder);color:var(--ink-3)}',
      '.ed-foot{display:flex;justify-content:space-between;gap:10px;padding:10px 14px;border-top:1px solid var(--rule);font-size:var(--t-sm);color:var(--ink-3);margin-top:auto}',
      '.ed-side{display:flex;flex-direction:column;gap:18px;position:sticky;top:0}',
      '.ed-side .sheet{padding:16px}',
      '.ed-side h3{font-size:var(--t-base);margin-bottom:10px}',
      '.opt-list{display:flex;flex-direction:column;gap:8px}',
      '.drop{border:1.5px dashed var(--rule-2);border-radius:var(--r-3);padding:36px 24px;display:flex;flex-direction:column;gap:10px;align-items:flex-start;background:var(--sheet)}',
      '.drop.over{border-color:var(--ink);background:var(--sheet-2)}',
      '.pages{display:flex;gap:12px;flex-wrap:wrap}',
      '.pg{width:104px;aspect-ratio:210/297;max-width:100%;background:var(--sheet);border:1px solid var(--rule-2);border-radius:2px;padding:12px 10px;display:flex;flex-direction:column;gap:5px;position:relative}',
      '.pg i{display:block;height:3px;background:var(--rule);border-radius:2px}',
      '.pg i.h{height:6px;width:60%;background:var(--ink-3);margin-bottom:4px}',
      '.pg span{position:absolute;bottom:4px;right:6px;font-size:10px;color:var(--ink-3)}',
      '.rc-sum{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 24px;align-items:center;margin-bottom:18px}',
      '.rc-big{font-size:var(--t-3xl);font-weight:800;font-stretch:70%;line-height:1}',
      '.rc-sum .rbar{height:12px}',
      '.trail{display:flex;flex-direction:column;gap:6px;padding:8px 0 4px 4px}',
      '.trail li{display:grid;grid-template-columns:18px minmax(0,1fr);gap:8px;font-size:var(--t-sm);color:var(--ink-2)}',
      '.trail li .t-dot{width:10px;height:10px;border-radius:50%;border:2px solid var(--ink-3);margin-top:4px}',
      '.trail li.ok .t-dot{background:var(--ink-2);border-color:var(--ink-2)}',
      'details.rc summary{list-style:none;cursor:pointer}',
      'details.rc summary::-webkit-details-marker{display:none}',
      '.rc-row td{vertical-align:top}',
      '.diff ins{text-decoration:none;background:var(--go-soft);color:var(--go);padding:0 2px}',
      '.diff del{background:var(--pen-soft);color:var(--pen);padding:0 2px}',
      '.reader{max-width:760px}',
      '.read-bar{position:sticky;top:0;z-index:3;background:var(--ground);padding:10px 0 8px;margin-bottom:8px;display:flex;align-items:center;gap:12px;border-bottom:1px solid var(--rule)}',
      '.read-bar .meter{flex:1;height:4px}',
      '.read-bar .meter span{background:var(--ink)}',
      '.reader .doc-sheet{background:var(--sheet);border:1px solid var(--rule);border-radius:var(--r-3);padding:36px 44px}',
      '.changed-tag{display:inline-block;font-family:var(--f-ui);font-size:var(--t-xs);font-weight:700;background:var(--blue-soft);color:var(--blue);border-radius:3px;padding:1px 6px;margin-bottom:4px}',
      '.pdf-page{background:var(--sheet);border:1px solid var(--rule-2);border-radius:2px;aspect-ratio:210/297;width:100%;padding:8% 9%;display:flex;flex-direction:column;gap:2.2%;position:relative}',
      '.pdf-page i{display:block;height:1.1%;min-height:4px;background:var(--rule);border-radius:2px}',
      '.pdf-page i.h{height:2.4%;width:55%;background:var(--ink-3);margin:2% 0}',
      '.pdf-page .pn{position:absolute;bottom:3%;right:5%;font-size:var(--t-xs);color:var(--ink-3)}',
      '.sign{border:1.5px solid var(--ink);border-radius:var(--r-3);padding:20px;background:var(--sheet);display:flex;flex-direction:column;gap:14px;margin-top:22px}',
      '.sign.locked{border-color:var(--rule-2);border-style:dashed}',
      '.sig-name{font-family:var(--f-doc);font-style:italic;font-size:22px;height:48px}',
      '.receipt{display:flex;flex-direction:column;gap:6px;padding:18px 20px;border-radius:var(--r-3);background:var(--go-soft);color:var(--ink)}',
      '.receipt strong{color:var(--go)}',
      '.my-pol{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 16px;align-items:center;padding:16px 0;border-bottom:1px solid var(--rule)}',
      '.my-pol:last-child{border-bottom:0}',
      '.preview-band{background:var(--blue-soft);color:var(--blue);font-weight:600;font-size:var(--t-sm);padding:8px 12px;border-radius:var(--r-2);margin-bottom:14px}',
      '@container app (max-width:760px){.ed-wrap{grid-template-columns:minmax(0,1fr)}.ed-side{position:static}.ed-body{padding:22px 18px 40px}.reader .doc-sheet{padding:22px 18px}.rc-sum{grid-template-columns:minmax(0,1fr)}.choose a{grid-template-columns:40px minmax(0,1fr)}.choose a .c-go{display:none}.rc-hide{display:none}.my-pol{grid-template-columns:minmax(0,1fr)}.my-pol > .btn{justify-self:start}}',
    ].join('\n'),
  );

  var NOW = D.now.date + 'T' + D.now.time;

  function due(p) {
    if (!p.due) return '';
    var n = F.daysFrom(p.due);
    return (
      F.day(p.due) +
      (n >= 0 ? ', in ' + n + ' day' + (n === 1 ? '' : 's') : ', overdue')
    );
  }
  function requireText(p) {
    return p.require === 'sign' ? 'Read and sign' : 'Read only';
  }
  function lockedFor(ctx) {
    if (MS.planHas('hr')) return '';
    return (
      '<div class="page">' +
      ui.ph({ title: 'Policies' }) +
      ui.locked('Policies') +
      '</div>'
    );
  }
  function updatedBy(p) {
    return p.published
      ? 'Version ' +
          p.version +
          ', published ' +
          F.date(p.published) +
          ' by ' +
          MS.name(p.updatedBy)
      : 'Draft, last edited ' +
          (p.edited ? F.stamp(p.edited) : 'recently') +
          ' by ' +
          MS.name(p.updatedBy);
  }

  /* ------------------------------------------------------------ library (managers) */
  function library(ctx) {
    var tab = ctx.local.tab || 'all';
    var live = D.policies.filter(function (p) {
      return p.status === 'live';
    });
    var drafts = D.policies.filter(function (p) {
      return p.status === 'draft';
    });
    var attention = live.filter(function (p) {
      var st = Q.policyStats(p);
      return p.require === 'sign' && st.total - st.signed > 0 && p.due;
    });
    var list =
      tab === 'drafts'
        ? drafts
        : tab === 'attention'
          ? attention
          : D.policies.filter(function (p) {
              return p.status !== 'archived';
            });

    var lead = attention[0];
    var leadHtml = '';
    if (lead) {
      var ls = Q.policyStats(lead);
      var waiting = ls.total - ls.signed;
      leadHtml =
        '<div class="pol-attn" data-note="attn"><div class="pa-text"><div class="pa-big">' +
        waiting +
        ' people haven’t signed ' +
        esc(lead.title) +
        '</div><div class="muted">Version ' +
        lead.version +
        ' is due ' +
        due(lead) +
        '. ' +
        ls.opened +
        ' opened it but didn’t sign, ' +
        ls.none +
        ' haven’t opened it.</div></div>' +
        '<div class="row"><a class="btn" href="' +
        MS.link('policies', 'receipts', lead.id) +
        '">See who</a><button class="btn primary" type="button" data-act="remind-all" data-id="' +
        lead.id +
        '"' +
        (MS.readOnly() ? ' disabled' : '') +
        '>Remind ' +
        waiting +
        (waiting === 1 ? ' person' : ' people') +
        '</button></div></div>';
    }

    var rows = list
      .map(function (p) {
        var st = Q.policyStats(p);
        var sig;
        if (p.status === 'draft')
          sig = '<span class="small faint">Not published</span>';
        else if (!st.total) sig = '<span class="small faint">No one yet</span>';
        else
          sig =
            '<div class="stack" style="gap:4px">' +
            ui.rbar(st) +
            '<span class="small"><strong class="num">' +
            st.signed +
            ' of ' +
            st.total +
            '</strong> ' +
            (p.require === 'sign' ? 'signed' : 'read') +
            '</span></div>';
        var href =
          p.status === 'draft'
            ? MS.link('policies', 'write', p.id)
            : MS.link('policies', 'receipts', p.id);
        return (
          '<tr><td><div class="pol-title"><a href="' +
          href +
          '">' +
          esc(p.title) +
          '</a>' +
          (p.kind === 'pdf' ? '<span class="kind">PDF</span>' : '') +
          (p.status === 'draft' ? ' ' + ui.chip('Draft', 'line') : '') +
          '</div><div class="pol-sub">' +
          (p.status === 'draft'
            ? 'Edited ' + (p.edited ? F.stamp(p.edited) : '')
            : 'Version ' + p.version + ', ' + F.short(p.published)) +
          '</div></td>' +
          '<td><div>' +
          esc(p.audience) +
          '</div><div class="pol-sub">' +
          requireText(p) +
          '</div></td>' +
          '<td class="sig-col">' +
          sig +
          '</td>' +
          '<td class="rc-hide">' +
          (p.due
            ? '<span class="nowrap">' + F.day(p.due) + '</span>'
            : '<span class="faint">No due date</span>') +
          '</td>' +
          '<td class="r">' +
          (p.status === 'draft'
            ? '<a class="btn sm" href="' + href + '">Keep editing</a>'
            : '<a class="btn sm quiet" href="' + href + '">Receipts</a>') +
          '</td></tr>'
        );
      })
      .join('');

    return (
      '<div class="page">' +
      ui.ph({
        title: 'Policies',
        sub: 'Write a policy here or upload a PDF. Staff read and sign on their phones, and you can see exactly who has.',
        actions: MS.readOnly()
          ? ''
          : '<a class="btn primary" href="' +
            MS.link('policies', 'new') +
            '" data-tour="new-policy" data-act="tour-policy">' +
            MS.icon('plus', 'sm') +
            'New policy</a>',
      }) +
      leadHtml +
      '<div class="tabs" role="tablist" aria-label="Filter policies">' +
      [
        ['all', 'All', D.policies.length],
        ['attention', 'Waiting on signatures', attention.length],
        ['drafts', 'Drafts', drafts.length],
      ]
        .map(function (t) {
          return (
            '<button type="button" role="tab" data-act="tab" data-v="' +
            t[0] +
            '" aria-selected="' +
            (tab === t[0]) +
            '">' +
            t[1] +
            ' <span class="t-count">' +
            t[2] +
            '</span></button>'
          );
        })
        .join('') +
      '</div>' +
      '<div class="sheet table-wrap" data-note="table"><table class="table"><thead><tr><th>Policy</th><th>Who it’s for</th><th>Signed</th><th class="rc-hide">Due</th><th class="r"><span class="sr">Actions</span></th></tr></thead><tbody>' +
      (rows ||
        '<tr><td colspan="5">' +
          ui.empty(
            'Nothing here',
            'Every published policy has been signed by everyone it was sent to.',
          ) +
          '</td></tr>') +
      '</tbody></table></div>' +
      '<div class="legend" style="margin-top:12px"><span><i class="s"></i>Signed</span><span><i class="o"></i>Opened, not signed</span><span><i class="n"></i>Not opened</span></div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ choose how */
  function chooser(ctx) {
    return (
      '<div class="page">' +
      ui.ph({
        crumbs: '<a href="' + MS.link('policies') + '">Policies</a> / New',
        title: 'New policy',
        sub: 'Either way, staff read it on their phones and you get the same read receipts.',
      }) +
      '<div class="choose" data-note="choose">' +
      '<a href="' +
      MS.link('policies', 'write') +
      '"><span class="c-ico">' +
      MS.icon('edit', 'lg') +
      '</span><span><span class="c-t" style="display:block">Write it here</span><span class="c-s">Best for anything you’ll update. Reads well on a phone, and you can show staff exactly what changed.</span></span><span class="c-go">' +
      MS.icon('chev-right') +
      '</span></a>' +
      '<a href="' +
      MS.link('policies', 'upload') +
      '"><span class="c-ico">' +
      MS.icon('upload', 'lg') +
      '</span><span><span class="c-t" style="display:block">Upload a PDF</span><span class="c-s">Keep a document you already have, like the Fair Work Information Statement. Shown page by page on phones.</span></span><span class="c-go">' +
      MS.icon('chev-right') +
      '</span></a>' +
      '</div>' +
      '<div class="section" style="margin-top:32px;max-width:720px"><div class="section-head"><h2>Or start from a template</h2></div>' +
      '<p class="small muted">Written for Australian cafés and restaurants as a starting point. Check them against your award, and get advice if you’re unsure.</p>' +
      '<ul class="list sheet in-sheet">' +
      D.policyTemplates
        .map(function (t, i) {
          return (
            '<li><span class="li-main"><span class="li-title" style="display:block">' +
            esc(t.title) +
            '</span><span class="li-sub">' +
            esc(t.why) +
            '</span></span><a class="btn sm" href="' +
            MS.link('policies', 'write', 'tpl' + i) +
            '">Use this</a></li>'
          );
        })
        .join('') +
      '</ul></div></div>'
    );
  }

  /* ------------------------------------------------------------ shared publish settings */
  function settingsPanel(ctx, p, kind) {
    var L = ctx.local;
    var aud =
      L.aud ||
      (p && p.audience === 'New starters'
        ? 'new'
        : p && p.audienceDetail && p.audienceDetail.positions.length < 3
          ? 'some'
          : 'everyone');
    var req = L.req || (p ? p.require : 'sign');
    var live = p && p.status === 'live';
    var positions = D.company.positions
      .map(function (pos) {
        return (
          '<label class="check"><input type="checkbox" checked data-change="noop"> ' +
          pos +
          '</label>'
        );
      })
      .join('');
    return (
      '<aside class="ed-side" data-note="settings">' +
      '<div class="sheet"><h3>Who needs to read it</h3><div class="opt-list">' +
      '<label class="option"><input type="radio" name="aud" value="everyone"' +
      (aud === 'everyone' ? ' checked' : '') +
      ' data-change="aud"><span><span class="o-title" style="display:block">Everyone</span><span class="o-sub">' +
      D.people.length +
      ' people, including new starters</span></span></label>' +
      '<label class="option"><input type="radio" name="aud" value="some"' +
      (aud === 'some' ? ' checked' : '') +
      ' data-change="aud"><span><span class="o-title" style="display:block">Some positions</span><span class="o-sub">Choose barista, kitchen or floor</span></span></label>' +
      '<div class="stack" id="aud-some" style="padding-left:28px"' +
      (aud === 'some' ? '' : ' hidden') +
      '>' +
      positions +
      '</div>' +
      '<label class="option"><input type="radio" name="aud" value="new"' +
      (aud === 'new' ? ' checked' : '') +
      ' data-change="aud"><span><span class="o-title" style="display:block">New starters only</span><span class="o-sub">Added to their onboarding checklist</span></span></label>' +
      '</div></div>' +
      '<div class="sheet"><h3>What they need to do</h3><div class="opt-list">' +
      '<label class="option"><input type="radio" name="req" value="sign"' +
      (req === 'sign' ? ' checked' : '') +
      ' data-change="req"><span><span class="o-title" style="display:block">Read and sign</span><span class="o-sub">For rules people must follow. They type their name at the end.</span></span></label>' +
      '<label class="option"><input type="radio" name="req" value="read"' +
      (req === 'read' ? ' checked' : '') +
      ' data-change="req"><span><span class="o-title" style="display:block">Read only</span><span class="o-sub">For information. Recorded when they reach the end.</span></span></label>' +
      '</div>' +
      '<div class="field" style="margin-top:14px"><label for="pol-due">Due</label><select class="select" id="pol-due"><option>Within 7 days</option><option selected>Within 14 days</option><option>Within 30 days</option><option>No due date</option></select></div>' +
      '<label class="check" style="margin-top:12px"><input type="checkbox" checked> <span>Remind people who haven’t finished<span class="c-sub">2 days before it’s due, and on the day, by notification and email</span></span></label>' +
      '<label class="check" style="margin-top:8px"><input type="checkbox" checked> <span>Add to new starters’ onboarding</span></label>' +
      (kind === 'pdf'
        ? '<label class="check" style="margin-top:8px"><input type="checkbox" checked> <span>Ask staff to scroll through every page before signing</span></label>'
        : '') +
      '</div>' +
      (live
        ? '<div class="sheet" data-note="resign"><h3>This changes version ' +
          p.version +
          '</h3><div class="field" style="margin-bottom:12px"><label for="pol-note">What changed (staff see this first)</label><textarea class="textarea" id="pol-note" placeholder="e.g. New rule for plant milk jugs in section 2.">' +
          '</textarea></div><div class="opt-list">' +
          '<label class="option"><input type="radio" name="resign" value="yes" checked><span><span class="o-title" style="display:block">Everyone signs again</span><span class="o-sub">Use for a new rule or a changed rule. The ' +
          Q.policyStats(p).signed +
          ' signatures stay on record for version ' +
          p.version +
          '.</span></span></label>' +
          '<label class="option"><input type="radio" name="resign" value="no"><span><span class="o-title" style="display:block">Small fix, keep signatures</span><span class="o-sub">Typos, a phone number, wording that doesn’t change the rule.</span></span></label>' +
          '</div></div>'
        : '') +
      '</aside>'
    );
  }

  /* ------------------------------------------------------------ editor */
  function editor(ctx) {
    var id = ctx.p2;
    var p = id && id.indexOf('tpl') !== 0 ? Q.policy(id) : null;
    var tpl =
      id && id.indexOf('tpl') === 0 ? D.policyTemplates[+id.slice(3)] : null;
    var key = 'ed-' + (id || 'new');
    var L = ctx.local;
    if (L.key !== key) {
      L.key = key;
      L.title = p ? p.title : tpl ? tpl.title : '';
      var body =
        p && p.body
          ? p.body.replace(/^<h1>[^<]*<\/h1>/, '')
          : tpl
            ? '<p>' +
              esc(tpl.why) +
              '</p><h2>Who this applies to</h2><p>Everyone who works at ' +
              esc(D.company.name) +
              ', including casuals and contractors.</p><h2>What we expect</h2><ul><li>[Write the first rule here]</li></ul><h2>Who to talk to</h2><p>[Name and role]</p>'
            : '';
      L.html = body;
      L.saved =
        p && p.status === 'draft' ? 'Draft saved ' + F.stamp(p.edited) : '';
      L.aud = null;
      L.req = null;
    }
    var live = p && p.status === 'live';
    var words = (L.html || '')
      .replace(/<[^>]+>/g, ' ')
      .split(/\s+/)
      .filter(Boolean).length;
    var tools =
      '<div class="ed-tools" role="toolbar" aria-label="Formatting" data-note="toolbar">' +
      '<label class="sr" for="ed-block">Text style</label><select id="ed-block" data-change="block"><option value="p">Paragraph</option><option value="h2">Heading</option><option value="h3">Subheading</option></select>' +
      '<span class="sep"></span>' +
      tb('bold', 'bold', 'Bold') +
      tb('italic', 'italic', 'Italic') +
      tb('underline', 'underline', 'Underline') +
      '<span class="sep"></span>' +
      tb('insertUnorderedList', 'list', 'Bulleted list') +
      tb('insertOrderedList', 'list-ol', 'Numbered list') +
      '<span class="sep"></span>' +
      tb('link', 'link', 'Add a link') +
      tb('important', 'alert', 'Important box') +
      tb('insertHorizontalRule', 'minus', 'Divider') +
      '<span class="sep"></span>' +
      tb('undo', 'undo', 'Undo') +
      tb('redo', 'redo', 'Redo') +
      '</div>';
    var paper =
      '<div class="ed-paper">' +
      tools +
      '<div class="ed-body doc"><label class="sr" for="ed-title">Title</label><input class="ed-title" id="ed-title" placeholder="Policy title" value="' +
      esc(L.title) +
      '" data-input="title">' +
      '<div id="pol-editor" class="doc" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Policy text" data-placeholder="Start writing. Use headings so people can find their place on a phone.">' +
      (L.html || '') +
      '</div></div>' +
      '<div class="ed-foot"><span id="ed-status">' +
      esc(L.saved || 'Not saved yet') +
      '</span><span id="ed-count">' +
      words +
      ' words, about ' +
      Math.max(1, Math.round(words / 200)) +
      ' min to read</span></div></div>';
    var actions =
      '<a class="btn quiet" href="' +
      MS.link('policies') +
      '">Cancel</a><button class="btn" type="button" data-act="preview">Preview on a phone</button><button class="btn primary" type="button" data-act="publish-pol" data-id="' +
      (p ? p.id : '') +
      '">' +
      (live ? 'Publish version ' + (p.version + 1) : 'Publish') +
      '</button>';
    return (
      '<div class="page wide" style="max-width:1240px">' +
      ui.ph({
        crumbs:
          '<a href="' +
          MS.link('policies') +
          '">Policies</a> / ' +
          (p ? esc(p.title) : 'New'),
        title: live
          ? 'Edit ' + esc(p.title)
          : p
            ? 'Draft: ' + esc(p.title)
            : 'Write a policy',
        sub: live
          ? 'Staff keep seeing version ' + p.version + ' until you publish.'
          : 'Only you and other managers can see this until you publish.',
        actions: actions,
      }) +
      '<div class="ed-wrap">' +
      paper +
      settingsPanel(ctx, p, 'written') +
      '</div></div>'
    );
  }
  function tb(cmd, icon, label) {
    return (
      '<button type="button" class="tb" data-act="fmt" data-cmd="' +
      cmd +
      '" aria-label="' +
      label +
      '" title="' +
      label +
      '"' +
      (/bold|italic|underline/.test(cmd) ? ' aria-pressed="false"' : '') +
      '>' +
      MS.icon(icon) +
      '</button>'
    );
  }

  /* ------------------------------------------------------------ PDF upload */
  function upload(ctx) {
    var L = ctx.local;
    var existing = ctx.p2 ? Q.policy(ctx.p2) : null;
    if (existing && L.replacing !== existing.id) {
      L.replacing = existing.id;
      L.file = {
        name: existing.file,
        size: existing.size,
        pages: existing.pages,
        title: existing.title,
        summary: existing.summary,
        current: true,
      };
    } else if (!existing && L.replacing) {
      L.replacing = null;
      L.file = null;
    }
    var f = L.file;
    var body;
    if (!f) {
      body =
        '<label class="drop" id="drop" for="pdf-file" data-note="drop"><span class="row">' +
        MS.icon('upload', 'lg') +
        '<strong style="font-size:var(--t-md)">Drop a PDF here, or choose a file</strong></span><span class="muted small">Up to 20 MB. Scanned documents work, but text PDFs are easier to read on a phone.</span>' +
        '<input type="file" id="pdf-file" accept="application/pdf,.pdf" class="sr" data-change="pdf"><span class="btn">Choose a PDF</span></label>' +
        '<p class="small muted" style="margin-top:12px">No file to hand? <button class="link-btn" type="button" data-act="sample-pdf">Use the sample WHS policy</button></p>';
    } else {
      var pages = '';
      var n = Math.min(f.pages || 6, 8);
      for (var i = 1; i <= n; i++)
        pages +=
          '<div class="pg" aria-hidden="true"><i class="h"></i><i></i><i style="width:90%"></i><i></i><i style="width:70%"></i><i></i><i></i><i style="width:80%"></i><span>' +
          i +
          '</span></div>';
      body =
        '<div class="sheet pad stack lg"><div class="row between"><div class="row">' +
        MS.icon('doc', 'lg') +
        '<div><div class="strong">' +
        esc(f.name) +
        '</div><div class="small faint">' +
        esc(f.size) +
        (f.pages ? ', ' + f.pages + ' pages' : ', pages counted after upload') +
        (f.current
          ? '. This is the current version, choose a new file to replace it.'
          : '') +
        '</div></div></div><button class="btn sm quiet" type="button" data-act="clear-pdf">' +
        (f.current ? 'Choose the new PDF' : 'Choose a different file') +
        '</button></div>' +
        '<div class="pages" aria-label="Page previews">' +
        pages +
        '</div></div>' +
        '<div class="sheet pad stack" style="margin-top:16px" data-note="summary"><div class="field"><label for="pdf-title">Title staff will see</label><input class="input" id="pdf-title" value="' +
        esc(f.title) +
        '"></div>' +
        '<div class="field"><label for="pdf-sum">Two-line summary, shown above the PDF</label><textarea class="textarea" id="pdf-sum" style="min-height:76px">' +
        esc(f.summary || '') +
        '</textarea><span class="f-hint">PDFs are hard to read on a small screen. A short summary tells people what this is before they start zooming.</span></div></div>';
    }
    return (
      '<div class="page wide" style="max-width:1240px">' +
      ui.ph({
        crumbs:
          '<a href="' +
          MS.link('policies') +
          '">Policies</a> / ' +
          (existing ? esc(existing.title) : 'Upload'),
        title: existing ? 'Replace the PDF' : 'Upload a PDF',
        sub: 'Staff see it page by page on their phones, with the same read receipts as a written policy.',
        actions:
          '<a class="btn quiet" href="' +
          MS.link('policies') +
          '">Cancel</a><button class="btn primary" type="button" data-act="publish-pdf"' +
          (f ? '' : ' disabled') +
          '>Publish</button>',
      }) +
      '<div class="ed-wrap"><div style="min-width:0">' +
      body +
      '</div>' +
      settingsPanel(ctx, existing, 'pdf') +
      '</div></div>'
    );
  }

  /* ------------------------------------------------------------ receipts */
  function receipts(ctx) {
    var p = Q.policy(ctx.p2);
    if (!p)
      return (
        '<div class="page">' +
        ui.empty(
          'Policy not found',
          '',
          '<a class="btn" href="' +
            MS.link('policies') +
            '">Back to policies</a>',
        ) +
        '</div>'
      );
    var tab =
      ctx.p1 === 'versions'
        ? 'versions'
        : ctx.p1 === 'text'
          ? 'text'
          : 'people';
    var st = Q.policyStats(p);
    var waiting = st.total - st.signed;
    var head = ui.ph({
      crumbs:
        '<a href="' + MS.link('policies') + '">Policies</a> / ' + esc(p.title),
      title:
        esc(p.title) +
        (p.kind === 'pdf'
          ? '<span class="kind" style="font-size:13px">PDF</span>'
          : ''),
      sub:
        updatedBy(p) +
        '. ' +
        esc(p.audience) +
        ', ' +
        requireText(p).toLowerCase() +
        (p.due ? ' by ' + F.day(p.due) : '') +
        '.',
      actions: MS.readOnly()
        ? ''
        : '<a class="btn quiet" href="' +
          MS.link('policies', 'read', p.id) +
          '">Preview as staff</a><a class="btn" href="' +
          MS.link('policies', p.kind === 'pdf' ? 'upload' : 'write', p.id) +
          '">' +
          (p.kind === 'pdf' ? 'Replace PDF' : 'Edit') +
          '</a>',
    });
    var summary =
      '<div class="rc-sum" data-note="summary"><div class="rc-big num">' +
      st.signed +
      '<span style="font-size:var(--t-lg);font-weight:600;color:var(--ink-2)"> of ' +
      st.total +
      ' ' +
      (p.require === 'sign' ? 'signed' : 'read') +
      '</span></div>' +
      '<div class="stack" style="gap:8px">' +
      ui.rbar(st) +
      '<div class="legend"><span><i class="s"></i>' +
      st.signed +
      ' signed</span><span><i class="o"></i>' +
      st.opened +
      ' opened, not signed' +
      (st.outdated ? ' (' + st.outdated + ' signed an older version)' : '') +
      '</span><span><i class="n"></i>' +
      st.none +
      ' not opened</span></div></div></div>';
    var cta =
      waiting && !MS.readOnly()
        ? ui.callout(
            p.due && F.daysFrom(p.due) <= 10 ? 'wait' : '',
            'clock',
            waiting +
              ' still to ' +
              (p.require === 'sign' ? 'sign' : 'read') +
              (p.due ? ', due ' + due(p) : ''),
            'Reminders go by notification and email. People who opened it but stopped get a link straight back to where they were.',
            '<button class="btn sm" type="button" data-act="remind-all" data-id="' +
              p.id +
              '">Remind ' +
              waiting +
              (waiting === 1 ? ' person' : ' people') +
              '</button>',
          )
        : '';
    var tabs = ui.tabs(
      [
        {
          key: 'people',
          label: 'People',
          count: st.total,
          href: MS.link('policies', 'receipts', p.id),
        },
        {
          key: 'versions',
          label: 'Versions',
          count: p.history.length,
          href: MS.link('policies', 'versions', p.id),
        },
        {
          key: 'text',
          label: p.kind === 'pdf' ? 'The PDF' : 'The policy',
          href: MS.link('policies', 'text', p.id),
        },
      ],
      tab,
    );
    var body = '';
    if (tab === 'people') {
      var filter = ctx.local.rf || 'all';
      var ids = Object.keys(p.receipts || {});
      var order = { n: 0, o: 1, old: 1, s: 2 };
      ids.sort(function (a, b) {
        return (
          order[p.receipts[a].s] - order[p.receipts[b].s] ||
          MS.name(a).localeCompare(MS.name(b))
        );
      });
      if (filter === 'waiting')
        ids = ids.filter(function (id) {
          return p.receipts[id].s !== 's';
        });
      if (filter === 'signed')
        ids = ids.filter(function (id) {
          return p.receipts[id].s === 's';
        });
      body =
        '<div class="row between" style="margin-bottom:10px"><span class="seg" role="group" aria-label="Filter"><button type="button" data-act="rf" data-v="all" aria-pressed="' +
        (filter === 'all') +
        '">Everyone</button><button type="button" data-act="rf" data-v="waiting" aria-pressed="' +
        (filter === 'waiting') +
        '">Not ' +
        (p.require === 'sign' ? 'signed' : 'read') +
        '</button><button type="button" data-act="rf" data-v="signed" aria-pressed="' +
        (filter === 'signed') +
        '">Done</button></span>' +
        '<button class="btn sm quiet" type="button" data-act="export">' +
        MS.icon('download', 'sm') +
        'Download signing record</button></div>' +
        '<div class="sheet table-wrap" data-tour="receipts" data-note="receipts"><table class="table"><thead><tr><th>Person</th><th>Status</th><th class="rc-hide">Opened</th><th class="rc-hide">Read to the end</th><th>' +
        (p.require === 'sign' ? 'Signed' : 'Finished') +
        '</th><th class="r"><span class="sr">Actions</span></th></tr></thead><tbody>' +
        ids
          .map(function (id) {
            var r = p.receipts[id];
            var person = MS.person(id);
            var opened =
              r.s === 'n'
                ? '<span class="faint">Not yet</span>'
                : F.stamp(r.opened || r.at) +
                  '<div class="xsmall faint">' +
                  MS.icon(r.device === 'Laptop' ? 'laptop' : 'phone', 'sm') +
                  ' ' +
                  esc(r.device || 'Phone') +
                  (r.secs ? ', ' + F.secs(r.secs) + ' on the page' : '') +
                  '</div>';
            var end =
              r.s === 's'
                ? 'Yes'
                : r.s === 'n'
                  ? '<span class="faint">–</span>'
                  : '<span class="num">' +
                    (r.readPct || 0) +
                    '%</span>' +
                    ui.meter(r.readPct || 0, 100, (r.readPct || 0) + '% read');
            var signed =
              r.s === 's'
                ? F.stamp(r.at) +
                  (p.require === 'sign'
                    ? '<div class="xsmall faint">Typed “' +
                      esc(MS.name(id)) +
                      '”, v' +
                      r.v +
                      '</div>'
                    : '')
                : r.s === 'old'
                  ? '<span class="small">Signed v' +
                    r.v +
                    ' on ' +
                    F.short(r.at.slice(0, 10)) +
                    '</span>'
                  : '<span class="faint">Not yet</span>';
            var trail =
              '<ol class="trail">' +
              '<li class="ok"><span class="t-dot"></span><span>Sent ' +
              F.stamp(r.sent || p.published + 'T09:00') +
              ' by notification and email</span></li>' +
              (r.reminded
                ? '<li class="ok"><span class="t-dot"></span><span>Reminded ' +
                  F.stamp(r.reminded) +
                  '</span></li>'
                : '') +
              (r.s !== 'n'
                ? '<li class="ok"><span class="t-dot"></span><span>Opened ' +
                  F.stamp(r.opened || r.at) +
                  ' on ' +
                  esc((r.device || 'phone').toLowerCase()) +
                  '</span></li>'
                : '<li><span class="t-dot"></span><span>Not opened</span></li>') +
              (r.s === 's'
                ? '<li class="ok"><span class="t-dot"></span><span>Read to the end, ' +
                  F.secs(r.secs || 120) +
                  ' on the page</span></li><li class="ok"><span class="t-dot"></span><span>' +
                  (p.require === 'sign'
                    ? 'Signed as “' + esc(MS.name(id)) + '”'
                    : 'Marked as read') +
                  ', version ' +
                  r.v +
                  ', ' +
                  F.stamp(r.at) +
                  '</span></li>'
                : r.s !== 'n'
                  ? '<li><span class="t-dot"></span><span>Stopped at ' +
                    (r.readPct || 0) +
                    '%</span></li>'
                  : '') +
              '</ol>';
            return (
              '<tr class="rc-row"><td><details class="rc"><summary>' +
              ui.who(id, esc(person.title)) +
              '</summary>' +
              trail +
              '</details></td>' +
              '<td>' +
              ui.statusChip(r) +
              '</td><td class="rc-hide small">' +
              opened +
              '</td><td class="rc-hide small" style="min-width:110px">' +
              end +
              '</td><td class="small">' +
              signed +
              '</td>' +
              '<td class="r">' +
              (r.s !== 's' && !MS.readOnly()
                ? '<button class="btn sm" type="button" data-act="remind" data-id="' +
                  p.id +
                  '" data-person="' +
                  id +
                  '">' +
                  (r.remindedNow ? 'Reminded' : 'Remind') +
                  '</button>'
                : '') +
              '</td></tr>'
            );
          })
          .join('') +
        '</tbody></table></div><p class="small faint" style="margin-top:10px">Select a name to see every step: sent, reminded, opened, read to the end and signed. The record is kept even after someone leaves.</p>';
    } else if (tab === 'versions') {
      body =
        '<ul class="list sheet in-sheet" data-note="versions">' +
        p.history
          .map(function (h, i) {
            return (
              '<li class="row top"><div class="li-main"><div class="li-title">Version ' +
              h.v +
              (i === 0 ? ' ' + ui.chip('Current', 'go') : '') +
              '</div><div class="li-sub">' +
              F.date(h.date) +
              ', ' +
              esc(MS.name(h.by)) +
              '. ' +
              esc(h.note) +
              '</div><div class="xsmall faint" style="margin-top:4px">' +
              (h.reSign
                ? 'Everyone signed again'
                : 'Small fix, signatures kept') +
              '</div></div>' +
              (i === 0 && p.history.length > 1
                ? '<button class="btn sm" type="button" data-act="compare">Compare with v' +
                  p.history[1].v +
                  '</button>'
                : '') +
              '</li>'
            );
          })
          .join('') +
        '</ul>' +
        (ctx.local.compare
          ? '<div class="sheet pad diff doc" style="margin-top:16px;font-size:16px"><p class="small" style="font-family:var(--f-ui)"><strong>Section 2, Milk and plant milks</strong>. Green was added in version 4, red was removed.</p><p>We <del>use one jug per milk type</del> <ins>now keep separate, labelled jugs for dairy, oat, soy and almond milk. The almond jug has a red band because tree nuts cause some of the most severe reactions we see</ins>.</p><p><ins>Never steam a plant milk in a jug that has held dairy, and never steam dairy in the almond jug.</ins></p></div>'
          : '');
    } else {
      body = '<div class="reader">' + docHtml(p) + '</div>';
    }
    return (
      '<div class="page">' +
      head +
      summary +
      (cta ? '<div style="margin-bottom:18px">' + cta + '</div>' : '') +
      tabs +
      body +
      '</div>'
    );
  }

  function pdfPages(p, n) {
    var out = '';
    for (var i = 1; i <= n; i++) {
      out +=
        '<div class="pdf-page" role="img" aria-label="Page ' +
        i +
        ' of ' +
        p.pages +
        '"><i class="h"></i><i></i><i style="width:92%"></i><i></i><i style="width:76%"></i><i></i><i></i><i style="width:84%"></i><i class="h" style="width:40%"></i><i></i><i style="width:88%"></i><i></i><i style="width:64%"></i><i></i><i></i><i style="width:70%"></i><span class="pn">Page ' +
        i +
        ' of ' +
        p.pages +
        '</span></div>';
    }
    return out;
  }
  function docHtml(p) {
    if (p.kind === 'pdf') {
      return (
        '<div class="stack lg">' +
        ui.callout('', 'doc', 'In short', esc(p.summary)) +
        '<div class="stack lg" style="max-width:560px">' +
        pdfPages(p, Math.min(p.pages, 3)) +
        '</div>' +
        (p.pages > 3
          ? '<p class="small faint">' + (p.pages - 3) + ' more pages</p>'
          : '') +
        '</div>'
      );
    }
    /* inside the receipts page the page title is already the h1 */
    return (
      '<div class="doc-sheet doc">' +
      p.body
        .replace(/<h1>/, '<h2 style="font-size:34px;margin-top:0">')
        .replace(/<\/h1>/, '</h2>') +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ staff list */
  function staffList(ctx) {
    var me = ctx.me.id;
    var mine = D.policies.filter(function (p) {
      return p.status === 'live' && p.receipts && p.receipts[me];
    });
    var todo = mine.filter(function (p) {
      return p.receipts[me].s !== 's';
    });
    var done = mine.filter(function (p) {
      return p.receipts[me].s === 's';
    });
    function row(p, isTodo) {
      var r = p.receipts[me];
      var status = '';
      if (isTodo) {
        if (r.s === 'old')
          status = ui.chip('Updated since you signed', 'blue', 'refresh');
        else if (r.s === 'o')
          status = ui.chip(
            'You’re ' + (r.readPct || 0) + '% through',
            'wait',
            'eye',
          );
        else status = ui.chip('New', '', '');
      }
      return (
        '<div class="my-pol"><div style="min-width:0"><div class="pol-title"><a href="' +
        MS.link('policies', 'read', p.id) +
        '">' +
        esc(p.title) +
        '</a>' +
        (p.kind === 'pdf' ? '<span class="kind">PDF</span>' : '') +
        '</div>' +
        '<div class="small muted">' +
        (isTodo
          ? (p.require === 'sign' ? 'Read and sign' : 'Read') +
            (p.due ? ' by ' + due(p) : '') +
            '. About ' +
            p.readMins +
            ' min.'
          : 'Signed version ' + r.v + ' on ' + F.date(r.at.slice(0, 10))) +
        '</div>' +
        (isTodo && r.s !== 'n' && p.changeNote
          ? '<div class="small" style="margin-top:4px">What changed: ' +
            esc(p.changeNote) +
            '</div>'
          : '') +
        (status ? '<div style="margin-top:6px">' + status + '</div>' : '') +
        '</div>' +
        '<a class="btn' +
        (isTodo ? ' primary' : ' sm quiet') +
        '" href="' +
        MS.link('policies', 'read', p.id) +
        '">' +
        (isTodo ? (r.s === 'o' ? 'Keep reading' : 'Read') : 'Read again') +
        '</a></div>'
      );
    }
    return (
      '<div class="page narrow">' +
      ui.ph({
        title: 'Policies',
        sub:
          'The rules at ' +
          esc(D.company.name) +
          '. When one changes, it moves back to the top with a note about what changed.',
      }) +
      '<div class="section" data-note="todo"><div class="section-head"><h2>To read' +
      (todo.length ? ' (' + todo.length + ')' : '') +
      '</h2></div>' +
      (todo.length
        ? '<div>' +
          todo
            .map(function (p) {
              return row(p, true);
            })
            .join('') +
          '</div>'
        : ui.empty('You’re up to date', 'Nothing to read or sign right now.')) +
      '</div>' +
      '<div class="section"><div class="section-head"><h2>Signed</h2><span class="sh-sub">' +
      done.length +
      ' policies</span></div><div class="sheet" style="padding:0 18px">' +
      done
        .map(function (p) {
          return row(p, false);
        })
        .join('') +
      '</div></div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ reader */
  function reader(ctx) {
    var p = Q.policy(ctx.p2);
    if (!p)
      return (
        '<div class="page">' +
        ui.empty(
          'Policy not found',
          '',
          '<a class="btn" href="' +
            MS.link('policies') +
            '">Back to policies</a>',
        ) +
        '</div>'
      );
    var me = ctx.me.id;
    var preview = ctx.manager;
    var r = (p.receipts && p.receipts[me]) || null;
    var signed = r && r.s === 's' && r.v === p.version;
    var L = ctx.local;
    if (L.readId !== p.id) {
      L.readId = p.id;
      L.pct = signed ? 100 : (r && r.readPct) || 0;
    }
    var changed =
      r && (r.s === 'old' || (r.s === 'o' && p.version > 1)) && p.changeNote;
    var top =
      '<div class="read-bar" data-note="progress"><a class="btn sm quiet" href="' +
      MS.link('policies') +
      '">' +
      MS.icon('chev-left', 'sm') +
      'Policies</a><div class="meter" role="progressbar" aria-label="How far you’ve read" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
      Math.round(L.pct) +
      '"><span id="read-fill" style="width:' +
      L.pct +
      '%"></span></div><span class="small faint num" id="read-pct">' +
      Math.round(L.pct) +
      '%</span></div>';
    var meta =
      (p.kind === 'pdf'
        ? '<h1 style="font-size:var(--t-xl);margin:6px 0 4px">' +
          esc(p.title) +
          '</h1>'
        : '') +
      '<p class="small muted" style="margin:0 0 16px">Version ' +
      p.version +
      ', ' +
      F.date(p.published) +
      '. About ' +
      p.readMins +
      ' min to read.' +
      (p.due
        ? ' ' +
          (p.require === 'sign' ? 'Sign' : 'Read') +
          ' by ' +
          F.day(p.due) +
          '.'
        : '') +
      '</p>';
    var whatChanged = changed
      ? ui.callout(
          'blue',
          'refresh',
          'What changed in version ' + p.version,
          esc(p.changeNote) + ' The changed part is marked.',
        )
      : '';
    var body =
      p.kind === 'pdf'
        ? '<div class="stack lg">' +
          ui.callout('', 'doc', 'In short', esc(p.summary)) +
          '<div class="stack lg">' +
          pdfPages(p, p.pages) +
          '</div></div>'
        : '<div class="doc-sheet doc">' +
          p.body.replace(
            '<h3>Milk and plant milks',
            changed
              ? '<span class="changed-tag">Changed in v' +
                  p.version +
                  '</span><h3 style="margin-top:4px">Milk and plant milks'
              : '<h3>Milk and plant milks',
          ) +
          '</div>';
    var sign;
    if (preview) {
      sign =
        '<div class="sign locked"><strong>Staff sign here</strong><span class="small muted">They tick that they’ve read and understood it and type their full name. Signing unlocks once they reach the end. Signing is turned off in preview.</span></div>';
    } else if (signed || L.justSigned) {
      var at = L.justSigned || r.at;
      sign =
        '<div class="receipt" data-tour="sign"><strong>' +
        MS.icon('check') +
        ' ' +
        (p.require === 'sign' ? 'Signed' : 'Marked as read') +
        '</strong><span>' +
        F.stamp(at) +
        ', as ' +
        esc(MS.name(me)) +
        ', version ' +
        p.version +
        '.</span><span class="small muted">A copy is kept with your record. If this policy changes you’ll be asked to read it again.</span><a class="btn sm" href="' +
        MS.link('policies') +
        '" style="align-self:flex-start;margin-top:6px">Back to policies</a></div>';
    } else if (MS.readOnly()) {
      sign =
        '<div class="sign locked" data-note="sign"><strong>Signing is paused</strong><span class="small muted">Minishift is paused for ' +
        esc(D.company.name) +
        ', so policies can’t be signed right now. You can still read this one. ' +
        esc(MS.name('tess')) +
        ' can restart it.</span></div>';
    } else {
      var ready = L.pct >= 98;
      sign =
        '<form class="sign' +
        (ready ? '' : ' locked') +
        '" data-submit="sign" data-tour="sign" data-note="sign" id="sign-box">' +
        '<strong style="font-size:var(--t-md)">' +
        (p.require === 'sign' ? 'Sign to say you’ve read it' : 'Mark as read') +
        '</strong>' +
        '<span class="small muted" id="sign-hint">' +
        (ready
          ? 'Questions first? Ask ' +
            esc(MS.name(p.owner)) +
            ' on your next shift.'
          : 'Scroll to the end to ' +
            (p.require === 'sign' ? 'sign' : 'finish') +
            '.') +
        '</span>' +
        (p.require === 'sign'
          ? '<label class="check"><input type="checkbox" id="sign-ok" required' +
            (ready ? '' : ' disabled') +
            '> <span>I’ve read and understood ' +
            esc(p.title) +
            ', version ' +
            p.version +
            ', and I’ll follow it.</span></label>' +
            '<div class="field"><label for="sign-name">Type your full name</label><input class="input sig-name" id="sign-name" autocomplete="name" placeholder="' +
            esc(MS.name(me)) +
            '"' +
            (ready ? '' : ' disabled') +
            ' required></div>'
          : '') +
        '<div class="row"><button class="btn primary lg" type="submit" id="sign-btn"' +
        (ready ? '' : ' disabled') +
        '>' +
        (p.require === 'sign' ? 'Sign' : 'Mark as read') +
        '</button></div>' +
        '</form>';
    }
    return (
      '<div class="page reader-page">' +
      (preview
        ? '<div class="preview-band">Preview: this is what staff see on their phones.</div>'
        : '') +
      top +
      '<div class="reader">' +
      meta +
      whatChanged +
      (whatChanged ? '<div style="height:14px"></div>' : '') +
      body +
      '<div id="read-end" style="height:1px"></div>' +
      sign +
      '</div></div>'
    );
  }

  function trackReading(ctx, view) {
    var fill = view.querySelector('#read-fill');
    if (!fill) return;
    var pctEl = view.querySelector('#read-pct');
    function update() {
      var end = view.querySelector('#read-end');
      if (!end) return;
      var vr = view.getBoundingClientRect();
      var er = end.getBoundingClientRect();
      var total = view.scrollHeight - view.clientHeight;
      var pct =
        total <= 0
          ? 100
          : Math.min(
              100,
              (view.scrollTop /
                Math.max(1, end.offsetTop - view.clientHeight + 40)) *
                100,
            );
      if (er.top < vr.bottom) pct = 100;
      if (pct > ctx.local.pct) {
        ctx.local.pct = pct;
        fill.style.width = pct + '%';
        if (pctEl) pctEl.textContent = Math.round(pct) + '%';
        if (pct >= 98) unlock(view);
      }
    }
    view.addEventListener('scroll', update, { passive: true });
    setTimeout(update, 60);
  }
  function unlock(view) {
    var box = view.querySelector('#sign-box');
    if (!box || !box.classList.contains('locked')) return;
    box.classList.remove('locked');
    Array.prototype.forEach.call(
      box.querySelectorAll('input, button'),
      function (el) {
        el.disabled = false;
      },
    );
    var h = box.querySelector('#sign-hint');
    if (h)
      h.textContent =
        'You’ve reached the end. Tick the box and type your name to sign.';
  }

  /* ------------------------------------------------------------ editor wiring */
  var savedRange = null;
  function editorEl() {
    return document.getElementById('pol-editor');
  }
  function syncTools() {
    var ed = editorEl();
    if (!ed) return;
    var sel = document.getSelection();
    if (!sel || !sel.anchorNode || !ed.contains(sel.anchorNode)) return;
    ['bold', 'italic', 'underline'].forEach(function (c) {
      var b = document.querySelector('.ed-tools [data-cmd="' + c + '"]');
      var on = false;
      try {
        on = document.queryCommandState(c);
      } catch (e) {
        on = false;
      }
      if (b) b.setAttribute('aria-pressed', String(on));
    });
    var blockSel = document.getElementById('ed-block');
    var node =
      sel.anchorNode.nodeType === 3
        ? sel.anchorNode.parentNode
        : sel.anchorNode;
    var h = node.closest ? node.closest('h2, h3, p, li') : null;
    if (blockSel && h)
      blockSel.value = /H2|H3/.test(h.tagName) ? h.tagName.toLowerCase() : 'p';
    savedRange = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : savedRange;
  }
  document.addEventListener('selectionchange', syncTools);

  function exec(cmd, val) {
    var ed = editorEl();
    if (!ed) return;
    ed.focus();
    if (savedRange) {
      var sel = document.getSelection();
      sel.removeAllRanges();
      sel.addRange(savedRange);
    }
    try {
      document.execCommand(cmd, false, val || null);
    } catch (e) {
      /* a browser without execCommand: the toolbar does nothing rather than break */
    }
    onEdit();
    syncTools();
  }
  var saveTimer;
  function onEdit() {
    var ed = editorEl();
    if (!ed || !MS.ctx) return;
    var L = MS.ctx.local;
    L.html = ed.innerHTML;
    var words = ed.textContent.split(/\s+/).filter(Boolean).length;
    var c = document.getElementById('ed-count');
    if (c)
      c.textContent =
        words +
        ' words, about ' +
        Math.max(1, Math.round(words / 200)) +
        ' min to read';
    var s = document.getElementById('ed-status');
    if (s) s.textContent = 'Saving…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      L.saved = 'Draft saved ' + F.time(D.now.time);
      var s2 = document.getElementById('ed-status');
      if (s2) s2.textContent = L.saved;
    }, 700);
  }

  function publish(ctx, p, kind, title) {
    var L = ctx.local;
    var reSign = true;
    var r = document.querySelector('input[name="resign"]:checked');
    if (r) reSign = r.value === 'yes';
    var noteEl = document.getElementById('pol-note');
    var note = noteEl ? noteEl.value.trim() : '';
    var req =
      (document.querySelector('input[name="req"]:checked') || {}).value ||
      'sign';
    var count = D.people.length;
    var verb =
      p && p.status === 'live'
        ? 'Publish version ' + (p.version + 1)
        : 'Publish';
    MS.modal({
      title: verb + ' of ' + esc(title || 'this policy') + '?',
      sub: count + ' people will get a notification and a notification.',
      body:
        '<ul class="list"><li><span class="li-main"><span class="li-title" style="display:block">' +
        (req === 'sign'
          ? 'Everyone signs by Thu 15 Oct'
          : 'Everyone reads it by Thu 15 Oct') +
        '</span><span class="li-sub">Reminders go 2 days before and on the day.</span></span></li>' +
        (p && p.status === 'live'
          ? '<li><span class="li-main"><span class="li-title" style="display:block">' +
            (reSign ? 'Everyone signs again' : 'Signatures are kept') +
            '</span><span class="li-sub">' +
            (reSign
              ? 'Version ' + p.version + ' signatures stay on record.'
              : 'Staff see the change but don’t sign again.') +
            '</span></span></li>'
          : '') +
        '<li><span class="li-main"><span class="li-title" style="display:block">Added to onboarding for new starters</span></span></li></ul>' +
        (p && p.status === 'live' && !note
          ? ui.callout(
              'wait',
              'info',
              'No note about what changed',
              'Staff will see the new version without an explanation. A sentence helps.',
            )
          : ''),
      foot:
        '<button class="btn" type="button" data-act="close">Not yet</button><button class="btn primary" type="button" data-act="publish-go" data-id="' +
        (p ? p.id : '') +
        '" data-kind="' +
        kind +
        '" data-resign="' +
        reSign +
        '" data-req="' +
        req +
        '">' +
        verb +
        '</button>',
      mount: function () {
        L.pendingNote = note;
        L.pendingTitle = title;
      },
    });
  }

  MS.page('policies', {
    roles: ['admin', 'manager', 'tl', 'employee'],
    title: 'Policies',
    render: function (ctx) {
      var lock = lockedFor(ctx);
      if (lock) return lock;
      var sub = ctx.p1;
      if (sub === 'read') return reader(ctx);
      if (ctx.manager) {
        if (MS.readOnly() && /new|write|upload/.test(sub || ''))
          return library(ctx);
        if (sub === 'new') return chooser(ctx);
        if (sub === 'write') return editor(ctx);
        if (sub === 'upload') return upload(ctx);
        if (sub === 'receipts' || sub === 'versions' || sub === 'text')
          return receipts(ctx);
        return library(ctx);
      }
      return staffList(ctx);
    },
    mount: function (ctx, view) {
      trackReading(ctx, view);
      var ed = view.querySelector('#pol-editor');
      if (ed) {
        ed.addEventListener('input', onEdit);
        var bar = view.querySelector('.ed-tools');
        bar.addEventListener('mousedown', function (e) {
          if (e.target.closest('.tb')) e.preventDefault();
        });
      }
      var drop = view.querySelector('#drop');
      if (drop) {
        ['dragenter', 'dragover'].forEach(function (ev) {
          drop.addEventListener(ev, function (e) {
            e.preventDefault();
            drop.classList.add('over');
          });
        });
        ['dragleave', 'drop'].forEach(function (ev) {
          drop.addEventListener(ev, function () {
            drop.classList.remove('over');
          });
        });
        drop.addEventListener('drop', function (e) {
          e.preventDefault();
          var f =
            e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          if (f) takeFile(ctx, f);
        });
      }
      if (ctx.p1 === 'receipts' && MS.tour) MS.tour.mark('receipts-seen');
    },
    actions: {
      'tour-policy': function () {
        if (MS.tour) MS.tour.mark('policy-started');
      },
      tab: function (ctx, el, e) {
        e.preventDefault();
        ctx.local.tab = el.getAttribute('data-v');
        MS.render();
      },
      rf: function (ctx, el) {
        ctx.local.rf = el.getAttribute('data-v');
        MS.render();
      },
      compare: function (ctx) {
        ctx.local.compare = !ctx.local.compare;
        MS.render();
      },
      export: function () {
        MS.toast(
          'In the product this downloads a CSV of every step, with times and versions',
        );
      },
      remind: function (ctx, el) {
        var p = Q.policy(el.getAttribute('data-id'));
        var id = el.getAttribute('data-person');
        p.receipts[id].reminded = NOW;
        p.receipts[id].remindedNow = true;
        MS.render();
        MS.toast('Reminder sent to ' + MS.first(id));
      },
      'remind-all': function (ctx, el) {
        var p = Q.policy(el.getAttribute('data-id'));
        var n = 0;
        Object.keys(p.receipts).forEach(function (id) {
          if (p.receipts[id].s !== 's') {
            p.receipts[id].reminded = NOW;
            p.receipts[id].remindedNow = true;
            n += 1;
          }
        });
        MS.render();
        MS.toast('Reminder sent to ' + n + ' people by notification and email');
      },
      fmt: function (ctx, el) {
        var cmd = el.getAttribute('data-cmd');
        if (cmd === 'link') {
          var sel = document.getSelection();
          savedRange =
            sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : savedRange;
          var keep = savedRange;
          MS.modal({
            title: 'Add a link',
            body: '<div class="field"><label for="link-url">Web address</label><input class="input" id="link-url" type="url" placeholder="https://www.fairwork.gov.au" autofocus></div><p class="small muted">Select some text first. The link opens in a new tab for staff.</p>',
            foot: '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="link-go">Add link</button>',
            mount: function () {
              savedRange = keep;
            },
          });
          return;
        }
        if (cmd === 'important') {
          exec(
            'insertHTML',
            '<div class="important"><p>Write the important part here.</p></div><p><br></p>',
          );
          return;
        }
        exec(cmd);
      },
      'link-go': function () {
        var url = (document.getElementById('link-url') || {}).value || '';
        MS.closeLayer();
        if (!/^https?:\/\//.test(url))
          url = 'https://' + url.replace(/^\/*/, '');
        exec('createLink', url);
      },
      block: function (ctx, el) {
        exec('formatBlock', '<' + el.value + '>');
      },
      title: function (ctx, el) {
        ctx.local.title = el.value;
      },
      aud: function (ctx, el) {
        ctx.local.aud = el.value;
        var box = document.getElementById('aud-some');
        if (box) box.hidden = el.value !== 'some';
      },
      req: function (ctx, el) {
        ctx.local.req = el.value;
      },
      noop: function () {},
      preview: function (ctx) {
        var title = ctx.local.title || 'Untitled policy';
        MS.modal({
          title: 'Preview',
          sub: 'How it looks on a phone',
          body:
            '<div style="max-width:360px;margin:0 auto;border:8px solid var(--frame);border-radius:28px;padding:18px 16px;background:var(--ground);max-height:520px;overflow:auto"><div class="doc" style="font-size:16px"><h1 style="font-size:24px">' +
            esc(title) +
            '</h1>' +
            (ctx.local.html || '<p class="faint">Nothing written yet.</p>') +
            '</div><div class="sign locked" style="margin-top:16px"><strong>Sign to say you’ve read it</strong><span class="small muted">Unlocks at the end</span></div></div>',
          foot: '<button class="btn" type="button" data-act="close">Back to editing</button>',
        });
      },
      'publish-pol': function (ctx, el) {
        var id = el.getAttribute('data-id');
        var p = id ? Q.policy(id) : null;
        var title = (document.getElementById('ed-title') || {}).value || '';
        if (!title.trim()) {
          MS.toast('Add a title before publishing');
          var t = document.getElementById('ed-title');
          if (t) t.focus();
          return;
        }
        publish(ctx, p, 'written', title);
      },
      'publish-pdf': function (ctx) {
        var t =
          (document.getElementById('pdf-title') || {}).value ||
          (ctx.local.file && ctx.local.file.title);
        publish(ctx, ctx.p2 ? Q.policy(ctx.p2) : null, 'pdf', t);
      },
      'publish-go': function (ctx, el) {
        var id = el.getAttribute('data-id');
        var kind = el.getAttribute('data-kind');
        var reSign = el.getAttribute('data-resign') === 'true';
        var req = el.getAttribute('data-req');
        var L = ctx.local;
        var p = id ? Q.policy(id) : null;
        var receipts = {};
        D.people.forEach(function (person) {
          receipts[person.id] = { s: 'n', sent: NOW };
        });
        if (p && p.status === 'live') {
          var old = p.receipts;
          p.version += 1;
          p.published = D.now.date;
          p.updatedBy = ctx.me.id;
          p.changeNote = L.pendingNote || p.changeNote;
          if (p.kind === 'pdf') {
            if (L.file) {
              p.file = L.file.name;
              p.size = L.file.size;
              p.pages = L.file.pages || p.pages;
            }
            p.summary =
              (document.getElementById('pdf-sum') || {}).value || p.summary;
          } else {
            p.body = '<h1>' + esc(L.pendingTitle) + '</h1>' + (L.html || '');
          }
          p.history.unshift({
            v: p.version,
            date: D.now.date,
            by: ctx.me.id,
            note: L.pendingNote || 'Updated.',
            reSign: reSign,
          });
          if (reSign) {
            Object.keys(old).forEach(function (k) {
              receipts[k] =
                old[k].s === 's'
                  ? { s: 'old', v: old[k].v, at: old[k].at, sent: NOW }
                  : { s: 'n', sent: NOW };
            });
            p.receipts = receipts;
          }
        } else if (p) {
          p.status = 'live';
          p.version = 1;
          p.published = D.now.date;
          p.due = '2026-10-15';
          p.title = L.pendingTitle;
          p.body = '<h1>' + esc(L.pendingTitle) + '</h1>' + (L.html || '');
          p.require = req;
          p.receipts = receipts;
          p.history = [
            {
              v: 1,
              date: D.now.date,
              by: ctx.me.id,
              note: 'First version.',
              reSign: true,
            },
          ];
        } else {
          p = {
            id: 'new' + D.policies.length,
            title: L.pendingTitle || 'Untitled policy',
            kind: kind,
            version: 1,
            status: 'live',
            audience:
              L.aud === 'new'
                ? 'New starters'
                : L.aud === 'some'
                  ? 'Some positions'
                  : 'Everyone',
            require: req,
            published: D.now.date,
            due: '2026-10-15',
            owner: ctx.me.id,
            updatedBy: ctx.me.id,
            body:
              kind === 'written'
                ? '<h1>' + esc(L.pendingTitle) + '</h1>' + (L.html || '')
                : null,
            pages: L.file ? L.file.pages || 4 : 0,
            summary: (document.getElementById('pdf-sum') || {}).value || '',
            readMins: 3,
            receipts: receipts,
            history: [
              {
                v: 1,
                date: D.now.date,
                by: ctx.me.id,
                note: 'First version.',
                reSign: true,
              },
            ],
          };
          D.policies.unshift(p);
        }
        L.key = null;
        L.file = null;
        MS.closeLayer();
        location.hash = MS.link('policies', 'receipts', p.id).slice(1);
        MS.toast('Published. ' + D.people.length + ' people notified.');
      },
      'sample-pdf': function (ctx) {
        ctx.local.file = {
          name: 'Brew-and-Co-Food-Safety-Plan.pdf',
          size: '2.1 MB',
          pages: 6,
          title: 'Food safety plan',
          summary:
            'Temperatures for the cool room and bain-marie, how we label and store food, and the cleaning schedule for the kitchen.',
        };
        MS.render();
      },
      'clear-pdf': function (ctx) {
        ctx.local.file = null;
        MS.render();
      },
      pdf: function (ctx, el) {
        var f = el.files && el.files[0];
        if (f) takeFile(ctx, f);
      },
      sign: function (ctx) {
        var p = Q.policy(ctx.p2);
        var me = ctx.me.id;
        var nameEl = document.getElementById('sign-name');
        var ok = document.getElementById('sign-ok');
        if (p.require === 'sign') {
          if (ok && !ok.checked) {
            MS.toast('Tick the box to say you’ve read and understood it');
            return;
          }
          var typed = (nameEl && nameEl.value.trim().toLowerCase()) || '';
          if (typed !== MS.name(me).toLowerCase()) {
            MS.toast(
              'Type your full name as it appears on your profile: ' +
                MS.name(me),
            );
            if (nameEl) nameEl.focus();
            return;
          }
        }
        var prev = p.receipts[me] || {};
        p.receipts[me] = {
          s: 's',
          v: p.version,
          at: NOW,
          opened: prev.at || NOW,
          secs: (prev.secs || 0) + 160,
          device: 'Phone',
        };
        ctx.local.justSigned = NOW;
        MS.render();
        MS.toast(p.require === 'sign' ? 'Signed' : 'Marked as read');
        if (MS.tour) MS.tour.mark('policy-signed');
      },
    },
    notes: function (ctx) {
      var sub = ctx.p1;
      var p = ctx.p2 ? Q.policy(ctx.p2) : null;
      var list;
      if (!MS.planHas('hr')) {
        return [
          {
            at: '.sheet',
            title: 'Locked features explain themselves',
            body: 'On Small or the trial, Policies says what Pro adds and what it costs. The owner gets a button to compare plans; everyone else is told who to ask, instead of meeting a dead end.',
          },
        ];
      }
      if (MS.readOnly() && ctx.manager && sub !== 'read') {
        return [
          {
            at: '.ph',
            title: 'Paused, not gone',
            body: 'A cancelled account keeps every policy and signature readable, because they are the business’s records. Writing, publishing and reminders are hidden until the subscription restarts.',
          },
          {
            at: '.rbar, [data-note="summary"]',
            title: 'Records stay complete',
            body: 'Read receipts and versions are still there to show an inspector or settle a dispute, even while nothing can change.',
          },
        ];
      }
      if (sub === 'read') {
        if (ctx.manager)
          return [
            {
              at: '.preview-band',
              title: 'Preview what staff see',
              body: 'Managers can open any policy as staff see it, on a phone-sized page with the signing step switched off.',
            },
          ];
        var r = p && p.receipts ? p.receipts[ctx.me.id] : null;
        list = [
          {
            at: '[data-note="progress"]',
            title: 'Reading progress is the read receipt',
            body: 'The bar fills as you scroll. Reaching the end is recorded separately from opening, so a manager can tell someone who opened a policy for ten seconds from someone who read it.',
          },
          p && p.kind === 'pdf'
            ? {
                at: '.pdf-page',
                title: 'PDFs shown page by page',
                body: 'Each page fits the width of the phone, under a two-line summary. Nobody has to pinch and pan around a document to find out what it\u2019s about.',
              }
            : {
                at: '.doc-sheet',
                title: 'Documents are set in a serif',
                body: 'Policy text uses Source Serif, a typeface made for long reading. Everything else in the product uses Archivo. A policy should look like a document you are agreeing to, not like another screen of the app.',
              },
          r &&
            (r.s === 'old' || (r.s === 'o' && p.version > 1)) &&
            p.kind !== 'pdf' && {
              at: '.changed-tag',
              title: 'Show what changed, not just that it changed',
              body: 'When a policy is updated, the reader opens with the manager\u2019s note and marks the changed section. People who signed the last version only need to check that part.',
            },
          r && r.s === 's' && p && r.v === p.version
            ? {
                at: '.receipt',
                title: 'A receipt, not just a tick',
                body: 'After signing, the page shows when, as whom and which version. The same record is what the manager sees.',
              }
            : {
                at: '[data-note="sign"]',
                title: 'Sign at the end, with a typed name',
                body: 'Signing unlocks when you reach the end. A tick plus a typed full name is clearer than a single "I agree" button, and gives a stronger record if there is ever a dispute.',
              },
        ];
      } else if (!ctx.manager) {
        list = [
          {
            at: '[data-note="todo"]',
            title: 'A to-do list, not a library',
            body: 'Staff don\u2019t browse policies. They need to know what to read, by when, and how long it takes. Signed policies sit underneath for when someone wants to check a rule.',
          },
        ];
      } else if (sub === 'new') {
        list = [
          {
            at: '[data-note="choose"]',
            title: 'Two ways in, one result',
            body: 'Writing here and uploading a PDF lead to the same publish settings and the same read receipts. Owners with a policy in Word can export a PDF and be done in a minute.',
          },
        ];
      } else if (sub === 'write') {
        list = [
          {
            at: '[data-note="toolbar"]',
            title: 'Only the formatting a policy needs',
            body: 'Headings, lists, links, an Important box and a divider. No fonts or colours to pick, so every policy reads the same way on a phone.',
          },
          {
            at: '.ed-body',
            title: 'The editor looks like the result',
            body: 'You write on the same serif page that staff read. There is no separate preview mode to keep switching to. The phone preview is there for checking length.',
          },
          {
            at: '[data-note="settings"]',
            title: 'Publish settings sit beside the text',
            body: 'Who it\u2019s for, read or sign, the due date and reminders are decided before publishing, so nobody publishes a policy and then has to chase everyone by hand.',
          },
          p &&
            p.status === 'live' && {
              at: '[data-note="resign"]',
              title: 'Re-sign, or keep signatures',
              body: 'Changing a rule needs fresh signatures. Fixing a typo shouldn\u2019t send 17 people a notification. The author chooses, and old signatures stay on record against their version.',
            },
        ];
      } else if (sub === 'upload') {
        list = [
          !ctx.local.file && {
            at: '[data-note="drop"]',
            title: 'Bring the PDF you already have',
            body: 'Many owners already have policies from an HR adviser or the Fair Work Ombudsman. Uploading keeps the original document intact.',
          },
          ctx.local.file && {
            at: '[data-note="summary"]',
            title: 'A summary for small screens',
            body: 'PDFs are hard to read on a phone. A two-line summary above the pages tells people what they are about to read.',
          },
          {
            at: '[data-note="settings"]',
            title: 'Same settings as a written policy',
            body: 'Audience, read or sign, due date and reminders work the same way for a PDF, so nobody has to learn two systems.',
          },
          p &&
            p.status === 'live' && {
              at: '[data-note="resign"]',
              title: 'Replacing a PDF is a new version',
              body: 'The old file and its signatures stay on record. The author chooses whether everyone signs again.',
            },
        ];
      } else if (sub === 'receipts' || sub === 'versions' || sub === 'text') {
        list = [
          {
            at: '[data-note="summary"]',
            title: 'One number first',
            body: 'The question a manager brings here is how many people have signed. The bar underneath splits the rest into opened and not opened, because they need different follow-ups.',
          },
          sub === 'receipts' && {
            at: '[data-note="receipts"]',
            title: 'Four steps, not one tick',
            body: 'Sent, opened, read to the end and signed are each recorded with a time and device. "I never saw that policy" can be answered with what actually happened.',
          },
          sub === 'receipts' && {
            at: '.rc summary',
            title: 'The full trail is one click away',
            body: 'The table stays short. Selecting a name opens that person\u2019s trail, including reminders.',
          },
          sub === 'versions' && {
            at: '[data-note="versions"]',
            title: 'Every version stays on record',
            body: 'Each version keeps its note, who published it and whether everyone signed again, so a signature can always be matched to the exact text that was signed.',
          },
          sub === 'text' && {
            at: '.reader',
            title: 'The text as published',
            body: 'Managers can check the current wording without opening the editor and risking a stray change.',
          },
        ];
      } else {
        list = [
          {
            at: '[data-note="attn"]',
            title: 'The one thing to do first',
            body: 'The page leads with the policy that needs chasing, and the button to chase it, before the full list.',
          },
          {
            at: '.rbar',
            title: 'Three states told apart by pattern',
            body: 'Signed is solid, opened-but-not-signed is striped and not opened is empty. They stay distinguishable for people who can\u2019t tell green from amber.',
          },
          {
            at: '[data-tour="new-policy"]',
            title: 'Managers can publish, not only owners',
            body: 'The current HR spec makes publishing admin-only. This design lets managers publish too, which needs the role check on POST /hr/policies widened.',
          },
        ];
      }
      return list.filter(Boolean);
    },
  });

  function takeFile(ctx, f) {
    if (!/pdf$/i.test(f.name) && f.type !== 'application/pdf') {
      MS.toast('That isn’t a PDF. Choose a file that ends in .pdf');
      return;
    }
    var kb = f.size / 1024;
    ctx.local.file = {
      name: f.name,
      size: kb > 1024 ? (kb / 1024).toFixed(1) + ' MB' : Math.round(kb) + ' KB',
      pages: 0,
      title: f.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' '),
      summary: '',
    };
    MS.render();
  }
})();
