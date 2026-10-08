/**
 * Draft Privacy Policy and Terms of Service (#75).
 *
 * These are working drafts written from what the product actually does, for a
 * lawyer to review. They are not in force, and the page says so at the top.
 * Anything that depends on a fact nobody has confirmed yet (the legal entity
 * name, where data is hosted, governing state, retention periods) is left
 * as an explicit "to be confirmed" rather than guessed.
 *
 * Kept out on purpose: activity monitoring. The Monitor module is not sold
 * and has no legal sign-off, so it is not described as part of the service.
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
  /** When this draft was written, not when it took effect. */
  drafted: string;
  sections: readonly LegalSection[];
}

export const LEGAL_CONTACT_EMAIL = 'hello.campsitestudio@gmail.com';

export const DRAFT_NOTICE =
  'Draft for legal review. This page has not yet been reviewed by a lawyer and is not in force. Items marked "to be confirmed" are open.';

export const PRIVACY_POLICY: LegalDocument = {
  slug: 'privacy',
  title: 'Privacy Policy',
  summary:
    'What Minishift collects about venues and their staff, why, who can see it, and how to get it corrected or deleted.',
  drafted: '1 October 2026',
  sections: [
    {
      heading: 'Who we are',
      paragraphs: [
        'Minishift is a rostering service for small venues, built and run by Campsite Studios (ABN 76 741 354 178; legal entity name to be confirmed). In this policy "we" means Campsite Studios, "the venue" means the business that holds a Minishift workspace, and "you" means anyone whose information is in it.',
        'We aim to handle personal information in line with the Australian Privacy Principles in the Privacy Act 1988 (Cth).',
      ],
    },
    {
      heading: 'What we collect',
      items: [
        'Account details: first and last name, email address, role in the venue (owner, manager, team leader or employee) and employment type. Passwords are stored only as a one-way hash.',
        'Venue details: the venue name, its timezone and the hour and rest limits it sets.',
        'Rostering records: availability windows, shifts, who is assigned to them, shift swaps and bids, and a saved receipt each time a roster week is published.',
        'HR records, when a venue uses them: policy acknowledgements, onboarding and offboarding checklists, screening status records, emergency contacts, certifications and references to uploaded documents.',
        'Timecards, if you clock in and out: when you clocked in and out, a note you may add, and who approved or corrected the time and why. Time and wages records are kept for seven years.',
        'Notifications about your own shifts, trades and bids, shown in the app and, for the important ones, emailed to you, kept for 90 days.',
        'An audit record of changes to shifts: who created, changed, assigned or removed a shift, who decided a trade, bid on a shift or published a week, and when. Only owners and managers can read it.',
        'Calendar links, if you create one: a one-way hash of the link’s secret, and when it was made and last read. The link itself is shown to you once and is not stored.',
        'Technical records: a sign-in session cookie, and server logs of requests (including IP address) used for security, rate limiting and fixing faults.',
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
        'To run your account: signing in, resetting passwords and, once email is switched on, sending service messages such as roster notices and reset links.',
        'To keep the service secure and working: preventing abuse and investigating faults.',
      ],
      paragraphs: [
        'We do not sell personal information, and we do not use it for advertising.',
      ],
    },
    {
      heading: 'Who can see it',
      items: [
        'People in the same venue, according to their role. For example, managers see their staff and the roster; employees see their own shifts, availability and the policies they need to read.',
        'Anyone you give your calendar link to, and the calendar service that holds it. The link shows your published shifts at the venue (times, role and place), and nothing about other staff. You can end it in your profile at any time.',
        'Service providers we use to run Minishift, only as needed for that job: hosting and database (provider to be confirmed) and email delivery once switched on (provider to be confirmed).',
        'Anyone the law requires us to disclose it to.',
      ],
    },
    {
      heading: 'Where it is stored',
      paragraphs: [
        'Hosting location to be confirmed before launch. If any provider stores or processes information outside Australia, this section will name the countries, as APP 8 requires.',
      ],
    },
    {
      heading: 'How long we keep it',
      paragraphs: [
        'The audit record of shift changes is kept for seven years by default (to be confirmed) and then deleted. We keep a workspace while the venue uses Minishift. When a venue closes its workspace, or asks us to, we delete its information within a period to be confirmed, except where the law requires us to keep a record for longer. How long backup copies are kept is to be confirmed.',
      ],
    },
    {
      heading: 'Security',
      paragraphs: [
        'Passwords are hashed, sessions use an HttpOnly cookie that scripts on the page cannot read, and sign-in is rate limited. No system is perfectly secure. If a data breach is likely to cause serious harm, we will notify the people affected and the Office of the Australian Information Commissioner under the Notifiable Data Breaches scheme.',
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
        'If we change how we handle personal information, we will update this page and tell venue owners in the app before the change takes effect.',
      ],
    },
  ],
};

export const TERMS_OF_SERVICE: LegalDocument = {
  slug: 'terms',
  title: 'Terms of Service',
  summary:
    'The agreement between Campsite Studios and a venue that uses Minishift: free early access, your responsibilities and ours.',
  drafted: '1 October 2026',
  sections: [
    {
      heading: 'The agreement',
      paragraphs: [
        'These terms are between Campsite Studios (ABN 76 741 354 178; legal entity name to be confirmed) and the business that creates a Minishift workspace ("the venue"). The person who signs up confirms they can accept these terms for the venue. Staff invited by a venue use Minishift under the venue’s account.',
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
        'Minishift is a free early access build. There is no billing set up, so nothing is charged and no card is needed. Every feature is included while it is in early access.',
        `Minishift is still being worked on, so features may change. Feedback is welcome at ${LEGAL_CONTACT_EMAIL}.`,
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
        'The venue owns the information it puts into Minishift. We use it only to provide the service, as described in the Privacy Policy. A venue can ask for a copy of its information, or for its workspace to be deleted, by emailing ' +
          LEGAL_CONTACT_EMAIL +
          '.',
      ],
    },
    {
      heading: 'Availability and changes',
      paragraphs: [
        'We work to keep Minishift available and correct, but it may sometimes be unavailable for maintenance or because of faults. We may change or improve features; if we remove something a venue relies on, we will give reasonable notice in the app.',
      ],
    },
    {
      heading: 'Ending the agreement',
      paragraphs: [
        'A venue can stop using Minishift at any time. We may suspend or close a workspace that breaks these terms, after giving notice where reasonable. After a workspace is closed, its information is deleted as described in the Privacy Policy.',
      ],
    },
    {
      heading: 'Liability',
      paragraphs: [
        'Nothing in these terms excludes rights a venue has under the Australian Consumer Law that cannot be excluded. To the extent the law allows, our liability for anything else arising from Minishift is limited to resupplying the service (to be confirmed on legal review).',
        'We are not responsible for rostering or pay decisions a venue makes using Minishift, including decisions about limits the venue set.',
      ],
    },
    {
      heading: 'Governing law',
      paragraphs: [
        'These terms are governed by the law of an Australian state or territory to be confirmed.',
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
