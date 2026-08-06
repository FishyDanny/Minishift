/* Minishift mockups — icon sprite injector.
   Include <script src="icons.js"></script> as the FIRST child of <body>.
   Then use icons anywhere via: <svg class="ic"><use href="#i-home"/></svg>
   All icons: 24x24 box, stroke=1.75 currentColor, fill=none, round caps. */
(function () {
  var paths = {
    brand:
      '<rect x="4" y="6" width="16" height="3.4" rx="1"/><rect x="4" y="13" width="10" height="3.4" rx="1"/>',
    home: '<path d="M3 10.5 12 4l9 6.5"/><path d="M5.5 10v9h13v-9"/>',
    calendar:
      '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v3M16 3v3"/>',
    zap: '<path d="M13 3 4 13h6l-1 8 9-11h-6z"/>',
    repeat:
      '<path d="m17 2 4 4-4 4"/><path d="M21 6H7a4 4 0 0 0-4 4v2"/><path d="m7 22-4-4 4-4"/><path d="M3 18h14a4 4 0 0 0 4-4v-2"/>',
    target:
      '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    'calendar-check':
      '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v3M16 3v3"/><path d="m8.5 14 2 2 4-4"/>',
    list: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 8h18M3 13h18M3 18h18"/>',
    users:
      '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><path d="M16 5.2a3.2 3.2 0 0 1 0 6"/><path d="M17.5 20a5.5 5.5 0 0 0-3-4.9"/>',
    briefcase:
      '<rect x="3" y="7.5" width="18" height="12.5" rx="2"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path d="M3 12.5h18"/>',
    grad: '<path d="M12 4 2 9l10 5 10-5z"/><path d="M6 11.5v3.5c0 1.2 2.7 2.5 6 2.5s6-1.3 6-2.5v-3.5"/>',
    doc: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9.5 8h5M9.5 12h5M9.5 16h3.5"/>',
    id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10.5" r="2"/><path d="M6.5 16c.6-1.6 2-2.6 4-2.6s3.4 1 4 2.6"/><path d="M14.5 9.5h4M14.5 12.5h4"/>',
    activity: '<path d="M3 12h4l3 8 4-16 3 8h4"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12"/><circle cx="12" cy="12" r="3"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 14h4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.5M12 19v2.5M21.5 12H19M5 12H2.5M18.4 5.6l-1.8 1.8M7.4 16.4l-1.8 1.8M18.4 18.4l-1.8-1.8M7.4 7.4 5.6 5.6"/>',
    blocks:
      '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
    folder:
      '<path d="M3 6.5a2 2 0 0 1 2-2h3.5l2 2H19a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4-4"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0c0 4 1.6 5.4 1.6 5.4H4.4S6 13 6 9"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 6.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    alert:
      '<path d="M10.4 3.6 1.7 18a2 2 0 0 0 1.7 3h17.2a2 2 0 0 0 1.7-3L13.6 3.6a2 2 0 0 0-3.2 0z"/><path d="M12 9v4.5M12 17h.01"/>',
    shield:
      '<path d="M12 3 4.5 6v5.5c0 4 3.2 6.8 7.5 8.5 4.3-1.7 7.5-4.5 7.5-8.5V6z"/>',
    'shield-check':
      '<path d="M12 3 4.5 6v5.5c0 4 3.2 6.8 7.5 8.5 4.3-1.7 7.5-4.5 7.5-8.5V6z"/><path d="m9 11.5 2 2 4-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    pin: '<path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    lock: '<rect x="4.5" y="10" width="15" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7.5 8.5 6 8.5-6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    upload: '<path d="M12 4v12M7 9.5 12 4.5l5 5"/><path d="M4 19.5h16"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 19.5h16"/>',
    more: '<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'chevron-left': '<path d="m15 6-6 6 6 6"/>',
    'chevron-right': '<path d="m9 6 6 6-6 6"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    command:
      '<path d="M15 6a3 3 0 1 1 3 3H6a3 3 0 1 1 3-3v12a3 3 0 1 1-3 3h12a3 3 0 1 1-3-3z"/>',
    play: '<path d="M7 5v14l11-7z"/>',
    'sparkle-off': '<path d="m4 4 16 16"/>',
    globe:
      '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    logout:
      '<path d="M14 4.5H7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h7"/><path d="M14 12h7M18 8.5 21.5 12 18 15.5"/>',
    coffee:
      '<path d="M4 8h12v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M16 9h2.5a2.5 2.5 0 0 1 0 5H16"/><path d="M7 3v2.5M10.5 3v2.5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.2a2.7 2.7 0 1 1 3.7 2.4c-.7.3-1.2.9-1.2 1.7v.2"/><path d="M12 17h.01"/>',
    compass:
      '<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-2 5.2-5.2 2 2-5.2z"/><circle cx="12" cy="12" r="0.6" fill="currentColor"/>',
  };
  var s =
    '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden" xmlns="http://www.w3.org/2000/svg">';
  for (var k in paths) {
    s +=
      '<symbol id="i-' +
      k +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
      paths[k] +
      '</symbol>';
  }
  s += '</svg>';
  document.write(s);
  // Load the in-app help menu + onboarding tour (no-ops where there's no topbar).
  var hj = document.createElement('script');
  hj.src = 'help.js';
  document.head.appendChild(hj);
})();
