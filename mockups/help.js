/* Minishift mockups — in-app Help menu + onboarding tour.
   Auto-loaded by icons.js. No-ops on pages without a .topbar (public pages).
   Plain JS, no deps. Uses the design-system classes in styles.css. */
(function () {
  function init() {
    var topbar = document.querySelector('.topbar');
    if (!topbar) return; // public/auth pages have no app topbar

    /* ---------- Inject help button into the topbar ---------- */
    var bell = topbar.querySelector('.icon-btn'); // first icon-btn is the bell
    var helpBtn = document.createElement('button');
    helpBtn.className = 'icon-btn help-btn';
    helpBtn.setAttribute('aria-label', 'Help & shortcuts');
    helpBtn.title = 'Help & shortcuts';
    helpBtn.innerHTML = '<svg class="ic"><use href="#i-help"/></svg>';
    if (bell) topbar.insertBefore(helpBtn, bell);
    else topbar.appendChild(helpBtn);

    /* ---------- Build the help panel ---------- */
    var panel = document.createElement('div');
    panel.className = 'help-panel';
    panel.id = 'helpPanel';
    panel.innerHTML =
      '<div class="hp-head"><svg class="ic"><use href="#i-help"/></svg>' +
      '<h4>Help &amp; shortcuts</h4><div class="spacer"></div></div>' +
      '<div class="hp-body">' +
      '<div class="hp-tour" id="hpTour">' +
      '<svg class="ic"><use href="#i-compass"/></svg>' +
      '<div class="t"><b>Take the tour</b><span>2-min walkthrough for new users</span></div>' +
      '<span class="kbd">⌘T</span>' +
      '</div>' +
      '<div class="hp-section">' +
      '<div class="hp-label">Keyboard</div>' +
      '<ul class="hp-shortcuts">' +
      sc('Command palette', '⌘K') +
      sc('Dashboard', '⌘1') +
      sc('Roster', '⌘2') +
      sc('Generate roster', '⌘G') +
      sc('Invite employee', '⌘I') +
      sc('Close / cancel', 'Esc') +
      sc('Move · select', '↑↓ ↵') +
      '</ul></div>' +
      '<div class="hp-section">' +
      '<div class="hp-label">Jump to</div>' +
      '<ul class="hp-links">' +
      link('modals.html', 'blocks', 'Modals &amp; elements') +
      link('settings.html', 'gear', 'Settings') +
      link('billing.html', 'card', 'Billing &amp; plan') +
      link('index.html', 'folder', 'Mockup index') +
      '</ul></div>' +
      '</div>' +
      '<div class="hp-foot"><span class="dot"></span> All systems normal · v0.1</div>';
    document.body.appendChild(panel);

    function sc(label, key) {
      return (
        '<li><span class="label">' +
        label +
        '</span><span class="kbd">' +
        key +
        '</span></li>'
      );
    }
    function link(href, ic, label) {
      return (
        '<li><a href="' +
        href +
        '"><svg class="ic"><use href="#i-' +
        ic +
        '"/></svg><span>' +
        label +
        '</span></a></li>'
      );
    }

    /* ---------- Panel toggle ---------- */
    function openPanel() {
      panel.classList.add('open');
      helpBtn.setAttribute('aria-expanded', 'true');
    }
    function closePanel() {
      panel.classList.remove('open');
      helpBtn.setAttribute('aria-expanded', 'false');
    }
    function togglePanel(e) {
      e.stopPropagation();
      if (panel.classList.contains('open')) closePanel();
      else openPanel();
    }
    helpBtn.addEventListener('click', togglePanel);
    document.addEventListener('click', function (e) {
      if (
        panel.classList.contains('open') &&
        !panel.contains(e.target) &&
        e.target !== helpBtn
      )
        closePanel();
    });

    /* ---------- Tour ---------- */
    var STEPS = [
      {
        sel: '.sidebar-brand',
        title: 'Welcome to Minishift',
        body: 'This is your workspace for Brew & Co Café. Everything — rostering, people and monitoring — is one click away in the sidebar.',
      },
      {
        sel: '.sidebar-nav',
        title: 'Three areas, one tool',
        body: 'Workforce holds rosters, the auto-scheduler, trading and bidding. People covers employees, HR and policies. Monitor is consent-first activity for remote staff.',
      },
      {
        sel: '.search',
        title: 'The command palette',
        body: 'Press ⌘K to jump to any page or trigger an action — generate a roster, invite staff, publish a policy — without leaving the keyboard.',
      },
      {
        sel: '.grid.cols-4',
        title: 'Your day at a glance',
        body: 'Live counts for shifts, unfilled slots, pending approvals and compliance alerts. Click any card to dig in.',
      },
      {
        sel: '.page-head .actions',
        title: 'Generate a compliant roster',
        body: 'The auto-scheduler fills the week against Australian labour rules (12h daily max, 152h monthly cap, 10h rest) and your staff’s availability — then flags any breach before you publish.',
      },
      {
        sel: '.trial-banner',
        title: 'Trial & billing',
        body: 'You’re on a 14-day trial with no card on file. Manage or upgrade your plan anytime under Billing — self-serve through Stripe.',
      },
      {
        sel: null,
        title: 'You’re all set',
        body: 'That’s the tour. Re-open it anytime from Help (⌘T), and use ⌘K to move fast. Go publish your first roster.',
      },
    ];

    var backdrop,
      spotlight,
      card,
      idx = 0;

    function buildTour() {
      if (backdrop) return;
      backdrop = document.createElement('div');
      backdrop.className = 'tour-backdrop';
      spotlight = document.createElement('div');
      spotlight.className = 'tour-spotlight';
      card = document.createElement('div');
      card.className = 'tour-card';
      document.body.appendChild(backdrop);
      document.body.appendChild(spotlight);
      document.body.appendChild(card);

      backdrop.addEventListener('click', nextStep);

      card.innerHTML =
        '<div class="tc-head">' +
        '<span class="eyebrow" id="tcEyebrow"></span>' +
        '<div class="spacer"></div>' +
        '<button class="skip" id="tcSkip">Skip tour</button>' +
        '</div>' +
        '<div class="tc-body">' +
        '<h3 id="tcTitle"></h3><p id="tcBody"></p></div>' +
        '<div class="tc-foot">' +
        '<div class="dots" id="tcDots"></div>' +
        '<div class="nav">' +
        '<button class="btn sm" id="tcBack">Back</button>' +
        '<button class="btn primary sm" id="tcNext">Next</button>' +
        '</div></div>';

      document.getElementById('tcSkip').addEventListener('click', endTour);
      document.getElementById('tcBack').addEventListener('click', backStep);
      document.getElementById('tcNext').addEventListener('click', nextStep);
    }

    function positionSpotlight(sel) {
      var el = sel ? document.querySelector(sel) : null;
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      var pad = 6;
      var r;
      if (el) {
        r = el.getBoundingClientRect();
        spotlight.style.left = r.left - pad + 'px';
        spotlight.style.top = r.top - pad + 'px';
        spotlight.style.width = r.width + pad * 2 + 'px';
        spotlight.style.height = r.height + pad * 2 + 'px';
        spotlight.style.display = '';
      } else {
        // centered focus box
        var w = 120,
          h = 80;
        spotlight.style.left = vw / 2 - w / 2 + 'px';
        spotlight.style.top = vh / 2 - h / 2 + 'px';
        spotlight.style.width = w + 'px';
        spotlight.style.height = h + 'px';
      }
      return (
        r || {
          left: vw / 2,
          top: vh / 2,
          width: 120,
          height: 80,
          bottom: vh / 2 + 40,
          right: vw / 2 + 60,
        }
      );
    }

    function positionCard(r) {
      var cw = Math.min(360, window.innerWidth - 32);
      var ch = card.offsetHeight || 220;
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      var gap = 14;
      var top, left;
      // prefer below the spotlight
      if (r.bottom + gap + ch < vh) {
        top = r.bottom + gap;
      } else if (r.top - gap - ch > 0) {
        top = r.top - gap - ch;
      } else {
        top = Math.max(16, (vh - ch) / 2);
      }
      left = r.left;
      if (left + cw > vw - 16) left = vw - cw - 16;
      if (left < 16) left = 16;
      // on small screens, CSS forces bottom-center
      if (window.innerWidth > 560) {
        card.style.left = left + 'px';
        card.style.top = top + 'px';
      }
    }

    function renderStep() {
      var s = STEPS[idx];
      buildTour();
      card.classList.add('open');
      backdrop.style.display = '';
      var r = positionSpotlight(s.sel);
      document.getElementById('tcEyebrow').textContent =
        'Step ' + (idx + 1) + ' of ' + STEPS.length;
      document.getElementById('tcTitle').textContent = s.title;
      document.getElementById('tcBody').textContent = s.body;
      // dots
      var dots = document.getElementById('tcDots');
      dots.innerHTML = STEPS.map(function (_, i) {
        return '<span class="d' + (i === idx ? ' on' : '') + '"></span>';
      }).join('');
      // buttons
      document.getElementById('tcBack').style.display = idx === 0 ? 'none' : '';
      var next = document.getElementById('tcNext');
      next.textContent = idx === STEPS.length - 1 ? 'Finish' : 'Next';
      // position card after layout
      requestAnimationFrame(function () {
        positionCard(r);
      });
    }

    function nextStep() {
      if (idx < STEPS.length - 1) {
        idx++;
        renderStep();
      } else {
        endTour();
      }
    }
    function backStep() {
      if (idx > 0) {
        idx--;
        renderStep();
      }
    }
    function startTour() {
      closePanel();
      idx = 0;
      renderStep();
    }
    function endTour() {
      if (!backdrop) return;
      card.classList.remove('open');
      backdrop.style.display = 'none';
      spotlight.style.display = 'none';
    }

    document.getElementById('hpTour').addEventListener('click', startTour);

    // reposition on resize/scroll
    window.addEventListener('resize', function () {
      if (backdrop && card.classList.contains('open')) {
        var s = STEPS[idx];
        var r = positionSpotlight(s.sel);
        positionCard(r);
      }
    });
    window.addEventListener(
      'scroll',
      function () {
        if (backdrop && card.classList.contains('open')) {
          var s = STEPS[idx];
          var r = positionSpotlight(s.sel);
          positionCard(r);
        }
      },
      true,
    );

    // keyboard: ⌘T tour, Esc closes panel + tour, arrow nav in tour
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 't') {
        e.preventDefault();
        startTour();
        return;
      }
      if (e.key === 'Escape') {
        if (backdrop && card.classList.contains('open')) {
          endTour();
        } else if (panel.classList.contains('open')) {
          closePanel();
        }
      }
      if (backdrop && card.classList.contains('open')) {
        if (e.key === 'ArrowRight') nextStep();
        if (e.key === 'ArrowLeft') backStep();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
