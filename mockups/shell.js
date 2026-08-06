/* Minishift mockups — shared application shell.

   Source of truth in the app:
     client/src/components/AppShell/navConfig.ts   (NAV_GROUPS, COMMANDS)
     client/src/components/AppShell/Sidebar.tsx
     client/src/components/AppShell/Topbar.tsx
     client/src/components/AppShell/TrialBanner.tsx
     client/src/components/AppShell/CommandPalette.tsx

   Every signed-in page includes this instead of repeating the shell, so the
   sidebar, topbar and palette are edited in one place and all 19 screens
   follow. A page supplies only its content:

     <body data-page="/roster">
       <script src="icons.js"></script>
       <main data-content> ...states... </main>
       <script src="shell.js"></script>
     </body>

   Include this LAST in the body — it moves [data-content] into the shell it
   builds, so the content has to exist by the time it runs. */
(function () {
  'use strict';

  /* ---------- Nav, mirroring NAV_GROUPS in navConfig.ts ---------- */
  // roles: omit to show to everyone. Order and labels match the app exactly.
  var NAV = [
    {
      label: 'Workforce',
      items: [
        {
          label: 'Dashboard',
          icon: 'home',
          path: '/dashboard',
          file: 'app.html',
          kbd: '⌘1',
        },
        {
          label: 'Roster',
          icon: 'calendar',
          path: '/roster',
          file: 'roster.html',
          kbd: '⌘2',
          roles: ['team_leader', 'manager', 'admin'],
        },
        {
          label: 'Auto-Scheduler',
          icon: 'zap',
          path: '/scheduler',
          file: 'scheduler.html',
          kbd: '⌘G',
          roles: ['manager', 'admin'],
        },
        {
          label: 'Shift Trading',
          icon: 'repeat',
          path: '/shift-trading',
          file: 'trading.html',
        },
        {
          label: 'Shift Bidding',
          icon: 'target',
          path: '/bidding',
          file: 'bidding.html',
        },
        {
          label: 'Availability',
          icon: 'calendar-check',
          path: '/availability',
          file: 'availability.html',
        },
        {
          label: 'Templates',
          icon: 'list',
          path: '/shift-templates',
          file: 'templates.html',
          roles: ['team_leader', 'manager', 'admin'],
        },
      ],
    },
    {
      label: 'People',
      items: [
        {
          label: 'Employees',
          icon: 'users',
          path: '/employees',
          file: 'employees.html',
          roles: ['manager', 'admin'],
        },
        {
          label: 'HR Center',
          icon: 'briefcase',
          path: '/hr',
          file: 'hr.html',
          tag: 'pro',
          roles: ['manager', 'admin'],
        },
        {
          label: 'Onboarding Portal',
          icon: 'grad',
          path: '/onboarding',
          file: 'onboarding-portal.html',
        },
        {
          label: 'Policies',
          icon: 'doc',
          path: '/policies',
          file: 'policies.html',
          tag: 'pro',
        },
        {
          label: 'My Profile',
          icon: 'id',
          path: '/profile',
          file: 'profile.html',
        },
      ],
    },
    {
      label: 'Monitor',
      items: [
        {
          label: 'Monitor',
          icon: 'activity',
          path: '/monitor',
          file: 'monitor.html',
          tag: 'premium',
          roles: ['manager', 'admin'],
        },
        {
          label: 'Blocklist & Consent',
          icon: 'ban',
          path: '/blocklist',
          file: 'blocklist.html',
          tag: 'premium',
          roles: ['manager', 'admin'],
        },
        {
          label: 'My Monitoring Data',
          icon: 'eye',
          path: '/my-monitor',
          file: 'monitor-self.html',
        },
      ],
    },
    {
      label: 'Account',
      items: [
        {
          label: 'Billing',
          icon: 'card',
          path: '/billing',
          file: 'billing.html',
          roles: ['admin'],
        },
        {
          label: 'Settings',
          icon: 'gear',
          path: '/settings',
          file: 'settings.html',
        },
        {
          label: 'Modals & Elements',
          icon: 'blocks',
          path: '/modals',
          file: 'modals.html',
          roles: ['admin'],
        },
      ],
    },
  ];

  /* Mockup-only: the static gallery has no equivalent in the React sidebar. */
  var INDEX_ITEM = {
    label: 'Mockup Index',
    icon: 'folder',
    path: '/index',
    file: 'index.html',
  };

  /* ---------- Command palette, mirroring COMMANDS in navConfig.ts ---------- */
  var COMMANDS = [
    {
      group: 'Navigate',
      label: 'Dashboard',
      icon: 'home',
      kbd: '⌘1',
      file: 'app.html',
    },
    {
      group: 'Navigate',
      label: 'Roster',
      icon: 'calendar',
      kbd: '⌘2',
      file: 'roster.html',
    },
    {
      group: 'Navigate',
      label: 'Auto-Scheduler',
      icon: 'zap',
      kbd: '⌘G',
      file: 'scheduler.html',
    },
    {
      group: 'Navigate',
      label: 'Shift Trading',
      icon: 'repeat',
      file: 'trading.html',
    },
    {
      group: 'Navigate',
      label: 'Shift Bidding',
      icon: 'target',
      file: 'bidding.html',
    },
    {
      group: 'Navigate',
      label: 'HR Center',
      icon: 'briefcase',
      hint: 'Pro',
      file: 'hr.html',
    },
    {
      group: 'Navigate',
      label: 'Monitor Dashboard',
      icon: 'activity',
      hint: 'Premium',
      file: 'monitor.html',
    },
    { group: 'Navigate', label: 'Billing', icon: 'card', file: 'billing.html' },
    {
      group: 'Navigate',
      label: 'Settings',
      icon: 'gear',
      file: 'settings.html',
    },
    {
      group: 'Actions',
      label: "Generate next week's roster",
      icon: 'zap',
      kbd: '⌘G',
      file: 'scheduler.html',
    },
    {
      group: 'Actions',
      label: 'Invite employee',
      icon: 'plus',
      kbd: '⌘I',
      file: 'employees.html',
    },
    {
      group: 'Actions',
      label: 'Publish a policy',
      icon: 'doc',
      file: 'policies.html',
    },
    {
      group: 'Actions',
      label: 'Upgrade to Pro',
      icon: 'card',
      file: 'billing.html',
    },
  ];

  var ROLE_LABEL = {
    admin: 'Owner / Admin',
    manager: 'Manager',
    team_leader: 'Team Leader',
    employee: 'Employee',
  };

  /* The seeded demo company, so every screen tells the same story. */
  var COMPANY = 'Brew & Co Café';
  var USER = { first: 'Dana', last: 'Whitfield' };

  /* ---------- Mockup chrome state (not part of the product) ---------- */
  // Persisted so flipping role or trial does not reset when you change page.
  function readPref(key, fallback) {
    try {
      // getItem returns null when unset and '' when deliberately cleared, and
      // those mean different things here: '' is the paid-plan case for `trial`.
      // `|| fallback` would collapse them and make the toggle unswitchable.
      var stored = window.localStorage.getItem('ms-mock-' + key);
      return stored === null ? fallback : stored;
    } catch (e) {
      return fallback;
    }
  }
  function writePref(key, value) {
    try {
      window.localStorage.setItem('ms-mock-' + key, value);
    } catch (e) {
      /* file:// with storage blocked — the control just stops persisting */
    }
  }

  var role = readPref('role', 'admin');
  var trialDays = readPref('trial', '11'); // '' means no trial / paid plan

  /* ---------- Helpers ---------- */
  function icon(name, cls) {
    return (
      '<svg class="ic' +
      (cls ? ' ' + cls : '') +
      '"><use href="#i-' +
      name +
      '"/></svg>'
    );
  }

  // The app swaps ⌘ for Ctrl off macOS (client/src/utils/platform.ts).
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  function shortcut(kbd) {
    return isMac ? kbd : kbd.replace('⌘', 'Ctrl+');
  }

  function allowed(item) {
    return !item.roles || item.roles.indexOf(role) !== -1;
  }

  function currentPath() {
    return document.body.getAttribute('data-page') || '/dashboard';
  }

  function allItems() {
    var out = [];
    NAV.forEach(function (g) {
      g.items.forEach(function (i) {
        out.push(i);
      });
    });
    return out;
  }

  function titleForPath(path) {
    var hit = allItems().filter(function (i) {
      return i.path === path;
    })[0];
    return hit
      ? hit.label
      : document.body.getAttribute('data-title') || 'Minishift';
  }

  function initials(first, last) {
    return (first.charAt(0) + last.charAt(0)).toUpperCase();
  }

  /* ---------- Sidebar ---------- */
  function sidebarHtml() {
    var path = currentPath();
    var html =
      '<div class="sidebar-brand">' +
      '<span class="brand-mark">' +
      icon('brand') +
      '</span>' +
      '<div><div class="name">Minishift<span class="reg">®</span></div>' +
      '<div class="company">' +
      COMPANY +
      '</div></div>' +
      '</div><nav class="sidebar-nav">';

    NAV.forEach(function (group) {
      var items = group.items.filter(allowed);
      if (!items.length) return;
      html +=
        '<div class="nav-group"><div class="label">' + group.label + '</div>';
      items.forEach(function (item) {
        var active = item.path === path;
        // role="link" + tabindex mirrors Sidebar.tsx, where the nav items are
        // divs and had to be made reachable by keyboard explicitly.
        html +=
          '<a class="nav-item' +
          (active ? ' active' : '') +
          '" href="' +
          item.file +
          '"' +
          ' role="link" tabindex="0"' +
          (active ? ' aria-current="page"' : '') +
          ' data-testid="nav-' +
          item.path.replace(/^\//, '') +
          '">' +
          icon(item.icon) +
          '<span class="nav-label">' +
          item.label +
          '</span>' +
          (item.tag
            ? '<span class="tag pro">' +
              (item.tag === 'pro' ? 'Pro' : 'Premium') +
              '</span>'
            : '') +
          (item.kbd
            ? '<span class="kbd">' + shortcut(item.kbd) + '</span>'
            : '') +
          '</a>';
      });
      html += '</div>';
    });

    // Mockup-only entry, kept visually apart from the product nav.
    html +=
      '<div class="nav-group mock-only"><div class="label">Mockups</div>' +
      '<a class="nav-item" href="' +
      INDEX_ITEM.file +
      '" role="link" tabindex="0">' +
      icon(INDEX_ITEM.icon) +
      '<span class="nav-label">' +
      INDEX_ITEM.label +
      '</span></a></div>';

    html += '</nav><div class="sidebar-foot">';
    if (trialDays) {
      html +=
        '<span class="dot"></span> Trial · ' +
        trialDays +
        ' days left · ' +
        '<a href="billing.html">Upgrade</a>';
    } else {
      html +=
        '<span class="dot" style="background:var(--success)"></span> <a href="billing.html">Manage plan</a>';
    }
    html += '</div>';
    return html;
  }

  /* ---------- Topbar ---------- */
  function topbarHtml() {
    var name = USER.first + ' ' + USER.last.charAt(0);
    return (
      '<button class="icon-btn nav-toggle" aria-label="Open navigation">' +
      icon('menu') +
      '</button>' +
      '<div class="page-title">' +
      titleForPath(currentPath()) +
      '</div>' +
      '<div class="spacer"></div>' +
      '<div class="search" data-open-cmd>' +
      icon('search') +
      '<span class="search-label">Search or run a command</span>' +
      '<span class="kbd">' +
      shortcut('⌘K') +
      '</span>' +
      '</div>' +
      '<button class="icon-btn" aria-label="Notifications">' +
      icon('bell') +
      '<span class="dot"></span></button>' +
      '<a class="user-chip" href="profile.html">' +
      '<span class="avatar tone-a">' +
      initials(USER.first, USER.last) +
      '</span>' +
      '<span class="who"><b>' +
      name +
      '</b><span>' +
      ROLE_LABEL[role] +
      '</span></span>' +
      '</a>'
    );
  }

  /* ---------- Trial banner ---------- */
  function trialBannerHtml() {
    if (!trialDays) return '';
    return (
      '<div class="trial-banner">' +
      '<span class="pill">TRIAL</span>' +
      '<div><b>' +
      trialDays +
      ' days left</b> — upgrade to keep rosters publishing after the trial ends.</div>' +
      '<div style="flex:1"></div>' +
      '<a class="btn primary sm" href="billing.html">Upgrade to Pro</a>' +
      '</div>'
    );
  }

  /* ---------- Command palette ---------- */
  function paletteHtml() {
    var html =
      '<div class="cmd" role="dialog" aria-label="Command palette">' +
      '<div class="cmd-input">' +
      icon('search') +
      '<input placeholder="Search pages or run a command…" aria-label="Search pages or run a command" />' +
      '<span class="kbd">Esc</span></div>' +
      '<div class="cmd-list">';
    ['Navigate', 'Actions'].forEach(function (g) {
      var items = COMMANDS.filter(function (c) {
        return c.group === g;
      });
      html += '<div class="cmd-group">' + g + '</div>';
      items.forEach(function (c, i) {
        html +=
          '<a class="cmd-item' +
          (g === 'Navigate' && i === 0 ? ' active' : '') +
          '" href="' +
          c.file +
          '">' +
          icon(c.icon) +
          '<span style="flex:1">' +
          c.label +
          '</span>' +
          (c.hint ? '<span class="muted small">' + c.hint + '</span>' : '') +
          (c.kbd ? '<span class="kbd">' + shortcut(c.kbd) + '</span>' : '') +
          '</a>';
      });
    });
    html +=
      '</div><div class="cmd-foot">' +
      icon('arrow-right', 'sm') +
      ' open' +
      '<span><span class="kbd">↑↓</span> move</span>' +
      '<span><span class="kbd">↵</span> select</span>' +
      '</div></div>';
    return '<div class="cmd-overlay" hidden>' + html + '</div>';
  }

  /* ---------- Mockup toolbar ---------- */
  // Not in the product. Lets the design be checked in the states the app can
  // actually be in: an employee sees a much shorter sidebar than an admin, and
  // the trial banner shifts every page down by 40px while it is showing.
  function toolbarHtml(states) {
    var opts = ['admin', 'manager', 'team_leader', 'employee']
      .map(function (r) {
        return (
          '<option value="' +
          r +
          '"' +
          (r === role ? ' selected' : '') +
          '>' +
          ROLE_LABEL[r] +
          '</option>'
        );
      })
      .join('');

    var jump = '';
    if (states.length > 1) {
      jump =
        '<span class="mock-sep"></span><span class="mock-label">States</span>' +
        states
          .map(function (s, i) {
            return '<a class="mock-jump" href="#state-' + i + '">' + s + '</a>';
          })
          .join('');
    }

    return (
      '<div class="mock-bar">' +
      '<span class="mock-tag">MOCKUP</span>' +
      '<span class="mock-label">Viewing as</span>' +
      '<select class="mock-select" data-mock-role>' +
      opts +
      '</select>' +
      '<label class="mock-check"><input type="checkbox" data-mock-trial' +
      (trialDays ? ' checked' : '') +
      ' /> On trial</label>' +
      jump +
      '<span style="flex:1"></span>' +
      '<a class="mock-jump" href="index.html">All screens →</a>' +
      '</div>'
    );
  }

  /* Bar for the signed-out pages, which have no sidebar to switch role in. */
  function publicToolbarHtml(states) {
    var jump =
      states.length > 1
        ? '<span class="mock-sep"></span><span class="mock-label">States</span>' +
          states
            .map(function (s, i) {
              return (
                '<a class="mock-jump" href="#state-' + i + '">' + s + '</a>'
              );
            })
            .join('')
        : '';
    return (
      '<div class="mock-bar mock-bar-public">' +
      '<span class="mock-tag">MOCKUP</span>' +
      '<span class="mock-label">Signed out</span>' +
      jump +
      '<span style="flex:1"></span>' +
      '<a class="mock-jump" href="index.html">All screens →</a>' +
      '</div>'
    );
  }

  /* Label each state section; returns the names for the jump bar. */
  function decorateStates(content) {
    var sections = Array.prototype.slice.call(
      content.querySelectorAll('[data-state]'),
    );
    return sections.map(function (s, i) {
      s.id = 'state-' + i;
      var note = s.getAttribute('data-note');
      var head = document.createElement('div');
      head.className = 'state-head';
      head.innerHTML =
        '<span class="state-name">' +
        s.getAttribute('data-state') +
        '</span>' +
        (note ? '<span class="state-note">' + note + '</span>' : '');
      s.insertBefore(head, s.firstChild);
      return s.getAttribute('data-state');
    });
  }

  /* ---------- Build ---------- */
  function build() {
    var content = document.querySelector('[data-content]');
    if (!content) return;

    var names = decorateStates(content);

    // Signed-out pages carry their own marketing chrome, so only the state
    // bands are added — no sidebar, topbar or palette.
    if (document.body.classList.contains('public')) {
      content.insertAdjacentHTML('afterbegin', publicToolbarHtml(names));
      return;
    }

    var app = document.createElement('div');
    app.className = 'app';

    var aside = document.createElement('aside');
    aside.className = 'sidebar';
    aside.innerHTML = sidebarHtml();

    var main = document.createElement('main');
    main.className = 'main';

    var header = document.createElement('header');
    header.className = 'topbar';
    header.innerHTML = topbarHtml();

    var wrap = document.createElement('div');
    wrap.className = 'content';
    wrap.innerHTML = toolbarHtml(names) + trialBannerHtml();
    while (content.firstChild) wrap.appendChild(content.firstChild);

    main.appendChild(header);
    main.appendChild(wrap);
    app.appendChild(aside);
    app.appendChild(main);

    var scrim = document.createElement('div');
    scrim.className = 'nav-scrim';
    scrim.hidden = true;

    content.parentNode.replaceChild(app, content);
    document.body.appendChild(scrim);
    document.body.insertAdjacentHTML('beforeend', paletteHtml());

    document.title = 'Minishift — ' + titleForPath(currentPath());
    wire(aside, scrim);
  }

  function wire(aside, scrim) {
    var overlay = document.querySelector('.cmd-overlay');
    var input = overlay.querySelector('input');

    function openCmd() {
      overlay.hidden = false;
      input.value = '';
      input.focus();
    }
    function closeCmd() {
      overlay.hidden = true;
    }

    document
      .querySelector('[data-open-cmd]')
      .addEventListener('click', openCmd);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeCmd();
    });

    // Mobile drawer. Below 900px the sidebar column collapses, so the same nav
    // is served behind the topbar menu button (AppShell.tsx <Drawer>).
    function openNav() {
      aside.classList.add('open');
      scrim.hidden = false;
    }
    function closeNav() {
      aside.classList.remove('open');
      scrim.hidden = true;
    }
    document.querySelector('.nav-toggle').addEventListener('click', openNav);
    scrim.addEventListener('click', closeNav);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeCmd();
        closeNav();
        return;
      }
      if (!(e.metaKey || e.ctrlKey)) return;
      var t = e.target;
      var typing =
        t &&
        (t.tagName === 'INPUT' ||
          t.tagName === 'TEXTAREA' ||
          t.isContentEditable);
      if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCmd();
        return;
      }
      if (typing) return;
      var jumps = {
        1: 'app.html',
        2: 'roster.html',
        g: 'scheduler.html',
        i: 'employees.html',
      };
      var to = jumps[e.key.toLowerCase()];
      if (to) {
        e.preventDefault();
        window.location.href = to;
      }
    });

    var roleSelect = document.querySelector('[data-mock-role]');
    roleSelect.addEventListener('change', function () {
      writePref('role', roleSelect.value);
      window.location.reload();
    });

    var trialCheck = document.querySelector('[data-mock-trial]');
    trialCheck.addEventListener('change', function () {
      writePref('trial', trialCheck.checked ? '11' : '');
      window.location.reload();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
