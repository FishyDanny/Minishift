/* Training. A library of short videos anyone on the team can film on their
   phone. Staff see what is required of them first, then everything else by
   topic. Managers check staff uploads before they go live, decide what is
   required for whom, and see who has watched what. Playback is simulated
   (about eight seconds end to end) unless the video was uploaded in this
   session with a real file, which plays in a real <video>. */
(function () {
  'use strict';
  var MS = window.MS;
  var D = MS.data;
  var F = MS.fmt;
  var Q = MS.q;
  var ui = MS.ui;
  var esc = MS.esc;

  MS.css(
    'training',
    [
      /* typographic posters: the title on an avatar tint, sized to the poster */
      '.tr-poster{position:relative;display:block;width:100%;aspect-ratio:16/9;border-radius:var(--r-2);overflow:hidden;container-type:inline-size;background:var(--av-1);color:var(--ink)}',
      '.tr-poster.tone-2{background:var(--av-2)}',
      '.tr-poster.tone-3{background:var(--av-3)}',
      '.tr-poster.tone-4{background:var(--av-4)}',
      '.tr-poster.tone-5{background:var(--av-5)}',
      '.tr-p-topic{position:absolute;left:6cqi;top:5.5cqi;right:20cqi;font-size:clamp(11px,4.4cqi,17px);font-weight:650;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2}',
      '.tr-p-title{position:absolute;left:6cqi;right:19cqi;bottom:6.5cqi;font-weight:800;font-stretch:62%;font-size:clamp(13px,10.6cqi,60px);line-height:.94;letter-spacing:-.01em;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-wrap:balance}',
      '.tr-p-mins{position:absolute;right:4.5cqi;bottom:6.5cqi;background:var(--ink);color:var(--sheet);font-size:clamp(10.5px,4.1cqi,15px);font-weight:700;line-height:1;padding:.34em .45em;border-radius:3px;font-variant-numeric:tabular-nums}',
      '.tr-p-done{position:absolute;right:4.5cqi;top:4.5cqi;width:max(20px,8cqi);height:max(20px,8cqi);border-radius:50%;background:var(--go);color:var(--sheet);display:grid;place-items:center}',
      '.tr-p-done svg.i{width:62%;height:62%;stroke-width:3;vertical-align:0}',
      '.tr-p-prog{position:absolute;left:0;right:0;bottom:0;height:max(4px,1.5cqi);background:var(--rule-2)}',
      '.tr-p-prog span{display:block;height:100%;background:var(--ink)}',
      '@container (max-width:200px){.tr-p-mins,.tr-p-topic{display:none}.tr-p-title{right:6cqi}}',
      /* library */
      '.tr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(228px,1fr));gap:26px 20px}',
      '.tr-vid{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;align-content:start;text-decoration:none;color:inherit;min-width:0}',
      '.tr-vid:hover .tr-v-title{text-decoration:underline;text-decoration-color:var(--ink);text-underline-offset:3px}',
      '.tr-v-text{display:flex;flex-direction:column;gap:2px;min-width:0}',
      '.tr-v-title{font-weight:650;line-height:1.3}',
      '.tr-v-by{font-size:var(--t-sm);color:var(--ink-2)}',
      '.tr-v-meta{display:flex;gap:6px 10px;flex-wrap:wrap;align-items:center;margin-top:5px;font-size:var(--t-sm);color:var(--ink-3)}',
      '.tr-v-meta .tr-ok{color:var(--go);font-weight:600}',
      '.tr-req{margin-bottom:36px}',
      '.tr-hero{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:22px;align-items:center;padding:16px;border:1px solid var(--rule-2);border-radius:var(--r-3);background:var(--sheet)}',
      '.tr-hero + .tr-hero{margin-top:12px}',
      '.tr-hero-media{display:block;min-width:0}',
      '.tr-hero-text{display:flex;flex-direction:column;gap:6px;align-items:flex-start;min-width:0}',
      '.tr-hero-text h3{font-size:var(--t-lg)}',
      '.tr-hero-text h3 a{text-decoration:none}',
      '.tr-hero-text .btn{margin-top:6px}',
      '.tr-alldone{display:flex;gap:10px;align-items:flex-start;color:var(--ink-2)}',
      '.tr-alldone svg.i{color:var(--go);margin-top:2px}',
      '.tr-tools{display:flex;gap:12px;align-items:center;margin-bottom:22px}',
      '.tr-topics{flex:1 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none}',
      '.tr-topics .seg{white-space:nowrap}',
      '.tr-search{position:relative;flex:none;width:240px}',
      '.tr-search svg.i{position:absolute;left:11px;top:12px;color:var(--ink-3)}',
      '.tr-search .input{padding-left:34px}',
      '.tr-group{display:grid;grid-template-columns:170px minmax(0,1fr);gap:14px 24px;padding:22px 0 26px;border-top:1px solid var(--rule)}',
      '.tr-group .section-head{flex-direction:column;align-items:flex-start;justify-content:flex-start;align-self:start;gap:2px}',
      '.tr-group .section-head h2{font-size:var(--t-md)}',
      '.tr-grid .tr-p-topic{display:none}',
      '.tr-side .who,.tr-rv .who{display:flex;align-items:center;gap:10px;min-width:0}',
      '.tr-mine{margin-bottom:36px}',
      '.list > li.tr-row{display:grid;grid-template-columns:120px minmax(0,1fr) auto;gap:14px;align-items:center}',
      '.tr-row > a{display:block;min-width:0}',
      '.tr-row .tr-poster{border-radius:var(--r-1)}',
      /* player */
      '.tr-player{border:1px solid var(--rule);border-radius:var(--r-3);overflow:hidden;background:var(--sheet)}',
      '.tr-frame{position:relative;container-type:inline-size}',
      '.tr-frame .tr-poster{border-radius:0}',
      '.tr-now{position:absolute;left:3%;top:4.5%;max-width:72%;background:var(--sheet);color:var(--ink);font-weight:650;font-size:var(--t-sm);line-height:1.3;padding:4px 9px;border-radius:var(--r-1);display:none}',
      '.tr-player.started .tr-now{display:block}',
      '.tr-player.started .tr-p-topic{visibility:hidden}',
      '.tr-big{position:absolute;right:4.5cqi;bottom:6cqi;width:clamp(44px,11cqi,72px);height:clamp(44px,11cqi,72px);border-radius:50%;border:0;background:var(--ink);color:var(--sheet);display:grid;place-items:center;box-shadow:var(--shadow-pop)}',
      '.tr-big svg.i{width:40%;height:40%;vertical-align:0}',
      '.tr-big:focus-visible{outline:3px solid var(--ink);outline-offset:3px}',
      '.tr-player.playing .tr-big{display:none}',
      '.tr-ctl{display:flex;align-items:center;gap:10px;padding:4px 14px 4px 4px;border-top:1px solid var(--rule)}',
      '.tr-pp{width:44px;height:44px}',
      '.tr-time{flex:none;font-size:var(--t-sm);color:var(--ink-2);white-space:nowrap}',
      '.tr-track{position:relative;flex:1;height:30px;min-width:70px;margin:0 7px;cursor:pointer;border-radius:var(--r-1)}',
      '.tr-rail{position:absolute;left:0;right:0;top:12px;height:6px;border-radius:3px;background:var(--sheet-3);overflow:hidden}',
      '.tr-seen span{position:absolute;top:0;bottom:0;background:var(--rule-2)}',
      '.tr-fill{position:absolute;left:0;top:0;bottom:0;background:var(--ink);transition:width 100ms linear}',
      '.tr-tick{position:absolute;top:0;bottom:0;width:3px;margin-left:-1px;background:var(--sheet)}',
      '.tr-knob{position:absolute;top:8px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:var(--ink);box-shadow:0 0 0 2px var(--sheet);transition:left 100ms linear}',
      '.tr-pct{flex:none;font-size:var(--t-sm);white-space:nowrap;color:var(--ink-2)}',
      '.tr-pct.done{color:var(--go);font-weight:650}',
      '.tr-video{display:block;width:100%;aspect-ratio:16/9;background:var(--sheet-3)}',
      /* watch */
      '.tr-watch{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:32px;align-items:start}',
      '.tr-w-title{font-size:var(--t-xl);margin-top:18px}',
      '.tr-w-meta{color:var(--ink-3);font-size:var(--t-sm);margin-top:6px}',
      '.tr-w-desc{margin-top:12px;max-width:64ch;font-size:var(--t-md);color:var(--ink-2)}',
      '.tr-side{display:flex;flex-direction:column;min-width:0}',
      '.tr-side > *{padding:18px 0;border-top:1px solid var(--rule)}',
      '.tr-side > *:first-child{border-top:0;padding-top:2px}',
      '.tr-side h3{font-size:var(--t-base);font-stretch:90%;margin-bottom:8px}',
      '.tr-chaps li + li{margin-top:2px}',
      '.tr-chaps button{display:grid;grid-template-columns:42px minmax(0,1fr);gap:8px;width:100%;text-align:left;border:0;background:none;padding:7px 8px;border-radius:var(--r-1);color:var(--ink)}',
      '.tr-chaps button:hover{background:var(--sheet-3)}',
      '.tr-c-time{color:var(--ink-3);font-variant-numeric:tabular-nums}',
      '.tr-chaps button[aria-current="true"] .tr-c-label{background:var(--hi);color:var(--hi-ink);border-radius:2px;padding:0 3px;margin:0 -3px;box-decoration-break:clone;-webkit-box-decoration-break:clone}',
      '.tr-cov{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;margin-bottom:8px;color:var(--ink-2)}',
      '.tr-cov-n{font-size:var(--t-2xl);font-weight:800;font-stretch:70%;color:var(--ink);line-height:1}',
      '.tr-cmt{display:grid;grid-template-columns:28px minmax(0,1fr);gap:10px;padding:10px 0;border-bottom:1px solid var(--rule)}',
      '.tr-cmt:first-child{padding-top:2px}',
      '.tr-cmt-who{font-size:var(--t-sm)}',
      '.tr-cmt-who strong{font-weight:650}',
      '.tr-cmt-who .faint{margin-left:6px;font-size:var(--t-xs)}',
      '.tr-cmt-form{display:flex;flex-direction:column;gap:8px;margin-top:12px}',
      '.tr-cmt-form .textarea{min-height:76px}',
      '.tr-quiz-opts{display:flex;flex-direction:column;gap:8px;margin-top:12px}',
      '.tr-quiz-opts button{text-align:left;justify-content:flex-start;height:auto;min-height:40px;padding:8px 12px;white-space:normal}',
      '.tr-quiz-opts button[aria-pressed="true"]{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}',
      /* upload */
      '.tr-up{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:32px;align-items:start}',
      '.tr-up-form{grid-column:1;grid-row:1;display:flex;flex-direction:column;gap:20px}',
      '.tr-tips{grid-column:2;grid-row:1;position:sticky;top:0}',
      '.tr-tips h2{font-size:var(--t-md);margin-bottom:6px}',
      '.tr-tip-list li{padding:10px 0;border-top:1px solid var(--rule);font-size:var(--t-sm);color:var(--ink-2)}',
      '.tr-tip-list li:first-child{border-top:0}',
      '.tr-tip-list strong{display:block;color:var(--ink);font-size:var(--t-base);font-weight:650}',
      '.tr-drop{display:flex;gap:14px;align-items:center;flex-wrap:wrap;border:1.5px dashed var(--rule-2);border-radius:var(--r-3);padding:20px;background:var(--sheet-2);cursor:pointer}',
      '.tr-drop:hover{border-color:var(--ink-3)}',
      '.tr-drop:focus-within{outline:2px solid var(--ink);outline-offset:2px}',
      '.tr-drop .grow strong{font-size:var(--t-md)}',
      '.tr-drop.bad{border-color:var(--pen)}',
      '.tr-preview{display:flex;flex-direction:column;gap:10px}',
      '.tr-preview .tr-poster,.tr-preview .tr-video{border-radius:var(--r-2);max-width:520px}',
      '.tr-fs{border:0;padding:0;margin:0;min-width:0}',
      '.tr-fs legend{font-weight:600;font-size:var(--t-sm);padding:0;margin-bottom:4px}',
      '.tr-fs .f-hint{font-size:var(--t-sm);color:var(--ink-3);margin-bottom:10px}',
      '.tr-chap-row{display:grid;grid-template-columns:84px minmax(0,1fr) 40px;gap:8px;align-items:center;margin-bottom:8px}',
      '.tr-chap-row .icon-btn{width:40px;height:40px}',
      '.tr-pick-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;max-width:620px}',
      '.tr-pick{display:block;border:2px solid transparent;border-radius:var(--r-3);padding:3px;cursor:pointer;min-width:0}',
      '.tr-pick:has(input:checked){border-color:var(--ink)}',
      '.tr-pick:focus-within{outline:2px solid var(--ink);outline-offset:2px}',
      '.tr-pick-l{display:block;font-size:var(--t-xs);color:var(--ink-2);margin:4px 2px 0}',
      '.tr-err{color:var(--pen);font-size:var(--t-sm);font-weight:600}',
      '.tr-up-form .input.bad,.tr-up-form .textarea.bad{border-color:var(--pen)}',
      '.tr-sub-fields{display:flex;flex-direction:column;gap:12px;padding:14px 0 0 28px}',
      '.tr-who-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
      '.tr-submit{display:flex;gap:10px 14px;align-items:center;flex-wrap:wrap;padding-top:4px}',
      /* review */
      '.tr-rv{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:22px;padding:20px;border:1px solid var(--rule);border-radius:var(--r-3);background:var(--sheet)}',
      '.tr-rv + .tr-rv{margin-top:16px}',
      /* the queue is its own container, so each card stacks whenever it gets narrow (design notes open, small laptops) */
      '.tr-queue{container-type:inline-size}',
      '@container (max-width:640px){.tr-rv{grid-template-columns:minmax(0,1fr);padding:16px;gap:14px}.tr-rv-media{max-width:420px}}',
      '.tr-rv-media{min-width:0}',
      '.tr-rv h2{font-size:var(--t-lg);margin-bottom:10px}',
      '.tr-dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 16px;margin:14px 0 0;font-size:var(--t-sm)}',
      '.tr-dl dt{color:var(--ink-3)}',
      '.tr-dl dd{margin:0}',
      '.tr-note{margin-top:12px;padding:10px 12px;border-radius:var(--r-2);background:var(--sheet-2);font-size:var(--t-sm)}',
      '.tr-note .tr-note-by{font-weight:650;display:block;margin-bottom:2px}',
      '.tr-rv-acts{margin-top:16px}',
      '.tr-picks{display:flex;gap:6px;flex-wrap:wrap}',
      /* progress */
      '.tr-sum{display:flex;align-items:baseline;gap:12px;margin-bottom:16px;color:var(--ink-2);font-size:var(--t-md)}',
      '.tr-sum > span:last-child{min-width:0}',
      '.tr-sum-big{font-size:var(--t-3xl);font-weight:800;font-stretch:70%;line-height:1;color:var(--ink)}',
      /* positioned, so the visually hidden labels inside the table stay inside its scroll area */
      '.tr-mwrap{position:relative}',
      '.tr-matrix{min-width:880px}',
      '.tr-matrix .tr-m-who{position:sticky;left:0;z-index:1;background:var(--sheet);min-width:210px;font-weight:500;text-align:left;font-size:var(--t-base);color:var(--ink);white-space:normal}',
      '.tr-matrix thead .tr-m-who{background:var(--sheet-2);font-size:var(--t-sm);color:var(--ink-2)}',
      '.tr-matrix .tr-m-col{white-space:normal;min-width:120px;max-width:156px;vertical-align:bottom}',
      '.tr-matrix .tr-m-col a{text-decoration:none;color:var(--ink);font-weight:650;display:block;line-height:1.25}',
      '.tr-matrix .tr-m-col a:hover{text-decoration:underline}',
      '.tr-m-rule{display:block;font-weight:500;color:var(--ink-3);font-size:var(--t-xs);margin-top:3px}',
      '.tr-matrix td{font-size:var(--t-sm);white-space:nowrap}',
      '.tr-m-done{color:var(--go)}',
      '.tr-m-done .num{color:var(--ink-2);margin-left:4px}',
      '.tr-matrix.table tbody tr td.tr-m-na{background:var(--sheet-3);color:var(--ink-3)}',
      '.tr-m-late .num{color:var(--wait);font-weight:650}',
      '.tr-m-over{display:block;color:var(--wait);font-weight:650;font-size:var(--t-xs)}',
      '.tr-matrix tr.tr-m-grp th{background:var(--sheet-2);font-weight:700;color:var(--ink);font-size:var(--t-sm);padding:6px 14px;position:sticky;left:0;text-align:left}',
      '.tr-legend{margin-top:12px}',
      '.tr-legend .tr-sw{width:14px;height:14px;border-radius:2px;background:var(--sheet-3);border:1px solid var(--rule-2);display:inline-block}',
      '.tr-legend .tr-sw.blank{background:var(--sheet)}',
      '@container app (max-width:760px){' +
        '.tr-grid{grid-template-columns:minmax(0,1fr);gap:16px}' +
        '.tr-vid{grid-template-columns:132px minmax(0,1fr);gap:12px;align-items:start}' +
        '.tr-vid .tr-v-meta{margin-top:3px}' +
        '.tr-hero{grid-template-columns:minmax(0,1fr);padding:12px;gap:12px}' +
        '.tr-tools{flex-direction:column;align-items:stretch;gap:10px}' +
        '.tr-group{grid-template-columns:minmax(0,1fr);padding:18px 0 22px}' +
        '.tr-search{width:auto}' +
        '.tr-watch{grid-template-columns:minmax(0,1fr);gap:20px}' +
        '.tr-w-title{font-size:var(--t-lg);margin-top:14px}' +
        '.tr-up{grid-template-columns:minmax(0,1fr);gap:20px}' +
        '.tr-up-form,.tr-tips{grid-column:auto;grid-row:auto}' +
        '.tr-tips{position:static}' +
        '.tr-pick-grid{gap:8px}' +
        '.tr-who-opts{grid-template-columns:minmax(0,1fr)}' +
        '.tr-rv{grid-template-columns:minmax(0,1fr);padding:14px;gap:14px}' +
        '.list > li.tr-row{grid-template-columns:96px minmax(0,1fr);align-items:start}' +
        '.list > li.tr-row > :last-child{grid-column:2}' +
        '.tr-matrix .tr-m-who{min-width:150px}' +
        '.tr-sub-fields{padding-left:0}' +
        '.tr-ctl{gap:6px;padding-right:10px}' +
        '.tr-chaps button{min-height:44px;align-items:center}' +
        '.tr-quiz-opts button{min-height:44px}' +
        '.tr-up-form .link-btn{padding:12px 0}' +
        '.tr-track{height:44px}' +
        '.tr-track .tr-rail{top:19px}' +
        '.tr-track .tr-knob{top:15px}' +
        '.tr-chap-row{grid-template-columns:76px minmax(0,1fr) 44px}' +
        '.tr-chap-row .icon-btn{width:44px;height:44px}' +
        '}',
    ].join('\n'),
  );

  var TODAY = D.now.date;
  var NOW = D.now.date + 'T' + D.now.time;
  var MONTHS = [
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
  ];
  var WHO = ['Everyone', 'Baristas', 'Kitchen', 'Floor'];
  var POSITION_OF = { Baristas: 'Barista', Kitchen: 'Kitchen', Floor: 'Floor' };
  var GROUP_OF = { Barista: 'Baristas', Kitchen: 'Kitchen', Floor: 'Floor' };
  var TONE = { a: 1, b: 2, c: 3, d: 4, e: 5 };
  var STEP = 1.25; /* percent per 100ms tick: the whole video in eight seconds */

  /* page-only fixtures, kept in the closure so they can't collide with shared data */
  var REVIEW_EXTRA = {
    dish: {
      at: '2026-09-30T16:12',
      suggest: 'Kitchen',
      desc: 'How to load the racks so plates come out clean first time, which chemical goes in which drum, and the monthly descale.',
      note: 'Noah asked me how to descale it twice last month, so I filmed it. Could it be required for new kitchen hands?',
    },
    rosetta: {
      at: '2026-10-01T07:15',
      suggest: 'Baristas',
      desc: 'Pour height, the wiggle and pulling through. Filmed on the front machine before open.',
      note: 'First go at filming. Happy to redo it if the angle’s no good.',
    },
  };
  var QUIZ = {
    allergen: {
      q: 'A customer at table 6 tells you they’re coeliac. Where does that go?',
      options: [
        'In the notes field on the docket',
        'On the Allergy button on the till',
        'Tell the kitchen when you drop the docket',
      ],
      answer: 1,
      why: 'The Allergy button prints it in bold on the kitchen docket. A note in the notes field is easy to miss on the pass.',
    },
    milk: {
      q: 'Which milk needs less stretching?',
      options: ['Full cream', 'Oat', 'Skim'],
      answer: 1,
      why: 'Oat foams faster, so stretch it for less time than dairy.',
    },
  };
  var SAMPLE = {
    title: 'Restocking the milk fridge',
    topic: 'Coffee',
    desc: 'What goes where in the milk fridge, how to rotate stock, and the plant milks that run out first on a Saturday.',
    chapters: [
      ['0:00', 'First in, first out'],
      ['1:10', 'Plant milks on the top shelf'],
      ['2:30', 'Writing the order'],
    ],
    dur: '3:24',
  };
  var CHANGE_PICKS = [
    'Please film it in landscape.',
    'There’s a customer in shot at the start.',
    'Could it be under 5 minutes?',
    'The sound is hard to hear over the machine.',
  ];
  var watchedOn = {};
  var uploadCount = 0;
  var engine = { vid: null, timer: null, pid: null };

  /* ------------------------------------------------------------ small helpers */
  function L() {
    MS.local.training = MS.local.training || {};
    return MS.local.training;
  }
  function secsOf(t) {
    var p = String(t || '0:00').split(':');
    return (+p[0] || 0) * 60 + (+p[1] || 0);
  }
  function clock(s) {
    s = Math.max(0, Math.round(s));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function plural(n, word) {
    return n + ' ' + word + (n === 1 ? '' : 's');
  }
  function people(n) {
    return n === 1 ? '1 person' : n + ' people';
  }
  function relWords(d) {
    var n = F.daysFrom(d);
    if (n === 0) return 'today';
    if (n === -1) return 'yesterday';
    return 'on ' + F.day(d);
  }
  function liveVideos() {
    return D.training.filter(function (v) {
      return v.status === 'live';
    });
  }
  function reviewQueue() {
    return D.training.filter(function (v) {
      return v.status === 'review';
    });
  }
  function reviewer() {
    return D.personas.manager;
  }
  function lockedFor() {
    if (MS.planHas('hr')) return '';
    return (
      '<div class="page">' +
      ui.ph({ title: 'Training' }) +
      ui.locked('Training') +
      '</div>'
    );
  }
  function requiredFor(v, pid) {
    if (!v.required) return false;
    var p = MS.person(pid);
    if (!p) return false;
    return (
      v.required.who === 'Everyone' ||
      POSITION_OF[v.required.who] === p.position
    );
  }
  function groupPeople(who) {
    return D.people.filter(function (p) {
      return who === 'Everyone' || POSITION_OF[who] === p.position;
    });
  }
  function whoLabel(who) {
    return (
      {
        Everyone: 'everyone',
        Baristas: 'baristas',
        Kitchen: 'the kitchen',
        Floor: 'floor staff',
      }[who] || String(who).toLowerCase()
    );
  }
  function withinText(within) {
    if (/^By /.test(within)) return 'by ' + within.slice(3);
    if (within === 'First week') return 'in their first week';
    if (within === 'Two weeks') return 'within two weeks';
    return String(within).toLowerCase();
  }
  function ruleSentence(r) {
    var who =
      {
        Everyone: 'Everyone',
        Baristas: 'Baristas',
        Kitchen: 'The kitchen team',
        Floor: 'Floor staff',
      }[r.who] || r.who;
    return (
      who +
      ' watch' +
      (r.who === 'Everyone' ? 'es' : '') +
      ' it ' +
      withinText(r.within) +
      '.' +
      (/^By /.test(r.within)
        ? ' New starters get a week from their first day.'
        : '')
    );
  }
  function ruleShort(r) {
    var who =
      {
        Everyone: 'Everyone',
        Baristas: 'Baristas',
        Kitchen: 'Kitchen',
        Floor: 'Floor',
      }[r.who] || r.who;
    return who + ', ' + withinText(r.within).replace('in their ', '');
  }
  function dueFor(v, pid) {
    if (!v.required) return null;
    var p = MS.person(pid);
    var w = v.required.within || '';
    var m = /(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/.exec(
      w,
    );
    if (m) {
      var d =
        '2026-' +
        String(MONTHS.indexOf(m[2]) + 1).padStart(2, '0') +
        '-' +
        String(+m[1]).padStart(2, '0');
      return p.start > d ? F.addDays(p.start, 7) : d;
    }
    var added = v.added || TODAY;
    var from = p.start > added ? p.start : added;
    return F.addDays(from, /two weeks/i.test(w) ? 14 : 7);
  }
  function dueWords(due) {
    var n = F.daysFrom(due);
    if (n < 0) return 'Overdue since ' + F.short(due);
    if (n === 0) return 'Due today';
    return 'Due ' + F.day(due) + (n <= 14 ? ', in ' + plural(n, 'day') : '');
  }
  function hash(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
    return h;
  }
  /* the day someone finished a video: recorded this session, or a stable made-up date */
  function doneOn(pid, vid) {
    var key = pid + '.' + vid;
    if (watchedOn[key]) return watchedOn[key];
    var v = Q.video(vid);
    var p = MS.person(pid);
    var added = (v && v.added) || TODAY;
    var base = p.start > added ? p.start : added;
    if (base > TODAY) base = F.addDays(TODAY, -4);
    var d = F.addDays(base, (hash(key) % 6) + 1);
    return d > TODAY ? TODAY : d;
  }
  function roleWords(p) {
    var t = p.title.toLowerCase();
    if (t === 'floor' || t === 'floor and bar') return t + ' staff';
    return t;
  }
  function byline(ctx, v) {
    var p = MS.person(v.by);
    if (!p) return '';
    if (v.by === ctx.me.id) return 'Made by <span class="hl">you</span>';
    return v.official
      ? 'From ' + esc(p.first) + ', ' + esc(roleWords(p))
      : 'Made by ' + esc(MS.short(v.by)) + ', ' + esc(roleWords(p));
  }
  function descOf(v) {
    var x = REVIEW_EXTRA[v.id];
    return x && v.status !== 'live'
      ? x.desc
      : x && /Waiting for a manager/.test(v.desc || '')
        ? x.desc
        : v.desc || '';
  }
  function quizOf(v) {
    return v.quiz || QUIZ[v.id] || null;
  }
  function coverage(v) {
    var group = D.people.filter(function (p) {
      return v.required ? requiredFor(v, p.id) : true;
    });
    var done = group.filter(function (p) {
      return Q.watched(p.id, v.id) >= 100;
    }).length;
    return { done: done, of: group.length };
  }
  function uploadAllowed(ctx) {
    if (MS.readOnly()) return false;
    return ctx.manager || D.rules.allowStaffVideos;
  }
  /* decided with the owner: once someone has had this many videos approved, their next ones skip review */
  function approvedCount(pid) {
    return D.training.filter(function (v) {
      return v.by === pid && !v.official && v.status === 'live';
    }).length;
  }
  function trusted(pid) {
    return (
      D.rules.trustedAfter > 0 && approvedCount(pid) >= D.rules.trustedAfter
    );
  }

  /* ------------------------------------------------------------ poster */
  function poster(v, opts) {
    opts = opts || {};
    var w = opts.pid ? Q.watched(opts.pid, v.id) : 0;
    var done =
      opts.pid && w >= 100
        ? '<span class="tr-p-done">' + MS.icon('check') + '</span>'
        : '';
    var prog =
      opts.pid && w > 0 && w < 100
        ? '<span class="tr-p-prog"><span style="width:' +
          w +
          '%"></span></span>'
        : '';
    return (
      '<span class="tr-poster tone-' +
      (TONE[v.tone] || 1) +
      (opts.cls ? ' ' + opts.cls : '') +
      '" aria-hidden="true">' +
      '<span class="tr-p-topic">' +
      esc(v.topic) +
      '</span>' +
      '<span class="tr-p-title">' +
      esc(v.title) +
      '</span>' +
      (opts.noMins
        ? ''
        : '<span class="tr-p-mins">' + esc(v.mins) + '</span>') +
      done +
      prog +
      '</span>'
    );
  }

  /* ------------------------------------------------------------ player */
  function chapterPcts(v) {
    var total = secsOf(v.mins) || 1;
    return (v.chapters || []).map(function (c) {
      return Math.min(100, (secsOf(c[0]) / total) * 100);
    });
  }
  function chapterAt(v, pos) {
    var i = 0;
    chapterPcts(v).forEach(function (p, k) {
      if (pos >= p - 0.01) i = k;
    });
    return i;
  }
  function covCount(cov) {
    var n = 0;
    for (var i = 0; i < 100; i++) if (cov && cov[i]) n += 1;
    return n;
  }
  function seenRuns(cov) {
    var out = '';
    var start = -1;
    for (var i = 0; i <= 100; i++) {
      var on = i < 100 && cov && cov[i];
      if (on && start < 0) start = i;
      if (!on && start >= 0) {
        out +=
          '<span style="left:' +
          start +
          '%;width:' +
          (i - start) +
          '%"></span>';
        start = -1;
      }
    }
    return out;
  }
  function initialisePlayer(ctx, v, record) {
    var S = ctx.local;
    S.pos = S.pos || {};
    S.cov = S.cov || {};
    S.rec = S.rec || {};
    if (!S.cov[v.id]) {
      var w = record ? Q.watched(ctx.me.id, v.id) : 0;
      var arr = [];
      for (var i = 0; i < 100; i++) arr.push(i < w ? 1 : 0);
      S.cov[v.id] = arr;
      S.pos[v.id] = w >= 100 ? 0 : w;
    }
    S.rec[v.id] = !!record && v.status === 'live' && !MS.readOnly();
  }
  function bigLabel(v, pos) {
    if (pos >= 100) return 'Watch again';
    if (pos > 0) return 'Resume from ' + clock((secsOf(v.mins) * pos) / 100);
    return 'Play';
  }
  function bigInner(v, pos) {
    return MS.icon(pos >= 100 ? 'refresh' : 'play-solid', 'lg');
  }
  function pctInner(ctx, v) {
    var S = ctx.local;
    if (Q.watched(ctx.me.id, v.id) >= 100)
      return MS.icon('check', 'sm') + ' Watched';
    return covCount(S.cov[v.id]) + '% watched';
  }
  function nowText(v, pos) {
    var ch = v.chapters || [];
    if (!ch.length) return '';
    var i = chapterAt(v, pos);
    return 'Chapter ' + (i + 1) + ' of ' + ch.length + ': ' + ch[i][1];
  }

  function playerHtml(ctx, v, opts) {
    opts = opts || {};
    var S = ctx.local;
    initialisePlayer(ctx, v, opts.record);
    var attrs = opts.attrs || '';
    if (v.src) {
      return (
        '<div class="tr-player real" ' +
        attrs +
        '><video class="tr-video" controls playsinline preload="metadata" src="' +
        esc(v.src) +
        '" data-real="' +
        v.id +
        '" aria-label="' +
        esc(v.title) +
        '"></video>' +
        (S.rec[v.id]
          ? '<div class="tr-ctl" style="padding:10px 14px"><span class="small muted grow">Marked as watched once 90% of it has played.</span><span class="tr-pct' +
            (Q.watched(ctx.me.id, v.id) >= 100 ? ' done' : '') +
            '" data-pct="' +
            v.id +
            '">' +
            pctInner(ctx, v) +
            '</span></div>'
          : '') +
        '</div>'
      );
    }
    var pos = S.pos[v.id] || 0;
    var playing = engine.vid === v.id && !!engine.timer;
    var total = secsOf(v.mins);
    var ticks = chapterPcts(v)
      .slice(1)
      .map(function (p) {
        return (
          '<span class="tr-tick" style="left:' + p.toFixed(2) + '%"></span>'
        );
      })
      .join('');
    var cls =
      'tr-player' +
      (opts.mini ? ' mini' : '') +
      (playing ? ' playing' : '') +
      (pos > 0 ? ' started' : '') +
      (pos >= 100 ? ' ended' : '');
    return (
      '<div class="' +
      cls +
      '" data-player="' +
      v.id +
      '" ' +
      attrs +
      '>' +
      '<div class="tr-frame">' +
      poster(v, { noMins: true }) +
      '<span class="tr-now">' +
      esc(nowText(v, pos)) +
      '</span>' +
      '<button type="button" class="tr-big" data-act="play" data-id="' +
      v.id +
      '" aria-label="' +
      bigLabel(v, pos) +
      '" title="' +
      bigLabel(v, pos) +
      '">' +
      bigInner(v, pos) +
      '</button>' +
      '</div>' +
      '<div class="tr-ctl">' +
      '<button type="button" class="icon-btn tr-pp" data-act="play" data-id="' +
      v.id +
      '" aria-label="' +
      (playing ? 'Pause' : 'Play') +
      '">' +
      MS.icon(playing ? 'pause' : 'play-solid') +
      '</button>' +
      '<span class="tr-time num">' +
      clock((total * pos) / 100) +
      ' / ' +
      esc(v.mins) +
      '</span>' +
      '<div class="tr-track" role="slider" tabindex="0" data-act="seek" data-track="' +
      v.id +
      '" aria-label="Position in the video" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
      Math.round(pos) +
      '" aria-valuetext="' +
      clock((total * pos) / 100) +
      ' of ' +
      esc(v.mins) +
      '">' +
      '<span class="tr-rail"><span class="tr-seen">' +
      seenRuns(S.cov[v.id]) +
      '</span><span class="tr-fill" style="width:' +
      pos +
      '%"></span>' +
      ticks +
      '</span>' +
      '<span class="tr-knob" style="left:' +
      pos +
      '%"></span></div>' +
      (S.rec[v.id]
        ? '<span class="tr-pct' +
          (Q.watched(ctx.me.id, v.id) >= 100 ? ' done' : '') +
          '" data-pct="' +
          v.id +
          '">' +
          pctInner(ctx, v) +
          '</span>'
        : '') +
      '</div></div>'
    );
  }

  /* keep the DOM in step with playback without re-rendering the page */
  function paint(vid) {
    var el = document.querySelector('[data-player="' + vid + '"]');
    var v = Q.video(vid);
    if (!el || !v || !MS.ctx) return;
    var S = L();
    var pos = (S.pos && S.pos[vid]) || 0;
    var playing = engine.vid === vid && !!engine.timer;
    var total = secsOf(v.mins);
    el.classList.toggle('playing', playing);
    el.classList.toggle('started', pos > 0);
    el.classList.toggle('ended', pos >= 100);
    var q = function (s) {
      return el.querySelector(s);
    };
    q('.tr-fill').style.width = pos + '%';
    q('.tr-knob').style.left = pos + '%';
    q('.tr-time').textContent = clock((total * pos) / 100) + ' / ' + v.mins;
    var tr = q('.tr-track');
    tr.setAttribute('aria-valuenow', String(Math.round(pos)));
    tr.setAttribute(
      'aria-valuetext',
      clock((total * pos) / 100) + ' of ' + v.mins,
    );
    q('.tr-seen').innerHTML = seenRuns(S.cov[vid]);
    q('.tr-now').textContent = nowText(v, pos);
    var pp = q('.tr-pp');
    pp.innerHTML = MS.icon(playing ? 'pause' : 'play-solid');
    pp.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    var big = q('.tr-big');
    big.innerHTML = bigInner(v, pos);
    big.setAttribute('aria-label', bigLabel(v, pos));
    big.setAttribute('title', bigLabel(v, pos));
    paintPct(vid);
    var ci = chapterAt(v, pos);
    Array.prototype.forEach.call(
      document.querySelectorAll('[data-chap-of="' + vid + '"]'),
      function (b) {
        b.setAttribute(
          'aria-current',
          String(+b.getAttribute('data-i') === ci),
        );
      },
    );
  }
  function paintPct(vid) {
    var v = Q.video(vid);
    Array.prototype.forEach.call(
      document.querySelectorAll('[data-pct="' + vid + '"]'),
      function (s) {
        s.innerHTML = pctInner(MS.ctx, v);
        s.classList.toggle('done', Q.watched(MS.ctx.me.id, vid) >= 100);
      },
    );
  }

  function stopEngine() {
    var vid = engine.vid;
    if (engine.timer) clearInterval(engine.timer);
    engine.timer = null;
    engine.vid = null;
    if (vid) paint(vid);
  }
  function startEngine(vid) {
    if (engine.timer && engine.vid === vid) return;
    stopEngine();
    var S = L();
    if ((S.pos[vid] || 0) >= 100) S.pos[vid] = 0;
    engine.vid = vid;
    engine.pid = MS.ctx.me.id;
    engine.timer = setInterval(tick, 100);
    paint(vid);
  }
  function tick() {
    var vid = engine.vid;
    if (!vid || !document.querySelector('[data-player="' + vid + '"]')) {
      stopEngine();
      return;
    }
    var S = L();
    var from = S.pos[vid] || 0;
    var to = Math.min(100, from + STEP);
    var cov = S.cov[vid];
    for (var i = Math.floor(from); i < Math.ceil(to) && i < 100; i++)
      cov[i] = 1;
    S.pos[vid] = to;
    if (to >= 100) {
      clearInterval(engine.timer);
      engine.timer = null;
      engine.vid = null;
    }
    paint(vid);
    if (S.rec[vid]) recordProgress(vid, engine.pid || MS.ctx.me.id, true);
  }

  /* 90% of the video actually played counts as watched */
  function recordProgress(vid, pid, allowRender) {
    var S = L();
    var c = covCount(S.cov[vid]);
    var w = (D.watched[pid] = D.watched[pid] || {});
    if ((w[vid] || 0) >= 100) return;
    if (c < 90) {
      if (c > (w[vid] || 0)) w[vid] = c;
      return;
    }
    w[vid] = 100;
    watchedOn[pid + '.' + vid] = TODAY;
    var v = Q.video(vid);
    var left = Q.requiredVideos(pid).filter(function (x) {
      return Q.watched(pid, x.id) < 100;
    }).length;
    var msg = 'Marked as watched.';
    if (requiredFor(v, pid))
      msg += left
        ? ' ' + plural(left, 'required video') + ' to go.'
        : ' That’s every required video done.';
    MS.toast(msg);
    if (MS.tour) MS.tour.mark('video-done');
    if (allowRender) {
      var hadFocus =
        document.activeElement &&
        document.activeElement.getAttribute &&
        document.activeElement.getAttribute('data-act') === 'play';
      MS.render();
      if (hadFocus) {
        var b = document.querySelector('[data-player="' + vid + '"] .tr-pp');
        if (b) b.focus({ preventScroll: true });
      }
    } else {
      var box = document.getElementById('tr-status');
      if (box && MS.ctx) box.innerHTML = statusHtml(MS.ctx, v);
      paintPct(vid);
    }
  }

  /* a real <video> loses its place when the page re-renders, so remember it */
  function snapshotReal() {
    var S = L();
    S.rt = S.rt || {};
    Array.prototype.forEach.call(
      document.querySelectorAll('video[data-real]'),
      function (el) {
        S.rt[el.getAttribute('data-real')] = {
          t: el.currentTime,
          paused: el.paused,
        };
      },
    );
  }
  function rerender() {
    snapshotReal();
    MS.render();
  }
  function wireReal(ctx, el) {
    var vid = el.getAttribute('data-real');
    var S = ctx.local;
    S.rt = S.rt || {};
    S.last = S.last || {};
    var keep = S.rt[vid];
    if (keep) {
      S.rt[vid] = null;
      el.addEventListener(
        'loadedmetadata',
        function () {
          el.currentTime = keep.t;
          if (!keep.paused) {
            var p = el.play();
            if (p && p.catch) p.catch(function () {});
          }
        },
        { once: true },
      );
    }
    el.addEventListener('timeupdate', function () {
      if (!el.duration || !isFinite(el.duration)) return;
      var pos = Math.min(100, (el.currentTime / el.duration) * 100);
      var cov = S.cov[vid];
      var last = S.last[vid] || 0;
      var i = Math.min(99, Math.floor(pos));
      if (pos >= last && pos - last < 4) {
        for (var k = Math.floor(last); k <= i; k++) cov[k] = 1;
      } else cov[i] = 1;
      S.last[vid] = pos;
      if (pos > 99.4) for (var j = i; j < 100; j++) cov[j] = 1;
      if (S.rec[vid]) recordProgress(vid, ctx.me.id, false);
      paintPct(vid);
    });
  }

  /* ------------------------------------------------------------ library */
  function managerTabs(ctx, cur) {
    var n = reviewQueue().length;
    return (
      '<div data-note="tabs">' +
      ui.tabs(
        [
          { key: 'library', label: 'Library', href: MS.link('training') },
          {
            key: 'review',
            label: 'To review',
            count: n || '',
            href: MS.link('training', 'review'),
          },
          {
            key: 'progress',
            label: 'Progress',
            href: MS.link('training', 'progress'),
          },
        ],
        cur,
      ) +
      '</div>'
    );
  }
  function uploadButton(ctx) {
    if (!uploadAllowed(ctx)) return '';
    return (
      '<a class="btn' +
      (ctx.manager ? ' primary' : '') +
      '" href="' +
      MS.link('training', 'upload') +
      '" data-tour="upload">' +
      MS.icon('camera', 'sm') +
      'Upload a video</a>'
    );
  }

  function tile(ctx, v, first) {
    var me = ctx.me.id;
    var w = Q.watched(me, v.id);
    var meta = ['<span class="show-phone num">' + esc(v.mins) + '</span>'];
    if (v.required)
      meta.push(ui.chip('Required for ' + whoLabel(v.required.who), ''));
    if (ctx.manager) {
      var c = coverage(v);
      meta.push(
        '<span' +
          (first ? ' data-note="coverage"' : '') +
          '>' +
          c.done +
          ' of ' +
          c.of +
          ' watched</span>',
      );
    } else if (w >= 100)
      meta.push(
        '<span class="tr-ok">' + MS.icon('check', 'sm') + ' Watched</span>',
      );
    else if (requiredFor(v, me))
      meta.push(ui.chip(dueWords(dueFor(v, me)), 'wait', 'clock'));
    else if (w > 0) meta.push('<span>' + w + '% watched</span>');
    return (
      '<a class="tr-vid" href="' +
      MS.link('training', 'watch', v.id) +
      '">' +
      poster(v, { pid: ctx.manager ? null : me }) +
      '<span class="tr-v-text"><span class="tr-v-title">' +
      esc(v.title) +
      '</span>' +
      '<span class="tr-v-by"' +
      (first === 'by' ? ' data-note="byline"' : '') +
      '>' +
      byline(ctx, v) +
      '</span>' +
      '<span class="tr-v-meta">' +
      meta.join('') +
      '</span>' +
      '</span></a>'
    );
  }

  function hero(ctx, v) {
    var me = ctx.me.id;
    var w = Q.watched(me, v.id);
    var total = secsOf(v.mins);
    var due = dueFor(v, me);
    var n = F.daysFrom(due);
    var state =
      w > 0
        ? 'You’re ' +
          w +
          '% through, ' +
          clock((total * (100 - w)) / 100) +
          ' left.'
        : 'It’s ' + esc(v.mins) + ' long.';
    var when =
      n < 0
        ? 'It was due ' + F.day(due) + '.'
        : n === 0
          ? 'Watch it today.'
          : 'Watch it by ' + F.day(due) + ', in ' + plural(n, 'day') + '.';
    var href = MS.link('training', 'watch', v.id);
    return (
      '<div class="tr-hero"><a class="tr-hero-media" href="' +
      href +
      '" tabindex="-1" aria-hidden="true">' +
      poster(v, { pid: me }) +
      '</a>' +
      '<div class="tr-hero-text"><h3><a href="' +
      href +
      '">' +
      esc(v.title) +
      '</a></h3>' +
      '<span class="small muted">' +
      byline(ctx, v) +
      '</span>' +
      '<span>' +
      state +
      ' ' +
      when +
      '</span>' +
      (n < 0 ? ui.chip('Overdue', 'wait', 'clock') : '') +
      '<a class="btn primary" href="' +
      href +
      '">' +
      MS.icon('play-solid', 'sm') +
      (w > 0 ? 'Keep watching' : 'Watch now') +
      '</a></div></div>'
    );
  }

  function requiredBlock(ctx) {
    var me = ctx.me.id;
    var req = Q.requiredVideos(me);
    var left = req
      .filter(function (v) {
        return Q.watched(me, v.id) < 100;
      })
      .sort(function (a, b) {
        return dueFor(a, me).localeCompare(dueFor(b, me));
      });
    var done = req.filter(function (v) {
      return Q.watched(me, v.id) >= 100;
    });
    var body;
    if (!req.length)
      body =
        '<p class="muted">Nothing is required for you right now. When a manager makes a video required, it shows up here with a date.</p>';
    else if (!left.length)
      body =
        '<p class="tr-alldone">' +
        MS.icon('check') +
        '<span>You’ve watched all ' +
        req.length +
        ' required videos. When a new one is added it shows up here, with the date it’s due.</span></p>';
    else
      body =
        left
          .map(function (v) {
            return hero(ctx, v);
          })
          .join('') +
        (done.length
          ? '<p class="small faint" style="margin-top:10px">Already watched: ' +
            done
              .map(function (v) {
                return esc(v.title);
              })
              .join(', ') +
            '.</p>'
          : '');
    return (
      '<section class="section tr-req" data-note="required" aria-labelledby="tr-req-h"><div class="section-head"><h2 id="tr-req-h">Required for you</h2>' +
      (req.length
        ? '<span class="sh-sub">' +
          done.length +
          ' of ' +
          req.length +
          ' watched</span>'
        : '') +
      '</div>' +
      body +
      '</section>'
    );
  }

  function myUploads(ctx) {
    var mine = D.training.filter(function (v) {
      return v.by === ctx.me.id && v.status !== 'live';
    });
    if (!mine.length) return '';
    var rv = MS.first(reviewer());
    return (
      '<section class="section tr-mine" aria-labelledby="tr-mine-h"><div class="section-head"><h2 id="tr-mine-h">Your uploads</h2></div><ul class="list">' +
      mine
        .map(function (v) {
          var r = v.reviewed;
          var chip;
          var sub;
          if (v.status === 'review') {
            chip = ui.chip('Waiting for ' + rv + ' to check', 'blue', 'clock');
            sub =
              'Sent ' +
              F.stamp(v.at || NOW) +
              '. You’ll get a notification when it’s live.';
          } else if (v.status === 'changes') {
            chip = ui.chip('Changes asked for', 'wait', 'edit');
            sub =
              esc(MS.first(r.by)) +
              ': “' +
              esc(r.note || 'Please have another go.') +
              '”';
          } else {
            chip = ui.chip('Not published', '', '');
            sub =
              esc(MS.first(r.by)) +
              (r.note
                ? ': “' + esc(r.note) + '”'
                : ' decided not to publish it.');
          }
          return (
            '<li class="tr-row"><a href="' +
            MS.link('training', 'watch', v.id) +
            '" tabindex="-1" aria-hidden="true">' +
            poster(v) +
            '</a>' +
            '<div class="li-main"><a class="li-title" style="display:block" href="' +
            MS.link('training', 'watch', v.id) +
            '">' +
            esc(v.title) +
            '</a><span class="li-sub">' +
            sub +
            '</span></div>' +
            '<div>' +
            chip +
            '</div></li>'
          );
        })
        .join('') +
      '</ul></section>'
    );
  }

  function library(ctx) {
    var S = ctx.local;
    var me = ctx.me.id;
    var topic = S.topic || 'all';
    var q = (S.q || '').trim().toLowerCase();
    var outstanding = ctx.manager
      ? []
      : Q.requiredVideos(me)
          .filter(function (v) {
            return Q.watched(me, v.id) < 100;
          })
          .map(function (v) {
            return v.id;
          });
    var shown = liveVideos().filter(function (v) {
      if (outstanding.indexOf(v.id) !== -1) return false;
      if (topic !== 'all' && v.topic !== topic) return false;
      if (!q) return true;
      return (
        (v.title + ' ' + v.topic + ' ' + MS.name(v.by) + ' ' + descOf(v))
          .toLowerCase()
          .indexOf(q) !== -1
      );
    });
    shown.sort(function (a, b) {
      return (
        (b.required ? 1 : 0) - (a.required ? 1 : 0) ||
        (b.added || '').localeCompare(a.added || '')
      );
    });
    var firstStaff = true;
    var firstTile = true;
    var groups = D.topics
      .map(function (t) {
        var vs = shown.filter(function (v) {
          return v.topic === t;
        });
        if (!vs.length) return '';
        var html =
          '<div class="tr-group"><div class="section-head"><h2>' +
          esc(t) +
          '</h2><span class="sh-sub">' +
          plural(vs.length, 'video') +
          '</span></div>' +
          '<div class="tr-grid"' +
          (firstTile ? ' data-note="posters"' : '') +
          '>' +
          vs
            .map(function (v) {
              var mark = false;
              if (ctx.manager && firstTile) mark = true;
              else if (!ctx.manager && !v.official && firstStaff) {
                mark = 'by';
                firstStaff = false;
              }
              firstTile = false;
              return tile(ctx, v, mark);
            })
            .join('') +
          '</div></div>';
        return html;
      })
      .join('');
    if (!groups) {
      var waiting = reviewQueue().filter(function (v) {
        return topic === 'all' || v.topic === topic;
      }).length;
      var action = uploadAllowed(ctx)
        ? '<a class="btn" href="' +
          MS.link('training', 'upload') +
          '">' +
          MS.icon('camera', 'sm') +
          'Film one</a>'
        : '';
      if (q)
        groups = ui.empty(
          'No videos match “' + esc(S.q.trim()) + '”',
          'Try a shorter word, or film this one yourself.',
          action,
        );
      else if (topic !== 'all')
        groups = ui.empty(
          'Nothing in ' + esc(topic.toLowerCase()) + ' yet',
          waiting
            ? plural(waiting, 'video') +
                ' on this topic ' +
                (waiting === 1 ? 'is' : 'are') +
                ' waiting for ' +
                esc(MS.first(reviewer())) +
                ' to check.'
            : 'Film the thing you explain every week, once.',
          ctx.manager && waiting
            ? '<a class="btn" href="' +
                MS.link('training', 'review') +
                '">Check ' +
                (waiting === 1 ? 'it' : 'them') +
                ' now</a>'
            : action,
        );
      else
        groups = ui.empty(
          'You’ve watched everything required',
          'There’s nothing else in the library yet.',
          action,
        );
    }
    var topics = ['all'].concat(D.topics);
    var tools =
      '<div class="tr-tools" data-note="browse">' +
      '<div class="tr-topics"><span class="seg" role="group" aria-label="Topic">' +
      topics
        .map(function (t) {
          return (
            '<button type="button" data-act="topic" data-v="' +
            esc(t) +
            '" aria-pressed="' +
            (topic === t) +
            '">' +
            (t === 'all' ? 'All' : esc(t)) +
            '</button>'
          );
        })
        .join('') +
      '</span></div>' +
      '<div class="tr-search">' +
      MS.icon('search', 'sm') +
      '<label class="sr" for="tr-q">Search training videos</label><input class="input" id="tr-q" type="search" placeholder="Search videos" autocomplete="off" value="' +
      esc(S.q || '') +
      '" data-input="search"></div>' +
      '</div>';
    var staffOff =
      ctx.staff && !D.rules.allowStaffVideos && !MS.readOnly()
        ? ui.callout(
            '',
            'info',
            'Uploading is turned off',
            esc(MS.first(reviewer())) +
              ' has turned off staff uploads for now. If there’s something worth filming, tell them.',
          )
        : '';
    if (staffOff)
      staffOff = '<div data-note="uploads-off">' + staffOff + '</div>';
    var sub = ctx.manager
      ? 'Short videos made by the team. You decide which ones are required, and for whom.'
      : 'Short videos made by the team. Anyone can film one on their phone.';
    return (
      '<div class="page">' +
      ui.ph({ title: 'Training', sub: sub, actions: uploadButton(ctx) }) +
      (ctx.manager
        ? managerTabs(ctx, 'library')
        : requiredBlock(ctx) + myUploads(ctx)) +
      (staffOff
        ? '<div style="margin-bottom:22px">' + staffOff + '</div>'
        : '') +
      tools +
      groups +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ watch */
  function statusHtml(ctx, v) {
    var me = ctx.me.id;
    var chip = '';
    var title;
    var body;
    if (v.status !== 'live') {
      var sug = v.suggest || (REVIEW_EXTRA[v.id] || {}).suggest || 'Everyone';
      var who =
        v.by === me
          ? 'You suggested it for '
          : esc(MS.first(v.by)) + ' suggested it for ';
      return (
        '<h3>Not published yet</h3><p class="small muted">' +
        who +
        esc(whoLabel(sug)) +
        '. ' +
        (ctx.manager
          ? 'Publishing it is your call, and so is whether it’s required.'
          : esc(MS.first(reviewer())) + ' decides whether it’s required.') +
        '</p>'
      );
    }
    if (v.required) {
      title = 'Required for ' + whoLabel(v.required.who);
      body = esc(ruleSentence(v.required));
      if (requiredFor(v, me)) {
        if (Q.watched(me, v.id) >= 100)
          chip = ui.chip(
            'You watched it ' + F.short(doneOn(me, v.id)),
            'go',
            'check',
          );
        else chip = ui.chip(dueWords(dueFor(v, me)), 'wait', 'clock');
      } else if (ctx.staff)
        body += ' It isn’t required for you, but you can still watch it.';
    } else {
      title = 'Optional';
      body = ctx.manager
        ? 'Not required for anyone. Make it required to put it on people’s lists with a date.'
        : 'Not required for anyone. Watch it when it’s useful.';
      if (Q.watched(me, v.id) >= 100)
        chip = ui.chip('You watched it', 'go', 'check');
    }
    return (
      '<h3>' +
      title +
      '</h3><p class="small muted">' +
      body +
      '</p>' +
      (chip ? '<div style="margin-top:10px">' + chip + '</div>' : '')
    );
  }

  function comments(ctx, v) {
    var list = D.trainingComments[v.id] || [];
    var draft = (ctx.local.draft && ctx.local.draft[v.id]) || '';
    var maker = MS.first(v.by);
    return (
      '<div data-note="comments"><h3>Questions and tips' +
      (list.length
        ? ' <span class="faint" style="font-weight:500">' +
          list.length +
          '</span>'
        : '') +
      '</h3>' +
      (list.length
        ? '<ul>' +
          list
            .map(function (c) {
              return (
                '<li class="tr-cmt">' +
                ui.av(c.by) +
                '<div style="min-width:0"><div class="tr-cmt-who"><strong>' +
                (c.by === ctx.me.id
                  ? '<span class="hl">' + esc(MS.name(c.by)) + '</span>'
                  : esc(MS.name(c.by))) +
                '</strong>' +
                (c.by === v.by ? ' ' + ui.chip('Made this video', '') : '') +
                '<span class="faint">' +
                esc(c.when) +
                '</span></div><div>' +
                esc(c.text) +
                '</div></div></li>'
              );
            })
            .join('') +
          '</ul>'
        : '<p class="small muted">No questions yet. Ask here and ' +
          (v.by === ctx.me.id ? 'you’ll' : esc(maker) + ' will') +
          ' see it.</p>') +
      (MS.readOnly()
        ? '<p class="small faint" style="margin-top:10px">Comments are paused while Minishift is paused.</p>'
        : '<form class="tr-cmt-form" data-submit="comment" data-id="' +
          v.id +
          '"><label class="small strong" for="tr-cmt-text">Ask a question or add a tip</label>' +
          '<textarea class="textarea" id="tr-cmt-text" data-input="draft" data-id="' +
          v.id +
          '" placeholder="' +
          (v.by === ctx.me.id
            ? 'Add a tip people should know'
            : esc(maker) + ' gets a notification') +
          '">' +
          esc(draft) +
          '</textarea>' +
          '<div class="row"><button class="btn sm" type="submit">Post</button></div></form>') +
      '</div>'
    );
  }

  function quizBlock(ctx, v) {
    var qz = quizOf(v);
    if (!qz) return '';
    var pick = ctx.local.quiz ? ctx.local.quiz[v.id] : undefined;
    var answered = pick != null;
    var right = answered && pick === qz.answer;
    return (
      '<div class="tr-quiz" data-note="quick-check"><h3>Quick check</h3><p class="small muted">One question. It isn’t marked; it’s there to check the main point landed.</p>' +
      '<p style="margin-top:10px;font-weight:600">' +
      esc(qz.q) +
      '</p>' +
      '<div class="tr-quiz-opts" role="group" aria-label="Answers">' +
      qz.options
        .map(function (o, i) {
          return (
            '<button class="btn" type="button" data-act="quiz" data-id="' +
            v.id +
            '" data-i="' +
            i +
            '" aria-pressed="' +
            (pick === i) +
            '">' +
            esc(o) +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      (answered
        ? '<div style="margin-top:12px">' +
          ui.callout(
            right ? 'go' : 'wait',
            right ? 'check' : 'info',
            right ? 'That’s right' : 'Not quite',
            esc(qz.why),
          ) +
          '</div>'
        : '') +
      '</div>'
    );
  }

  function watch(ctx) {
    var v = Q.video(ctx.p2);
    var back =
      '<a class="btn" href="' + MS.link('training') + '">Back to training</a>';
    if (!v)
      return (
        '<div class="page">' +
        ui.empty('That video isn’t here', 'It may have been removed.', back) +
        '</div>'
      );
    var mine = v.by === ctx.me.id;
    if (v.status !== 'live' && !mine && !ctx.manager)
      return (
        '<div class="page">' +
        ui.empty(
          'This video isn’t in the library yet',
          'It’s waiting for a manager to check it.',
          back,
        ) +
        '</div>'
      );
    var me = ctx.me.id;
    var p = MS.person(v.by);
    var top = '';
    if (v.status === 'review') {
      top = ctx.manager
        ? ui.callout(
            'blue',
            'clock',
            esc(MS.first(v.by)) +
              ' sent this ' +
              relWords(
                (v.at || (REVIEW_EXTRA[v.id] || {}).at || NOW).slice(0, 10),
              ),
            'It isn’t in the library until you publish it.',
            '<a class="btn sm" href="' +
              MS.link('training', 'review') +
              '">Check it</a>',
          )
        : ui.callout(
            'blue',
            'clock',
            'Waiting for ' + esc(MS.first(reviewer())) + ' to check it',
            'Only you and managers can see it until then. You’ll get a notification when it’s live.',
          );
    } else if (v.status === 'changes') {
      top = ui.callout(
        'wait',
        'edit',
        esc(MS.first(v.reviewed.by)) + ' asked for changes',
        '“' + esc(v.reviewed.note || '') + '”',
        mine && uploadAllowed(ctx)
          ? '<a class="btn sm" href="' +
              MS.link('training', 'upload') +
              '">Upload a new version</a>'
          : '',
      );
    } else if (v.status === 'declined') {
      top = ui.callout(
        '',
        'info',
        'Not published',
        esc(MS.first(v.reviewed.by)) +
          (v.reviewed.note
            ? ': “' + esc(v.reviewed.note) + '”'
            : ' decided not to publish it.'),
      );
    }
    var player = playerHtml(ctx, v, {
      record: true,
      attrs: 'data-tour="player" data-note="player"',
    });
    var paused = MS.readOnly()
      ? '<p class="small faint" style="margin-top:8px">Minishift is paused for ' +
        esc(D.company.name) +
        ', so watching isn’t being recorded.</p>'
      : '';
    var chapters = (v.chapters || []).length
      ? '<div data-note="chapters"><h3>Chapters</h3><ol class="tr-chaps">' +
        v.chapters
          .map(function (c, i) {
            var cur =
              chapterAt(v, (ctx.local.pos && ctx.local.pos[v.id]) || 0) === i;
            return (
              '<li><button type="button" data-act="chapter" data-id="' +
              v.id +
              '" data-i="' +
              i +
              '" data-chap-of="' +
              v.id +
              '" aria-current="' +
              cur +
              '"><span class="tr-c-time">' +
              esc(c[0]) +
              '</span><span><span class="tr-c-label">' +
              esc(c[1]) +
              '</span></span></button></li>'
            );
          })
          .join('') +
        '</ol></div>'
      : '';
    var maker =
      '<div><h3>Who made it</h3>' +
      ui.who(
        v.by,
        esc(p.title) +
          ', ' +
          (v.official ? 'official' : 'made by the team') +
          '. Added ' +
          F.date(v.added || TODAY) +
          '.',
        { link: ctx.manager },
      ) +
      '</div>';
    var pol = v.policy ? Q.policy(v.policy) : null;
    var polHtml = '';
    if (pol) {
      var r = pol.receipts && pol.receipts[me];
      var signed = r && r.s === 's' && r.v === pol.version;
      polHtml =
        '<div data-note="policy-link"><h3>Goes with a policy</h3><p><a href="' +
        MS.link('policies', 'read', pol.id) +
        '">' +
        esc(pol.title) +
        '</a>, version ' +
        pol.version +
        '.</p>' +
        (r && ctx.staff
          ? '<p class="small ' +
            (signed ? 'muted' : '') +
            '" style="margin-top:4px">' +
            (signed
              ? 'You signed it on ' + F.date(r.at.slice(0, 10)) + '.'
              : 'You haven’t signed it yet. ' +
                (pol.due ? 'It’s due ' + F.day(pol.due) + '.' : '')) +
            '</p>'
          : '') +
        '</div>';
    }
    var mgr = '';
    if (ctx.manager && v.status === 'live') {
      var c = coverage(v);
      mgr =
        '<div data-note="watched-by"><h3>Who has watched it</h3><p class="tr-cov"><span class="tr-cov-n num">' +
        c.done +
        '</span><span>of ' +
        c.of +
        (v.required ? ' people it’s required for' : ' people') +
        '</span></p>' +
        '<div class="meter" role="img" aria-label="' +
        c.done +
        ' of ' +
        c.of +
        ' watched"><span style="width:' +
        ((c.done / Math.max(1, c.of)) * 100).toFixed(1) +
        '%"></span></div>' +
        '<p class="small" style="margin-top:8px"><a href="' +
        MS.link('training', 'progress') +
        '">See who in Progress</a></p>' +
        (MS.readOnly()
          ? ''
          : '<div class="row" style="margin-top:12px"><button class="btn sm" type="button" data-act="make-req" data-id="' +
            v.id +
            '">' +
            (v.required ? 'Change who it’s for' : 'Make required') +
            '</button><button class="btn sm quiet" type="button" data-act="edit-video" data-id="' +
            v.id +
            '">' +
            MS.icon('edit', 'sm') +
            'Edit details</button></div>') +
        '</div>';
    }
    var crumbs =
      '<nav class="crumbs" aria-label="Breadcrumb" style="margin-bottom:12px"><a href="' +
      MS.link('training') +
      '">Training</a> / ' +
      esc(v.topic) +
      '</nav>';
    return (
      '<div class="page">' +
      crumbs +
      '<div class="tr-watch"><div style="min-width:0">' +
      (top ? '<div style="margin-bottom:14px">' + top + '</div>' : '') +
      player +
      paused +
      '<h1 class="tr-w-title">' +
      esc(v.title) +
      '</h1>' +
      '<p class="tr-w-meta">' +
      esc(v.topic) +
      ', ' +
      esc(v.mins) +
      ', ' +
      byline(ctx, v)
        .replace(/^Made by/, 'made by')
        .replace(/^From/, 'from') +
      '</p>' +
      (descOf(v) ? '<p class="tr-w-desc">' + esc(descOf(v)) + '</p>' : '') +
      '</div>' +
      '<aside class="tr-side" aria-label="About this video"><div id="tr-status" data-note="required-box">' +
      statusHtml(ctx, v) +
      '</div>' +
      chapters +
      (v.status === 'live' ? quizBlock(ctx, v) : '') +
      maker +
      polHtml +
      mgr +
      (v.status === 'live' ? comments(ctx, v) : '') +
      '</aside>' +
      '</div></div>'
    );
  }

  /* ------------------------------------------------------------ upload */
  function upState(ctx) {
    var S = ctx.local;
    if (!S.up) {
      S.up = {
        file: null,
        title: '',
        topic: D.topics[0],
        desc: '',
        chapters: [['0:00', '']],
        who: ctx.staff ? GROUP_OF[ctx.me.position] || 'Everyone' : 'Everyone',
        required: false,
        within: 'Two weeks',
        quiz: false,
        q: '',
        a: ['', '', ''],
        poster: 'b',
        errors: {},
      };
    }
    return S.up;
  }
  function err(U, k) {
    return U.errors[k]
      ? '<span class="tr-err" id="up-err-' +
          k +
          '">' +
          esc(U.errors[k]) +
          '</span>'
      : '';
  }
  function upload(ctx) {
    var back =
      '<a class="btn" href="' + MS.link('training') + '">Back to training</a>';
    if (MS.readOnly())
      return (
        '<div class="page narrow">' +
        ui.ph({ title: 'Upload a video' }) +
        ui.empty(
          'Uploads are paused',
          'Minishift is paused for ' +
            esc(D.company.name) +
            ', so new videos can’t be added. Everything already in the library can still be watched.',
          back,
        ) +
        '</div>'
      );
    if (!uploadAllowed(ctx))
      return (
        '<div class="page narrow">' +
        ui.ph({ title: 'Upload a video' }) +
        ui.empty(
          'Staff uploads are turned off',
          esc(MS.first(reviewer())) +
            ' has turned them off for now. If there’s something worth filming, tell them.',
          back,
        ) +
        '</div>'
      );
    var U = upState(ctx);
    var direct =
      ctx.manager || !D.rules.reviewStaffVideos || trusted(ctx.me.id);
    var rv = MS.first(reviewer());
    var f = U.file;
    var video;
    if (!f) {
      video =
        '<div class="field" data-note="capture"><span class="f-label">Video</span>' +
        '<label class="tr-drop' +
        (U.errors.file ? ' bad' : '') +
        '" for="up-file">' +
        MS.icon('camera', 'lg') +
        '<span class="grow"><strong style="display:block">Record or choose a video</strong><span class="small muted">On a phone this opens the camera. Turn it sideways first.</span></span><span class="btn">Record or choose</span>' +
        '<input type="file" id="up-file" class="sr" accept="video/*" capture="environment" data-change="up-file"' +
        (U.errors.file ? ' aria-describedby="up-err-file"' : '') +
        '></label>' +
        err(U, 'file') +
        '<p class="small muted">No video to hand? <button class="link-btn" type="button" data-act="up-sample">Use a sample video</button></p>' +
        '<p class="small faint">In this prototype a real file plays back on this device only. Nothing is uploaded.</p></div>';
    } else {
      var prev = f.url
        ? '<video class="tr-video" id="up-preview" controls playsinline preload="metadata" src="' +
          esc(f.url) +
          '" aria-label="Preview of your video"></video>'
        : poster(
            {
              title: U.title || SAMPLE.title,
              topic: U.topic,
              mins: f.dur,
              tone: U.poster,
            },
            { cls: 'up-live' },
          );
      video =
        '<div class="field" data-note="capture"><span class="f-label">Video</span><div class="tr-preview">' +
        prev +
        '<div class="row between"><span class="small"><strong>' +
        esc(f.name) +
        '</strong> <span class="faint" id="up-len">' +
        esc([f.size, f.dur ? f.dur + ' long' : ''].filter(Boolean).join(', ')) +
        '</span></span><button class="btn sm quiet" type="button" data-act="up-clear">Choose a different video</button></div>' +
        (f.long
          ? '<p class="small" style="color:var(--wait)">It’s over 5 minutes, the limit for a training video. Trim it, or split it into two. Short videos get watched to the end and keep the library free to host.</p>'
          : '<p class="small faint">Up to 5 minutes. It’s converted to 720p so it plays on every phone.</p>') +
        '</div></div>';
    }
    var topicOpts = D.topics
      .map(function (t) {
        return (
          '<option' +
          (U.topic === t ? ' selected' : '') +
          '>' +
          esc(t) +
          '</option>'
        );
      })
      .join('');
    var chapRows = U.chapters
      .map(function (c, i) {
        return (
          '<div class="tr-chap-row"><label class="sr" for="up-ct-' +
          i +
          '">Chapter ' +
          (i + 1) +
          ' starts at</label><input class="input num" id="up-ct-' +
          i +
          '" value="' +
          esc(c[0]) +
          '" placeholder="0:00" inputmode="numeric" data-input="up-chap" data-i="' +
          i +
          '" data-k="0">' +
          '<label class="sr" for="up-cl-' +
          i +
          '">Chapter ' +
          (i + 1) +
          ' name</label><input class="input" id="up-cl-' +
          i +
          '" value="' +
          esc(c[1]) +
          '" placeholder="' +
          (i === 0 ? 'e.g. Cold jug, right amount' : 'What happens next') +
          '" data-input="up-chap" data-i="' +
          i +
          '" data-k="1">' +
          (U.chapters.length > 1
            ? '<button class="icon-btn" type="button" data-act="up-chap-del" data-i="' +
              i +
              '" aria-label="Remove chapter ' +
              (i + 1) +
              '">' +
              MS.icon('x') +
              '</button>'
            : '<span></span>') +
          '</div>'
        );
      })
      .join('');
    var whoSel =
      '<div class="field"><label for="up-who">Who should watch it</label><select class="select" id="up-who" data-change="up-field" data-k="who">' +
      WHO.map(function (w) {
        return (
          '<option value="' +
          w +
          '"' +
          (U.who === w ? ' selected' : '') +
          '>' +
          (w === 'Everyone' ? 'Everyone' : w) +
          ' (' +
          groupPeople(w).length +
          ' people)</option>'
        );
      }).join('') +
      '</select>' +
      (direct
        ? ''
        : '<span class="f-hint">This is a suggestion. ' +
          esc(rv) +
          ' decides whether it becomes required, and by when.</span>') +
      '</div>';
    var reqHtml = ctx.manager
      ? '<label class="check"><input type="checkbox" id="up-req" data-change="up-field" data-k="required"' +
        (U.required ? ' checked' : '') +
        '> <span>Make it required for them<span class="c-sub">It goes on their list with a date, and they get a notification.</span></span></label>' +
        (U.required
          ? '<div class="tr-sub-fields"><div class="field"><label for="up-within">By when</label><select class="select" id="up-within" data-change="up-field" data-k="within"><option value="First week"' +
            (U.within === 'First week' ? ' selected' : '') +
            '>In their first week</option><option value="Two weeks"' +
            (U.within === 'Two weeks' ? ' selected' : '') +
            '>Within two weeks</option><option value="By Fri 16 Oct"' +
            (U.within === 'By Fri 16 Oct' ? ' selected' : '') +
            '>By Fri 16 Oct</option></select></div></div>'
          : '')
      : '';
    var quiz =
      '<div data-note="quiz"><label class="check"><input type="checkbox" id="up-quiz" data-change="up-field" data-k="quiz"' +
      (U.quiz ? ' checked' : '') +
      '> <span>Add a one-question quick check<span class="c-sub">Shown after the video. Optional, and not marked.</span></span></label>' +
      (U.quiz
        ? '<div class="tr-sub-fields">' +
          '<div class="field"><label for="up-q">Question</label><input class="input' +
          (U.errors.quiz ? ' bad' : '') +
          '" id="up-q" value="' +
          esc(U.q) +
          '" placeholder="e.g. Which milk needs less stretching?" data-input="up-field" data-k="q"></div>' +
          '<div class="field"><label for="up-a0">Right answer</label><input class="input' +
          (U.errors.quiz ? ' bad' : '') +
          '" id="up-a0" value="' +
          esc(U.a[0]) +
          '" data-input="up-field" data-k="a0"></div>' +
          '<div class="field"><label for="up-a1">Wrong answer</label><input class="input" id="up-a1" value="' +
          esc(U.a[1]) +
          '" data-input="up-field" data-k="a1"></div>' +
          '<div class="field"><label for="up-a2">Another wrong answer <span class="faint" style="font-weight:500">(optional)</span></label><input class="input" id="up-a2" value="' +
          esc(U.a[2]) +
          '" data-input="up-field" data-k="a2"></div>' +
          err(U, 'quiz') +
          '<span class="small faint">The answers are mixed up, so the right one isn’t always first.</span></div>'
        : '') +
      '</div>';
    var posters =
      '<fieldset class="tr-fs" data-note="poster-pick"><legend>Poster</legend><p class="f-hint">Shown in the library. The title is set in big type, so pick the colour that reads best.</p><div class="tr-pick-grid">' +
      ['b', 'c', 'e']
        .map(function (t, i) {
          return (
            '<label class="tr-pick"><input class="sr" type="radio" name="up-poster" value="' +
            t +
            '"' +
            (U.poster === t ? ' checked' : '') +
            ' data-change="up-field" data-k="poster">' +
            poster(
              {
                title: U.title || 'Your title here',
                topic: U.topic,
                mins: f ? f.dur || '0:00' : '0:00',
                tone: t,
              },
              { cls: 'up-live' },
            ) +
            '<span class="tr-pick-l">' +
            ['Lavender', 'Sage', 'Sand'][i] +
            '</span></label>'
          );
        })
        .join('') +
      '</div></fieldset>';
    var submitLabel = direct
      ? ctx.manager && U.required
        ? 'Publish and make required'
        : 'Publish'
      : 'Send to ' + rv + ' to check';
    var form =
      '<form class="tr-up-form sheet pad" data-submit="up-submit" novalidate>' +
      video +
      '<div class="field"><label for="up-title">Title</label><input class="input' +
      (U.errors.title ? ' bad' : '') +
      '" id="up-title" value="' +
      esc(U.title) +
      '" placeholder="e.g. Steaming oat milk" data-input="up-field" data-k="title"' +
      (U.errors.title ? ' aria-describedby="up-err-title"' : '') +
      '>' +
      err(U, 'title') +
      '<span class="f-hint">Say what someone will be able to do after watching it.</span></div>' +
      '<div class="field"><label for="up-topic">Topic</label><select class="select" id="up-topic" data-change="up-field" data-k="topic">' +
      topicOpts +
      '</select></div>' +
      '<div class="field"><label for="up-desc">Description</label><textarea class="textarea" id="up-desc" style="min-height:80px" placeholder="What does it show, and when would someone need it?" data-input="up-field" data-k="desc">' +
      esc(U.desc) +
      '</textarea></div>' +
      '<fieldset class="tr-fs" data-note="chapters-edit"><legend>Chapters <span class="faint" style="font-weight:500">(optional)</span></legend><p class="f-hint">Mark where each step starts so people can jump back to it later.</p>' +
      chapRows +
      '<button class="btn sm" type="button" data-act="up-chap-add">' +
      MS.icon('plus', 'sm') +
      'Add a chapter</button></fieldset>' +
      '<div class="stack lg" data-note="audience">' +
      whoSel +
      reqHtml +
      '</div>' +
      quiz +
      posters +
      '<div class="tr-submit"><button class="btn primary lg" type="submit">' +
      esc(submitLabel) +
      '</button><a class="btn quiet" href="' +
      MS.link('training') +
      '">Cancel</a>' +
      (direct
        ? ctx.manager || !D.rules.reviewStaffVideos
          ? ''
          : '<span class="small muted">Your videos go live straight away: ' +
            approvedCount(ctx.me.id) +
            ' have been approved.</span>'
        : '<span class="small muted">Only you and managers can see it until ' +
          esc(rv) +
          ' publishes it.' +
          (D.rules.trustedAfter
            ? ' Once ' +
              D.rules.trustedAfter +
              ' of your videos are approved, the next ones go live straight away. You’re on ' +
              approvedCount(ctx.me.id) +
              '.'
            : '') +
          '</span>') +
      '</div></form>';
    var tips =
      '<aside class="tr-tips" data-note="tips" aria-labelledby="tr-tips-h"><h2 id="tr-tips-h">Before you film</h2><ul class="tr-tip-list">' +
      '<li><strong>Film in landscape</strong>Turn your phone sideways so the whole bench fits in.</li>' +
      '<li><strong>Keep it under 5 minutes</strong>One task per video. Two short ones beat one long one.</li>' +
      '<li><strong>Say what you’re doing as you do it</strong>“Now I purge the wand” is easier to follow than captions added later.</li>' +
      '<li><strong>Keep customers out of shot</strong>Film before open or after close, or point the camera at the bench.</li>' +
      '</ul></aside>';
    return (
      '<div class="page">' +
      ui.ph({
        crumbs: '<a href="' + MS.link('training') + '">Training</a> / Upload',
        title: 'Upload a video',
        sub: direct
          ? 'It goes into the library as soon as you publish it.'
          : 'Film the thing you explain every week, once. ' +
            esc(rv) +
            ' checks it, then everyone can watch it.',
      }) +
      '<div class="tr-up">' +
      tips +
      form +
      '</div></div>'
    );
  }

  /* ------------------------------------------------------------ review */
  function reviewItem(ctx, v, first) {
    var x = REVIEW_EXTRA[v.id] || {};
    var p = MS.person(v.by);
    var suggest = v.suggest || x.suggest || 'Everyone';
    var ro = MS.readOnly() ? ' disabled' : '';
    var nCh = (v.chapters || []).length;
    return (
      '<article class="tr-rv" aria-labelledby="rv-' +
      v.id +
      '">' +
      '<div class="tr-rv-media">' +
      playerHtml(ctx, v, { record: false, mini: true }) +
      '</div>' +
      '<div style="min-width:0"><h2 id="rv-' +
      v.id +
      '">' +
      esc(v.title) +
      '</h2>' +
      ui.who(v.by, esc(p.title) + ', sent ' + F.stamp(v.at || x.at || NOW), {
        link: true,
      }) +
      '<dl class="tr-dl"><dt>Topic</dt><dd>' +
      esc(v.topic) +
      '</dd><dt>Length</dt><dd>' +
      esc(v.mins) +
      (nCh ? ', ' + plural(nCh, 'chapter') : '') +
      '</dd><dt>Suggested for</dt><dd>' +
      esc(suggest === 'Everyone' ? 'Everyone' : suggest) +
      ' (' +
      groupPeople(suggest).length +
      ' people)</dd>' +
      (descOf(v) ? '<dt>About it</dt><dd>' + esc(descOf(v)) + '</dd>' : '') +
      '</dl>' +
      (x.note
        ? '<p class="tr-note"' +
          (first ? ' data-note="uploader-note"' : '') +
          '><span class="tr-note-by">' +
          esc(p.first) +
          '’s note to you</span>' +
          esc(x.note) +
          '</p>'
        : '') +
      '<div class="row tr-rv-acts"' +
      (first ? ' data-note="review-actions"' : '') +
      '>' +
      '<button class="btn primary" type="button" data-act="rv-publish" data-id="' +
      v.id +
      '"' +
      ro +
      '>Publish</button>' +
      '<button class="btn" type="button" data-act="rv-required" data-id="' +
      v.id +
      '"' +
      ro +
      '>Publish and make required</button>' +
      '<button class="btn quiet" type="button" data-act="rv-changes" data-id="' +
      v.id +
      '"' +
      ro +
      '>Ask for changes</button>' +
      '<button class="btn quiet" type="button" data-act="rv-decline" data-id="' +
      v.id +
      '"' +
      ro +
      '>Decline</button>' +
      '</div></div></article>'
    );
  }
  function outcomeText(v) {
    var r = v.reviewed;
    var by = r
      ? r.by === MS.ctx.me.id
        ? 'you'
        : MS.first(r.by)
      : MS.first(reviewer());
    var when = r
      ? r.at.slice(0, 10) === TODAY
        ? 'today'
        : F.short(r.at.slice(0, 10))
      : F.short(v.added);
    if (!r || r.outcome === 'publish' || r.outcome === 'required')
      return (
        'Published' +
        (v.required
          ? ' and made required for ' + whoLabel(v.required.who)
          : '') +
        ' by ' +
        by +
        ', ' +
        when +
        '.'
      );
    if (r.outcome === 'changes')
      return 'Changes asked for by ' + by + ', ' + when + '.';
    return 'Declined by ' + by + ', ' + when + '.';
  }
  function review(ctx) {
    var queue = reviewQueue();
    var items = queue.length
      ? queue
          .map(function (v, i) {
            return reviewItem(ctx, v, i === 0);
          })
          .join('')
      : ui.empty(
          'Nothing to check',
          'When someone uploads a video it waits here until you publish it. ' +
            (D.rules.reviewStaffVideos
              ? ''
              : 'Checking is turned off, so staff videos go straight into the library.'),
          '<a class="btn" href="' +
            MS.link('training') +
            '">Go to the library</a>',
        );
    var done = D.training
      .filter(function (v) {
        return (
          v.reviewed ||
          (!v.official && v.status === 'live' && v.by !== reviewer())
        );
      })
      .sort(function (a, b) {
        var ka = a.reviewed ? a.reviewed.at : a.added;
        var kb = b.reviewed ? b.reviewed.at : b.added;
        return kb.localeCompare(ka);
      })
      .slice(0, 5);
    var recent =
      '<section class="section" style="margin-top:34px" aria-labelledby="tr-recent-h"><div class="section-head"><h2 id="tr-recent-h">Checked recently</h2></div><ul class="list">' +
      done
        .map(function (v) {
          var href = MS.link('training', 'watch', v.id);
          return (
            '<li class="tr-row"><a href="' +
            href +
            '" tabindex="-1" aria-hidden="true">' +
            poster(v) +
            '</a><div class="li-main"><a class="li-title" style="display:block" href="' +
            href +
            '">' +
            esc(v.title) +
            '</a><span class="li-sub">By ' +
            esc(MS.name(v.by)) +
            '. ' +
            esc(outcomeText(v)) +
            '</span></div><span></span></li>'
          );
        })
        .join('') +
      '</ul></section>';
    var checks =
      '<aside class="tr-tips" data-note="checks" aria-labelledby="tr-checks-h"><h2 id="tr-checks-h">What to check</h2><ul class="tr-tip-list">' +
      '<li><strong>Customers out of shot</strong>Faces, and cards left on the counter.</li>' +
      '<li><strong>It’s how we do it here</strong>If it differs from a policy or from how you train people, ask for changes.</li>' +
      '<li><strong>No safety shortcuts</strong>Gloves, guards, hot surfaces and knives.</li>' +
      '<li><strong>You can hear it</strong>The steam wand and the dishwasher are loud.</li>' +
      '</ul><p class="small faint" style="margin-top:12px">Staff uploads are checked because of a setting. ' +
      (ctx.role === 'admin' || ctx.role === 'manager'
        ? 'You can turn checking off, or turn staff uploads off, in <a href="' +
          MS.link('settings') +
          '">Settings</a>.'
        : '') +
      '</p></aside>';
    return (
      '<div class="page">' +
      ui.ph({
        title: 'Training',
        sub: 'Staff videos wait here until a manager has watched them.',
        actions: uploadButton(ctx),
      }) +
      managerTabs(ctx, 'review') +
      (MS.readOnly()
        ? '<div style="margin-bottom:16px">' +
          ui.callout(
            'pen',
            'lock',
            'Minishift is paused',
            'Videos can be watched but not published, changed or declined.',
          ) +
          '</div>'
        : '') +
      '<div class="tr-up"><div style="grid-column:1;grid-row:1;min-width:0"><div class="tr-queue" data-tour="review" data-note="queue">' +
      items +
      '</div>' +
      recent +
      '</div>' +
      checks +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ progress */
  function progress(ctx) {
    var vids = liveVideos()
      .filter(function (v) {
        return v.required;
      })
      .sort(function (a, b) {
        var ae = a.required.who === 'Everyone' ? 0 : 1;
        var be = b.required.who === 'Everyone' ? 0 : 1;
        return ae - be || (a.added || '').localeCompare(b.added || '');
      });
    var S = ctx.local;
    S.reminded = S.reminded || {};
    function owes(p) {
      return vids.filter(function (v) {
        return requiredFor(v, p.id) && Q.watched(p.id, v.id) < 100;
      });
    }
    function overdue(p) {
      return owes(p).filter(function (v) {
        return F.daysFrom(dueFor(v, p.id)) < 0;
      });
    }
    var upToDate = D.people.filter(function (p) {
      return !owes(p).length;
    }).length;
    var late = D.people.filter(function (p) {
      return overdue(p).length;
    });
    /* the next fixed deadline with people still to finish */
    var dated = vids.filter(function (v) {
      return /^By /.test(v.required.within);
    });
    var dueHtml = '';
    dated.forEach(function (v) {
      if (dueHtml) return;
      var cands = D.people.filter(function (p) {
        return (
          p.status !== 'leaving' &&
          requiredFor(v, p.id) &&
          Q.watched(p.id, v.id) < 100 &&
          F.daysFrom(dueFor(v, p.id)) >= 0
        );
      });
      if (!cands.length) return;
      var due = cands
        .map(function (p) {
          return dueFor(v, p.id);
        })
        .sort()[0];
      var who = cands.filter(function (p) {
        return dueFor(v, p.id) === due;
      });
      var names = who.map(function (p) {
        return p.first;
      });
      var nameList =
        names.length > 1
          ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]
          : names[0];
      dueHtml = ui.callout(
        F.daysFrom(due) <= 10 ? 'wait' : '',
        'clock',
        people(who.length) + ' still to watch ' + esc(v.title),
        'Due ' +
          F.day(due) +
          ', in ' +
          plural(F.daysFrom(due), 'day') +
          ': ' +
          esc(nameList) +
          '. Reminders go by notification and email.',
        MS.readOnly()
          ? ''
          : '<button class="btn sm" type="button" data-act="remind-due" data-id="' +
              v.id +
              '" data-n="' +
              who.length +
              '"' +
              (S.remindedDue === v.id ? ' disabled' : '') +
              '>' +
              (S.remindedDue === v.id
                ? 'Reminded'
                : 'Remind ' +
                  who.length +
                  (who.length === 1 ? ' person' : ' people')) +
              '</button>',
      );
    });
    var head =
      '<thead><tr><th class="tr-m-who" scope="col">Person</th>' +
      vids
        .map(function (v) {
          return (
            '<th class="tr-m-col" scope="col"><a href="' +
            MS.link('training', 'watch', v.id) +
            '">' +
            esc(v.title) +
            '</a><span class="tr-m-rule">' +
            esc(ruleShort(v.required)) +
            '</span></th>'
          );
        })
        .join('') +
      '<th class="r"><span class="sr">Actions</span></th></tr></thead>';
    var firstNa = true;
    var firstRemind = true;
    var rows = D.company.positions
      .map(function (pos) {
        var people = D.people.filter(function (p) {
          return p.position === pos;
        });
        return (
          '<tr class="tr-m-grp"><th colspan="' +
          (vids.length + 2) +
          '" scope="rowgroup">' +
          esc(pos) +
          '</th></tr>' +
          people
            .map(function (p) {
              var sub =
                esc(p.title) +
                (p.status === 'onboarding'
                  ? ', starts ' + F.short(p.start)
                  : p.status === 'leaving'
                    ? ', last day ' + F.short(p.lastDay)
                    : '');
              var cells = vids
                .map(function (v) {
                  var w = Q.watched(p.id, v.id);
                  if (!requiredFor(v, p.id)) {
                    var na =
                      '<td class="tr-m-na"' +
                      (firstNa ? ' data-note="na"' : '') +
                      '><span class="sr">Not required</span>' +
                      (w >= 100 ? MS.icon('check', 'sm') : '') +
                      '</td>';
                    firstNa = false;
                    return na;
                  }
                  if (w >= 100)
                    return (
                      '<td class="tr-m-done">' +
                      MS.icon('check', 'sm') +
                      '<span class="num">' +
                      F.short(doneOn(p.id, v.id)) +
                      '</span><span class="sr"> watched</span></td>'
                    );
                  var due = dueFor(v, p.id);
                  var over = F.daysFrom(due) < 0;
                  return (
                    '<td' +
                    (over ? ' class="tr-m-late"' : '') +
                    '>' +
                    (w > 0
                      ? '<span class="num">' + w + '%</span>'
                      : '<span class="sr">Not started</span>') +
                    (over
                      ? '<span class="tr-m-over">Was due ' +
                        F.short(due) +
                        '</span>'
                      : '') +
                    '</td>'
                  );
                })
                .join('');
              var od = overdue(p);
              var act = '';
              if (od.length && !MS.readOnly()) {
                act =
                  '<button class="btn sm" type="button" data-act="remind" data-person="' +
                  p.id +
                  '"' +
                  (S.reminded[p.id] ? ' disabled' : '') +
                  (firstRemind ? ' data-note="remind"' : '') +
                  '>' +
                  (S.reminded[p.id] ? 'Reminded' : 'Remind') +
                  '</button>';
                firstRemind = false;
              }
              var nm =
                p.id === ctx.me.id
                  ? '<span class="hl">' + esc(MS.name(p.id)) + '</span>'
                  : '<a href="' +
                    MS.link('people', 'person', p.id) +
                    '">' +
                    esc(MS.name(p.id)) +
                    '</a>';
              return (
                '<tr><th class="tr-m-who" scope="row"><span class="who">' +
                ui.av(p.id, 'sm') +
                '<span class="grow"><span class="li-title" style="display:block">' +
                nm +
                '</span><span class="li-sub" style="display:block">' +
                sub +
                '</span></span></span></th>' +
                cells +
                '<td class="r">' +
                act +
                '</td></tr>'
              );
            })
            .join('')
        );
      })
      .join('');
    var sum =
      '<p class="tr-sum" data-note="summary"><span class="tr-sum-big num">' +
      upToDate +
      '</span><span>of ' +
      D.people.length +
      ' people have watched everything required of them.' +
      (late.length
        ? ' ' +
          esc(
            late
              .map(function (p) {
                return MS.name(p.id);
              })
              .join(', '),
          ) +
          (late.length === 1 ? ' is' : ' are') +
          ' overdue.'
        : ' Nobody is overdue.') +
      '</span></p>';
    return (
      '<div class="page wide" style="max-width:1240px">' +
      ui.ph({
        title: 'Training',
        sub: 'Who has watched the videos required of them.',
        actions: uploadButton(ctx),
      }) +
      managerTabs(ctx, 'progress') +
      sum +
      (dueHtml
        ? '<div style="margin-bottom:18px" data-note="due">' +
          dueHtml +
          '</div>'
        : '') +
      '<div class="sheet table-wrap tr-mwrap" data-note="matrix"><table class="table tr-matrix"><caption class="sr">Required training by person</caption>' +
      head +
      '<tbody>' +
      rows +
      '</tbody></table></div>' +
      '<div class="legend tr-legend"><span>' +
      MS.icon('check', 'sm') +
      ' Watched, with the date</span><span><span class="num">35%</span> Started</span><span><i class="tr-sw blank"></i>Not started</span><span><i class="tr-sw"></i>Not required for them</span><span><span class="num" style="color:var(--wait);font-weight:650">60%</span> Overdue</span></div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------ modals */
  function whoOptions(name, current) {
    return (
      '<div class="tr-who-opts">' +
      WHO.map(function (w) {
        return (
          '<label class="option"><input type="radio" name="' +
          name +
          '" value="' +
          w +
          '"' +
          (current === w ? ' checked' : '') +
          '><span><span class="o-title" style="display:block">' +
          w +
          '</span><span class="o-sub">' +
          groupPeople(w).length +
          ' people</span></span></label>'
        );
      }).join('') +
      '</div>'
    );
  }
  function withinSelect(id, current) {
    var opts = [
      ['First week', 'In their first week'],
      ['Two weeks', 'Within two weeks'],
      ['By Fri 16 Oct', 'By Fri 16 Oct'],
    ];
    return (
      '<div class="field"><label for="' +
      id +
      '">By when</label><select class="select" id="' +
      id +
      '">' +
      opts
        .map(function (o) {
          return (
            '<option value="' +
            o[0] +
            '"' +
            (current === o[0] ? ' selected' : '') +
            '>' +
            o[1] +
            '</option>'
          );
        })
        .join('') +
      '</select><span class="f-hint">New starters get the same time from their first day.</span></div>'
    );
  }
  function readRequire(name, selId) {
    var r = document.querySelector('input[name="' + name + '"]:checked');
    var s = document.getElementById(selId);
    return { who: r ? r.value : 'Everyone', within: s ? s.value : 'Two weeks' };
  }
  function toldCount(v) {
    return D.people.filter(function (p) {
      return (
        requiredFor(v, p.id) &&
        Q.watched(p.id, v.id) < 100 &&
        p.status !== 'leaving'
      );
    }).length;
  }
  function decide(ctx, v, outcome, note) {
    v.reviewed = { by: ctx.me.id, at: NOW, outcome: outcome, note: note || '' };
    v.status =
      outcome === 'changes'
        ? 'changes'
        : outcome === 'declined'
          ? 'declined'
          : 'live';
    if (outcome === 'publish' || outcome === 'required') {
      v.official = false;
      if (REVIEW_EXTRA[v.id] && /Waiting for a manager/.test(v.desc || ''))
        v.desc = REVIEW_EXTRA[v.id].desc;
    }
    MS.closeLayer();
    rerender();
    if (MS.tour) MS.tour.mark('video-reviewed');
  }

  MS.page('training', {
    roles: ['admin', 'manager', 'tl', 'employee'],
    title: function (ctx) {
      if (ctx.p1 === 'watch') {
        var v = Q.video(ctx.p2);
        if (v) return v.title;
      }
      return 'Training';
    },
    render: function (ctx) {
      var lock = lockedFor();
      if (lock) return lock;
      var S = ctx.local;
      if (S.forRole !== ctx.role) {
        S.forRole = ctx.role;
        S.pos = {};
        S.cov = {};
        S.rec = {};
        S.up = null;
        if (engine.timer) {
          clearInterval(engine.timer);
          engine.timer = null;
          engine.vid = null;
        }
      }
      var sub = ctx.p1;
      if (sub === 'watch') return watch(ctx);
      if (sub === 'upload') return upload(ctx);
      if (ctx.manager && sub === 'review') return review(ctx);
      if (ctx.manager && sub === 'progress') return progress(ctx);
      return library(ctx);
    },
    mount: function (ctx, view) {
      Array.prototype.forEach.call(
        view.querySelectorAll('video[data-real]'),
        function (el) {
          wireReal(ctx, el);
        },
      );
      Array.prototype.forEach.call(
        view.querySelectorAll('.tr-track'),
        function (t) {
          t.addEventListener('keydown', function (e) {
            var vid = t.getAttribute('data-track');
            var S = ctx.local;
            var pos = S.pos[vid] || 0;
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp')
              pos = Math.min(100, pos + 5);
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown')
              pos = Math.max(0, pos - 5);
            else if (e.key === 'Home') pos = 0;
            else if (e.key === 'End') pos = 99;
            else return;
            e.preventDefault();
            S.pos[vid] = pos;
            paint(vid);
          });
        },
      );
      var pv = view.querySelector('#up-preview');
      if (pv) {
        pv.addEventListener('loadedmetadata', function () {
          var U = ctx.local.up;
          if (!U || !U.file || !isFinite(pv.duration)) return;
          U.file.dur = clock(pv.duration);
          U.file.long = pv.duration > 300;
          var len = view.querySelector('#up-len');
          if (len)
            len.textContent = [U.file.size, U.file.dur + ' long']
              .filter(Boolean)
              .join(', ');
          Array.prototype.forEach.call(
            view.querySelectorAll('.up-live .tr-p-mins'),
            function (m) {
              m.textContent = U.file.dur;
            },
          );
        });
      }
      if (engine.vid) paint(engine.vid);
    },
    actions: {
      topic: function (ctx, el) {
        ctx.local.topic = el.getAttribute('data-v');
        rerender();
      },
      search: function (ctx, el) {
        ctx.local.q = el.value;
        var at = el.selectionStart;
        rerender();
        var input = document.getElementById('tr-q');
        if (input) {
          input.focus({ preventScroll: true });
          try {
            input.setSelectionRange(at, at);
          } catch (e) {
            /* search inputs in some browsers don't support selection ranges */
          }
        }
      },
      play: function (ctx, el) {
        var vid = el.getAttribute('data-id');
        if (engine.vid === vid && engine.timer) stopEngine();
        else startEngine(vid);
      },
      seek: function (ctx, el, e) {
        var vid = el.getAttribute('data-track');
        var r = el.getBoundingClientRect();
        var p = Math.max(
          0,
          Math.min(100, ((e.clientX - r.left) / Math.max(1, r.width)) * 100),
        );
        ctx.local.pos[vid] = p;
        paint(vid);
      },
      chapter: function (ctx, el) {
        var vid = el.getAttribute('data-id');
        var v = Q.video(vid);
        var i = +el.getAttribute('data-i');
        var real = document.querySelector('video[data-real="' + vid + '"]');
        if (real) {
          real.currentTime = secsOf(v.chapters[i][0]);
          var pr = real.play();
          if (pr && pr.catch) pr.catch(function () {});
          return;
        }
        ctx.local.pos[vid] = chapterPcts(v)[i] || 0;
        if (engine.vid === vid && engine.timer) paint(vid);
        else startEngine(vid);
      },
      draft: function (ctx, el) {
        ctx.local.draft = ctx.local.draft || {};
        ctx.local.draft[el.getAttribute('data-id')] = el.value;
      },
      comment: function (ctx, el) {
        var vid = el.getAttribute('data-id');
        var ta = el.querySelector('textarea');
        var text = ta ? ta.value.trim() : '';
        if (!text) {
          MS.toast('Write a question or a tip first');
          if (ta) ta.focus();
          return;
        }
        var list = (D.trainingComments[vid] = D.trainingComments[vid] || []);
        list.push({ by: ctx.me.id, when: 'Just now', text: text });
        ctx.local.draft = ctx.local.draft || {};
        ctx.local.draft[vid] = '';
        rerender();
        var v = Q.video(vid);
        MS.toast(
          v.by === ctx.me.id
            ? 'Posted'
            : 'Posted. ' + MS.first(v.by) + ' gets a notification.',
        );
      },
      quiz: function (ctx, el) {
        ctx.local.quiz = ctx.local.quiz || {};
        ctx.local.quiz[el.getAttribute('data-id')] = +el.getAttribute('data-i');
        rerender();
      },
      'make-req': function (ctx, el) {
        var v = Q.video(el.getAttribute('data-id'));
        var r = v.required || { who: 'Everyone', within: 'Two weeks' };
        MS.modal({
          title: v.required
            ? 'Change who it’s required for'
            : 'Make it required',
          sub: esc(v.title),
          body:
            '<fieldset class="tr-fs"><legend>Who has to watch it</legend>' +
            whoOptions('req-who', r.who) +
            '</fieldset>' +
            withinSelect('req-within', r.within) +
            '<p class="small muted">Everyone in the group who hasn’t watched it gets a notification and sees it at the top of Training.</p>',
          foot:
            (v.required
              ? '<button class="btn quiet" type="button" data-act="req-clear" data-id="' +
                v.id +
                '" style="margin-right:auto">Make it optional</button>'
              : '') +
            '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="req-go" data-id="' +
            v.id +
            '">' +
            (v.required ? 'Save' : 'Make required') +
            '</button>',
        });
      },
      'req-go': function (ctx, el) {
        var v = Q.video(el.getAttribute('data-id'));
        v.required = readRequire('req-who', 'req-within');
        MS.closeLayer();
        rerender();
        MS.toast(
          'Required for ' +
            whoLabel(v.required.who) +
            ', ' +
            withinText(v.required.within) +
            '. ' +
            people(toldCount(v)) +
            ' who haven’t watched it have been told.',
        );
      },
      'req-clear': function (ctx, el) {
        var v = Q.video(el.getAttribute('data-id'));
        var was = v.required;
        v.required = null;
        MS.closeLayer();
        rerender();
        MS.toast('Made optional. It’s off everyone’s list.', function () {
          v.required = was;
          rerender();
        });
      },
      'edit-video': function (ctx, el) {
        var v = Q.video(el.getAttribute('data-id'));
        MS.modal({
          title: 'Edit details',
          sub: 'The video itself stays the same.',
          body:
            '<div class="field"><label for="ev-title">Title</label><input class="input" id="ev-title" value="' +
            esc(v.title) +
            '"></div>' +
            '<div class="field"><label for="ev-topic">Topic</label><select class="select" id="ev-topic">' +
            D.topics
              .map(function (t) {
                return (
                  '<option' +
                  (t === v.topic ? ' selected' : '') +
                  '>' +
                  esc(t) +
                  '</option>'
                );
              })
              .join('') +
            '</select></div>' +
            '<div class="field"><label for="ev-desc">Description</label><textarea class="textarea" id="ev-desc">' +
            esc(descOf(v)) +
            '</textarea></div>',
          foot:
            '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="edit-go" data-id="' +
            v.id +
            '">Save changes</button>',
        });
      },
      'edit-go': function (ctx, el) {
        var v = Q.video(el.getAttribute('data-id'));
        var t = document.getElementById('ev-title').value.trim();
        if (!t) {
          MS.toast('A video needs a title');
          document.getElementById('ev-title').focus();
          return;
        }
        v.title = t;
        v.topic = document.getElementById('ev-topic').value;
        v.desc = document.getElementById('ev-desc').value.trim();
        MS.closeLayer();
        rerender();
        MS.toast('Saved');
      },
      /* upload form */
      'up-file': function (ctx, el) {
        var f = el.files && el.files[0];
        if (!f) return;
        if (!/^video\//.test(f.type || '')) {
          MS.toast(
            'That isn’t a video. Choose one from your camera roll, or record one.',
          );
          return;
        }
        var U = upState(ctx);
        if (U.file && U.file.url && !U.file.used)
          URL.revokeObjectURL(U.file.url);
        var mb = f.size / 1048576;
        U.file = {
          name: f.name,
          size:
            mb >= 1
              ? mb.toFixed(mb >= 10 ? 0 : 1) + ' MB'
              : Math.max(1, Math.round(f.size / 1024)) + ' KB',
          url: URL.createObjectURL(f),
          dur: '',
        };
        U.errors.file = null;
        rerender();
      },
      'up-sample': function (ctx) {
        var U = upState(ctx);
        U.file = {
          name: 'Sample video',
          size: '',
          dur: SAMPLE.dur,
          sample: true,
        };
        if (!U.title) U.title = SAMPLE.title;
        if (!U.desc) U.desc = SAMPLE.desc;
        if (U.chapters.length === 1 && !U.chapters[0][1]) {
          U.topic = SAMPLE.topic;
          U.chapters = SAMPLE.chapters.map(function (c) {
            return c.slice();
          });
        }
        U.errors = {};
        rerender();
      },
      'up-clear': function (ctx) {
        var U = upState(ctx);
        if (U.file && U.file.url) URL.revokeObjectURL(U.file.url);
        U.file = null;
        rerender();
      },
      'up-field': function (ctx, el) {
        var U = upState(ctx);
        var k = el.getAttribute('data-k');
        var val = el.type === 'checkbox' ? el.checked : el.value;
        if (/^a\d$/.test(k)) U.a[+k.slice(1)] = val;
        else U[k] = val;
        if (k === 'title' || k === 'topic') {
          Array.prototype.forEach.call(
            document.querySelectorAll(
              '.up-live ' + (k === 'title' ? '.tr-p-title' : '.tr-p-topic'),
            ),
            function (s) {
              s.textContent = k === 'title' ? val || 'Your title here' : val;
            },
          );
          if (k === 'title' && U.errors.title && val.trim()) {
            U.errors.title = null;
            el.classList.remove('bad');
            var m = document.getElementById('up-err-title');
            if (m) m.remove();
          }
        }
        if (k === 'required' || k === 'quiz') rerender();
      },
      'up-chap': function (ctx, el) {
        var U = upState(ctx);
        var row = U.chapters[+el.getAttribute('data-i')];
        if (row) row[+el.getAttribute('data-k')] = el.value;
      },
      'up-chap-add': function (ctx) {
        var U = upState(ctx);
        U.chapters.push(['', '']);
        rerender();
        var n = document.getElementById('up-ct-' + (U.chapters.length - 1));
        if (n) n.focus();
      },
      'up-chap-del': function (ctx, el) {
        var U = upState(ctx);
        U.chapters.splice(+el.getAttribute('data-i'), 1);
        rerender();
      },
      'up-submit': function (ctx) {
        var U = upState(ctx);
        var errors = {};
        if (!U.file)
          errors.file = 'Choose a video, record one, or use the sample.';
        /* decided with the owner: hosting stays on a free tier, so videos are capped at 5 minutes */ else if (
          U.file.long
        )
          errors.file =
            'Trim it to 5 minutes or less, or split it into two videos.';
        if (!U.title.trim())
          errors.title = 'Give it a title so people can find it.';
        if (U.quiz && (!U.q.trim() || !U.a[0].trim() || !U.a[1].trim()))
          errors.quiz =
            'Add the question, the right answer and one wrong answer, or untick the quick check.';
        U.errors = errors;
        var keys = Object.keys(errors);
        if (keys.length) {
          rerender();
          MS.toast(errors[keys[0]]);
          var target = { file: 'up-file', title: 'up-title', quiz: 'up-q' }[
            keys[0]
          ];
          var t = document.getElementById(target);
          if (t) t.focus();
          return;
        }
        var manager = ctx.manager;
        var direct =
          manager || !D.rules.reviewStaffVideos || trusted(MS.ctx.me.id);
        uploadCount += 1;
        var chapters = U.chapters
          .filter(function (c) {
            return c[1].trim();
          })
          .map(function (c) {
            var t = /^\d{1,2}:\d{2}$/.test(c[0].trim()) ? c[0].trim() : '0:00';
            return [t, c[1].trim()];
          })
          .sort(function (a, b) {
            return secsOf(a[0]) - secsOf(b[0]);
          });
        var v = {
          id: 'up' + uploadCount,
          title: U.title.trim(),
          topic: U.topic,
          mins: U.file.dur || '3:24',
          by: ctx.me.id,
          official: manager,
          status: direct ? 'live' : 'review',
          added: TODAY,
          at: NOW,
          required:
            manager && U.required ? { who: U.who, within: U.within } : null,
          suggest: U.who,
          tone: U.poster,
          views: 0,
          desc: U.desc.trim(),
          chapters: chapters,
          src: U.file.url || null,
          /* the right answer goes second so it isn't always the first button */
          quiz: U.quiz
            ? {
                q: U.q.trim(),
                options: [U.a[1].trim(), U.a[0].trim()].concat(
                  U.a[2].trim() ? [U.a[2].trim()] : [],
                ),
                answer: 1,
                why: 'The answer is: ' + U.a[0].trim() + '.',
              }
            : null,
        };
        if (U.file.url) U.file.used = true;
        D.training.push(v);
        ctx.local.up = null;
        if (MS.tour) MS.tour.mark('video-uploaded');
        if (!direct) {
          location.hash = MS.link('training').slice(1);
          MS.toast(
            'Sent to ' +
              MS.first(reviewer()) +
              ' to check. You’ll get a notification when it’s live.',
          );
        } else if (v.required) {
          location.hash = MS.link('training', 'watch', v.id).slice(1);
          MS.toast(
            'Published and required for ' +
              whoLabel(v.required.who) +
              '. ' +
              people(toldCount(v)) +
              ' have been told.',
          );
        } else {
          location.hash = MS.link('training', 'watch', v.id).slice(1);
          MS.toast('Published. It’s in the library under ' + v.topic + '.');
        }
      },
      /* review */
      'rv-publish': function (ctx, el) {
        var v = Q.video(el.getAttribute('data-id'));
        decide(ctx, v, 'publish');
        MS.toast(
          'Published. ' +
            MS.first(v.by) +
            ' has been told, and it’s in the library under ' +
            v.topic +
            '.',
        );
      },
      'rv-required': function (ctx, el) {
        var v = Q.video(el.getAttribute('data-id'));
        var x = REVIEW_EXTRA[v.id] || {};
        MS.modal({
          title: 'Publish and make required',
          sub: esc(v.title) + ', by ' + esc(MS.name(v.by)),
          body:
            '<fieldset class="tr-fs"><legend>Who has to watch it</legend>' +
            whoOptions('rv-who', v.suggest || x.suggest || 'Everyone') +
            '</fieldset>' +
            withinSelect('rv-within', 'Two weeks') +
            '<p class="small muted">' +
            esc(MS.first(v.by)) +
            ' is told it’s live. Everyone in the group gets a notification and sees it at the top of Training.</p>',
          foot:
            '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="rv-required-go" data-id="' +
            v.id +
            '">Publish and make required</button>',
        });
      },
      'rv-required-go': function (ctx, el) {
        var v = Q.video(el.getAttribute('data-id'));
        v.required = readRequire('rv-who', 'rv-within');
        decide(ctx, v, 'required');
        MS.toast(
          'Published and required for ' +
            whoLabel(v.required.who) +
            '. ' +
            people(toldCount(v)) +
            ' have been told.',
        );
      },
      'rv-changes': function (ctx, el) {
        var v = Q.video(el.getAttribute('data-id'));
        var first = MS.first(v.by);
        MS.modal({
          title: 'Ask ' + esc(first) + ' for changes',
          sub: esc(v.title),
          body:
            '<div class="field"><label for="rv-msg">What should change</label><textarea class="textarea" id="rv-msg" placeholder="e.g. Can you film the descale step a bit closer?"></textarea><span class="f-hint">' +
            esc(first) +
            ' gets this as a notification. The video stays out of the library until a new version comes in.</span></div>' +
            '<div><span class="small muted" style="display:block;margin-bottom:6px">Common ones</span><div class="tr-picks">' +
            CHANGE_PICKS.map(function (t, i) {
              return (
                '<button class="btn sm" type="button" data-act="rv-pick" data-i="' +
                i +
                '">' +
                esc(t) +
                '</button>'
              );
            }).join('') +
            '</div></div>',
          foot:
            '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="rv-changes-go" data-id="' +
            v.id +
            '">Send to ' +
            esc(first) +
            '</button>',
        });
      },
      'rv-pick': function (ctx, el) {
        var ta = document.getElementById('rv-msg');
        if (!ta) return;
        var t = CHANGE_PICKS[+el.getAttribute('data-i')];
        ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + t;
        ta.focus();
      },
      'rv-changes-go': function (ctx, el) {
        var v = Q.video(el.getAttribute('data-id'));
        var msg = (document.getElementById('rv-msg') || {}).value || '';
        if (!msg.trim()) {
          MS.toast(
            'Say what should change, so ' +
              MS.first(v.by) +
              ' knows what to fix',
          );
          var ta = document.getElementById('rv-msg');
          if (ta) ta.focus();
          return;
        }
        decide(ctx, v, 'changes', msg.trim());
        MS.toast(
          'Sent to ' +
            MS.first(v.by) +
            '. It comes back here when a new version is uploaded.',
        );
      },
      'rv-decline': function (ctx, el) {
        var v = Q.video(el.getAttribute('data-id'));
        MS.modal({
          title: 'Decline this video?',
          sub: esc(v.title) + ', by ' + esc(MS.name(v.by)),
          body:
            '<div class="field"><label for="rv-why">Tell ' +
            esc(MS.first(v.by)) +
            ' why <span class="faint" style="font-weight:500">(optional, but it helps)</span></label><textarea class="textarea" id="rv-why" placeholder="e.g. We already have one on this, and the method has changed since."></textarea></div><p class="small muted">It won’t go in the library. ' +
            esc(MS.first(v.by)) +
            ' can still see it in their uploads.</p>',
          foot:
            '<button class="btn" type="button" data-act="close">Cancel</button><button class="btn primary" type="button" data-act="rv-decline-go" data-id="' +
            v.id +
            '">Decline video</button>',
        });
      },
      'rv-decline-go': function (ctx, el) {
        var v = Q.video(el.getAttribute('data-id'));
        var why = (
          (document.getElementById('rv-why') || {}).value || ''
        ).trim();
        decide(ctx, v, 'declined', why);
        MS.toast(
          'Declined. ' +
            MS.first(v.by) +
            ' has been told' +
            (why ? ' why.' : '.'),
          function () {
            v.status = 'review';
            v.reviewed = null;
            rerender();
          },
        );
      },
      /* progress */
      remind: function (ctx, el) {
        var pid = el.getAttribute('data-person');
        ctx.local.reminded = ctx.local.reminded || {};
        ctx.local.reminded[pid] = true;
        rerender();
        MS.toast(
          'Reminder sent to ' + MS.first(pid) + ' by notification and email',
        );
      },
      'remind-due': function (ctx, el) {
        ctx.local.remindedDue = el.getAttribute('data-id');
        rerender();
        MS.toast(
          'Reminder sent to ' +
            el.getAttribute('data-n') +
            ' people by notification and email',
        );
      },
    },
    notes: function (ctx) {
      var sub = ctx.p1;
      if (!MS.planHas('hr')) {
        return [
          {
            at: '.ph h1',
            title: 'Locked, not hidden',
            body: 'Training stays in the menu on Small with a lock, so people can see what Pro adds instead of discovering it by accident.',
          },
          {
            at: '.sheet p.muted',
            title: 'What Pro adds, in one sentence',
            body: 'Policies, training videos, onboarding and staff records, with the price and the head count. No feature grid to decode.',
          },
          ctx.role === 'admin'
            ? {
                at: '.sheet .btn',
                title: 'Only the owner gets a button',
                body: 'Tess is the one who can change the plan, so she gets Compare plans. Everyone else is told to ask her.',
              }
            : {
                at: '.sheet p:last-child',
                title: 'Staff are told who to ask',
                body: 'Only the owner can change the plan, so staff and managers get a name rather than an upgrade button they can’t use.',
              },
        ];
      }
      if (sub === 'watch') {
        var v = Q.video(ctx.p2);
        if (!v || (v.status !== 'live' && v.by !== ctx.me.id && !ctx.manager)) {
          return [
            {
              at: '.empty h3',
              title: 'Unpublished videos stay private',
              body: 'Until a manager publishes a staff video, only the person who made it and managers can open it, even from a shared link.',
            },
            {
              at: '.empty p',
              title: 'Say why, not just “not found”',
              body: 'Someone who follows a link from a teammate learns that the video exists and is being checked, so they know to look again later.',
            },
            {
              at: '.empty .btn',
              title: 'Always a way back',
              body: 'A dead end gets one obvious button back to the library rather than the browser’s back button.',
            },
          ];
        }
        if (v.status !== 'live') {
          var pending = [
            {
              at: '.tr-watch .callout',
              title: 'Where it stands, above the player',
              body: ctx.manager
                ? 'A video waiting to be checked says so before anything else, with a link back to To review where the decision is made.'
                : 'The person who uploaded it sees that it’s waiting and what happens next: a notification when it’s live. No need to ask.',
            },
            {
              at: '[data-note="player"]',
              title: 'Watch it before deciding',
              body: 'Unpublished videos play the same way, but watching them isn’t recorded against anyone. A manager checking it shouldn’t tick off their own training.',
            },
            {
              at: '[data-note="required-box"]',
              title: 'Suggested, not required',
              body: 'Nobody has it on their list until it’s published. The uploader’s suggestion is shown so the manager can see who it was meant for.',
            },
          ];
          if ((v.chapters || []).length)
            pending.push({
              at: '[data-note="chapters"]',
              title: 'Chapters come from the uploader',
              body: 'The person filming knows where each step starts. Their chapters are checked along with the video.',
            });
          return pending;
        }
        var n = [
          {
            at: '[data-note="player"]',
            title: 'Watched means it was played',
            body: 'A video counts as watched once 90% of it has actually played, so the outro doesn’t matter. Jumping between chapters is fine for a rewatch, but skipping to the end doesn’t tick it off. The shaded part of the bar shows what has been played.',
          },
          {
            at: '[data-note="chapters"]',
            title: 'Chapters for the 6am rewatch',
            body: 'Most rewatching is for one step: the dose, which chemical goes where. Chapters jump straight there, and the current one is highlighted the way the roster highlights your own shift.',
          },
          {
            at: '[data-note="required-box"]',
            title: 'Required says for whom and by when',
            body: 'Every video is either required for a named group by a date, or optional. Nothing in between, so nobody has to wonder whether a video counts.',
          },
        ];
        if (v && v.policy)
          n.push({
            at: '[data-note="policy-link"]',
            title: 'The video sits next to its policy',
            body: 'The allergen video shows what the allergen policy says. Linking them means people sign the policy and watch the video in the same week, and staff can see straight away whether they’ve signed.',
          });
        if (ctx.manager)
          n.push({
            at: '[data-note="watched-by"]',
            title: 'Coverage is one click from the video',
            body: 'Managers see how many have watched it, can make it required for a position from here, and can jump to Progress for the names.',
          });
        else
          n.push({
            at: '[data-note="comments"]',
            title: 'Questions under the video',
            body: 'The answer helps the next person too, and it usually comes from whoever made the video rather than the manager. The maker gets a notification for every question.',
          });
        if (v && quizOf(v) && v.status === 'live')
          n.push({
            at: '[data-note="quick-check"]',
            title: 'One question, not an exam',
            body: 'An optional single question at the end checks the main point landed. It isn’t marked or reported, so nobody rushes it.',
          });
        return n.slice(0, 6);
      }
      if (sub === 'upload' && !uploadAllowed(ctx)) {
        return [
          {
            at: '.empty h3',
            title: 'Say it’s switched off, not broken',
            body: MS.readOnly()
              ? 'While Minishift is paused nothing new can be added, and the page says so instead of showing a form that can’t be sent.'
              : 'An owner can turn staff uploads off in Settings. Anyone who follows an old link learns why, rather than meeting a form that fails.',
          },
          {
            at: '.empty p',
            title: 'Point to a person',
            body: 'If something is worth filming, the person to tell is named. Uploads being off shouldn’t stop the knowledge reaching the manager.',
          },
          {
            at: '.empty .btn',
            title: 'The library still works',
            body: 'Watching is never switched off, so the way out goes straight back to the videos.',
          },
        ];
      }
      if (sub === 'upload') {
        var direct =
          ctx.manager || !D.rules.reviewStaffVideos || trusted(ctx.me.id);
        return [
          {
            at: '[data-note="capture"]',
            title: 'Opens the camera on a phone',
            body: 'The file input asks for the back camera, so on a phone “Record or choose a video” goes straight to filming. In this prototype a real file plays back locally and goes nowhere.',
          },
          {
            at: '[data-note="tips"]',
            title: 'Four tips before the form',
            body: 'Landscape, under five minutes, talk while you work, customers out of shot. They make the difference between a video people finish and one they don’t, so on a phone they come first.',
          },
          {
            at: '[data-note="chapters-edit"]',
            title: 'Chapters are a few seconds of typing',
            body: 'The person filming knows where each step starts. Typing it once saves everyone else scrubbing back and forth.',
          },
          direct
            ? {
                at: '[data-note="audience"]',
                title: 'Publish and make required in one go',
                body: 'A manager’s upload goes live straight away and can be made required while uploading, with the same who and by-when as everywhere else.',
              }
            : {
                at: '[data-note="audience"]',
                title: 'Staff suggest, managers decide',
                body: 'Staff say who the video is for. Whether it becomes required is a manager’s call, because required means someone gets chased for it.',
              },
          {
            at: '[data-note="poster-pick"]',
            title: 'Pick a colour, not a frame',
            body: 'Posters are the title set large on a tint, so all that’s left to choose is the tint. Nobody scrubs through a video looking for a frame that isn’t a blur of steam.',
          },
          {
            at: '[data-note="quiz"]',
            title: 'One question, optional',
            body: 'Enough to check the main point landed, not enough to feel like an exam. Most videos won’t need one.',
          },
        ];
      }
      if (ctx.manager && sub === 'review') {
        return [
          {
            at: '[data-note="queue"]',
            title: 'Why staff uploads are checked first',
            body: 'A manager catches a customer in shot, a method that doesn’t match the policy, or a safety shortcut before 17 people watch it. Owners who trust their team can turn checking off in Settings, or turn staff uploads off entirely.',
          },
          {
            at: '[data-note="review-actions"]',
            title: 'Four outcomes, each says what happens',
            body: 'Publish, publish and make required, ask for changes, or decline. Asking for changes exists so a near miss doesn’t waste someone’s effort. Declining asks for a reason.',
          },
          {
            at: '[data-note="uploader-note"]',
            title: 'The uploader’s note comes with it',
            body: 'Hamish knows why he filmed it and who needs it. His note sits right above the buttons, so the decision is made with it in view.',
          },
          {
            at: '[data-note="checks"]',
            title: 'What to check, written down',
            body: 'The same four things staff are told when filming, from the other side. A review takes a minute when you know what you’re looking for.',
          },
        ];
      }
      if (ctx.manager && sub === 'progress') {
        return [
          {
            at: '[data-note="matrix"]',
            title: 'One grid for who still needs to watch what',
            body: 'People down the side, grouped by position like the roster, and required videos across the top. The question “who hasn’t done the allergen video?” is answered without opening anything.',
          },
          {
            at: '[data-note="na"]',
            title: 'Grey means not required, blank means not started',
            body: 'A blank cell is someone to follow up. A grey one is a video that doesn’t apply to them. Telling those apart is the whole point of the grid.',
          },
          {
            at: '[data-note="remind"]',
            title: 'Remind only when something is overdue',
            body: 'Not every unwatched video is a problem. The button only appears next to people past their date, so chasing stays rare and fair.',
          },
          {
            at: '[data-note="due"]',
            title: 'The next deadline, with one button',
            body: 'Like Policies, the page leads with the deadline coming up and who still has to finish, and reminds them all at once.',
          },
        ];
      }
      if (ctx.manager) {
        return [
          {
            at: '[data-note="tabs"]',
            title: 'Three jobs, three tabs',
            body: 'Managers come here to watch, to check what staff uploaded, or to see who’s behind. The count on To review is the only number that asks for action.',
          },
          {
            at: '[data-note="posters"]',
            title: 'Posters set in type, not stock photos',
            body: 'Video is the one place a tile grid earns its place, because there is a picture. A stock photo of latte art says nothing and a phone frame is usually a blur of steam. The title set large in condensed Archivo reads at thumbnail size, on the avatar tints, so no new colours.',
          },
          {
            at: '[data-note="coverage"]',
            title: 'Coverage under each video',
            body: 'Managers see how many people have watched each one instead of their own progress. The names are in Progress.',
          },
          {
            at: '[data-tour="upload"]',
            title: 'Managers publish straight away',
            body: 'A manager’s upload goes live without review and can be made required while uploading. Staff uploads wait in To review.',
          },
        ];
      }
      var mine = Q.requiredVideos(ctx.me.id);
      var allDone =
        mine.length &&
        !mine.some(function (x) {
          return Q.watched(ctx.me.id, x.id) < 100;
        });
      return [
        allDone
          ? {
              at: '[data-note="required"]',
              title: 'The section stays when it’s empty',
              body: 'With everything watched it says so, and stays where it is. It’s where a new required video will appear, so people learn to look there first.',
            }
          : {
              at: '[data-note="required"]',
              title: 'Required first, with a date',
              body: 'Staff open Training to find out what they have to watch. So the page starts with what’s left and the day it’s due, then the rest of the library. A required video without a date never gets watched.',
            },
        {
          at: '[data-note="posters"]',
          title: 'Posters set in type, not stock photos',
          body: 'Video is the one place a tile grid earns its place, because there is a picture. A stock photo of latte art says nothing and a phone frame is usually a blur of steam. The title set large reads at thumbnail size, on the avatar tints, so no new colours.',
        },
        {
          at: '[data-note="byline"]',
          title: 'Made by Sara, not by “Admin”',
          body: 'Staff-made videos are a feature, so they carry the person’s name and role. Official ones say who they’re from. Credit is what gets the next person to film one.',
        },
        uploadAllowed(ctx)
          ? {
              at: '[data-tour="upload"]',
              title: 'Anyone can upload',
              body: 'In hospitality the know-how lives with the best barista, not the manager. Anyone can film the thing they explain every week, once, on their phone. A manager checks it before everyone sees it.',
            }
          : {
              at: '[data-note="uploads-off"]',
              title: 'Uploads can be switched off',
              body: 'Staff uploads are on by default, because the know-how lives with the best barista. An owner who wants a tighter library can turn them off in Settings, and staff are told so here rather than finding the button gone.',
            },
        {
          at: '[data-note="browse"]',
          title: 'Topics and search, no folders',
          body: 'Seven videos today, maybe forty in a year. Topics plus a search box covers that without anyone having to file things.',
        },
      ];
    },
  });
})();
