# Better-Roster User Stories & Development Backlog

This document contains all user stories organised by priority and implementation status for solo development.

---

## Legend

- ✅ **Completed**: Feature fully implemented and tested
- 🚧 **In Progress**: Currently being worked on
- 📋 **Planned**: Ready to implement, high priority
- 💡 **Future**: Nice to have, lower priority
- ❌ **Blocked**: Waiting on dependencies or decisions

---

## Phase 0: Critical Foundation (Do First)

### Technical Debt & Security

- 📋 **FIX-001**: Fix all high and moderate security vulnerabilities
  - **Priority**: Critical
  - **Effort**: 2-3 days
  - **Description**: Run `npm audit fix` and manually address remaining vulnerabilities in client (13 issues) and server (2 issues)

- 📋 **FIX-002**: Upgrade deprecated dependencies
  - **Priority**: High
  - **Effort**: 1-2 days
  - **Dependencies**: eslint 8.57.1, babel plugins, glob, rimraf, inflight
  - **Description**: Upgrade to latest stable versions to prevent future issues

- 📋 **DB-001**: Migrate from Supabase to MongoDB Atlas
  - **Priority**: Critical
  - **Effort**: 3-5 days
  - **Description**:
    - Set up MongoDB Atlas free tier account
    - Create database schema/models with Mongoose
    - Migrate all repository layer to MongoDB
    - Update authentication system for MongoDB
    - Test all CRUD operations
  - **Notes**: PostgreSQL → MongoDB will require schema redesign

- 📋 **AUTH-001**: Rebuild authentication for MongoDB
  - **Priority**: Critical
  - **Effort**: 2-3 days
  - **Description**: Replace Supabase auth with JWT + MongoDB user storage
  - **Dependencies**: DB-001

---

## Phase 1: Core Functionality (Already Built ✅)

### Sprint 1: Authentication & Basic Shift Management

- ✅ **W18ADATE-8**: Role-based authentication and authorisation
  - **As an Employee**, I want to log in securely with my assigned role permissions (Admin/Manager/Team Leader/Team Member) so that I can see/use features that my role should allow me to access
  - **Acceptance Criteria**:
    - Users can log in with email/password
    - JWT tokens issued on successful login
    - Role-based access control enforced on all routes
    - Four roles supported: Admin, Manager, Team Leader, Employee

- ✅ **W18ADATE-9**: Admin role assignment
  - **As an Admin**, I want to assign roles to users (Admin/Manager/Team Leader/Team Member) so that permissions are enforced correctly
  - **Acceptance Criteria**:
    - Admin can view all users in their company
    - Admin can change user roles
    - Role changes take effect immediately
    - Audit log of role changes

- ✅ **W18ADATE-13**: Secure user registration
  - **As an Employee**, I want to register securely so that I can log in and retrieve my personal info
  - **Acceptance Criteria**:
    - Registration requires valid invite code
    - Password requirements enforced (min length, complexity)
    - User automatically associated with company via invite code
    - Email validation

- ✅ **W18ADATE-14**: Secure logout
  - **As an Employee**, I want to log out securely so I can't be impersonated, and my personal information can't be retrieved
  - **Acceptance Criteria**:
    - Logout clears JWT token
    - Session invalidated on server side
    - Redirect to login page after logout

- ✅ **W18ADATE-17**: Invite code generation
  - **As an Admin**, I want to generate a one-time invitation code for a new employee so that they can register or link their existing account to my organisation's RMS
  - **Acceptance Criteria**:
    - Admin can generate unique invite codes
    - Codes are one-time use
    - Codes expire after set period
    - Codes linked to specific company

- ✅ **W18ADATE-18**: Invite code registration
  - **As an Employee**, I want to use an invitation code to join an organisation's RMS so that I can view my shifts and access features permitted by my role
  - **Acceptance Criteria**:
    - Valid invite code required for registration
    - User automatically added to correct company
    - Default role assigned (Employee)
    - Invalid/expired codes rejected

### Sprint 1: Shift Creation & Assignment

- ✅ **W18ADATE-10**: Role-tagged shift creation
  - **As a Manager**, I want to create shifts that are linked with specific role tags (e.g. Team Leader, Team Member) so only the wanted employees with roles that match the shift can be scheduled
  - **Acceptance Criteria**:
    - Shifts can be created with specific role requirements
    - Start/end times configurable
    - Role tags: Team Leader, Team Member, Manager
    - Shifts can be unassigned or assigned to specific employee

- ✅ **W18ADATE-15**: Shift assignment with role matching
  - **As a Manager**, I want to assign shifts to employees with the correct roles so that I can ensure an employee with the necessary skill set is scheduled
  - **Acceptance Criteria**:
    - Only employees with matching or higher roles can be assigned
    - System prevents assigning employee to shift requiring higher role
    - Visual confirmation of successful assignment
    - Unassign capability

- ✅ **W18ADATE-11**: Employee calendar view
  - **As an Employee**, I want to see my assigned shifts in a calendar view so that I can track when I'm scheduled
  - **Acceptance Criteria**:
    - Calendar shows personal shifts only
    - Multiple view modes: 1-day, 3-day, 7-day, 1-month
    - Shifts colour-coded by status
    - Click shift for details

- ✅ **W18ADATE-16**: Manager department calendar
  - **As a Manager**, I want to view a calendar of all employee shifts in my department so that I can quickly see who is working on each day and ensure adequate staffing
  - **Acceptance Criteria**:
    - Calendar shows all company shifts
    - Search by employee name
    - Filter by date range
    - Multiple view modes available
    - Export capability

### Sprint 1: Compliance & Validation

- ✅ **W18ADATE-12**: Labour law compliance warnings
  - **As a Manager**, I want to be warned if the shift I am currently assigning complies with labour laws (e.g. assigning shifts that exceed daily (12 hrs) or monthly (152 hrs) limits, not enough rest time between shifts on consecutive days)
  - **Acceptance Criteria**:
    - Validation before shift assignment
    - Warnings for: 12hr daily limit, 152hr monthly limit, 10hr rest period
    - Manager can see compliance status
    - System prevents non-compliant assignments
    - Clear error messages explaining violation

---

### Sprint 2: Advanced Features

- ✅ **W18ADATE-27**: Employee availability declaration
  - **As an Employee**, I want to declare my availability in a calendar view so that managers can schedule me accurately
  - **Acceptance Criteria**:
    - Create availability windows (start/end time)
    - Repeat options: daily, weekly, fortnightly, monthly, weekdays, weekends
    - Edit existing availabilities
    - Delete availabilities (with series support)
    - Prevent overlapping availabilities
    - Calendar view of all availabilities

- ✅ **W18ADATE-54**: Bulk availability setting
  - **As an Employee**, I want to be able to set my availabilities in bulk with the ability to repeat daily/weekly/fortnightly/monthly so that I can save time when setting repetitive availabilities
  - **Acceptance Criteria**:
    - Single availability creation spawns repeating series
    - Parent-child relationship for series management
    - Edit series or single instance
    - Delete entire series or single instance
    - Prevent multi-day availabilities with repeat

- ✅ **W18ADATE-20**: Auto-scheduler with constraints
  - **As a Manager**, I want to use the auto-scheduler to assign shifts based on employee availability and compliance rules so that I can quickly generate rosters
  - **Acceptance Criteria**:
    - Uses Google OR-Tools CP-SAT solver
    - Respects employee availability windows
    - Enforces 12hr daily limit per employee
    - Enforces 152hr monthly limit per employee
    - Maintains 10hr rest period between consecutive shifts
    - Prevents overlapping assignments
    - Matches roles appropriately
    - Returns optimised schedule in <30 seconds

- ✅ **W18ADATE-26**: Reusable roster templates
  - **As a Manager**, I want to create and apply reusable roster templates so that I can quickly generate common shift patterns
  - **Acceptance Criteria**:
    - Create roster templates with multiple shifts
    - Save templates as draft or published
    - Edit existing templates
    - Apply template to create new roster
    - Template includes shift times, roles, and patterns

### Sprint 2: Shift Trading System

- ✅ **W18ADATE-21**: Shift trading marketplace
  - **As an Employee**, I want to offer my assigned shift for trade so that other eligible employees can request to swap with me
  - **Acceptance Criteria**:
    - Post shift for trade
    - View posted shifts (own and others)
    - Cancel posted shift
    - See who has offered trades
    - Accept/reject trade offers
    - Compliance validation before trade
    - Manager approval required

- ✅ **W18ADATE-22**: Manager trade approval
  - **As a Manager**, I want to review and approve shift swap requests so that trades remain compliant and fair
  - **Acceptance Criteria**:
    - View all pending trade requests
    - See both shifts involved in trade
    - Approve or reject trades
    - Compliance automatically checked
    - Audit trail of all decisions
    - Notifications to affected employees

### Sprint 2: Bidding System

- ✅ **W18ADATE-23**: Shift bidding
  - **As an Employee**, I want to bid on open shifts so that I can take extra work when available
  - **Acceptance Criteria**:
    - View all unassigned shifts
    - Place bid on shift
    - See if already bid on shift
    - Withdraw bid
    - Compliance validation before bidding
    - Role matching enforced

- ✅ **W18ADATE-25**: Bulk bidding
  - **As an Employee**, I want to place bids on multiple open shifts at once so that I can save time when bidding on several opportunities
  - **Acceptance Criteria**:
    - Select multiple shifts
    - Submit all bids at once
    - Partial success handling (some succeed, some fail)
    - Clear feedback on each bid result
    - Compliance checked per shift

- ✅ **W18ADATE-24**: Manager bid selection
  - **As a Manager**, I want to select from employee bids so that I can assign shifts to the most suitable candidate
  - **Acceptance Criteria**:
    - View all bids for a shift
    - See bidder details (name, role, current hours)
    - Select winning bid
    - Automatically assign shift to winner
    - Notify all bidders of result
    - Rejected bids freed up

### Sprint 2: Data Persistence

- ✅ **W18ADATE-34**: Data persistence
  - **As an Admin**, I want the actions I input and the employees/shift data to persist so that the information is saved and retrievable even after the application restarts or refreshes
  - **Acceptance Criteria**:
    - All data stored in database
    - Data survives application restart
    - Data survives browser refresh
    - Proper error handling for database failures
    - Data integrity maintained

---

## Phase 2: Critical Missing Features (High Priority 📋)

### Notifications & Real-Time Updates

- 📋 **W18ADATE-30**: Notifications system
  - **As an Employee/Manager**, I want to receive notifications about shift events so that I stay updated without manually checking
  - **Priority**: High
  - **Effort**: 5-7 days
  - **Acceptance Criteria**:
    - Real-time push notifications for:
      - Shift assignments
      - Trade requests (posted, offered, accepted, rejected)
      - Bid acceptances/rejections
      - Shift cancellations
      - Manager approvals needed
    - Email notifications for critical events
    - In-app notification centre
    - Customisable notification preferences
    - Mark as read/unread
    - Notification history
  - **Technical Notes**:
    - Use WebSockets or Server-Sent Events
    - Email via SendGrid or AWS SES (free tier)
    - Store notifications in MongoDB

### Analytics & Reporting

- 📋 **W18ADATE-28**: Manager analytics dashboard
  - **As a Manager**, I want to view compliance and performance metrics so that I can monitor staffing and employee patterns
  - **Priority**: High (needed for sales)
  - **Effort**: 5-7 days
  - **Acceptance Criteria**:
    - Compliance metrics:
      - Daily/monthly hours per employee
      - Rest period violations
      - Compliance rate over time
    - Staffing analytics:
      - Coverage gaps by date/time
      - Overtime trends
      - Shift fill rates
    - Employee metrics:
      - Shift completion rates
      - Availability patterns
      - Trade/bid activity
    - Export to PDF/Excel
    - Date range filtering
    - Visual charts and graphs

### Audit & Compliance

- 📋 **W18ADATE-31**: Audit trail system
  - **As an Admin/Manager**, I want to view a full audit trail of shift lifecycle events so that I can track actions
  - **Priority**: High (compliance requirement)
  - **Effort**: 3-4 days
  - **Acceptance Criteria**:
    - Log all shift operations:
      - Created, modified, deleted
      - Assigned, unassigned
      - Traded, bid on
      - Status changes
    - Track who performed each action
    - Timestamp all events
    - Searchable audit log
    - Filter by date, user, action type
    - Export audit logs
    - Immutable log entries

### Timecard & Payroll

- 📋 **W18ADATE-32**: Timecard management
  - **As a Manager**, I want to view and edit timecards so that shift attendance is accurately recorded for payroll processing
  - **Priority**: Medium-High
  - **Effort**: 5-7 days
  - **Acceptance Criteria**:
    - Clock in/out functionality
    - Automatic timecard creation from shifts
    - Manager review and approval
    - Edit capability for corrections
    - Overtime calculation
    - Payroll export (CSV/Excel)
    - Integration hooks for payroll systems
    - Audit trail of timecard changes

### Advanced Filtering

- 📋 **W18ADATE-29**: Advanced shift filtering
  - **As a Manager**, I want to filter and sort shifts by date, time, department, and role so that I can manage rosters efficiently
  - **Priority**: Medium
  - **Effort**: 2-3 days
  - **Acceptance Criteria**:
    - Filter by:
      - Date range
      - Time of day
      - Role requirement
      - Assignment status
      - Employee name
      - Shift status
    - Sort by multiple criteria
    - Save custom filter presets
    - Quick filters for common queries
    - Clear all filters option

---

## Phase 3: Monetisation Features (Needed for Launch 💡)

### Subscription & Billing

- 📋 **BILLING-001**: Stripe subscription integration
  - **As a Business Owner**, I want to accept subscription payments so that I can monetise the platform
  - **Priority**: Critical for launch
  - **Effort**: 4-5 days
  - **Acceptance Criteria**:
    - Stripe integration for payments
    - Three pricing tiers: Starter ($49), Professional ($149), Enterprise ($399+)
    - 14-day free trial
    - Automatic billing
    - Usage tracking (employee count)
    - Enforce plan limits
    - Upgrade/downgrade flow
    - Billing portal for customers
    - Invoice generation

- 📋 **ONBOARD-001**: Self-service signup flow
  - **As a New Customer**, I want to sign up and start using the platform immediately
  - **Priority**: High
  - **Effort**: 3-4 days
  - **Acceptance Criteria**:
    - Public signup page
    - Company creation during signup
    - First admin account setup
    - Credit card collection (for post-trial)
    - Automated invite code generation
    - Onboarding checklist
    - Welcome email with setup guide
    - Sample data option

- 📋 **ADMIN-001**: Subscription management dashboard
  - **As an Admin**, I want to manage my subscription and billing
  - **Priority**: High
  - **Effort**: 2-3 days
  - **Acceptance Criteria**:
    - View current plan and usage
    - Upgrade/downgrade plan
    - View billing history
    - Update payment method
    - Download invoices
    - Cancel subscription
    - View renewal date
    - Usage alerts (approaching limits)

### Customer Support

- 📋 **SUPPORT-001**: Help center and documentation
  - **As a User**, I want to find answers to my questions without contacting support
  - **Priority**: Medium-High
  - **Effort**: 5-7 days
  - **Acceptance Criteria**:
    - Searchable knowledge base
    - Video tutorials for key features
    - FAQ section
    - Getting started guide
    - Role-specific guides
    - Troubleshooting section
    - Feature documentation
    - API documentation (for Enterprise)

- 💡 **SUPPORT-002**: In-app support chat
  - **As a User**, I want to get help quickly when I'm stuck
  - **Priority**: Medium
  - **Effort**: 2-3 days
  - **Acceptance Criteria**:
    - Live chat widget (Intercom or Crisp)
    - Automated responses for common questions
    - Link to knowledge base articles
    - Email fallback for offline hours
    - Support ticket system

---

## Phase 4: Growth & Scale Features (Future 💡)

### Mobile Experience

- 💡 **MOBILE-001**: Progressive Web App (PWA)
  - **As an Employee**, I want to use the app on my mobile device
  - **Priority**: Medium
  - **Effort**: 3-5 days
  - **Acceptance Criteria**:
    - Mobile-responsive design
    - Installable PWA
    - Offline capability for viewing shifts
    - Push notifications on mobile
    - Fast loading on mobile networks

- 💡 **MOBILE-002**: Native mobile apps
  - **As an Employee**, I want native iOS/Android apps
  - **Priority**: Low (expensive)
  - **Effort**: 30-45 days
  - **Acceptance Criteria**:
    - React Native or Flutter apps
    - Feature parity with web
    - Native push notifications
    - Offline-first architecture
    - Biometric authentication
    - App store presence

### Enterprise Features

- 💡 **ENTERPRISE-001**: Multi-location support
  - **As an Enterprise Customer**, I want to manage multiple office locations
  - **Priority**: Medium (needed for enterprise sales)
  - **Effort**: 7-10 days
  - **Acceptance Criteria**:
    - Create and manage locations
    - Location-specific rosters
    - Cross-location reporting
    - Location-based teams
    - Transfer employees between locations
    - Location-level permissions

- 💡 **ENTERPRISE-002**: Single Sign-On (SSO)
  - **As an Enterprise Customer**, I want employees to use company SSO
  - **Priority**: Medium
  - **Effort**: 5-7 days
  - **Acceptance Criteria**:
    - SAML 2.0 support
    - OAuth 2.0 support
    - Azure AD integration
    - Google Workspace integration
    - Automatic user provisioning
    - SSO configuration UI

- 💡 **ENTERPRISE-003**: Advanced compliance rules
  - **As an Enterprise Customer**, I want industry-specific compliance
  - **Priority**: Low-Medium
  - **Effort**: 7-10 days
  - **Acceptance Criteria**:
    - Custom compliance rule engine
    - Industry templates (healthcare, retail, etc.)
    - Configurable limits and restrictions
    - Custom approval workflows
    - Compliance reporting
    - Audit-ready exports

### Integrations

- 💡 **INTEGRATION-001**: Calendar sync
  - **As an Employee**, I want shifts synced to my personal calendar
  - **Priority**: Medium
  - **Effort**: 3-4 days
  - **Acceptance Criteria**:
    - Google Calendar sync
    - Outlook Calendar sync
    - iCal export
    - Two-way sync (updates reflected)
    - Sync preferences

- 💡 **INTEGRATION-002**: Payroll integrations
  - **As a Manager**, I want timecard data sent to payroll automatically
  - **Priority**: Medium
  - **Effort**: 5-7 days per integration
  - **Acceptance Criteria**:
    - ADP integration
    - Gusto integration
    - QuickBooks integration
    - Xero integration
    - Generic CSV export
    - Automated sync schedule

- 💡 **INTEGRATION-003**: HR system integrations
  - **As an Enterprise Customer**, I want employee data synced from HR system
  - **Priority**: Low-Medium
  - **Effort**: 5-7 days per integration
  - **Acceptance Criteria**:
    - BambooHR integration
    - Workday integration
    - SAP SuccessFactors
    - Employee data sync
    - Automatic onboarding/offboarding

### AI & Automation

- 💡 **AI-001**: Intelligent scheduling recommendations
  - **As a Manager**, I want AI to suggest optimal schedules
  - **Priority**: Low (future competitive advantage)
  - **Effort**: 10-15 days
  - **Acceptance Criteria**:
    - ML model learns from historical data
    - Predicts staffing needs
    - Suggests optimal assignments
    - Identifies patterns in employee preferences
    - Cost optimisation recommendations
    - Anomaly detection

- 💡 **AI-002**: Predictive analytics
  - **As a Manager**, I want to forecast staffing needs
  - **Priority**: Low
  - **Effort**: 7-10 days
  - **Acceptance Criteria**:
    - Demand forecasting
    - Labour cost predictions
    - Turnover risk identification
    - Optimal shift patterns
    - What-if scenario analysis

### Product Improvements

- 💡 **UI-001**: Dark mode
  - **As a User**, I want dark mode to reduce eye strain
  - **Priority**: Low
  - **Effort**: 2-3 days
  - **Acceptance Criteria**:
    - Dark theme fully implemented
    - Toggle in settings
    - Respect system preference
    - All components styled
    - High contrast mode

- 💡 **PERF-001**: Performance optimisation
  - **As a User**, I want the app to load quickly with many shifts
  - **Priority**: Medium
  - **Effort**: 3-5 days
  - **Acceptance Criteria**:
    - Calendar view handles 1000+ shifts
    - Pagination for large datasets
    - Virtual scrolling
    - Database query optimisation
    - Caching strategy
    - Lazy loading
    - Code splitting

- 💡 **EXPORT-001**: Advanced export capabilities
  - **As a Manager**, I want to export data in various formats
  - **Priority**: Low-Medium
  - **Effort**: 2-3 days
  - **Acceptance Criteria**:
    - Export rosters to PDF
    - Export reports to Excel
    - Export timecards to CSV
    - Custom export templates
    - Scheduled exports
    - Email delivery option

---

## Bug Fixes & Technical Improvements

### Known Issues (From README)

- 📋 **BUG-001**: Calendar performance with 100+ shifts
  - **Priority**: High
  - **Effort**: 2-3 days
  - **Description**: Month view slow with large datasets
  - **Solution**: Implement virtualisation and pagination

- 📋 **BUG-002**: Auto-scheduler transparency
  - **Priority**: Medium
  - **Effort**: 3-4 days
  - **Description**: Users can't see why assignments were made
  - **Solution**: Add explanation UI showing constraints and why each assignment succeeded/failed

### Security Improvements

- 📋 **SEC-001**: Rate limiting
  - **Priority**: High (before launch)
  - **Effort**: 1 day
  - **Description**: Prevent brute force and DoS attacks
  - **Implementation**: Express rate limit middleware

- 📋 **SEC-002**: Input validation
  - **Priority**: High
  - **Effort**: 2-3 days
  - **Description**: Comprehensive validation on all inputs
  - **Implementation**: Joi or Zod schema validation

- 📋 **SEC-003**: CSRF protection
  - **Priority**: Medium
  - **Effort**: 1 day
  - **Description**: Prevent cross-site request forgery
  - **Implementation**: CSRF tokens

### Testing

- 📋 **TEST-001**: Increase test coverage
  - **Priority**: High (before launch)
  - **Effort**: 5-7 days
  - **Description**: Reach 80%+ coverage on critical paths
  - **Areas**: All services, controllers, compliance logic

- 📋 **TEST-002**: E2E test suite expansion
  - **Priority**: Medium
  - **Effort**: 3-5 days
  - **Description**: Cover all major user flows
  - **Areas**: Registration, shift creation, trading, bidding, auto-scheduling

---

## Quarterly Goals (Solo Developer)

### Q1 (Months 1-3): Foundation

**Goal**: Production-ready platform with MongoDB

- ✅ Complete DB migration to MongoDB
- ✅ Fix all security vulnerabilities
- ✅ Implement notifications system
- ✅ Build analytics dashboard
- ✅ Create audit trail
- ✅ 80% test coverage
- Target: Ready for beta testers

### Q2 (Months 4-6): Monetisation

**Goal**: First paying customers

- ✅ Stripe integration
- ✅ Self-service signup
- ✅ Timecard management
- ✅ Help center/docs
- ✅ Advanced filtering
- Target: 5-10 paying beta customers, $500-1k MRR

### Q3 (Months 7-9): Growth

**Goal**: Product-market fit validation

- ✅ Performance optimisations
- ✅ Mobile PWA
- ✅ Calendar integrations
- ✅ Multi-location support (if needed)
- ✅ Customer feedback implementation
- Target: 20-30 customers, $5k MRR

### Q4 (Months 10-12): Scale

**Goal**: Market expansion

- ✅ Enterprise features (SSO, etc.)
- ✅ Payroll integrations
- ✅ Advanced analytics
- ✅ Referral program
- Target: 50+ customers, $10k MRR

---

## Priority Matrix

### Must Have (Before Launch)

1. MongoDB migration (DB-001)
2. Fix security vulnerabilities (FIX-001, FIX-002)
3. Notifications system (W18ADATE-30)
4. Stripe billing (BILLING-001)
5. Self-service signup (ONBOARD-001)
6. Audit trail (W18ADATE-31)
7. Help center (SUPPORT-001)

### Should Have (First 6 Months)

1. Analytics dashboard (W18ADATE-28)
2. Timecard management (W18ADATE-32)
3. Advanced filtering (W18ADATE-29)
4. Subscription management (ADMIN-001)
5. Rate limiting & security (SEC-001, SEC-002)
6. Test coverage increase (TEST-001)

### Nice to Have (6-12 Months)

1. Mobile PWA (MOBILE-001)
2. Calendar sync (INTEGRATION-001)
3. Multi-location (ENTERPRISE-001)
4. Payroll integrations (INTEGRATION-002)
5. Performance optimisations (PERF-001)
6. Dark mode (UI-001)

### Future (12+ Months)

1. Native mobile apps (MOBILE-002)
2. SSO (ENTERPRISE-002)
3. AI scheduling (AI-001, AI-002)
4. HR integrations (INTEGRATION-003)
5. Advanced compliance (ENTERPRISE-003)

---

## Estimations (Solo Developer)

**Total effort for MVP (Phase 0-2)**: ~45-60 working days (2-3 months full-time)

**Total effort for launch-ready (Phase 0-3)**: ~70-90 working days (3.5-4.5 months full-time)

**Time to first revenue**: 3-4 months (with beta customers)

**Time to $10k MRR**: 10-12 months (optimistic) or 15-18 months (realistic)

---

## Next Actions (This Week)

1. [ ] Set up MongoDB Atlas account (free tier)
2. [ ] Design MongoDB schema for all entities
3. [ ] Install Mongoose and create models
4. [ ] Migrate auth repository layer
5. [ ] Migrate shift repository layer
6. [ ] Run tests to verify migration
7. [ ] Update environment variables

**Focus**: Get MongoDB migration done this week so you can develop on a stable foundation.
