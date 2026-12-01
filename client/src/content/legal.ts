/**
 * Privacy Policy and Terms of Service (#75), in force from 2 December 2026.
 *
 * Written from what the product and its live setup actually do, in the same
 * plain-English pattern as the Campsite Studios and free-tool terms: the
 * operator is Danny Li, a sole trader in Australia, and the governing law is
 * New South Wales. Every sentence should be checkable against the code or the
 * way the service is run. Change this file whenever either changes, and move
 * the date.
 *
 * Kept out on purpose: activity monitoring. The Monitor module is switched
 * off and has no legal sign-off, so it is not described as part of the
 * service. Nothing here sets a price or any commercial term.
 */

export interface LegalSection {
  heading: string;
  paragraphs?: readonly string[];
  items?: readonly string[];
}

export type LegalSlug = 'privacy' | 'terms';

export interface LegalDocument {
  slug: LegalSlug;
  title: string;
  summary: string;
  /** When this document was last changed. */
  updated: string;
  sections: readonly LegalSection[];
}

export const LEGAL_CONTACT_EMAIL = 'hello.campsitestudio@gmail.com';

export const PRIVACY_POLICY: LegalDocument = {
  slug: 'privacy',
  title: 'Privacy Policy',
  summary:
    'What Minishift collects about venues and their staff, why, who can see it, and how to get it corrected or deleted.',
  updated: '2 December 2026',
  sections: [
    {
      heading: 'Who we are',
      paragraphs: [
        'Minishift is a rostering service for small venues, run by Danny Li, a sole trader in Australia, ABN 76 741 354 178. Campsite Studios is the name of his studio website at campsitestudios.net, not a registered business name. In this policy "we" means Danny Li, "the venue" means the business that holds a Minishift workspace (shown in the app as an organisation), and "you" means anyone whose information is in it.',
        'We aim to handle personal information in line with the Australian Privacy Principles in the Privacy Act 1988 (Cth).',
      ],
    },
    {
      heading: 'What we collect',
      items: [
        'Account details: first and last name, email address, role in the venue (owner, manager, team leader or employee) and employment type. Passwords are stored only as a one-way hash.',
        'Venue details: the venue name, its timezone and the hour and rest limits it sets.',
        'Rostering records: availability windows, shifts, who is assigned to them, shift swaps and bids, and a saved receipt each time a roster week is published.',
        'HR records, when a venue uses them: policy acknowledgements, onboarding and offboarding checklists, screening status records, emergency contacts, certifications and any documents uploaded to a person’s HR record, which are stored as files on our server.',
        'Timecards, if you clock in and out: when you clocked in and out, a note you may add, and who approved or corrected the time and why.',
        'Notifications about your own shifts, trades and bids, shown in the app and kept for 90 days.',
        'An audit record of changes to shifts: who created, changed, assigned or removed a shift, who decided a trade, bid on a shift or published a week, and when. Only owners and managers can read it.',
        'Calendar links, if you create one: a one-way hash of the link’s secret, and when it was made and last read. The link itself is shown to you once and is not stored.',
        'Technical records: a sign-in session cookie that expires after 24 hours, and server logs of requests (including IP address) used for security, rate limiting and fixing faults.',
      ],
      paragraphs: [
        'Most information about staff is entered by the venue or by the staff member themselves. We do not buy personal information from anyone.',
        'We do not hold card or bank details. Minishift is a free early access build with no billing set up, so there is nothing to pay and no payment details are asked for.',
      ],
    },
    {
      heading: 'Why we collect it',
      items: [
        'To provide the service: building rosters that keep to the limits the venue sets, showing staff their shifts, and keeping the records the venue asks for.',
        'To run your account: signing in and keeping you signed in.',
        'To keep the service secure and working: preventing abuse and investigating faults.',
      ],
      paragraphs: [
        'We do not sell personal information, and we do not use it for advertising. Minishift does not send email at the moment, so nothing is emailed to you. If that changes, this policy will be updated before it does.',
      ],
    },
    {
      heading: 'Who can see it',
      items: [
        'People in the same venue, according to their role. For example, managers see their staff and the roster; employees see their own shifts, availability and the policies they need to read. The app limits every request to the signed-in person’s own venue.',
        'Anyone you give your calendar link to, and the calendar service that holds it. The link shows your published shifts at the venue (times, role and place), and nothing about other staff. You can end it in your profile at any time.',
        'Danny Li, who runs Minishift, can reach the database and the server logs as the operator, as needed to run, secure and fix the service.',
        'Cloudflare, which carries traffic between your browser and our server, and Google Fonts, which supplies the typefaces the pages use. Both can see technical details of a visit, including your IP address. Their roles are described under "Where it is stored".',
        'Anyone the law requires us to disclose it to.',
      ],
    },
    {
      heading: 'Where it is stored',
      paragraphs: [
        'The database, uploaded files and server logs are held on a server that Danny Li runs in Australia. We do not use a cloud database or file host.',
        'Visits reach that server through Cloudflare, a United States company whose network handles traffic at data centres around the world, including outside Australia. The page typefaces load from Google Fonts, run by Google LLC in the United States, so Google receives the IP address of each visitor. These are the only overseas recipients we use.',
        'Backups: the database is backed up each night and the backups are kept for up to about six months. Backups taken before a software update, and copies of some of them on the operator’s own computer in Australia, are kept until we delete them. A backup can therefore hold information that has already been deleted from the live service.',
      ],
    },
    {
      heading: 'How long we keep it',
      paragraphs: [
        'Notifications are deleted after 90 days. The audit record of shift changes is deleted automatically after seven years. Server logs are rotated, so only recent requests are held. Timecards and the other records above are kept while the venue’s workspace exists; the venue should also keep its own employment records for as long as the law requires.',
        'When a venue asks us to close its workspace, we delete its information from the live service, except where the law requires us to keep a record for longer. Backups are dealt with as described under "Where it is stored".',
      ],
    },
    {
      heading: 'Security',
      paragraphs: [
        'Passwords are hashed, sessions use an HttpOnly cookie that scripts on the page cannot read, and sign-in is rate limited. No system is perfectly secure, and this one is run by a single person on a single server. If a data breach is likely to cause serious harm, we will notify the people affected and the Office of the Australian Information Commissioner under the Notifiable Data Breaches scheme.',
      ],
    },
    {
      heading: 'Seeing or correcting your information',
      paragraphs: [
        `You can see and update most of your own details in the app. To ask for a copy of what we hold about you, to correct it, or to have it deleted, email ${LEGAL_CONTACT_EMAIL}. If you are a staff member, your venue may also be able to change it for you. We aim to respond within 30 days.`,
      ],
    },
    {
      heading: 'Complaints',
      paragraphs: [
        `If you think we have mishandled your information, email ${LEGAL_CONTACT_EMAIL} and we will respond within 30 days. If you are not satisfied with our answer, you can complain to the Office of the Australian Information Commissioner at oaic.gov.au.`,
      ],
    },
    {
      heading: 'Changes to this policy',
      paragraphs: [
        'We may update this policy from time to time. The date at the top of this page shows when it last changed.',
      ],
    },
  ],
};

export const TERMS_OF_SERVICE: LegalDocument = {
  slug: 'terms',
  title: 'Terms of Service',
  summary:
    'The agreement between Danny Li and a venue that uses Minishift: free early access, your responsibilities and ours.',
  updated: '2 December 2026',
  sections: [
    {
      heading: 'The agreement',
      paragraphs: [
        'Minishift is run by Danny Li, a sole trader in Australia, ABN 76 741 354 178 ("we", "us"). Campsite Studios is the name of his studio website at campsitestudios.net, not a registered business name. These terms are between us and the business that creates a Minishift workspace ("the venue"). The person who signs up confirms they can accept these terms for the venue. Staff invited by a venue use Minishift under the venue’s account. By using Minishift you agree to these terms. If you don’t agree, please don’t use it.',
      ],
    },
    {
      heading: 'What Minishift does',
      paragraphs: [
        'Minishift helps a venue build a roster from staff availability, keeps assignments inside the daily, monthly and rest limits the venue sets, explains shifts it could not fill, and records each published week.',
        'Minishift does not interpret modern awards, enterprise agreements or the Fair Work Act, and nothing in it is legal or payroll advice. The venue decides its limits and remains responsible for paying staff correctly and meeting its obligations as an employer.',
      ],
    },
    {
      heading: 'Free early access',
      paragraphs: [
        'Minishift is a free early access build. There is no billing set up, so nothing is charged and no card is needed. It is still being worked on, so screens and features may change.',
        `Feedback is welcome at ${LEGAL_CONTACT_EMAIL}.`,
      ],
    },
    {
      heading: 'Your responsibilities',
      items: [
        'Keep sign-in details private and tell us if you think an account has been misused.',
        'Only add people to your workspace who work with the venue, and only enter information you are allowed to collect and share with us.',
        'Tell your staff that their rostering information is held in Minishift, and point them to the Privacy Policy.',
        'Do not use Minishift to break the law, to harass anyone, to probe or disrupt the service, or to reach another venue’s information.',
      ],
    },
    {
      heading: 'Your data',
      paragraphs: [
        'The venue owns the information it puts into Minishift and is responsible for it. We use it only to provide the service, as the Privacy Policy describes. Keep your own copy of anything you need to hold on to, including employment records the law requires you to keep.',
        `To ask for a workspace to be closed and its information deleted, or for staff to see or correct their own information, email ${LEGAL_CONTACT_EMAIL}. The Privacy Policy says what is deleted and when.`,
      ],
    },
    {
      heading: 'Availability and changes',
      paragraphs: [
        'Minishift runs on one small server, so it may sometimes be unavailable for maintenance or because of faults, and we do not promise any level of availability. We may change or remove features.',
      ],
    },
    {
      heading: 'Ending the agreement',
      paragraphs: [
        'A venue can stop using Minishift at any time. We may suspend or close a workspace that breaks these terms, or close the service. After a workspace is closed, its information is deleted as the Privacy Policy describes.',
      ],
    },
    {
      heading: 'Intellectual property',
      paragraphs: [
        'The text and design of Minishift belong to Danny Li unless stated otherwise. Using Minishift does not give you any rights in them beyond using the service as these terms allow.',
      ],
    },
    {
      heading: 'Liability',
      paragraphs: [
        'Nothing in these terms excludes, restricts or modifies any right or remedy you have under the Australian Consumer Law or any other law that can’t lawfully be excluded.',
        'Subject to that, and to the extent the law allows, we provide Minishift as is and aren’t liable for any loss arising from your use of it or reliance on it, including rostering or pay decisions a venue makes using it and the limits the venue set.',
      ],
    },
    {
      heading: 'Changes to these terms',
      paragraphs: [
        'We may update these terms from time to time. The date at the top of this page shows when they last changed.',
      ],
    },
    {
      heading: 'Governing law',
      paragraphs: [
        'These terms are governed by the laws of New South Wales, and you agree to the jurisdiction of its courts.',
      ],
    },
    {
      heading: 'Contact',
      paragraphs: [`Questions about these terms: ${LEGAL_CONTACT_EMAIL}.`],
    },
  ],
};

export const LEGAL_DOCUMENTS: Record<LegalSlug, LegalDocument> = {
  privacy: PRIVACY_POLICY,
  terms: TERMS_OF_SERVICE,
};
