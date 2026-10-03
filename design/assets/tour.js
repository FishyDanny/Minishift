/* Minishift redesign prototype: the "Getting around" tour.
   Learn by doing. Each role gets its own short checklist of real tasks. A step
   ticks itself off when the person does the thing (approves the swap, signs
   the policy), not when they click Next. "Show me" takes them to the right
   screen and puts a highlighter ring around the control. */
(function () {
  'use strict';
  var MS = window.MS;

  var STEPS = {
    admin: [
      {
        id: 'invite',
        title: 'Invite your team',
        why: 'Send a link or a code. Each person gets the right access from the start.',
        route: ['people'],
        target: '[data-tour="invite"]',
        on: 'invite-sent',
        hint: 'Invite people one at a time or paste a list. Codes last 24 hours.',
      },
      {
        id: 'hours',
        title: 'Check your opening hours and rules',
        why: 'The roster is checked against these on every change.',
        route: ['settings', 'rules'],
        target: '[data-tour="rules"]',
        on: 'rules-saved',
        hint: 'These are the limits every roster, swap and pickup is checked against. Save once you have looked them over.',
      },
      {
        id: 'fill',
        title: 'Fill next week’s open shifts',
        why: 'Suggestions are pencilled in. Nothing changes until you accept them.',
        route: ['roster'],
        target: '[data-tour="fill"]',
        on: 'fill-run',
        hint: 'This suggests people for every open shift, using availability and the rules. You review each suggestion.',
      },
      {
        id: 'publish',
        title: 'Publish the roster',
        why: 'Staff see it on their phones the moment you publish.',
        route: ['roster'],
        target: '[data-tour="publish"]',
        on: 'published',
        hint: 'Publishing turns pencil into ink. You can still change shifts afterwards and people are told.',
      },
      {
        id: 'policy',
        title: 'Add your first policy',
        why: 'Write it here or upload a PDF. You see who has read and signed it.',
        route: ['policies'],
        target: '[data-tour="new-policy"]',
        on: 'policy-started',
        hint: 'Start from a blank page, a template or an existing PDF.',
      },
      {
        id: 'billing',
        title: 'Check your plan and invoices',
        why: 'One page for the plan, the card and every invoice.',
        route: ['billing'],
        target: '[data-tour="plan"]',
        on: 'billing-seen',
        hint: 'Your plan, what it costs and when the next payment is. Cancelling is on this page too.',
      },
    ],
    manager: [
      {
        id: 'floor',
        title: 'See who’s on today',
        why: 'Today shows the floor right now, then what needs you.',
        route: ['today'],
        target: '[data-tour="floor"]',
        on: 'floor-seen',
        hint: 'Every shift today on one timeline. The line is the current time.',
      },
      {
        id: 'fill',
        title: 'Fill next week’s open shifts',
        why: 'Suggestions are pencilled in. Nothing changes until you accept them.',
        route: ['roster'],
        target: '[data-tour="fill"]',
        on: 'fill-run',
        hint: 'This suggests people for every open shift, using availability and the rules. You review each suggestion.',
      },
      {
        id: 'approve',
        title: 'Approve or decline a swap',
        why: 'The rule checks are done before it reaches you.',
        route: ['requests'],
        target: '[data-tour="swap-card"]',
        on: 'swap-decided',
        hint: 'Each request shows the checks it passed. A swap that breaks a rule can’t be approved.',
      },
      {
        id: 'receipts',
        title: 'See who hasn’t signed a policy',
        why: 'Read receipts show opened, read to the end and signed.',
        route: ['policies', 'receipts', 'allergen'],
        target: '[data-tour="receipts"]',
        on: 'receipts-seen',
        hint: 'Remind everyone who hasn’t signed in one go, or one person at a time.',
      },
      {
        id: 'review',
        title: 'Check a video a staff member uploaded',
        why: 'Staff can teach each other. You decide what becomes required.',
        route: ['training', 'review'],
        target: '[data-tour="review"] .tr-rv-acts',
        on: 'video-reviewed',
        hint: 'Watch it first, just above. Then publish it, make it required for a position, or ask for changes.',
      },
    ],
    tl: [
      {
        id: 'floor',
        title: 'Your team today',
        why: 'The floor team’s day on one timeline.',
        route: ['today'],
        target: '[data-tour="floor"]',
        on: 'floor-seen',
        hint: 'Your team is listed first. The line is the current time.',
      },
      {
        id: 'auto',
        title: 'See what was approved for your team',
        why: 'Floor swaps that pass every check approve themselves.',
        route: ['requests'],
        target: '[data-tour="auto-approved"]',
        on: 'auto-seen',
        hint: 'These were approved automatically because every check passed. You can reverse one until the shift starts.',
      },
      {
        id: 'swap',
        title: 'Swap one of your own shifts',
        why: 'Team leaders work shifts too.',
        route: ['market'],
        target: '[data-tour="post-swap"]',
        on: 'swap-posted',
        hint: 'Pick a shift, then offer it to anyone or ask for one of theirs in return.',
      },
      {
        id: 'upload',
        title: 'Upload a training video',
        why: 'Film the thing you explain every week, once.',
        route: ['training'],
        target: '[data-tour="upload"]',
        on: 'video-uploaded',
        hint: 'Film it on your phone. A manager checks it before everyone sees it.',
      },
    ],
    employee: [
      {
        id: 'next',
        title: 'Find your next shift',
        why: 'It’s always the first thing on Today.',
        route: ['today'],
        target: '[data-tour="next-shift"]',
        on: 'next-seen',
        hint: 'When, where, and who you’re working with. Tap it for details or to swap it.',
      },
      {
        id: 'offer',
        title: 'Answer Alex’s swap offer',
        why: 'You decide first, then a manager checks it.',
        route: ['market'],
        target: '[data-tour="offer"] .mk-acts',
        on: 'offer-answered',
        hint: 'Alex wants your Saturday open and is offering his Sunday mid. The details and checks are just above. Accept or decline here, then Jordan checks it.',
      },
      {
        id: 'avail',
        title: 'Tell us when you can work',
        why: 'Shifts are only suggested inside your available hours.',
        route: ['availability'],
        target: '[data-tour="avail-grid"]',
        on: 'avail-saved',
        hint: 'Drag across the hours to paint them. Save when it looks right.',
      },
      {
        id: 'sign',
        title: 'Read and sign the allergen policy',
        why: 'It changed last week and needs your signature by Fri 9 Oct.',
        route: ['policies', 'read', 'allergen'],
        target: '[data-tour="sign"]',
        on: 'policy-signed',
        hint: 'Scroll to the end, then type your name to sign.',
      },
      {
        id: 'watch',
        title: 'Watch a required video',
        why: 'Required videos count towards being ready for your shifts.',
        route: ['training', 'watch', 'allergen'],
        target: '[data-tour="player"]',
        on: 'video-done',
        hint: 'Five minutes. It’s marked as watched once you reach the end.',
      },
      {
        id: 'notify',
        title: 'Choose how you hear about changes',
        why: 'Roster changes can reach you in the app or by email.',
        route: ['settings', 'notifications'],
        target: '[data-tour="notify"]',
        on: 'notify-saved',
        hint: 'Pick what reaches your phone. Save when you’re done.',
      },
    ],
  };
  var TITLES = {
    admin: 'Set up Brew & Co',
    manager: 'Getting around',
    tl: 'Getting around',
    employee: 'Getting around',
  };

  var box;
  var active = null;
  var lastRole = null;

  function role() {
    return MS.state.role;
  }
  function st(r) {
    r = r || role();
    if (!MS.state.tour[r]) {
      /* on a phone the checklist starts as a small pill so it doesn't cover the screen */
      var narrow =
        MS.el &&
        MS.el.device &&
        MS.el.device.getBoundingClientRect().width <= 760;
      MS.state.tour[r] = { done: [], open: true, min: !!narrow };
    }
    return MS.state.tour[r];
  }
  function steps() {
    return STEPS[role()] || [];
  }
  function stepById(id) {
    var s = steps();
    for (var i = 0; i < s.length; i++) if (s[i].id === id) return s[i];
    return null;
  }

  function ensureBox() {
    if (box && box.parentNode) return box;
    box = document.createElement('div');
    box.className = 'tourbox';
    box.id = 'tourbox';
    MS.el.device.appendChild(box);
    box.addEventListener('click', onBoxClick);
    return box;
  }

  function hiddenHere() {
    var def = MS.pages[MS.ctx.page];
    return !def || def.bare;
  }

  function draw() {
    ensureBox();
    if (!active) MS.el.device.classList.remove('hint-docked');
    var t = st();
    var list = steps();
    var done = t.done.length;
    if (hiddenHere() || !list.length || (!t.open && !active)) {
      box.innerHTML = active && !hiddenHere() ? spotHtml() : '';
      return;
    }
    if (t.min) {
      /* while a hint is up the pill would only repeat it, so the hint takes its place */
      if (active) {
        box.innerHTML = spotHtml();
        return;
      }
      box.innerHTML =
        '<button class="btn dock-min" type="button" data-tour-act="expand">' +
        MS.icon('check', 'sm') +
        MS.esc(TITLES[role()]) +
        ' <span class="faint num">' +
        done +
        ' of ' +
        list.length +
        '</span></button>' +
        spotHtml();
      return;
    }
    var allDone = done === list.length;
    box.innerHTML =
      '<section class="dock" aria-label="' +
      MS.esc(TITLES[role()]) +
      '">' +
      '<div class="dock-head"><span class="d-title">' +
      MS.esc(TITLES[role()]) +
      '</span><span class="d-count">' +
      done +
      ' of ' +
      list.length +
      '</span>' +
      '<button class="icon-btn" type="button" data-tour-act="min" aria-label="Minimise">' +
      MS.icon('chev-down') +
      '</button></div>' +
      '<div class="dock-progress"><span style="width:' +
      ((done / list.length) * 100).toFixed(0) +
      '%"></span></div>' +
      (allDone
        ? '<div style="padding:14px" class="stack"><strong>That’s everything.</strong><span class="small muted">You can bring this list back any time from the help button at the top of the screen.</span><div class="row"><button class="btn sm" type="button" data-tour-act="close">Close</button></div></div>'
        : '<ol>' +
          list
            .map(function (s) {
              var isDone = t.done.indexOf(s.id) !== -1;
              var cur = active === s.id;
              return (
                '<li class="' +
                (isDone ? 'done' : '') +
                (cur ? ' cur' : '') +
                '"><span class="d-box">' +
                (isDone ? MS.icon('check') : '') +
                '</span>' +
                '<span class="grow"><span class="d-step" style="display:block">' +
                MS.esc(s.title) +
                '</span>' +
                (isDone
                  ? ''
                  : '<span class="d-why" style="display:block">' +
                    MS.esc(s.why) +
                    '</span>') +
                '</span>' +
                (isDone
                  ? ''
                  : '<button class="btn sm d-go" type="button" data-tour-act="show" data-id="' +
                    s.id +
                    '">Show me</button>') +
                '</li>'
              );
            })
            .join('') +
          '</ol>' +
          '<div style="padding:8px 14px 12px;display:flex;justify-content:space-between;gap:8px"><button class="link-btn small" type="button" data-tour-act="close">Hide this list</button><span class="xsmall faint">Ticks itself off as you go</span></div>') +
      '</section>' +
      spotHtml();
  }

  function spotHtml() {
    return active
      ? '<div class="spot" id="tour-spot" hidden></div><div class="hint" id="tour-hint" role="dialog" aria-live="polite" hidden></div>'
      : '';
  }

  function place() {
    if (!active || !box) return;
    var s = stepById(active);
    var spot = box.querySelector('#tour-spot');
    var hint = box.querySelector('#tour-hint');
    if (!s || !spot || !hint) return;
    var target = MS.el.app.querySelector(s.target);
    var d = MS.el.device.getBoundingClientRect();
    var view = MS.el.app.querySelector('.view');
    hint.hidden = false;
    var body =
      '<div class="h-title">' +
      MS.esc(s.title) +
      '</div><div>' +
      MS.esc(s.hint) +
      '</div><div class="h-foot"><button type="button" data-tour-act="skip">Not now</button><button type="button" data-tour-act="got" data-id="' +
      s.id +
      '">Got it</button></div>';
    var vr0 = view ? view.getBoundingClientRect() : d;
    var r0 =
      target && target.getClientRects().length
        ? target.getBoundingClientRect()
        : null;
    /* a hint must never sit on top of the control it points at. On phones, and for
       targets taller than half the screen, it docks at the bottom and the page gets
       extra room so everything can scroll clear of it. */
    var docked = !r0 || MS.narrow() || r0.height > vr0.height * 0.5;
    MS.el.device.classList.toggle('hint-docked', docked);
    hint.classList.toggle('docked', docked);
    hint.style.left = '';
    hint.style.top = '';
    hint.style.transform = '';
    if (!r0) {
      spot.hidden = true;
      hint.innerHTML = body;
      return;
    }
    var r = r0;
    if (view && view.contains(target)) {
      var vr = view.getBoundingClientRect();
      if (docked && (r.top < vr.top || r.top > vr.top + 80)) {
        /* docked hints cover the bottom of the screen, so bring the target to the top */
        view.scrollTo({
          top: view.scrollTop + r.top - vr.top - 16,
          behavior: 'instant',
        });
        r = target.getBoundingClientRect();
      } else if (r.top < vr.top || r.bottom > vr.bottom) {
        MS.scrollToEl(target, false);
        r = target.getBoundingClientRect();
      }
    }
    spot.hidden = false;
    spot.style.top = r.top - d.top - 5 + 'px';
    spot.style.left = r.left - d.left - 5 + 'px';
    spot.style.width = r.width + 10 + 'px';
    spot.style.height = r.height + 10 + 'px';
    hint.innerHTML = body;
    if (docked) return;
    var hw = Math.min(280, d.width - 24);
    var left = Math.min(Math.max(12, r.left - d.left), d.width - hw - 12);
    var below = r.bottom - d.top + 14;
    var hh = hint.offsetHeight || 120;
    var top =
      below + hh < d.height - 12
        ? below
        : Math.max(12, r.top - d.top - hh - 14);
    hint.style.left = left + 'px';
    hint.style.top = top + 'px';
  }

  function mark(evt) {
    var changed = false;
    var t = st();
    steps().forEach(function (s) {
      if ((s.on === evt || s.id === evt) && t.done.indexOf(s.id) === -1) {
        t.done.push(s.id);
        changed = true;
        /* a "look at this" step is done on arrival; keep its hint up until it's dismissed */
        if (active === s.id && !/-seen$/.test(evt)) active = null;
      }
    });
    if (changed) {
      MS.save();
      draw();
    }
  }

  function show(id) {
    var s = stepById(id);
    if (!s) return;
    active = id;
    var t = st();
    t.min = true;
    MS.save();
    var hash = MS.link.apply(null, s.route);
    if (location.hash === hash) {
      draw();
      setTimeout(place, 20);
    } else {
      location.hash = hash.slice(1);
    }
  }

  function onBoxClick(e) {
    var b = e.target.closest('[data-tour-act]');
    if (!b) return;
    var act = b.getAttribute('data-tour-act');
    var t = st();
    if (act === 'show') show(b.getAttribute('data-id'));
    else if (act === 'min') {
      t.min = true;
      MS.save();
      draw();
    } else if (act === 'expand') {
      t.min = false;
      t.open = true;
      active = null;
      MS.save();
      draw();
    } else if (act === 'close') {
      t.open = false;
      active = null;
      MS.save();
      draw();
    } else if (act === 'skip') {
      active = null;
      draw();
    } else if (act === 'got') {
      mark(b.getAttribute('data-id'));
      active = null;
      t.min = false;
      MS.save();
      draw();
    }
  }

  /* doing the real thing on the highlighted control ticks the step off */
  document.addEventListener(
    'click',
    function (e) {
      if (!active) return;
      var s = stepById(active);
      if (!s) return;
      var hit = e.target.closest(s.target);
      if (hit && MS.el.app.contains(hit)) {
        var id = s.id;
        setTimeout(function () {
          if (active === id) {
            active = null;
            draw();
          }
        }, 0);
      }
    },
    true,
  );

  var scrollBound = null;
  MS.tour = {
    steps: STEPS,
    onRender: function (ctx) {
      if (lastRole !== ctx.role) {
        if (lastRole !== null) active = null;
        lastRole = ctx.role;
      }
      draw();
      var view = MS.el.app.querySelector('.view');
      if (view && view !== scrollBound) {
        view.addEventListener(
          'scroll',
          function () {
            if (active) place();
          },
          { passive: true },
        );
        scrollBound = view;
      }
      if (active) setTimeout(place, 40);
    },
    open: function () {
      var t = st();
      t.open = true;
      t.min = false;
      MS.save();
      draw();
    },
    restart: function () {
      MS.state.tour[role()] = { done: [], open: true, min: false };
      active = null;
      MS.save();
      draw();
      MS.toast(
        'Tour restarted for the ' +
          MS.ROLE_LABEL[role()].toLowerCase() +
          ' view',
      );
    },
    mark: mark,
  };
  window.addEventListener('resize', function () {
    if (active) place();
  });
})();
