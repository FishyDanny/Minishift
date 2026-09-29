import { mockData, Company } from './mockDatabase';
import { Employee, Role } from '../../../shared/types/user.types';
import { Shift } from '../../../shared/types/shift.types';
import { Roster } from '../../../shared/types/roster.types';
import {
  AvailabilityEntry,
  RepeatOptions,
} from '../../../shared/types/availability.types';
import { ShiftBid, ShiftBidCount } from '../../../shared/types/bid.types';
import {
  Template,
  TemplateRoster,
  TemplateShift,
  enumStatus,
} from '../../../shared/types/template.types';
import { Trade } from './mockDatabase';

export const createTestUser = (overrides: Partial<Employee> = {}): Employee => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  const user: Employee = {
    id: `user-${timestamp}-${random}`,
    first_name: 'Test',
    last_name: 'User',
    role: Role.Employee,
    employment_type: 'full-time',
    company_id: 'test-company-123',
    created_at: new Date().toISOString(),
    ...overrides,
  };
  mockData.profiles.set(user.id, user);
  return user;
};

export const createTestShift = (overrides: Partial<Shift> = {}): Shift => {
  const numericId = Math.floor(Math.random() * 100000);
  const shift: Shift = {
    id: numericId.toString(),
    time_start: new Date('2025-11-01T09:00:00Z'),
    time_end: new Date('2025-11-01T17:00:00Z'),
    role_tag: Role.Employee,
    employee_id: 'test-user-123',
    company_id: 'test-company-123',
    status: 'scheduled',
    location: 'Office',
    created_at: new Date(),
    employee: {
      first_name: 'Test',
      last_name: 'User',
    },
    is_trading: false,
    ...overrides,
  };
  mockData.shifts.set(shift.id, shift);
  return shift;
};

export const createTestRoster = (overrides: Partial<Roster> = {}) => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  const roster: Roster = {
    id: `roster-${timestamp}-${random}`,
    company_id: 'test-company-123',
    department_id: 'test-dept-123',
    start_date: '2025-11-01',
    end_date: '2025-11-30',
    status: 'active',
    ...overrides,
  };
  mockData.rosters.set(roster.id, roster);
  return roster;
};

export const createTestAvailability = (
  overrides: Partial<AvailabilityEntry> = {},
) => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const start = new Date(tomorrow);
  start.setUTCHours(9, 0, 0, 0);

  const end = new Date(tomorrow);
  end.setUTCHours(17, 0, 0, 0);
  const baseAvailability: AvailabilityEntry = {
    id: `availability-${timestamp}-${random}`,
    employee_id: 'test-user-123',
    company_id: 'company-123',
    start: start.toISOString(),
    end: end.toISOString(),
    full_day: false,
    repeat: RepeatOptions.None,
    repeat_end: undefined,
    parent_id: null,
  };
  const availability = { ...baseAvailability, ...overrides };
  mockData.availabilities.set(availability.id, availability);
  return availability;
};

export const createTestBid = (overrides: Partial<ShiftBid> = {}): ShiftBid => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  const bid: ShiftBid = {
    id: `bid-${timestamp}-${random}`,
    shift_id: 1,
    bidder_id: 'test-user-123',
    company_id: 'test-company-123',
    created_at: new Date().toISOString(),
    ...overrides,
  };
  mockData.shift_bids.set(bid.id, bid);
  return bid;
};

export const createTestBidCount = (
  overrides: Partial<ShiftBidCount> = {},
): ShiftBidCount => {
  const bidCount: ShiftBidCount = {
    shift_id: 1,
    bid_count: 0,
    ...overrides,
  };
  mockData.shift_bid_counts.set(String(bidCount.shift_id), bidCount);
  return bidCount;
};

export const createTemplateDraft = (): Template => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);

  const draftTemplate: Template = {
    id: `template-${timestamp}-${random}`,
    company_id: 'test-company-123',
    template_name: 'new_template',
    template_status: enumStatus.Draft,
    rosters: [],
    created_by: 'manager-user-456',
  };

  mockData.templates.set(String(draftTemplate.id), draftTemplate);
  return draftTemplate;
};

export const createTemplatePublished = (): Template => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);

  const publishedTemplate: Template = {
    id: `template-${timestamp}-${random}`,
    company_id: 'test-company-123',
    template_name: 'new_template',
    template_status: enumStatus.Published,
    rosters: [],
    created_by: 'manager-user-456',
  };

  mockData.templates.set(String(publishedTemplate.id), publishedTemplate);
  return publishedTemplate;
};

export const createTemplateArchived = (): Template => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);

  const draftTemplate: Template = {
    id: `template-${timestamp}-${random}`,
    company_id: 'test-company-123',
    template_name: 'new_template',
    template_status: enumStatus.Archived,
    rosters: [],
    created_by: 'manager-user-456',
  };

  mockData.templates.set(String(draftTemplate.id), draftTemplate);
  return draftTemplate;
};

export const createTemplateRoster = (): TemplateRoster => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);

  const templateRoster: TemplateRoster = {
    id: `templateRoster-${timestamp}-${random}`,
    roster_name: 'new_template_roster',
    shifts: [],
    company_id: 'test-company-123',
  };

  mockData.template_roster.set(String(templateRoster.id), templateRoster);
  return templateRoster;
};

export const createLeaderTemplateShift = (): TemplateShift => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);

  const templateShift: TemplateShift = {
    id: `templateRoster-${timestamp}-${random}`,
    time_start: '1:52',
    time_stop: '3:52',
    role: Role.TeamLeader,
    company_id: 'test-company-123',
  };

  mockData.template_shifts.set(String(templateShift.id), templateShift);
  return templateShift;
};

export const createEmployeeTemplateShift = (): TemplateShift => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);

  const templateShift: TemplateShift = {
    id: `templateRoster-${timestamp}-${random}`,
    time_start: '1:52',
    time_stop: '3:52',
    role: Role.Employee,
  };

  mockData.template_shifts.set(String(templateShift.id), templateShift);
  return templateShift;
};

export const createTestTrade = (overrides: Partial<Trade> = {}): Trade => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  const trade: Trade = {
    id: `trade-${timestamp}-${random}`,
    posted_shift_id: 1,
    offered_shift_id: 2,
    company_id: 'test-company-123',
    shift_owner_id: 'test-user-123',
    offering_employee_id: 'test-user-456',
    owner_review_status: 'pending',
    manager_review_status: 'pending',
    notes: null,
    created_at: new Date().toISOString(),
    shift_start_date: new Date().toISOString(),
    reviewed_by: null,
    rejection_reason: null,
    ...overrides,
  };
  mockData.trades.set(trade.id, trade);
  return trade;
};

/**
 * Create a test company with an active Pro plan by default so tests pass the
 * subscription gate (#9). Override plan/status to test the 402 path.
 */
export const createTestCompany = (
  overrides: Partial<Company> = {},
): Company => {
  const id =
    overrides.id ??
    `company-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const company: Company = {
    id,
    name: 'Test Company',
    plan: 'pro',
    subscription_status: 'active',
    trial_ends_at: null,
    stripe_customer_id: null,
    created_at: new Date().toISOString(),
    ...overrides,
  };
  mockData.companies.set(company.id, company);
  return company;
};
