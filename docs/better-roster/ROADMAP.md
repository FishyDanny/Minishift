# Better-Roster Product Roadmap

## Vision

Transform Better-Roster (Shiftopia) into a profitable SaaS platform for medium to large teams, providing enterprise-grade shift management and scheduling solutions.

**Development Model**: Solo developer, bootstrapped approach

**User Stories**: See [USER_STORIES.md](./USER_STORIES.md) for detailed feature breakdown and priorities

---

## Phase 1: Foundation & Market Validation (Months 1-3)

### Technical Foundation

- [x] Project setup and repository initialisation
- [ ] **Migrate from Supabase to MongoDB Atlas** (Critical - see DB-001 in USER_STORIES.md)
  - Set up MongoDB Atlas free tier (512MB, unlimited reads/writes, no egress limits)
  - Design Mongoose schemas for all entities
  - Migrate all repository layers
  - Rebuild authentication for MongoDB (JWT + bcrypt)
  - Update all CRUD operations
  - Test thoroughly
- [ ] Fix all security vulnerabilities (currently 13 in client, 2 in server)
- [ ] Upgrade deprecated dependencies (eslint, babel plugins, etc.)
- [ ] Configure proper environment management (dev, staging, production)
- [ ] Implement proper error tracking (Sentry or similar - free tier)
- [ ] Set up CI/CD pipeline (GitHub Actions - free for public repos)
- [ ] Configure automated testing in CI

### Core Product Improvements

- [ ] Complete the Notifications System (W18ADATE-30)
  - Real-time push notifications
  - Email notifications for critical events
  - In-app notification centre
  - Customisable notification preferences
- [ ] Fix known performance issues
  - Optimise calendar view for 100+ shifts
  - Implement pagination for large datasets
  - Add database indexing for common queries
- [ ] Implement Audit Trail System (W18ADATE-31)
  - Complete logging of all shift operations
  - Compliance reporting capabilities
  - Export functionality for audits

### Market Validation

- [ ] Identify 3-5 potential pilot customers (medium teams: 20-100 employees)
- [ ] Conduct customer discovery interviews
- [ ] Validate pricing strategy and willingness to pay
- [ ] Create customer personas and use cases
- [ ] Build landing page and marketing website
- [ ] Set up analytics (Google Analytics, Mixpanel, or PostHog)

### Success Metrics

- 5+ customer discovery interviews completed
- 2+ pilot customers committed
- 90%+ test coverage on critical paths
- Zero high-severity security vulnerabilities

---

## Phase 2: MVP Enhancement & Beta Launch (Months 4-6)

### Product Features

- [ ] Analytics & Reporting Dashboard (W18ADATE-28)
  - Compliance metrics visualisation
  - Employee performance tracking
  - Staffing level analytics
  - Export to PDF/Excel
- [ ] Advanced Filtering & Sorting (W18ADATE-29)
  - Multi-criteria filtering
  - Saved filter presets
  - Advanced search capabilities
- [ ] Timecard Management (W18ADATE-32)
  - Clock in/out functionality
  - Manager approval workflow
  - Payroll integration preparation
  - Overtime calculation
- [ ] Mobile-responsive improvements
  - Progressive Web App (PWA) support
  - Mobile-optimised interfaces
  - Offline capabilities

### Monetisation Setup

- [ ] Implement subscription billing (Stripe integration)
- [ ] Create pricing tiers:
  - **Starter**: Up to 25 employees ($49/month)
  - **Professional**: Up to 100 employees ($149/month)
  - **Enterprise**: Unlimited employees ($399/month + custom)
- [ ] Build user onboarding flow
- [ ] Implement usage tracking and limits
- [ ] Create self-service signup and trial (14-day free trial)
- [ ] Build admin dashboard for subscription management

### Customer Success

- [ ] Launch beta program with 5-10 companies
- [ ] Create comprehensive documentation
- [ ] Build knowledge base and FAQ
- [ ] Set up customer support system (Help desk or Intercom)
- [ ] Develop onboarding materials and tutorials
- [ ] Create video walkthroughs

### Success Metrics

- 5-10 paying beta customers
- $500-1,000 MRR (Monthly Recurring Revenue)
- Customer satisfaction score >4.0/5.0
- <5% churn rate
- Average response time <24 hours for support

---

## Phase 3: Growth & Scale (Months 7-12)

### Advanced Features

- [ ] Multi-location support
  - Manage multiple office/branch locations
  - Location-specific rosters and teams
  - Cross-location reporting
- [ ] Advanced auto-scheduler improvements
  - Machine learning for better shift assignments
  - Historical pattern recognition
  - Predictive scheduling
  - Shift preference optimisation
- [ ] Calendar integrations
  - Google Calendar sync
  - Outlook Calendar sync
  - iCal export
- [ ] Enhanced role management
  - Custom role creation
  - Granular permission controls
  - Department/team hierarchies
- [ ] Dark mode implementation
- [ ] API access for enterprise customers
  - RESTful API documentation
  - Webhooks for key events
  - API rate limiting

### Enterprise Features

- [ ] Single Sign-On (SSO) support
  - SAML 2.0 integration
  - OAuth 2.0 providers
- [ ] Advanced compliance features
  - Industry-specific compliance rules (healthcare, retail, etc.)
  - Custom compliance policies
  - Automated compliance reporting
- [ ] White-label options for enterprise
- [ ] Dedicated account management for enterprise clients
- [ ] SLA guarantees and uptime monitoring
- [ ] Data export and migration tools

### Marketing & Sales

- [ ] Implement referral program
- [ ] Create case studies from beta customers
- [ ] SEO optimisation and content marketing
- [ ] Launch targeted advertising campaigns (Google Ads, LinkedIn)
- [ ] Build integration marketplace
- [ ] Attend industry trade shows and conferences
- [ ] Partner with HR software providers

### Infrastructure & Scale

- [ ] Implement horizontal scaling for auto-scheduler
- [ ] Set up load balancing
- [ ] Database optimisation and sharding strategy
- [ ] CDN setup for global performance
- [ ] Regular security audits and penetration testing
- [ ] GDPR and data privacy compliance
- [ ] SOC 2 Type II certification (for enterprise sales)

### Success Metrics

- 50+ paying customers
- $10,000+ MRR
- 95% customer retention rate
- <2% churn rate
- Net Promoter Score (NPS) >40
- 99.9% uptime

---

## Phase 4: Market Leadership (Months 13-24)

### Product Innovation

- [ ] Native mobile apps
  - iOS app (React Native or Flutter)
  - Android app
  - Push notifications
  - Offline-first architecture
- [ ] AI-powered features
  - Intelligent shift recommendations
  - Anomaly detection for scheduling conflicts
  - Predictive staffing needs
  - Chatbot for employee queries
- [ ] Advanced analytics
  - Predictive analytics for staffing
  - Cost optimisation recommendations
  - Labour forecasting
  - Business intelligence dashboards

### Ecosystem & Integrations

- [ ] Payroll system integrations
  - ADP integration
  - Gusto integration
  - Xero/QuickBooks integration
- [ ] HR system integrations
  - BambooHR
  - Workday
  - SAP SuccessFactors
- [ ] Time tracking integrations
- [ ] Communication platform integrations (Slack, Teams)

### Market Expansion

- [ ] International expansion
  - Multi-language support
  - Multi-currency support
  - Region-specific compliance rules
- [ ] Industry-specific solutions
  - Healthcare shift management
  - Retail workforce management
  - Hospitality scheduling
  - Manufacturing shift planning
- [ ] Enterprise sales team
- [ ] Channel partner program

### Success Metrics

- 200+ paying customers
- $50,000+ MRR
- 98% customer retention
- <1% churn rate
- NPS >50
- Recognised brand in shift management space

---

## Pricing Strategy

### Tiered Subscription Model

#### Starter Plan - $49/month

- Up to 25 employees
- Core shift management
- Shift trading and bidding
- Basic calendar views
- Email support
- 14-day free trial

#### Professional Plan - $149/month

- Up to 100 employees
- Everything in Starter, plus:
- Auto-scheduler with constraints
- Analytics and reporting
- Timecard management
- Advanced filtering
- Priority email support
- Custom availability patterns
- 14-day free trial

#### Enterprise Plan - Custom pricing (starting at $399/month)

- Unlimited employees
- Everything in Professional, plus:
- Multi-location support
- SSO (SAML, OAuth)
- API access
- White-label options
- Custom compliance rules
- Dedicated account manager
- 99.9% SLA
- Phone support
- Custom integrations
- Advanced security features

### Add-ons (Additional Revenue Streams)

- Premium integrations: $29-99/month each
- Advanced analytics module: $49/month
- AI-powered scheduling: $99/month
- Professional services (implementation, training): $150-250/hour
- Custom development: Custom quotes

---

## Key Differentiators

### What Makes Better-Roster Unique

1. **Novel Trading Marketplace**
   - Open shift trading with compliance validation
   - Unique in the market for flexibility

2. **Fair Bidding System**
   - Transparent shift bidding with manager oversight
   - Bulk bidding capabilities

3. **Intelligent Auto-Scheduler**
   - Google OR-Tools constraint programming
   - Automatic compliance enforcement
   - Respects employee availability and preferences

4. **Built-in Compliance**
   - Enforces labour law requirements automatically
   - Audit trail for all operations
   - Reduces risk for employers

5. **Employee-Centric Design**
   - Self-service availability management
   - Visibility into trading opportunities
   - Bulk operations for efficiency

---

## Risk Mitigation

### Technical Risks

- **Database scaling**: Implement sharding strategy early, monitor growth
- **Auto-scheduler performance**: Add caching, implement job queues
- **Security vulnerabilities**: Regular audits, bug bounty program

### Business Risks

- **Competition**: Focus on unique features (trading, bidding), build strong customer relationships
- **Churn**: Excellent onboarding, proactive customer success, continuous feature development
- **Market timing**: Start with pilot customers, validate before scaling
- **Pricing**: Flexible pricing, willingness to adjust based on customer feedback

### Operational Risks

- **Support load**: Knowledge base, chatbot, tiered support model
- **Compliance changes**: Stay informed on labour law changes, flexible rule engine
- **Customer acquisition cost**: Content marketing, referral program, word-of-mouth

---

## Success Factors

### What Will Make This Succeed

1. **Customer Focus**
   - Start with pilot customers
   - Regular feedback loops
   - Customer advisory board

2. **Product Excellence**
   - Fix current issues before scaling
   - Maintain high code quality
   - Regular testing and quality assurance

3. **Market Fit**
   - Target medium-large teams (sweet spot)
   - Focus on industries with complex scheduling (healthcare, retail, hospitality)
   - Solve real pain points

4. **Execution**
   - Focus on MVF (Minimum Viable Features) first
   - Ship incrementally
   - Measure everything

5. **Growth**
   - Happy customers create referrals
   - Content marketing and SEO
   - Strategic partnerships

---

## Database Migration: Why MongoDB Atlas?

### Comparison of Free Tier Options

| Database          | Free Tier Storage | Read/Write Limits | Egress Limits | Best For          |
| ----------------- | ----------------- | ----------------- | ------------- | ----------------- |
| **MongoDB Atlas** | 512MB             | Unlimited         | None          | Development & MVP |
| Supabase          | 500MB             | Unlimited         | 5GB/month     | Small projects    |
| PlanetScale       | 5GB               | 1B reads/month    | 10GB/month    | MySQL users       |
| CockroachDB       | 5GB               | 250M RU/month     | None          | PostgreSQL users  |

**Winner: MongoDB Atlas** because:

- **No egress limits** (Supabase charges after 5GB/month)
- **Truly unlimited** reads/writes (no request unit limits)
- **512MB is plenty** for development and first 100+ customers
- **Easy scaling** when needed
- **Excellent Node.js support** with Mongoose
- **Free tier forever** (no time limit)

**Migration Path**:

- PostgreSQL (Supabase) → MongoDB requires schema redesign
- Relational tables → Document-based collections
- SQL queries → MongoDB queries with Mongoose
- Row-level security → Application-level security with middleware
- Estimated effort: 3-5 days for full migration

---

## Immediate Next Steps (Week 1-4)

### Week 1: Database Migration (CRITICAL)

- [ ] Set up MongoDB Atlas free tier account at mongodb.com
- [ ] Design MongoDB schema for all entities (users, shifts, rosters, trades, bids, etc.)
- [ ] Install Mongoose and create models
- [ ] Migrate authentication repository (users, auth)
- [ ] Migrate shift repository
- [ ] Migrate roster, trade, and bid repositories
- [ ] Update all services to use new repositories
- [ ] Run full test suite to verify migration
- [ ] Update environment variables (remove Supabase, add MongoDB)

### Week 2: Security & Technical Foundation

- [ ] Fix all high and moderate security vulnerabilities
- [ ] Upgrade deprecated dependencies
- [ ] Implement rate limiting
- [ ] Add comprehensive input validation
- [ ] Set up error tracking (Sentry - free tier)
- [ ] Configure proper logging

### Week 3: Core Features

- [ ] Implement notifications system (WebSockets or SSE)
- [ ] Fix performance issues in calendar view
- [ ] Add basic analytics tracking (PostHog - free tier)
- [ ] Improve error handling and user feedback

### Week 4: Documentation & Planning

- [ ] Complete technical documentation
- [ ] Document API endpoints
- [ ] Create deployment guide
- [ ] Write user onboarding documentation
- [ ] Prepare customer interview script

---

## Investment Requirements

### Bootstrap Approach (Recommended for Solo Developer)

- **Total needed**: $500-2,000 (first 6 months)
- **Hosting & infrastructure**: $0-50/month
  - MongoDB Atlas: $0 (free tier)
  - Backend hosting: $0-10/month (Railway free tier or Render)
  - Frontend hosting: $0 (Vercel/Netlify free tier)
  - CDN: Included in hosting
- **Tools & services**: $0-50/month
  - Error tracking: $0 (Sentry free tier)
  - Analytics: $0 (PostHog free tier)
  - Email: $0 (SendGrid free tier - 100 emails/day)
  - Support: $0 initially (email support)
- **Marketing**: $200-500 (landing page template, initial ads)
- **Legal & compliance**: $300-1,000 (terms of service, privacy policy via LegalZoom or similar)
- **Domain & SSL**: $15-30/year (domain name, SSL included with hosting)

### Funded Approach (If seeking investment)

- **Seed funding target**: $100,000-250,000
- **Use of funds**:
  - Development team: $60-100k (1-2 developers, 6 months)
  - Marketing & sales: $20-40k
  - Infrastructure: $10-20k
  - Legal & compliance: $5-10k
  - Runway: $5-10k

---

## Key Metrics to Track

### Product Metrics

- Daily/Monthly Active Users (DAU/MAU)
- Feature adoption rates
- User engagement (shifts created, trades, bids)
- Performance metrics (page load times, error rates)

### Business Metrics

- Monthly Recurring Revenue (MRR)
- Customer Acquisition Cost (CAC)
- Lifetime Value (LTV)
- LTV:CAC ratio (target >3:1)
- Churn rate
- Net Revenue Retention

### Customer Success Metrics

- Time to first value
- Onboarding completion rate
- Customer satisfaction (CSAT)
- Net Promoter Score (NPS)
- Support ticket volume and resolution time

---

## Conclusion

Better-Roster has a strong foundation with novel features that differentiate it in the market. The key to success is:

1. **Validate the market** with real customers before scaling
2. **Fix technical debt** and security issues first
3. **Build incrementally** based on customer feedback
4. **Focus on customer success** to reduce churn
5. **Scale thoughtfully** as revenue grows

With disciplined execution and customer focus, Better-Roster can achieve profitability within 12-18 months and become a leading solution for medium to large team scheduling.

**Target: $10,000 MRR by Month 12, $50,000 MRR by Month 24**
