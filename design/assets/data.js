/* Minishift redesign prototype: sample data.
   One café, real dates. Today is Thursday 1 October 2026, 10:40am in Sydney.
   NSW daylight saving starts Sunday 4 October; Monday 5 October is Labour Day.
   Shift times are checked against the same three rules the product enforces:
   12 hours a day, 152 hours a month, 10 hours rest between shifts. */
(function () {
  'use strict';

  var D = {};

  D.now = { date: '2026-10-01', time: '10:40', label: 'Thursday 1 October' };

  D.company = {
    name: 'Brew & Co Café',
    suburb: 'Surry Hills, Sydney',
    abn: '51 824 753 556',
    timezone: 'Australia/Sydney',
    address: '212 Crown Street, Surry Hills NSW 2010',
    hours: [
      { day: 'Mon', open: '06:30', close: '15:30' },
      { day: 'Tue', open: '06:30', close: '15:30' },
      { day: 'Wed', open: '06:30', close: '15:30' },
      { day: 'Thu', open: '06:30', close: '15:30' },
      { day: 'Fri', open: '06:30', close: '22:30', note: 'Dinner from 5pm' },
      { day: 'Sat', open: '07:00', close: '22:30', note: 'Dinner from 5pm' },
      { day: 'Sun', open: '07:00', close: '15:30' },
    ],
    positions: ['Barista', 'Kitchen', 'Floor'],
  };

  /* role: permission level. position: where they work. type: employment type. */
  D.people = [
    {
      id: 'tess',
      first: 'Tess',
      last: 'Nguyen',
      role: 'admin',
      title: 'Owner',
      position: 'Floor',
      type: 'Full-time',
      phone: '0412 448 190',
      email: 'tess@brewandco.com.au',
      start: '2021-03-01',
      pronouns: 'she/her',
      status: 'active',
      certs: [{ kind: 'RSA', expires: '2028-05-30' }],
    },
    {
      id: 'jordan',
      first: 'Jordan',
      last: 'Ellis',
      role: 'manager',
      title: 'Venue manager',
      position: 'Floor',
      type: 'Full-time',
      phone: '0423 117 562',
      email: 'jordan@brewandco.com.au',
      start: '2022-07-11',
      pronouns: 'he/him',
      status: 'active',
      certs: [
        { kind: 'RSA', expires: '2027-11-02' },
        { kind: 'Food Safety Supervisor', expires: '2029-02-14' },
      ],
    },
    {
      id: 'sam',
      first: 'Sam',
      last: 'Okafor',
      role: 'tl',
      title: 'Floor lead',
      position: 'Floor',
      type: 'Full-time',
      phone: '0431 902 774',
      email: 'sam.okafor@gmail.com',
      start: '2023-02-06',
      pronouns: 'he/him',
      status: 'active',
      team: 'Floor',
      certs: [{ kind: 'RSA', expires: '2027-08-19' }],
    },
    {
      id: 'mia',
      first: 'Mia',
      last: 'Kowalski',
      role: 'employee',
      title: 'Barista',
      position: 'Barista',
      type: 'Casual',
      phone: '0450 336 218',
      email: 'mia.kowalski@outlook.com',
      start: '2025-03-10',
      status: 'active',
      pronouns: 'she/her',
      certs: [],
    },
    {
      id: 'sara',
      first: 'Sara',
      last: 'Haddad',
      role: 'employee',
      title: 'Head barista',
      position: 'Barista',
      type: 'Part-time',
      phone: '0402 551 093',
      email: 'sara.h@gmail.com',
      start: '2022-10-03',
      pronouns: 'she/her',
      status: 'active',
      certs: [],
    },
    {
      id: 'alex',
      first: 'Alex',
      last: 'Byrne',
      role: 'employee',
      title: 'Barista',
      position: 'Barista',
      type: 'Casual',
      phone: '0477 284 615',
      email: 'alexbyrne@icloud.com',
      start: '2024-08-19',
      pronouns: 'he/him',
      status: 'active',
      certs: [],
    },
    {
      id: 'ben',
      first: 'Ben',
      last: 'Archer',
      role: 'employee',
      title: 'Barista',
      position: 'Barista',
      type: 'Casual',
      phone: '0415 760 338',
      email: 'ben.archer@gmail.com',
      start: '2024-01-15',
      pronouns: 'he/him',
      status: 'leaving',
      lastDay: '2026-10-04',
      certs: [{ kind: 'RSA', expires: '2026-10-12' }],
    },
    {
      id: 'ellie',
      first: 'Ellie',
      last: 'Moore',
      role: 'employee',
      title: 'Barista',
      position: 'Barista',
      type: 'Casual',
      phone: '0468 019 442',
      email: 'ellie.moore@gmail.com',
      start: '2026-10-08',
      pronouns: 'she/her',
      status: 'onboarding',
      certs: [],
    },
    {
      id: 'leo',
      first: 'Leo',
      last: 'Tanaka',
      role: 'employee',
      title: 'Head chef',
      position: 'Kitchen',
      type: 'Full-time',
      phone: '0421 663 905',
      email: 'leo.tanaka@gmail.com',
      start: '2021-05-17',
      pronouns: 'he/him',
      status: 'active',
      certs: [{ kind: 'Food Safety Supervisor', expires: '2027-06-30' }],
    },
    {
      id: 'josh',
      first: 'Josh',
      last: 'Whitfield',
      role: 'employee',
      title: 'Cook',
      position: 'Kitchen',
      type: 'Part-time',
      phone: '0439 225 871',
      email: 'joshw@gmail.com',
      start: '2023-09-04',
      pronouns: 'he/him',
      status: 'active',
      certs: [],
    },
    {
      id: 'hamish',
      first: 'Hamish',
      last: 'Grant',
      role: 'employee',
      title: 'Kitchen hand',
      position: 'Kitchen',
      type: 'Casual',
      phone: '0448 330 196',
      email: 'hamish.grant@outlook.com',
      start: '2025-06-23',
      pronouns: 'he/him',
      status: 'active',
      certs: [],
    },
    {
      id: 'noah',
      first: 'Noah',
      last: 'Fitzgerald',
      role: 'employee',
      title: 'Kitchen hand',
      position: 'Kitchen',
      type: 'Casual',
      phone: '0466 512 087',
      email: 'noahfitz@gmail.com',
      start: '2025-11-03',
      pronouns: 'they/them',
      status: 'active',
      certs: [],
    },
    {
      id: 'omar',
      first: 'Omar',
      last: 'Siddiqui',
      role: 'employee',
      title: 'Kitchen hand',
      position: 'Kitchen',
      type: 'Casual',
      phone: '0405 897 223',
      email: 'omar.sidd@gmail.com',
      start: '2026-10-12',
      pronouns: 'he/him',
      status: 'onboarding',
      certs: [],
    },
    {
      id: 'priya',
      first: 'Priya',
      last: 'Raman',
      role: 'employee',
      title: 'Floor',
      position: 'Floor',
      type: 'Part-time',
      phone: '0414 270 659',
      email: 'priya.raman@gmail.com',
      start: '2023-04-24',
      pronouns: 'she/her',
      status: 'active',
      certs: [{ kind: 'RSA', expires: '2027-03-09' }],
    },
    {
      id: 'ruby',
      first: 'Ruby',
      last: 'Clarke',
      role: 'employee',
      title: 'Floor',
      position: 'Floor',
      type: 'Casual',
      phone: '0491 338 220',
      email: 'ruby.clarke08@gmail.com',
      start: '2025-12-01',
      pronouns: 'she/her',
      status: 'active',
      junior: true,
      certs: [],
    },
    {
      id: 'chloe',
      first: 'Chloe',
      last: 'Martin',
      role: 'employee',
      title: 'Floor and bar',
      position: 'Floor',
      type: 'Casual',
      phone: '0458 604 117',
      email: 'chloe.m@gmail.com',
      start: '2024-11-11',
      pronouns: 'she/her',
      status: 'active',
      certs: [{ kind: 'RSA', expires: '2028-01-21' }],
    },
    {
      id: 'grace',
      first: 'Grace',
      last: 'Liu',
      role: 'employee',
      title: 'Floor',
      position: 'Floor',
      type: 'Casual',
      phone: '0427 115 940',
      email: 'grace.liu@gmail.com',
      start: '2025-02-17',
      pronouns: 'she/her',
      status: 'active',
      certs: [{ kind: 'RSA', expires: '2027-12-05' }],
    },
  ];

  /* who you are in each view */
  D.personas = { admin: 'tess', manager: 'jordan', tl: 'sam', employee: 'mia' };
  D.roleNames = {
    admin: 'Owner',
    manager: 'Manager',
    tl: 'Team leader',
    employee: 'Employee',
  };

  /* ---- shift templates ---- */
  var T = {
    B1: { position: 'Barista', label: 'Open, front bar' },
    B2: { position: 'Barista', label: 'Mid, front bar' },
    B3: { position: 'Barista', label: 'Brunch rush' },
    K1: { position: 'Kitchen', label: 'Chef' },
    K2: { position: 'Kitchen', label: 'Kitchen hand' },
    K3: { position: 'Kitchen', label: 'Cook' },
    KD: { position: 'Kitchen', label: 'Dinner, kitchen' },
    F1: { position: 'Floor', label: 'Open, floor' },
    F2: { position: 'Floor', label: 'Close, floor' },
    F3: { position: 'Floor', label: 'Brunch, floor' },
    FD: { position: 'Floor', label: 'Dinner, floor' },
    BD: { position: 'Floor', label: 'Bar (needs RSA)', needsRsa: true },
  };
  var weekday = {
    B1: ['06:00', '14:00'],
    B2: ['08:00', '15:30'],
    K1: ['06:30', '14:30'],
    K2: ['09:00', '15:00'],
    F1: ['07:00', '15:00'],
    F2: ['09:00', '16:30'],
  };
  var dinner = {
    KD: ['16:00', '22:30'],
    FD: ['17:00', '22:30'],
    BD: ['17:00', '22:30'],
  };
  var weekend = {
    B1: ['06:30', '14:30'],
    B2: ['08:00', '15:30'],
    B3: ['09:00', '13:00'],
    K1: ['07:00', '15:00'],
    K2: ['09:00', '15:00'],
    K3: ['08:00', '14:00'],
    F1: ['07:00', '15:00'],
    F2: ['09:30', '16:30'],
    F3: ['08:30', '13:30'],
  };
  var holiday = {
    B1: ['07:00', '14:00'],
    B2: ['08:00', '14:00'],
    K1: ['07:00', '14:00'],
    K2: ['09:00', '14:00'],
    F1: ['07:00', '14:00'],
    F2: ['09:00', '14:00'],
  };

  function times(date, key) {
    var dow = new Date(date + 'T12:00:00').getDay();
    if (date === '2026-10-05') return holiday[key];
    if (dinner[key]) return dinner[key];
    if (dow === 0 || dow === 6) return weekend[key];
    return weekday[key];
  }

  /* assignments: date -> [[template, person|null], ...]. null is an open shift. */
  var thisWeek = {
    '2026-09-28': [
      ['B1', 'sara'],
      ['B2', 'alex'],
      ['K1', 'leo'],
      ['K2', 'hamish'],
      ['F1', 'sam'],
      ['F2', 'priya'],
    ],
    '2026-09-29': [
      ['B1', 'mia'],
      ['B2', 'sara'],
      ['K1', 'leo'],
      ['K2', 'hamish'],
      ['F1', 'jordan'],
      ['F2', 'chloe'],
    ],
    '2026-09-30': [
      ['B1', 'sara'],
      ['B2', 'ben'],
      ['K1', 'josh'],
      ['K2', 'noah'],
      ['F1', 'sam'],
      ['F2', 'grace'],
    ],
    '2026-10-01': [
      ['B1', 'sara'],
      ['B2', 'alex'],
      ['K1', 'leo'],
      ['K2', 'hamish'],
      ['F1', 'sam'],
      ['F2', 'priya'],
    ],
    '2026-10-02': [
      ['B1', 'mia'],
      ['B2', 'ben'],
      ['K1', 'leo'],
      ['K2', 'noah'],
      ['F1', 'jordan'],
      ['F2', 'priya'],
      ['KD', 'josh'],
      ['FD', 'grace'],
      ['BD', 'chloe'],
    ],
    '2026-10-03': [
      ['B1', 'mia'],
      ['B2', 'sara'],
      ['B3', null],
      ['K1', 'leo'],
      ['K3', 'hamish'],
      ['K2', 'noah'],
      ['F1', 'sam'],
      ['F3', 'ruby'],
      ['F2', 'tess'],
      ['KD', 'josh'],
      ['FD', 'grace'],
      ['BD', 'chloe'],
    ],
    '2026-10-04': [
      ['B1', 'ben'],
      ['B2', 'alex'],
      ['B3', null],
      ['K1', 'leo'],
      ['K2', 'noah'],
      ['F1', 'priya'],
      ['F3', 'ruby'],
      ['F2', 'grace'],
    ],
  };
  var nextWeek = {
    '2026-10-05': [
      ['B1', 'sara'],
      ['B2', null],
      ['K1', 'leo'],
      ['K2', null],
      ['F1', 'sam'],
      ['F2', null],
    ],
    '2026-10-06': [
      ['B1', 'mia'],
      ['B2', 'alex'],
      ['K1', 'leo'],
      ['K2', 'hamish'],
      ['F1', 'jordan'],
      ['F2', 'priya'],
    ],
    '2026-10-07': [
      ['B1', 'sara'],
      ['B2', null],
      ['K1', 'josh'],
      ['K2', 'noah'],
      ['F1', 'sam'],
      ['F2', 'chloe'],
    ],
    '2026-10-08': [
      ['B1', 'mia'],
      ['B2', null],
      ['K1', 'leo'],
      ['K2', 'hamish'],
      ['F1', 'sam'],
      ['F2', 'grace'],
    ],
    '2026-10-09': [
      ['B1', 'alex'],
      ['B2', 'sara'],
      ['K1', 'leo'],
      ['K2', 'noah'],
      ['F1', 'jordan'],
      ['F2', 'ruby'],
      ['KD', 'josh'],
      ['FD', 'grace'],
      ['BD', 'chloe'],
    ],
    '2026-10-10': [
      ['B1', 'mia'],
      ['B2', 'sara'],
      ['B3', null],
      ['K1', 'josh'],
      ['K3', 'hamish'],
      ['K2', 'noah'],
      ['F1', 'sam'],
      ['F3', 'ruby'],
      ['F2', 'tess'],
      ['KD', 'leo'],
      ['FD', 'grace'],
      ['BD', null],
    ],
    '2026-10-11': [
      ['B1', 'alex'],
      ['B2', 'mia'],
      ['K1', 'josh'],
      ['K2', 'noah'],
      ['F1', 'priya'],
      ['F3', 'ruby'],
      ['F2', null],
    ],
  };

  D.shifts = [];
  var n = 0;
  function build(map, week, state) {
    Object.keys(map).forEach(function (date) {
      map[date].forEach(function (pair) {
        var t = times(date, pair[0]);
        n += 1;
        D.shifts.push({
          id: 's' + n,
          week: week,
          date: date,
          start: t[0],
          end: t[1],
          tpl: pair[0],
          position: T[pair[0]].position,
          label: T[pair[0]].label,
          needsRsa: !!T[pair[0]].needsRsa,
          person: pair[1],
          state: state,
          bids: [],
        });
      });
    });
  }
  build(thisWeek, 'this', 'published');
  build(nextWeek, 'next', 'draft');

  function find(date, tpl) {
    for (var i = 0; i < D.shifts.length; i++) {
      if (D.shifts[i].date === date && D.shifts[i].tpl === tpl)
        return D.shifts[i];
    }
    return null;
  }
  D.findShift = find;

  /* bids on open shifts */
  find('2026-10-03', 'B3').bids = ['alex', 'ben'];
  find('2026-10-07', 'B2').bids = ['alex'];
  find('2026-10-08', 'B2').bids = ['ben'];
  find('2026-10-05', 'F2').bids = ['chloe'];

  /* the draft week's one rule breach: Josh closes the kitchen Friday 10:30pm
     and is pencilled in to open it Saturday 7:00am. */
  find('2026-10-10', 'K1').breach = {
    rule: 'rest',
    text: 'Only 8.5 hours rest. Josh finishes Friday dinner at 10:30pm.',
  };

  /* swaps: posted -> offer/claim -> owner accepts -> manager approves */
  D.swaps = [
    {
      id: 'sw1',
      kind: 'giveaway',
      shift: find('2026-10-02', 'F2').id,
      from: 'priya',
      to: 'ruby',
      note: 'Uni assessment due Friday, sorry for the late notice.',
      /* a floor-team swap that passed every check, so the team-leader rule approved it */
      stage: 'done',
      auto: true,
      decided: '2026-09-30T19:12',
      posted: '2026-09-30T19:12',
      checks: [
        { ok: true, text: 'Ruby is free all of Friday' },
        { ok: true, text: 'Ruby works Floor, same as the shift' },
        { ok: true, text: '10-hour rest either side' },
        { ok: true, hoursFor: 'ruby' },
      ],
    },
    {
      id: 'sw2',
      kind: 'giveaway',
      shift: find('2026-10-03', 'F1').id,
      from: 'sam',
      to: 'grace',
      note: 'Family thing Saturday morning.',
      stage: 'manager',
      posted: '2026-10-01T07:48',
      checks: [
        { ok: true, text: 'Grace works Floor, same as the shift' },
        {
          ok: false,
          text: 'Breaks the 10-hour rest rule. Grace finishes Friday dinner at 10:30pm and this starts Saturday 7:00am, 8.5 hours later.',
        },
        { ok: true, hoursFor: 'grace' },
      ],
    },
    {
      id: 'sw3',
      kind: 'swap',
      shift: find('2026-10-03', 'B1').id,
      offered: find('2026-10-04', 'B2').id,
      from: 'mia',
      to: 'alex',
      note: 'Happy to take your Saturday open if you want my Sunday mid. I fly back late Saturday night.',
      noteBy: 'alex',
      stage: 'owner',
      posted: '2026-09-30T21:05',
      checks: [
        { ok: true, text: 'Both of you are free for the other shift' },
        { ok: true, text: '10-hour rest either side for both of you' },
        {
          ok: true,
          text: 'Alex would withdraw his bid on Saturday brunch rush, it overlaps',
        },
      ],
    },
  ];
  find('2026-10-02', 'F2').swap = 'sw1';
  find('2026-10-02', 'F2').person = 'ruby';
  find('2026-10-03', 'F1').swap = 'sw2';
  find('2026-10-03', 'B1').swap = 'sw3';

  D.swapHistory = [
    {
      text: 'Approved: Ruby took Priya’s Fri 2 Oct close',
      by: 'auto',
      when: '30 Sep, 7:12pm',
    },
    {
      text: 'Approved: Alex took Hamish’s Wed 23 Sep kitchen shift',
      by: 'jordan',
      when: '22 Sep',
    },
    {
      text: 'Declined: Grace to Chloe, Sat 19 Sep bar. Chloe was already on 12 hours that day',
      by: 'jordan',
      when: '17 Sep',
    },
    {
      text: 'Approved: Sara and Mia swapped Tue 15 Sep and Thu 17 Sep opens',
      by: 'sam',
      when: '13 Sep',
    },
  ];

  /* availability: weekly pattern per person, 0 = can't, 1 = prefer not, 2 = available.
     Hours run 6:00 to 23:00 in hour slots. Mia's is the editable example. */
  D.availability = {
    mia: {
      pattern: [
        // Mon to Sun, 17 slots each (6am..10pm start hours)
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2, 1], // Mon: uni all day, evenings ok
        [2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 0, 0, 0, 0, 0, 0], // Tue
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2, 1], // Wed
        [2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 0, 0, 0, 0, 0, 0], // Thu
        [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1], // Fri
        [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 0, 0, 0, 0, 0], // Sat
        [1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 1, 0, 0, 0, 0, 0, 0], // Sun
      ],
      repeat: 'weekly',
      exceptions: [
        {
          from: '2026-10-10',
          to: '2026-10-10',
          text: 'Sister’s wedding, afternoon and evening',
          kind: 'part',
        },
        {
          from: '2026-11-02',
          to: '2026-11-13',
          text: 'Uni exams. Weekends only',
          kind: 'part',
        },
      ],
    },
    unavailableOn: {
      '2026-10-05': ['hamish', 'noah', 'josh'],
      '2026-10-10': ['mia'],
    },
  };

  /* ---- policies ---- */
  var allergenBody =
    '<h1>Allergen handling</h1>' +
    '<p>Every day we serve customers who could become seriously ill from a trace of the wrong ingredient. This policy sets out how we take an allergen order, how the kitchen and bar prepare it, and what to do if something goes wrong.</p>' +
    '<div class="important">If a customer has trouble breathing, swelling of the face or throat, or collapses after eating, call 000 first. Then tell the manager on shift. Our adrenaline auto-injector is in the first aid kit above the dish pass.</div>' +
    '<h2>1. Taking the order</h2>' +
    '<p>Ask every table: “Does anyone have a food allergy or intolerance we should know about?” Ask it even when the customer is a regular.</p>' +
    '<ul><li>Enter the allergy on the docket using the <strong>Allergy</strong> button on the till. Never write it in the notes field only.</li><li>Read the allergy back to the customer.</li><li>If you are not sure a dish is safe, say so and check with the kitchen before confirming.</li></ul>' +
    '<h2>2. Preparing food and drinks</h2>' +
    '<p>The kitchen prepares allergen orders with clean utensils, a clean board and fresh gloves. The chef on the pass checks the docket against the plate before it leaves.</p>' +
    '<h3>Milk and plant milks at the coffee machine</h3>' +
    '<p>We now keep separate, labelled jugs for dairy, oat, soy and almond milk. The almond jug has a red band because tree nuts cause some of the most severe reactions we see.</p>' +
    '<ul><li>Never steam a plant milk in a jug that has held dairy, and never steam dairy in the almond jug.</li><li>Purge and wipe the steam wand between every milk type.</li></ul>' +
    '<h2>3. Serving</h2>' +
    '<p>Allergen orders are run on their own, never stacked with other plates. Say the allergy out loud when you put the plate down: “This is your gluten-free eggs.”</p>' +
    '<h2>4. If something goes wrong</h2>' +
    '<ol><li>Remove the dish from the table.</li><li>Tell the manager on shift straight away.</li><li>Watch the customer for symptoms and call 000 if any of the warning signs above appear.</li><li>Write up what happened in the incident book before the end of your shift.</li></ol>' +
    '<hr><p>Questions about this policy go to Leo Tanaka, head chef, or Jordan Ellis, venue manager.</p>';

  var conductBody =
    '<h1>Code of conduct</h1>' +
    '<p>This code describes how we treat customers, each other and the café. It applies on every shift and at work events.</p>' +
    '<h2>Respect</h2><p>We do not tolerate bullying, harassment or discrimination of any kind. If something makes you uncomfortable, tell Jordan or Tess. You can also contact the Fair Work Ombudsman on 13 13 94.</p>' +
    '<h2>Turning up</h2><p>Arrive five minutes before your shift starts, in uniform. If you are sick, call the manager on shift at least two hours before you start. Do not just send a message.</p>' +
    '<h2>Swapping shifts</h2><p>Swap through Minishift so the swap is checked against the rest and hours rules. A swap is only final once a manager approves it.</p>' +
    '<h2>Phones</h2><p>Keep your phone in the staff room during service, except on your break.</p>';

  var rsaBody =
    '<h1>Responsible service of alcohol: house rules</h1>' +
    '<p>Anyone working the bar on Friday or Saturday night must hold a current NSW RSA competency card and follow these rules.</p>' +
    '<ul><li>No service to anyone who is intoxicated, and no service to a minor. Ask for ID from anyone who looks under 25.</li><li>Last drinks are called at 10:00pm.</li><li>Record every refusal in the refusals book behind the bar.</li></ul>';

  var socialBody =
    '<h1>Social media and photos</h1>' +
    '<p>Draft. We love it when you share the café. A few rules keep customers and staff comfortable.</p>' +
    '<ul><li>Ask before you photograph a customer or a colleague.</li><li>Do not post anything from the kitchen during service.</li></ul>';

  var uniformBody =
    '<h1>Uniform and grooming</h1>' +
    '<p>Black top, black pants or skirt, closed-toe non-slip shoes. Aprons are provided and washed on site. Long hair tied back in the kitchen and at the coffee machine.</p>';

  /* receipts: status s = signed, o = opened, n = not opened, old = signed an earlier version */
  function receipts(map) {
    return map;
  }

  D.policies = [
    {
      id: 'allergen',
      title: 'Allergen handling',
      kind: 'written',
      version: 4,
      status: 'live',
      audience: 'Everyone',
      audienceDetail: { positions: ['Barista', 'Kitchen', 'Floor'] },
      require: 'sign',
      published: '2026-09-22',
      due: '2026-10-09',
      owner: 'leo',
      updatedBy: 'jordan',
      body: allergenBody,
      changeNote:
        'New rule for plant milks: separate labelled jugs, and the almond jug has a red band. Section 2 is the only part that changed.',
      reSign: true,
      readMins: 4,
      receipts: receipts({
        tess: {
          s: 's',
          v: 4,
          at: '2026-09-22T09:40',
          secs: 260,
          device: 'Laptop',
        },
        jordan: {
          s: 's',
          v: 4,
          at: '2026-09-22T09:02',
          secs: 300,
          device: 'Laptop',
        },
        sam: {
          s: 's',
          v: 4,
          at: '2026-09-23T06:48',
          secs: 231,
          device: 'Phone',
        },
        leo: {
          s: 's',
          v: 4,
          at: '2026-09-22T11:20',
          secs: 412,
          device: 'Phone',
        },
        sara: {
          s: 's',
          v: 4,
          at: '2026-09-24T15:41',
          secs: 198,
          device: 'Phone',
        },
        priya: {
          s: 's',
          v: 4,
          at: '2026-09-25T20:15',
          secs: 244,
          device: 'Phone',
        },
        chloe: {
          s: 's',
          v: 4,
          at: '2026-09-26T08:03',
          secs: 189,
          device: 'Phone',
        },
        noah: {
          s: 's',
          v: 4,
          at: '2026-09-28T13:30',
          secs: 205,
          device: 'Phone',
        },
        grace: {
          s: 's',
          v: 4,
          at: '2026-09-29T21:47',
          secs: 176,
          device: 'Phone',
        },
        mia: {
          s: 'o',
          at: '2026-09-30T18:12',
          secs: 74,
          device: 'Phone',
          readPct: 45,
        },
        josh: {
          s: 'o',
          at: '2026-09-27T16:02',
          secs: 31,
          device: 'Phone',
          readPct: 12,
        },
        alex: {
          s: 'old',
          v: 3,
          at: '2026-03-02T10:12',
          opened: '2026-09-29T07:40',
          secs: 20,
          device: 'Phone',
          readPct: 8,
        },
        hamish: {
          s: 'n',
          sent: '2026-09-22T09:00',
          reminded: '2026-09-29T09:00',
        },
        ruby: {
          s: 'n',
          sent: '2026-09-22T09:00',
          reminded: '2026-09-29T09:00',
        },
        ben: { s: 'n', sent: '2026-09-22T09:00' },
        ellie: { s: 'n', sent: '2026-09-29T14:00' },
        omar: { s: 'n', sent: '2026-09-29T14:00' },
      }),
      history: [
        {
          v: 4,
          date: '2026-09-22',
          by: 'jordan',
          note: 'New rule for plant milks: separate labelled jugs, and the almond jug has a red band.',
          reSign: true,
        },
        {
          v: 3,
          date: '2026-03-02',
          by: 'leo',
          note: 'Added the Allergy button on the till.',
          reSign: true,
        },
        {
          v: 2,
          date: '2025-08-11',
          by: 'leo',
          note: 'Fixed the location of the auto-injector.',
          reSign: false,
        },
        {
          v: 1,
          date: '2024-05-06',
          by: 'tess',
          note: 'First version.',
          reSign: true,
        },
      ],
    },
    {
      id: 'conduct',
      title: 'Code of conduct',
      kind: 'written',
      version: 3,
      status: 'live',
      audience: 'Everyone',
      require: 'sign',
      published: '2026-01-12',
      due: null,
      owner: 'tess',
      updatedBy: 'tess',
      body: conductBody,
      changeNote: 'Added the section on swapping shifts through Minishift.',
      readMins: 3,
      receipts: receipts({
        tess: {
          s: 's',
          v: 3,
          at: '2026-01-12T09:00',
          secs: 120,
          device: 'Laptop',
        },
        jordan: {
          s: 's',
          v: 3,
          at: '2026-01-12T10:22',
          secs: 140,
          device: 'Laptop',
        },
        sam: {
          s: 's',
          v: 3,
          at: '2026-01-13T07:10',
          secs: 160,
          device: 'Phone',
        },
        mia: {
          s: 's',
          v: 3,
          at: '2026-01-14T19:33',
          secs: 150,
          device: 'Phone',
        },
        sara: {
          s: 's',
          v: 3,
          at: '2026-01-13T15:02',
          secs: 133,
          device: 'Phone',
        },
        alex: {
          s: 's',
          v: 3,
          at: '2026-01-15T08:45',
          secs: 101,
          device: 'Phone',
        },
        ben: {
          s: 's',
          v: 3,
          at: '2026-01-16T12:20',
          secs: 97,
          device: 'Phone',
        },
        leo: {
          s: 's',
          v: 3,
          at: '2026-01-12T14:40',
          secs: 170,
          device: 'Phone',
        },
        josh: {
          s: 's',
          v: 3,
          at: '2026-01-18T16:30',
          secs: 112,
          device: 'Phone',
        },
        hamish: {
          s: 's',
          v: 3,
          at: '2026-01-19T10:11',
          secs: 95,
          device: 'Phone',
        },
        noah: {
          s: 's',
          v: 3,
          at: '2026-01-19T09:58',
          secs: 120,
          device: 'Phone',
        },
        priya: {
          s: 's',
          v: 3,
          at: '2026-01-13T20:42',
          secs: 155,
          device: 'Phone',
        },
        ruby: {
          s: 's',
          v: 3,
          at: '2026-01-20T17:05',
          secs: 141,
          device: 'Phone',
        },
        chloe: {
          s: 's',
          v: 3,
          at: '2026-01-14T11:30',
          secs: 109,
          device: 'Phone',
        },
        grace: {
          s: 's',
          v: 3,
          at: '2026-01-15T21:16',
          secs: 126,
          device: 'Phone',
        },
        ellie: {
          s: 's',
          v: 3,
          at: '2026-09-30T20:04',
          secs: 188,
          device: 'Phone',
        },
        omar: { s: 'n', sent: '2026-09-29T14:00' },
      }),
      history: [
        {
          v: 3,
          date: '2026-01-12',
          by: 'tess',
          note: 'Added the section on swapping shifts through Minishift.',
          reSign: true,
        },
        {
          v: 2,
          date: '2024-11-04',
          by: 'tess',
          note: 'Updated the sick-call rule to two hours.',
          reSign: true,
        },
        {
          v: 1,
          date: '2021-03-01',
          by: 'tess',
          note: 'First version.',
          reSign: true,
        },
      ],
    },
    {
      id: 'whs',
      title: 'Work health and safety',
      kind: 'pdf',
      file: 'Brew-and-Co-WHS-Policy-2026.pdf',
      pages: 8,
      size: '1.4 MB',
      summary:
        'How we keep the café safe: hazards to report, the first aid kit and fire exits, safe lifting, hot surfaces and knives, and how to report an incident or near miss.',
      version: 2,
      status: 'live',
      audience: 'Everyone',
      require: 'sign',
      published: '2026-02-02',
      due: null,
      owner: 'tess',
      updatedBy: 'tess',
      changeNote: 'New evacuation map after the kitchen refit.',
      readMins: 9,
      receipts: null, // generated below: everyone signed except the two new starters
      history: [
        {
          v: 2,
          date: '2026-02-02',
          by: 'tess',
          note: 'New evacuation map after the kitchen refit.',
          reSign: true,
        },
        {
          v: 1,
          date: '2023-01-16',
          by: 'tess',
          note: 'First version.',
          reSign: true,
        },
      ],
    },
    {
      id: 'fwis',
      title: 'Fair Work Information Statement',
      kind: 'pdf',
      file: 'Fair-Work-Information-Statement.pdf',
      pages: 4,
      size: '320 KB',
      summary:
        'The Fair Work Ombudsman’s statement of your rights at work. Every employer has to give it to every new employee.',
      version: 1,
      status: 'live',
      audience: 'New starters',
      require: 'read',
      published: '2024-07-01',
      due: null,
      owner: 'tess',
      updatedBy: 'tess',
      readMins: 6,
      receipts: null,
      history: [
        {
          v: 1,
          date: '2024-07-01',
          by: 'tess',
          note: 'Uploaded the July 2024 edition from fairwork.gov.au.',
          reSign: true,
        },
      ],
    },
    {
      id: 'ceis',
      title: 'Casual Employment Information Statement',
      kind: 'pdf',
      file: 'Casual-Employment-Information-Statement.pdf',
      pages: 2,
      size: '210 KB',
      summary:
        'Explains casual employment and when a casual can become permanent. Every new casual employee receives it.',
      version: 1,
      status: 'live',
      audience: 'Casuals',
      require: 'read',
      published: '2024-07-01',
      due: null,
      owner: 'tess',
      updatedBy: 'tess',
      readMins: 3,
      receipts: null,
      history: [
        {
          v: 1,
          date: '2024-07-01',
          by: 'tess',
          note: 'Uploaded from fairwork.gov.au.',
          reSign: true,
        },
      ],
    },
    {
      id: 'rsa',
      title: 'Responsible service of alcohol',
      kind: 'written',
      version: 1,
      status: 'live',
      audience: 'Bar staff (RSA holders)',
      require: 'sign',
      published: '2025-09-01',
      due: null,
      owner: 'jordan',
      updatedBy: 'jordan',
      body: rsaBody,
      readMins: 2,
      receipts: receipts({
        tess: {
          s: 's',
          v: 1,
          at: '2025-09-01T10:00',
          secs: 80,
          device: 'Laptop',
        },
        jordan: {
          s: 's',
          v: 1,
          at: '2025-09-01T09:30',
          secs: 60,
          device: 'Laptop',
        },
        sam: {
          s: 's',
          v: 1,
          at: '2025-09-02T07:15',
          secs: 77,
          device: 'Phone',
        },
        priya: {
          s: 's',
          v: 1,
          at: '2025-09-03T19:00',
          secs: 70,
          device: 'Phone',
        },
        chloe: {
          s: 's',
          v: 1,
          at: '2025-09-02T18:40',
          secs: 66,
          device: 'Phone',
        },
        grace: {
          s: 's',
          v: 1,
          at: '2025-09-04T12:10',
          secs: 92,
          device: 'Phone',
        },
        ben: {
          s: 's',
          v: 1,
          at: '2025-09-05T08:00',
          secs: 58,
          device: 'Phone',
        },
      }),
      history: [
        {
          v: 1,
          date: '2025-09-01',
          by: 'jordan',
          note: 'First version.',
          reSign: true,
        },
      ],
    },
    {
      id: 'uniform',
      title: 'Uniform and grooming',
      kind: 'written',
      version: 2,
      status: 'live',
      audience: 'Everyone',
      require: 'read',
      published: '2025-05-19',
      due: null,
      owner: 'jordan',
      updatedBy: 'jordan',
      body: uniformBody,
      readMins: 1,
      receipts: null,
      history: [
        {
          v: 2,
          date: '2025-05-19',
          by: 'jordan',
          note: 'Non-slip shoes are now required.',
          reSign: false,
        },
        {
          v: 1,
          date: '2022-07-11',
          by: 'tess',
          note: 'First version.',
          reSign: true,
        },
      ],
    },
    {
      id: 'social',
      title: 'Social media and photos',
      kind: 'written',
      version: 1,
      status: 'draft',
      audience: 'Everyone',
      require: 'sign',
      published: null,
      due: null,
      owner: 'jordan',
      updatedBy: 'jordan',
      body: socialBody,
      readMins: 1,
      edited: '2026-09-30T16:20',
      receipts: null,
      history: [],
    },
  ];

  /* fill the simple receipt sets */
  function fill(policy, skip, opened) {
    var r = {};
    D.people.forEach(function (p, i) {
      if (skip.indexOf(p.id) !== -1) {
        r[p.id] = { s: 'n', sent: policy.published + 'T09:00' };
      } else if (opened && opened[p.id]) {
        r[p.id] = opened[p.id];
      } else {
        var day = String(Math.min(28, 2 + (i % 9))).padStart(2, '0');
        var ym = policy.published.slice(0, 7);
        r[p.id] = {
          s: 's',
          v: policy.version,
          at:
            ym +
            '-' +
            day +
            'T' +
            String(8 + (i % 11)).padStart(2, '0') +
            ':' +
            String((i * 7) % 60).padStart(2, '0'),
          secs: 60 + i * 13,
          device: i % 4 ? 'Phone' : 'Laptop',
        };
      }
    });
    policy.receipts = r;
  }
  function byId(id) {
    for (var i = 0; i < D.policies.length; i++)
      if (D.policies[i].id === id) return D.policies[i];
    return null;
  }
  fill(byId('whs'), ['omar'], {
    ellie: {
      s: 'o',
      at: '2026-09-30T20:20',
      secs: 64,
      device: 'Phone',
      readPct: 30,
    },
  });
  fill(byId('fwis'), ['omar'], null);
  fill(byId('uniform'), ['omar'], null);
  /* the CEIS goes to casuals only */
  (function () {
    var p = byId('ceis');
    fill(p, ['omar', 'ellie'], null);
    D.people.forEach(function (person) {
      if (person.type !== 'Casual') delete p.receipts[person.id];
    });
  })();
  /* the FWIS and policies a new starter has done */
  byId('fwis').receipts.ellie = {
    s: 's',
    v: 1,
    at: '2026-09-30T19:58',
    secs: 210,
    device: 'Phone',
  };
  byId('fwis').receipts.omar = { s: 'n', sent: '2026-09-29T14:00' };

  D.policyTemplates = [
    {
      title: 'Bullying, harassment and discrimination',
      why: 'Every workplace needs one. Covers how to raise a complaint.',
    },
    {
      title: 'Sick leave and calling in',
      why: 'How and when to tell a manager you can’t make a shift.',
    },
    {
      title: 'Cash handling and the till',
      why: 'Float counts, refunds and what to do if the till is out.',
    },
    {
      title: 'Food safety',
      why: 'Temperatures, storage, labelling and cleaning schedules.',
    },
    {
      title: 'Drugs and alcohol at work',
      why: 'Fitness for work, including after a late bar shift.',
    },
  ];

  /* ---- training ---- */
  D.topics = [
    'Coffee',
    'Food safety',
    'Opening and closing',
    'Till and payments',
    'Kitchen',
    'Safety',
  ];
  D.training = [
    {
      id: 'open',
      title: 'Opening the café: the first 30 minutes',
      topic: 'Opening and closing',
      mins: '6:12',
      by: 'jordan',
      official: true,
      status: 'live',
      added: '2026-04-14',
      required: { who: 'Everyone', within: 'First week' },
      tone: 'a',
      views: 21,
      desc: 'Alarm, lights, the coffee machine warm-up, the cabinet and the float. Filmed on a real Tuesday open.',
      chapters: [
        ['0:00', 'Alarm and keys'],
        ['0:48', 'Machine on, flush the groups'],
        ['2:10', 'Stock the cabinet'],
        ['3:55', 'Count the float'],
        ['5:20', 'Unlock and the A-frame'],
      ],
    },
    {
      id: 'milk',
      title: 'Steaming milk for latte art',
      topic: 'Coffee',
      mins: '4:05',
      by: 'sara',
      official: false,
      status: 'live',
      added: '2026-05-02',
      required: { who: 'Baristas', within: 'Two weeks' },
      tone: 'b',
      views: 14,
      desc: 'Stretching, then rolling. Sara shows the sound to listen for, and the same thing with oat milk, which behaves differently.',
      chapters: [
        ['0:00', 'Cold jug, right amount'],
        ['0:40', 'Stretching'],
        ['1:52', 'Rolling'],
        ['2:58', 'Oat milk'],
        ['3:40', 'Purge and wipe'],
      ],
    },
    {
      id: 'allergen',
      title: 'Allergen orders: from docket to plate',
      topic: 'Food safety',
      mins: '5:20',
      by: 'leo',
      official: true,
      status: 'live',
      added: '2026-09-22',
      required: { who: 'Everyone', within: 'By Fri 9 Oct' },
      tone: 'c',
      views: 11,
      policy: 'allergen',
      desc: 'Goes with the Allergen handling policy, version 4. Leo follows one gluten-free order from the till to the table.',
      chapters: [
        ['0:00', 'The Allergy button'],
        ['1:15', 'On the pass'],
        ['2:40', 'The milk jugs'],
        ['4:10', 'Running the plate'],
      ],
    },
    {
      id: 'grinder',
      title: 'Dialling in the grinder each morning',
      topic: 'Coffee',
      mins: '7:40',
      by: 'sara',
      official: false,
      status: 'live',
      added: '2026-06-18',
      required: null,
      tone: 'b',
      views: 9,
      desc: 'Dose, yield and time for our house blend, and what to change when it runs fast.',
      chapters: [
        ['0:00', 'Why it drifts'],
        ['1:30', 'Weigh the dose'],
        ['3:20', 'Pull and time'],
        ['5:45', 'Adjust and repeat'],
      ],
    },
    {
      id: 'close',
      title: 'Close-down checklist, kitchen',
      topic: 'Opening and closing',
      mins: '9:02',
      by: 'leo',
      official: true,
      status: 'live',
      added: '2026-03-09',
      required: { who: 'Kitchen', within: 'First week' },
      tone: 'a',
      views: 8,
      desc: 'Fryer, flat-top, cool room log and the floor. The order matters.',
      chapters: [
        ['0:00', 'Fryer off and cool'],
        ['2:30', 'Flat-top'],
        ['4:45', 'Cool room log'],
        ['6:30', 'Floors and bins'],
      ],
    },
    {
      id: 'fire',
      title: 'Fire extinguishers and the way out',
      topic: 'Safety',
      mins: '2:55',
      by: 'tess',
      official: true,
      status: 'live',
      added: '2026-02-02',
      required: { who: 'Everyone', within: 'First week' },
      tone: 'd',
      views: 19,
      desc: 'Where the extinguishers and fire blanket are, which one to use on what, and the evacuation route after the kitchen refit.',
      chapters: [
        ['0:00', 'Where they are'],
        ['1:05', 'Which one'],
        ['2:10', 'The way out'],
      ],
    },
    {
      id: 'till',
      title: 'Refunds and split bills on the till',
      topic: 'Till and payments',
      mins: '3:30',
      by: 'priya',
      official: false,
      status: 'live',
      added: '2026-08-06',
      required: null,
      tone: 'e',
      views: 12,
      desc: 'Two things that trip everyone up in their first month.',
      chapters: [
        ['0:00', 'Split by item'],
        ['1:20', 'Split evenly'],
        ['2:15', 'Refund to card'],
      ],
    },
    {
      id: 'dish',
      title: 'Running the dishwasher, and descaling it',
      topic: 'Kitchen',
      mins: '4:48',
      by: 'hamish',
      official: false,
      status: 'review',
      added: '2026-09-30',
      required: null,
      tone: 'c',
      views: 0,
      desc: 'Uploaded by Hamish. Waiting for a manager to check it.',
      chapters: [
        ['0:00', 'Loading the rack'],
        ['1:40', 'Chemicals'],
        ['3:10', 'Monthly descale'],
      ],
    },
    {
      id: 'rosetta',
      title: 'Pouring a rosetta',
      topic: 'Coffee',
      mins: '2:10',
      by: 'alex',
      official: false,
      status: 'review',
      added: '2026-10-01',
      required: null,
      tone: 'b',
      views: 0,
      desc: 'Uploaded by Alex this morning. Waiting for a manager to check it.',
      chapters: [
        ['0:00', 'Height and flow'],
        ['1:00', 'Wiggle'],
        ['1:45', 'Pull through'],
      ],
    },
  ];
  /* who has watched what: 100 = done (with date), number = percent watched */
  D.watched = {
    mia: { open: 100, fire: 100, milk: 100, allergen: 35, grinder: 60 },
    sara: { open: 100, fire: 100, milk: 100, allergen: 100, grinder: 100 },
    alex: { open: 100, fire: 100, milk: 100, allergen: 0 },
    ben: { open: 100, fire: 100, milk: 100 },
    ellie: { open: 100, fire: 0, milk: 20 },
    leo: { open: 100, fire: 100, allergen: 100, close: 100 },
    josh: { open: 100, fire: 100, allergen: 100, close: 100 },
    hamish: { open: 100, fire: 100, close: 60 },
    noah: { open: 100, fire: 100, close: 100, allergen: 100 },
    omar: {},
    tess: { open: 100, fire: 100, allergen: 100 },
    jordan: { open: 100, fire: 100, allergen: 100 },
    sam: { open: 100, fire: 100, allergen: 100 },
    priya: { open: 100, fire: 100, allergen: 100, till: 100 },
    ruby: { open: 100, fire: 100 },
    chloe: { open: 100, fire: 100, allergen: 100 },
    grace: { open: 100, fire: 100, allergen: 60 },
  };
  D.trainingComments = {
    milk: [
      {
        by: 'ellie',
        when: '29 Sep',
        text: 'Does the oat milk need the jug colder than dairy?',
      },
      {
        by: 'sara',
        when: '29 Sep',
        text: 'Same fridge, but stretch it less. It foams faster. I’ll show you on Thursday.',
      },
    ],
    allergen: [
      {
        by: 'josh',
        when: '27 Sep',
        text: 'Worth adding that the fryer oil is shared, so no fried items for gluten-free orders.',
      },
    ],
  };

  /* ---- people: onboarding, offboarding, issues ---- */
  D.onboarding = {
    ellie: {
      invited: '2026-09-28',
      firstShift: null,
      startDate: '2026-10-08',
      welcome:
        'Hi Ellie, welcome to Brew & Co! Sara will be with you on your first two shifts. Wear black and closed-toe shoes, and come in through the lane door. Tess',
      tasks: [
        {
          id: 'details',
          kind: 'Your details',
          title: 'Contact details and pronouns',
          done: true,
        },
        {
          id: 'emergency',
          kind: 'Your details',
          title: 'Emergency contact',
          done: true,
        },
        {
          id: 'rights',
          kind: 'Documents',
          title: 'Right to work in Australia',
          done: true,
          note: 'Australian citizen',
        },
        {
          id: 'rsa',
          kind: 'Documents',
          title: 'RSA competency card',
          done: false,
          required: false,
          note: 'Needed before any bar shift',
        },
        {
          id: 'p-fwis',
          kind: 'Read and sign',
          title: 'Fair Work Information Statement',
          done: true,
          link: 'fwis',
        },
        {
          id: 'p-conduct',
          kind: 'Read and sign',
          title: 'Code of conduct',
          done: true,
          link: 'conduct',
        },
        {
          id: 'p-allergen',
          kind: 'Read and sign',
          title: 'Allergen handling',
          done: false,
          required: true,
          link: 'allergen',
        },
        {
          id: 'p-whs',
          kind: 'Read and sign',
          title: 'Work health and safety',
          done: false,
          required: true,
          link: 'whs',
        },
        {
          id: 'p-ceis',
          kind: 'Read and sign',
          title: 'Casual Employment Information Statement',
          done: false,
          required: true,
          link: 'ceis',
        },
        {
          id: 't-open',
          kind: 'Watch',
          title: 'Opening the café: the first 30 minutes',
          done: true,
          link: 'open',
        },
        {
          id: 't-fire',
          kind: 'Watch',
          title: 'Fire extinguishers and the way out',
          done: false,
          required: true,
          link: 'fire',
        },
        {
          id: 't-milk',
          kind: 'Watch',
          title: 'Steaming milk for latte art',
          done: false,
          link: 'milk',
        },
        {
          id: 'avail',
          kind: 'Availability',
          title: 'When you can work',
          done: true,
        },
      ],
    },
    omar: {
      invited: '2026-09-29',
      startDate: '2026-10-12',
      tasks: [
        {
          id: 'details',
          kind: 'Your details',
          title: 'Contact details and pronouns',
          done: true,
        },
        {
          id: 'emergency',
          kind: 'Your details',
          title: 'Emergency contact',
          done: false,
        },
        {
          id: 'rights',
          kind: 'Documents',
          title: 'Right to work in Australia',
          done: false,
          required: true,
          note: 'Student visa holder: check work conditions',
        },
        {
          id: 'p-fwis',
          kind: 'Read and sign',
          title: 'Fair Work Information Statement',
          done: false,
        },
        {
          id: 'p-conduct',
          kind: 'Read and sign',
          title: 'Code of conduct',
          done: false,
        },
        {
          id: 'p-whs',
          kind: 'Read and sign',
          title: 'Work health and safety',
          done: false,
        },
        {
          id: 't-open',
          kind: 'Watch',
          title: 'Opening the café: the first 30 minutes',
          done: false,
        },
        {
          id: 'avail',
          kind: 'Availability',
          title: 'When you can work',
          done: false,
        },
      ],
    },
  };

  D.offboarding = {
    ben: {
      lastDay: '2026-10-04',
      reason: 'Moving to Melbourne',
      tasks: [
        {
          title: 'Exit chat with Jordan',
          done: true,
          note: 'Done Tue 29 Sep. Would come back for summer casual work.',
        },
        {
          title: 'Last shift on the roster',
          done: true,
          note: 'Sun 4 Oct, open',
        },
        { title: 'Return keys and apron', done: false },
        {
          title: 'Final pay sent to payroll',
          done: false,
          note: 'Includes 0.5 days owed from 21 Sep',
        },
        { title: 'Remove till login and staff group chat', done: false },
        {
          title: 'Remove from Minishift after last shift',
          done: false,
          note: 'Happens on Mon 5 Oct. His history stays on record.',
        },
      ],
    },
  };

  D.issues = [
    {
      id: 'i1',
      severity: 'breach',
      source: 'Roster',
      person: 'josh',
      date: '2026-10-10',
      title: 'Rest rule: 8.5 hours between shifts',
      detail:
        'Pencilled in to open the kitchen Sat 10 Oct at 7:00am after Friday dinner until 10:30pm. The roster can’t be published until this is fixed.',
      link: 'roster',
      open: true,
    },
    {
      id: 'i2',
      severity: 'blocked',
      source: 'Swap request',
      person: 'grace',
      date: '2026-10-03',
      title: 'Swap blocked by the rest rule',
      detail:
        'Grace asked to take Sam’s Sat 3 Oct open. She finishes Friday dinner at 10:30pm.',
      link: 'requests',
      open: true,
    },
    {
      id: 'i3',
      severity: 'warning',
      source: 'Certificates',
      person: 'ben',
      date: '2026-10-12',
      title: 'RSA card expires 12 Oct',
      detail: 'Ben finishes up on 4 Oct, so no action unless he comes back.',
      open: true,
    },
    {
      id: 'i4',
      severity: 'warning',
      source: 'Hours',
      person: 'alex',
      date: '2026-09-30',
      title: '148 of 152 hours in September',
      detail:
        'Alex finished September 4 hours under the monthly cap. Keep an eye on October.',
      open: false,
    },
    {
      id: 'i5',
      severity: 'warning',
      source: 'Policies',
      person: 'josh',
      date: '2026-10-09',
      title: 'Allergen handling not signed',
      detail: 'Opened on 27 Sep and stopped after 30 seconds. Due Fri 9 Oct.',
      link: 'policies',
      open: true,
    },
  ];

  D.screenings = {
    ellie: [
      {
        kind: 'Right to work',
        status: 'done',
        note: 'Australian passport sighted by Tess, 28 Sep',
      },
      {
        kind: 'Reference check',
        status: 'done',
        note: 'The Grounds, Alexandria. Spoke to the manager 25 Sep',
      },
    ],
    omar: [
      {
        kind: 'Right to work',
        status: 'pending',
        note: 'Student visa (subclass 500). Check work conditions in VEVO',
      },
      { kind: 'Reference check', status: 'not started' },
    ],
    mia: [
      { kind: 'Right to work', status: 'done', note: 'Australian citizen' },
      { kind: 'Reference check', status: 'done', note: 'Single O, 2025' },
    ],
  };

  /* ---- notifications ---- */
  D.notifications = {
    employee: [
      {
        text: 'Alex offered you his Sun 4 Oct mid shift for your Sat 3 Oct open.',
        when: 'Last night',
        link: 'market',
        unread: true,
      },
      {
        text: 'Allergen handling was updated to version 4. Please read and sign by Fri 9 Oct.',
        when: '22 Sep',
        link: 'policies',
        unread: true,
      },
      {
        text: 'Next week’s roster will be published by Friday.',
        when: '2 days ago',
        unread: false,
      },
      {
        text: 'Jordan approved your swap with Sara.',
        when: '13 Sep',
        unread: false,
      },
    ],
    manager: [
      {
        text: 'Sam wants to give his Sat 3 Oct open to Grace. It breaks the rest rule.',
        when: '7:48am',
        link: 'requests',
        unread: true,
      },
      {
        text: 'Alex uploaded a training video: Pouring a rosetta.',
        when: '7:15am',
        link: 'training',
        unread: true,
      },
      {
        text: 'Approved automatically: Ruby takes Priya’s Fri 2 Oct close. It’s a floor swap and every check passed.',
        when: 'Yesterday',
        link: 'requests.history',
        unread: false,
      },
      {
        text: 'Ellie signed the Code of conduct.',
        when: 'Yesterday',
        unread: false,
      },
      {
        text: 'Hamish uploaded a training video: Running the dishwasher.',
        when: 'Yesterday',
        unread: false,
      },
    ],
  };
  D.notifications.admin = D.notifications.manager.concat([
    {
      text: 'Payment of $69.00 received. Invoice MS-2026-0914.',
      when: '14 Sep',
      link: 'billing',
      unread: false,
    },
  ]);
  D.notifications.tl = [
    {
      text: 'Approved automatically: Ruby takes Priya’s Fri 2 Oct close. Every check passed. You can reverse it until the shift starts.',
      when: 'Yesterday',
      link: 'requests',
      unread: true,
    },
    {
      text: 'Allergen handling was updated to version 4. You signed it on 23 Sep.',
      when: '22 Sep',
      unread: false,
    },
  ];

  /* ---- billing ---- */
  D.billing = {
    plans: {
      small: {
        name: 'Small',
        price: 29,
        cap: 25,
        blurb: 'Rostering for teams up to 25',
      },
      pro: {
        name: 'Pro',
        price: 69,
        cap: 100,
        blurb: 'Rostering, policies, training and HR for up to 100',
      },
    },
    card: { brand: 'Visa', last4: '4242', exp: '08/28' },
    nextDate: 'Wed 14 Oct 2026',
    trialEnds: 'Wed 7 Oct 2026',
    trialDaysLeft: 6,
    failedOn: 'Mon 14 Sep',
    retryOn: 'Fri 2 Oct',
    cancelledOn: 'Mon 14 Sep 2026',
    billingEmail: 'accounts@brewandco.com.au',
    invoices: [
      {
        no: 'MS-2026-0914',
        date: '14 Sep 2026',
        plan: 'Pro',
        amount: '69.00',
        status: 'Paid',
      },
      {
        no: 'MS-2026-0814',
        date: '14 Aug 2026',
        plan: 'Pro',
        amount: '69.00',
        status: 'Paid',
      },
      {
        no: 'MS-2026-0714',
        date: '14 Jul 2026',
        plan: 'Pro',
        amount: '69.00',
        status: 'Paid',
      },
      {
        no: 'MS-2026-0630',
        date: '30 Jun 2026',
        plan: 'Small',
        amount: '29.00',
        status: 'Paid',
      },
    ],
  };

  /* ---- settings ---- */
  D.rules = {
    maxDay: 12,
    maxMonth: 152,
    minRest: 10,
    minShift: 3,
    swapApprover: 'manager-or-lead',
    autoApprove: false,
    /* decided with the owner: team leaders' swaps approve themselves when every check passes */
    autoApproveTeam: true,
    /* decided with the owner: staff uploads go live without review once two have been approved */
    trustedAfter: 2,
    allowStaffVideos: true,
    reviewStaffVideos: true,
    newStarterGate: ['policies', 'training', 'rsa-bar', 'rights', 'emergency'],
  };

  window.MS = window.MS || {};
  window.MS.data = D;
})();
