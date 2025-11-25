# 🌱 Shiftopia - Roster Scheduling & Workplace Management

## 📋 Project Background

### Problem Statement

Manual shift management in large organisations is:

- **Error-prone**: Spreadsheets lead to scheduling conflicts and compliance violations
- **Time-consuming**: Managers spend hours on shift assignments and swap requests
- **Opaque**: Employees lack visibility into available shifts and swap opportunities
- **Non-compliant**: Risk of violating labour laws (12h daily cap, 152h monthly cap, 10h rest periods)

**Impact**: Research shows 80% of workers would be more loyal to workplaces with flexible scheduling options (FlexJobs, 2019). Poor rostering contributes to employee stress, turnover, and productivity loss.

### Our Solution

Shiftopia addresses these challenges through:

1. **Automated Scheduling**: OR-Tools constraint solver generates optimal, compliant rosters
2. **Self-Service Trading**: Open marketplace for shift swaps with manager oversight
3. **Transparent Bidding**: Fair system for distributing cancelled/extra shifts
4. **Compliance Enforcement**: Real-time validation of all labour law rules
5. **Role-Based Access**: Streamlined workflows for employees, managers, and admins

## ⭐️Features

### Shift Trading Marketplace (Novel Feature)

- **Open Trading**: Employees can list their shifts for trade on an open marketplace
- **Trade Offers**: Other eligible employees can propose trades with their own shifts
- **Manager Approval**: All trades require manager approval for compliance
- **Compliance Checks**: Automatic validation against rest gaps, daily/monthly hours, and role eligibility
- **Status Tracking**: Track trade status from posting → offers → acceptance → approval
- **Audit Trail**: Full logging of all trade actions for transparency

### Shift Bidding System (Novel Feature)

- **Open Shifts**: Cancelled or unassigned shifts appear on the bidboard
- **Employee Bidding**: Eligible employees can bid on available shifts
- **Bulk Bidding**: Place bids on multiple shifts at once (W18ADATE-25)
- **Manager Selection**: Managers review bids and select the most suitable candidate
- **Fair Distribution**: All eligible employees receive notifications for new opportunities
- **Compliance Enforcement**: Only compliant bids are allowed

### **Smart Auto Rostering**

- **AI-Powered Assignment**: Uses Google OR-Tools constraint programming solver for optimal shift allocation
- **Compliance Enforcement**:
  - 12-hour daily work cap per employee
  - 152-hour monthly work cap per employee
  - 10-hour minimum rest period between shifts (when crossing days)
  - Prevents overlapping shift assignments
  - Respects month boundary constraints
- **Employee Availability**: Only assigns shifts when employees are available
- **Conflict Prevention**: Automatically detects and prevents scheduling conflicts

### **Shift Calendar**

- **Multiple Views**: Switch between 1-day, 3-day, 7-day, and 1-month calendar views
- **Role-Based Access**:
  - Employees: View personal shifts
  - Managers: View department-wide schedules
  - Search shifts by employee name
- **Real-Time Updates**: Changes reflect immediately across all views
- **Status Tracking**: Monitor shift status (scheduled, active, completed, cancelled)

### **Roster Management**

- **Flexible Roster Creation**: Create and manage shift rosters by date
- **Shift Assignment**: Assign shifts to team leaders and team members
- **Role-Based Assignments**: Differentiate between Team Leader (TL) and Team Member (TM) roles
- **Visual Status Indicators**: Color-coded shift cards (yellow for unassigned, green for assigned)

### **User Management**

- **Multi-Tenancy**: Company-based separation of data
- **Role-Based Access Control**:
  - **Employee**: View own shifts, submit availability
  - **Team Leader**: View team schedules, assist with coordination
  - **Manager**: View department schedules, create rosters, assign shifts, use auto-scheduler
  - **Admin**: Full system access, user management, generate invite codes
- **Secure Registration**: Invite code system for controlled user onboarding

## Architecture

```mermaid
graph TD
    A[React Frontend<br/>Port: 3000] -->|API Calls| B[Node.js Backend<br/>Port: 3080]
    B -->|SQL Queries| C["Supabase<br/>PostgreSQL (Cloud)"]
    B -->|Scheduling Requests| D[Python Scheduler<br/>FastAPI<br/>Port: 3081]

```

### Tech Stack

#### Frontend

- **React 19.2** with Typescript
- **Material-UI (MUI)** - Component library
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Context API** - State management

#### Backend

- **Node.js** with Express
- **TypeScript** - Type safety
- **Supabase** - PostgreSQL database (cloud-hosted)
- **JWT** - Authentication

#### Auto-scheduler microservice

- **Python 3.11**
- **FastAPI** - Modern web framework
- **Google OR-Tools** - Constraint programming solver (CP-SAT)
- **Pydantic** - Data validation

## Quick Start

### Pre-requisite

- **Docker** and **Docker Compose** (recommended)
- **Supabase Account** (free tier available at [supabase.com](https://supabase.com))
- OR for local development:
  - Node.js 18+
  - Python 3.11+
  - npm or yarn

### Setup with Docker

#### 1. Clone the Repository

```bash
git clone
cd w18adate
```

#### 2. Configure Environment Variables

```bash
# Copy the example environment file
cp .env.example .env
```

#### 3. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Navigate to **Project Settings → API**
3. Copy your **Project URL** and **service_role key**
4. Update `.env`:

```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

#### 4. Build and Start Services

```bash
# Build and start all services in detached mode
docker-compose up --build -d
```

#### 5. Access the Application

- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:3080](http://localhost:3080)
- **Scheduler API**: [http://localhost:3081](http://localhost:3081)

#### 6. View Logs

```bash
# View all logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f scheduler
docker-compose logs -f frontend
```

#### 7. Stop Services

```bash
docker-compose down
```

### Local Development Setup

If you prefer running services individually:

#### Backend

```bash
cd server
npm install
npm run dev
```

#### Python Scheduler

```bash
cd server/microservices/python-autoscheduler
pip install -r requirements.txt
python main.py
```

#### Frontend

```bash
cd client
npm install
npm start
```

## Project Structure

```
Shiftopia/
├── client/                          # React frontend application
│   ├── public/                      # Static assets
│   ├── src/
│   │   ├── components/              # Reusable UI components
│   │   │   ├── availabilities/
│   │   │   │   ├── AvailabilityCard.tsx
│   │   │   │   └── AvailabilityModal.tsx
│   │   │   ├── calendar/
│   │   │   │   ├── CalendarHeader.tsx
│   │   │   │   └── CalendarView.tsx
│   │   │   ├── Header.tsx
│   │   │   └── ShiftCalendar.tsx
│   │   ├── pages/                   # Page components
│   │   │   ├── ShiftTrading/        # Shift trading pages
│   │   │   │   ├── AvailableShiftsView.tsx
│   │   │   │   ├── ManagerView.tsx
│   │   │   │   ├── OutgoingTradesView.tsx
│   │   │   │   ├── PostedShiftsView.tsx
│   │   │   │   └── ShiftTrading.tsx
│   │   │   ├── Sidebar/
│   │   │   │   ├── AssignShift.tsx  # Roster management
│   │   │   │   └── Availability.tsx # Availability management
│   │   │   ├── Bids.tsx             # Bidding page
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Home.tsx
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── ShiftTemplate.tsx    # Template management
│   │   │   ├── Staff.tsx
│   │   │   └── UserManagement.tsx
│   │   ├── context/                 # React Context providers
│   │   │   └── AuthContext.tsx
│   │   ├── theme/                   # Theme configuration
│   │   │   ├── colors.ts            # Color palette
│   │   │   └── theme.ts             # MUI theme
│   │   ├── utils/                   # Utility functions
│   │   │   ├── assignShift.tsx
│   │   │   ├── createTemplate.tsx
│   │   │   ├── dateUtils.tsx
│   │   │   └── sessionUtils.tsx
│   │   ├── App.tsx                  # Main app component
│   │   ├── config.ts                # App configuration
│   │   ├── index.tsx                # App entry point
│   │   └── router.tsx               # Route definitions
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
│
├── server/                          # Node.js backend
│   ├── src/
│   │   ├── controllers/             # Request handlers
│   │   │   ├── audit.controller.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── availability.controller.ts
│   │   │   ├── bids.controller.ts
│   │   │   ├── roster.controller.ts
│   │   │   ├── schedule.controller.ts
│   │   │   ├── shift.controller.ts
│   │   │   ├── template.controller.ts
│   │   │   ├── timecard.controller.ts
│   │   │   ├── trade.controller.ts
│   │   │   └── users.controller.ts
│   │   ├── services/                # Business logic layer
│   │   │   ├── auth.service.ts
│   │   │   ├── availability.service.ts
│   │   │   ├── bid.service.ts
│   │   │   ├── compliance.service.ts
│   │   │   ├── notification.service.ts
│   │   │   ├── reporting.service.ts
│   │   │   ├── roster.service.ts
│   │   │   ├── shift.service.ts
│   │   │   ├── template.service.ts
│   │   │   ├── timecard.service.ts
│   │   │   └── user.service.ts
│   │   ├── data-access/             # Data Access Layer
│   │   │   ├── auth.repository.ts
│   │   │   ├── availability.repository.ts
│   │   │   ├── bid.repository.ts
│   │   │   ├── roster.repository.ts
│   │   │   ├── shift.repository.ts
│   │   │   └── template.repository.ts
│   │   ├── routes/                  # API route definitions
│   │   │   ├── auth.routes.ts
│   │   │   ├── availability.routes.ts
│   │   │   ├── bids.routes.ts
│   │   │   ├── roster.routes.ts
│   │   │   ├── scheduler.routes.ts
│   │   │   ├── shift.routes.ts
│   │   │   ├── templates.routes.ts
│   │   │   ├── user.routes.ts
│   │   │   └── users.routes.ts
│   │   ├── middleware/              # Express middleware
│   │   │   ├── auth.middleware.ts
│   │   │   ├── error.middleware.ts
│   │   │   ├── rbac.middleware.ts
│   │   │   └── validation.middleware.ts
│   │   ├── utils/                   # Utility functions
│   │   │   ├── compliance.utils.ts
│   │   │   ├── database.ts          # Supabase client
│   │   │   ├── find.ts
│   │   │   ├── logger.ts
│   │   │   ├── roles.ts
│   │   │   └── validators.ts
│   │   ├── types/                   # TypeScript type definitions
│   │   │   ├── auth-request.ts
│   │   │   ├── compliance.types.ts
│   │   │   ├── express.d.ts
│   │   │   └── express-user-augment.d.ts
│   │   ├── constants/               # Application constants
│   │   │   └── compliance.constants.ts
│   │   └── app.ts                   # Express app entry point
│   ├── microservices/
│   │   └── python-autoscheduler/    # Python scheduler microservice
│   │       ├── main.py              # FastAPI app entry point
│   │       ├── scheduler.py         # OR-Tools solver logic
│   │       ├── schedulerAPI.py      # FastAPI routes
│   │       ├── requirements.txt
│   │       └── Dockerfile
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
│
├── shared/                          # Shared TypeScript types
│   └── types/
│       ├── index.ts
│       ├── shift.types.ts
│       └── user.types.ts
│
├── docker-compose.yml               # Docker orchestration
├── .env.example                     # Environment template
├── .gitignore
├── package.json
└── README.md
```

## Key Technology

### Why These Technologies?

**Frontend: React + TypeScript + Material-UI**

- Type-safe development prevents runtime errors
- MUI provides production-ready, accessible components
- Large ecosystem and community support

**Backend: Node.js + Express + TypeScript**

- Industry-standard with vast package ecosystem
- Unified JavaScript/TypeScript across full stack
- Excellent for I/O-heavy applications like scheduling systems

**Database: Supabase (PostgreSQL)**

- Managed hosting reduces infrastructure complexity
- Built-in auth, real-time subscriptions, and row-level security
- PostgreSQL's ACID compliance ensures data integrity for compliance tracking

**Scheduler: Python + OR-Tools**

- OR-Tools is Google's premier optimisation library
- CP-SAT solver excels at constraint satisfaction problems
- Python's simplicity ideal for complex algorithmic logic
- Microservice architecture isolates heavy computation

**Containerisation: Docker**

- Consistent environments across development and production
- Easy onboarding for team members
- Simplified deployment and scaling

## Database Schema

### Key Tables

#### `users` (profiles)

- User authentication and profile information
- Role-based permissions (employee, team_leader, manager, admin)
- Company association for multi-tenancy

#### `shifts`

- Shift definitions with start/end times
- Employee assignments
- Status tracking
- Company and roster associations

#### `rosters`

- Roster definitions for organising shifts
- Date-based grouping
- Creator tracking

#### `availabilities`

- Employee availability windows
- Used by auto-scheduler for optimal assignment

#### `companies`

- Organisation/company data
- Multi-tenant separation

#### `trades`

- Shift trade requests between employees
- Links posted shifts with offered shifts
- Status tracking for approval workflow
- Manager review and compliance validation

### Relationships

- `shifts.employee_id` → `users.id`
- `shifts.roster_id` → `rosters.id`
- `shifts.company_id` → `companies.id`
- `availabilities.employee_id` → `users.id`
- `trades.posted_shift_id` → `shifts.id`
- `trades.offered_shift_id` → `shifts.id`
- `trades.shift_owner_id` → `users.id`
- `trades.offering_employee_id` → `users.id`

## API Reference

### Base URLs

- **Backend API**: `http://localhost:3080`
- **Python Scheduler**: `http://localhost:3081`

### Authentication Routes (`/auth`)

| Method | Endpoint                   | Auth Required | Role Required | Description                                   |
| ------ | -------------------------- | ------------- | ------------- | --------------------------------------------- |
| POST   | `/auth/register`           | No            | -             | Register new user with invite code            |
| POST   | `/auth/login`              | No            | -             | Login with email and password                 |
| POST   | `/auth/generate-code`      | Yes           | Admin         | Generate invite code for new users            |
| GET    | `/auth/profile/:userId?`   | Yes           | -             | Get user profile by ID or current user        |
| POST   | `/auth/profile`            | Yes           | -             | Get user profile (POST variant)               |
| GET    | `/auth/getAssignableUsers` | Yes           | -             | Get list of users that can be assigned shifts |

### Shift Routes (`/shifts`)

| Method | Endpoint                        | Auth Required | Role Required  | Description                      |
| ------ | ------------------------------- | ------------- | -------------- | -------------------------------- |
| GET    | `/shifts/my-shifts`             | Yes           | -              | Get current user's shifts        |
| GET    | `/shifts/department`            | Yes           | Manager, Admin | Get all shifts in department     |
| GET    | `/shifts/search`                | Yes           | Manager, Admin | Search shifts by employee name   |
| GET    | `/shifts/employee/:employee_id` | Yes           | Manager, Admin | Get shifts for specific employee |
| GET    | `/shifts/shift-id/:shift_id`    | Yes           | -              | Get shift by ID                  |
| GET    | `/shifts/unassigned`            | Yes           | -              | Get unassigned shifts for month  |
| POST   | `/shifts/create`                | Yes           | Manager, Admin | Create new shift                 |
| POST   | `/shifts/createShiftNoRoster`   | Yes           | Manager, Admin | Create shift without roster      |
| PATCH  | `/shifts/assignShift`           | Yes           | Manager, Admin | Assign shift to employee         |
| PATCH  | `/shifts/bulk-assign`           | Yes           | Manager, Admin | Bulk assign multiple shifts      |
| PATCH  | `/shifts/patchRosterToShifts`   | Yes           | Manager, Admin | Update roster for shifts         |

### Shift Trading Routes (`/shifts`)

| Method | Endpoint                      | Auth Required | Role Required  | Description                             |
| ------ | ----------------------------- | ------------- | -------------- | --------------------------------------- |
| POST   | `/shifts/post-shift`          | Yes           | -              | Post shift for trade                    |
| GET    | `/shifts/my-posted-shifts`    | Yes           | -              | Get user's posted shifts                |
| GET    | `/shifts/available-shifts`    | Yes           | -              | Get available shifts for trading        |
| POST   | `/shifts/offer-trade`         | Yes           | -              | Create trade offer for posted shift     |
| GET    | `/shifts/my-outgoing-trades`  | Yes           | -              | Get user's outgoing trade offers        |
| DELETE | `/shifts/cancel-post`         | Yes           | -              | Cancel posted shift                     |
| POST   | `/shifts/owner-respond-offer` | Yes           | -              | Shift owner accepts/rejects trade offer |
| POST   | `/shifts/manager-action`      | Yes           | Manager, Admin | Manager approves/rejects trade          |
| GET    | `/shifts/trade-requests`      | Yes           | Manager, Admin | Get all trade requests for company      |

### Bid Routes (`/bids`)

| Method | Endpoint                       | Auth Required | Role Required | Description                      |
| ------ | ------------------------------ | ------------- | ------------- | -------------------------------- |
| GET    | `/bids/available`              | Yes           | -             | Get available shifts for bidding |
| GET    | `/bids/mine`                   | Yes           | -             | Get user's active bids           |
| GET    | `/bids/shift/:shiftId/bidders` | Yes           | -             | Get all bidders for a shift      |
| POST   | `/bids/`                       | Yes           | -             | Place bid on shift               |
| POST   | `/bids/bulk`                   | Yes           | -             | Place bids on multiple shifts    |
| DELETE | `/bids/:shiftId`               | Yes           | -             | Delete bid for shift             |

### Roster Routes (`/rosters`)

| Method | Endpoint             | Auth Required | Role Required  | Description       |
| ------ | -------------------- | ------------- | -------------- | ----------------- |
| GET    | `/rosters/my-roster` | Yes           | Manager, Admin | Get user's roster |
| POST   | `/rosters/my-roster` | Yes           | Manager, Admin | Create new roster |
| PATCH  | `/rosters/my-roster` | Yes           | Manager, Admin | Update roster     |

### Availability Routes (`/availabilities`)

| Method | Endpoint                | Auth Required | Role Required | Description                           |
| ------ | ----------------------- | ------------- | ------------- | ------------------------------------- |
| GET    | `/availabilities/month` | Yes           | -             | Get availabilities for specific month |
| GET    | `/availabilities/`      | Yes           | -             | Get all user availabilities           |
| POST   | `/availabilities/`      | Yes           | -             | Create new availability               |
| PATCH  | `/availabilities/:id`   | Yes           | -             | Update availability                   |
| DELETE | `/availabilities/`      | Yes           | -             | Delete availability                   |

### User Management Routes (`/users`)

| Method | Endpoint                 | Auth Required | Role Required  | Description                  |
| ------ | ------------------------ | ------------- | -------------- | ---------------------------- |
| GET    | `/users/get-employees`   | Yes           | Admin, Manager | Get all employees in company |
| PATCH  | `/users/:id/change-role` | Yes           | Admin          | Change user's role           |

### Template Routes (`/templates`)

| Method | Endpoint                     | Auth Required | Role Required  | Description             |
| ------ | ---------------------------- | ------------- | -------------- | ----------------------- |
| GET    | `/templates/get-from-status` | Yes           | Manager, Admin | Get templates by status |
| GET    | `/templates/get-roster`      | Yes           | Manager, Admin | Get roster template     |
| GET    | `/templates/get-shift`       | Yes           | Manager, Admin | Get shift template      |
| GET    | `/templates/get-template`    | Yes           | Manager, Admin | Get template details    |
| POST   | `/templates/make-shift`      | Yes           | Manager, Admin | Create shift template   |
| POST   | `/templates/make-roster`     | Yes           | Manager, Admin | Create roster template  |
| POST   | `/templates/make-template`   | Yes           | Manager, Admin | Create new template     |
| PATCH  | `/templates/patch-roster`    | Yes           | Manager, Admin | Update roster template  |
| PATCH  | `/templates/patch-shift`     | Yes           | Manager, Admin | Update shift template   |
| PATCH  | `/templates/publish-draft`   | Yes           | Manager, Admin | Publish draft template  |

### Scheduler Routes (`/scheduler`)

| Method | Endpoint                       | Auth Required | Role Required  | Description                            |
| ------ | ------------------------------ | ------------- | -------------- | -------------------------------------- |
| POST   | `/scheduler/generate-schedule` | Yes           | Manager, Admin | Generate schedule using auto-scheduler |

### Python Scheduler API (Port 3081)

| Method | Endpoint             | Auth Required | Description                                   |
| ------ | -------------------- | ------------- | --------------------------------------------- |
| POST   | `/generate-schedule` | No            | Generate optimal shift schedule with OR-Tools |

### Common Request/Response Formats

#### Authentication Header

```
Authorization: Bearer <JWT_TOKEN>
```

#### Common Response Format

```json
{
  "success": true,
  "data": { ... },
  "message": "Optional message"
}
```

#### Error Response Format

```json
{
  "success": false,
  "error": "Error message",
  "details": "Optional detailed error information"
}
```

## Design System

### Color Palette

#### Universal Colors

```typescript
success: '#10B981'; // Green - completed/assigned
warning: '#F59E0B'; // Amber - pending/unassigned
error: '#EF4444'; // Red - cancelled/error
```

#### Light Mode

```typescript
background: '#F9FAFB'; // Page background
surface: '#FFFFFF'; // Card/paper surfaces
primary: '#3B82F6'; // Buttons, links
primaryHover: '#2563EB'; // Button hover state
secondaryText: '#6B7280'; // Helper text
heading: '#1E293B'; // Headings, important text
divider: '#E5E7EB'; // Borders, dividers
```

#### Dark Mode (Future Modification)

```typescript
background: '#0F172A';
surface: '#1E293B';
primary: '#8B5CF6';
primaryHover: '#7C3AED';
secondaryText: '#94A3B8';
heading: '#F8FAFC';
divider: '#334155';
```

## Docker Command Reference

### Basic Operations

```bash
# Build and start all services
docker-compose up -d

# Build with no cache (clean build)
docker-compose build --no-cache

# Start services (already built)
docker-compose up -d

# Stop all services
docker-compose down

# Stop and remove volumes (WARNING: deletes data)
docker-compose down -v
```

### Development Workflow

```bash
# Rebuild specific service after code changes
docker-compose up -d --build backend
docker-compose up -d --build scheduler
docker-compose up -d --build frontend

# Restart a service
docker-compose restart backend

# View logs (real-time)
docker-compose logs -f

# View logs for specific service
docker-compose logs -f backend

# View last 100 lines
docker-compose logs --tail=100 backend
```

### Debugging

```bash
# List running containers
docker-compose ps

# Check resource usage
docker stats

# Access container shell
docker exec -it w18adate-backend sh
docker exec -it w18adate-scheduler sh
docker exec -it w18adate-frontend sh

# Run command in container
docker exec w18adate-backend npm list
docker exec w18adate-scheduler pip list
```

### Cleanup

```bash
# Remove stopped containers
docker-compose rm

# Remove all unused containers, networks, images
docker system prune -f

# Remove all (including volumes)
docker system prune -a --volumes
```

## 🧪 Testing

### Running Tests

#### Backend Tests

```bash
cd server
npm test
```

#### Frontend Tests

```bash
cd client
npm test
```

#### Python Autoscheduler Tests

```bash
cd server/microservices/python-autoscheduler
python3 test_scheduler.py
```

The autoscheduler test suite includes 23 comprehensive tests covering:

- **Timezone Offset Handling**: Verifies correct application of 11-hour offset for Sydney timezone
- **Availability Constraints**: Tests shift assignment based on employee availability
- **Hour Limit Constraints**: Enforces 12-hour daily and 152-hour monthly limits
- **Rest Period Constraints**: Validates 10-hour minimum rest between shifts on consecutive days
- **Role-Based Assignment**: Tests role hierarchy (employee, team_leader, manager, admin)
- **Overlapping Shifts**: Prevents double-booking of employees
- **Existing Shifts Constraints**: Validates constraints with shifts from adjacent months
- **Edge Cases**: Month boundaries, zero offset, empty datasets
- **Complex Scenarios**: Real-world weekly schedules with multiple constraints

#### Shift Service Tests

```bash
cd server
npm test -- tests/unit/services/shift.service.test.ts
```

The shift service test suite includes 20 comprehensive tests covering:

- **Create Shift**: Creates shifts and correctly identifies overnight shifts
- **Get Shifts by Employee**: Retrieves all shifts assigned to a specific employee
- **Get Shift by ID**: Fetches individual shift details
- **Assign Shift**: Assigns shifts to employees with overlap detection
- **Check Shift Overlap**: Validates that employees don't have overlapping shifts
- **Get Shifts by Department**: Retrieves all company shifts for managers
- **Search by Employee Name**: Finds shifts by employee first name
- **Get Unassigned Shifts**: Fetches shifts available for assignment or bidding
- **Bulk Assign Shifts**: Assigns multiple shifts at once for auto-scheduler
- **Get Existing Shifts for Scheduling**: Retrieves shifts for scheduler constraint checking
- **Error Handling**: Validates database errors, overlap conflicts, and empty results

#### Shift Integration Tests

```bash
cd server
npm test -- tests/integration/shift.routes.test.ts
```

The shift integration test suite includes 15 tests covering:

- **POST /shifts/create**: Authorisation checks and time range validation
- **PATCH /shifts/assignShift**: Manager-only access and successful assignment
- **GET /shifts/unassigned**: Returns unassigned shifts for authenticated users
- **PATCH /shifts/bulk-assign**: Bulk assignment with authorisation
- **GET /shifts/search**: Employee name search with manager authorisation

#### Bid Service Tests

```bash
cd server
npm test -- tests/unit/services/bid.service.test.ts
```

The bid service test suite includes 25 comprehensive tests covering:

- **Get Available Bids**: Retrieves shifts available for bidding with bid counts and user's bid status
- **Get My Bids**: Fetches user's active bids with derived status (pending, accepted, lost)
- **Place Single Bid**: Validates and places bid with compliance checking and role verification
- **Bulk Bidding**: Places multiple bids at once with independent error handling
- **Withdraw Bid**: Removes bid from shift
- **Get Bidders**: Retrieves list of employees who bid on a shift
- **Compliance Validation**: Ensures bids respect labour laws (daily/monthly limits, rest periods)
- **Role-Based Access**: Enforces role requirements for shift eligibility
- **Error Handling**: Validates shift existence, company ownership, shift availability, and role matching
- **Edge Cases**: Duplicate bids, partial bulk failures, empty datasets

#### Bid Integration Tests

```bash
cd server
npm test -- tests/integration/bids.routes.test.ts
```

The bid integration test suite includes 26 comprehensive tests covering all bidding routes:

- **GET /bids/available**:
  - Returns 401 without authentication
  - Returns available shifts for bidding
  - Includes bid counts and hasBid flags
  - Excludes shifts above employee role level
- **GET /bids/mine**:
  - Returns 401 without authentication
  - Returns user bids with derivedStatus field
  - Shows correct bid status (pending, accepted, lost)
- **POST /bids**:
  - Returns 401 without authentication
  - Returns 400 without shiftId
  - Creates new bid successfully (201 status)
  - Returns 200 if bid already exists (idempotent)
  - Prevents bidding on shifts requiring higher role
  - Prevents bidding on already assigned shifts
- **POST /bids/bulk**:
  - Returns 401 without authentication
  - Returns 400 without shiftIds
  - Returns 400 with empty ShiftIds array
  - Creates multiple bids successfully
  - Returns partial success when some bids fail
  - Provides detailed results for each bid
- **DELETE /bids/:shiftId**:
  - Returns 401 without authentication
  - Deletes bid successfully (204 status)
  - Handles deleting non-existent bid gracefully
- **GET /bids/shift/:shiftId/bidders**:
  - Returns 401 without authentication
  - Returns list of bidder IDs for a shift
  - Returns bidder IDs for each bidder
  - Returns empty array when no bidders exist

#### Availability Service Tests

```bash
cd server
npm test -- tests/unit/services/availability/createAvailability.service.test.ts
npm test -- tests/unit/services/availability/updateAvailability.service.test.ts
npm test -- tests/unit/services/availability/deleteAvailability.service.test.ts
```

The availability service test suite includes comprehensive tests covering:

**Create Availability Tests (9 tests)**:

- **Single Availability**: Creates a single availability when no repeat is set
- **Overlap Detection**: Throws error for partial and complete overlaps with existing entries
- **Multi-day Support**: Creates multi-day availability as a single entry
- **Repeat Options**: Creates correct number of availabilities for:
  - Daily repeats
  - Weekly repeats
  - Fortnightly repeats
  - Monthly repeats
  - Weekday repeats (Monday-Friday)
  - Weekend repeats (Saturday-Sunday)
- **Repeat Validation**:
  - Prevents multi-day availabilities with repeat options
  - Throws error if repeat overlaps with existing availability
- **Parent-Child Relationships**: Correctly assigns parent_id to child availabilities

**Update Availability Tests (5 tests)**:

- **Validation**: Throws error if no ID provided or invalid start/end/repeatEnd dates
- **Series Management**: Throws error if no availabilities exist in the series
- **Overlap Prevention**: Prevents updates that cause overlaps with other availabilities
- **Repeating Availability Updates**: Updates parent availability and propagates time changes to all children in the series

**Delete Availability Tests (5 tests)**:

- **Validation**: Throws error if no ID provided
- **Past Availability Protection**: Prevents deletion of availabilities that have already started or are in the past
- **Single Deletion**: Deletes single availability when not part of repeat series
- **Parent Deletion with Reassignment**: Deletes parent availability and promotes first child to new parent
- **Series Deletion**: Deletes entire series (parent and all children) when deleteSeries flag is true
- **Past Parent Protection**: Prevents series deletion when parent is in the past

## 🐛 Known Issues & Limitations

### Current Limitations

- Auto-scheduler requires employee availabilities to be set up beforehand
- Month view may be slow with 100+ shifts
- Shift trades require both employees to have compatible shifts for swapping
- Auto-scheduler is a "black box" - employees may not understand allocation decisions

### Design Considerations

- **Trade Fairness**: More proactive employees may dominate trading. Mitigated by manager oversight and equal notifications to all eligible staff
- **Bid Competition**: High-demand shifts may create competition. Mitigated by transparent bid review and audit trails
- **Scheduler Trust**: Employees may distrust algorithmic assignments. Mitigated by manager override capability and transparent compliance rules

### Workarounds

- **Performance**: Use weekly view for large datasets
- **Availabilities**: Managers can set default availabilities for regular staff
- **Scheduler Transparency**: Provide "why was I assigned" explanations in future releases

## User Stories Implemented

### Sprint 1 ✅

- ✅**W18ADATE-8**: As an Employee, I want to log in securely with my assigned role permissions (Admin/Manager/Team Leader/Team Member) so that I can see/use features that my role should allow me to access
- ✅**W18ADATE-9**: As an Admin, I want to assign roles to users (Admin/Manager/Team Leader/Team Member) so that permissions are enforced correctly
- ✅**W18ADATE-10**: As a Manager, I want to create shifts that are linked with specific role tags (e.g. Team Leader, Team Member) so only the wanted employees with roles that match the shift can be scheduled.
- ✅**W18ADATE-11**: As an Employee, I want to see my assigned shifts in a calendar view so that I can track when I’m scheduled
- ✅**W18ADATE-12**: As a Manager, I want to be warned if the shift I am currently assigning complies with labour laws (e.g. assigning shifts that exceed daily (12 hrs) or monthly (152 hrs) limits, not enough rest time between shifts on consecutive days)
- ✅**W18ADATE-13**: As an Employee, I want to register securely so that I can log in and retrieve my personal info
- ✅**W18ADATE-14**: As an Employee, I want to log out securely so I can’t be impersonated, and my personal information can’t be retrieved
- ✅**W18ADATE-15**: As a Manager, I want to assign shifts to employees with the correct roles so that I can ensure an employee with the necessary skill set is scheduled
- ✅**W18ADATE-16**: As a Manager, I want to view a calendar of all employee shifts in my department so that I can quickly see who is working on each day and ensure adequate staffing
- ✅**W18ADATE-17**: As an Admin, I want to generate a one time invitation code for a new employee so that they can register or link their existing account to my organisation’s RMS
- ✅**W18ADATE-18**: As an Employee, I want to use an invitation code to join an organisation’s RMS so that I can view my shifts and access features permitted by my role

### Sprint 2 ✅

- ✅**W18ADATE-20**: As a Manager, I want to use the auto-scheduler to assign shifts based on employee availability and compliance rules so that I can quickly generate rosters.
- ✅**W18ADATE-21**: As an Employee, I want to offer my assigned shift for trade so that other eligible employees can request to swap with me.
- ✅**W18ADATE-22**: As a Manager, I want to review and approve shift swap requests so that trades remain compliant and fair
- ✅**W18ADATE-23**: As an Employee, I want to bid on open shifts so that I can take extra work when available
- ✅**W18ADATE-24**: As a Manager, I want to select from employee bids so that I can assign shifts to the most suitable candidate
- ✅**W18ADATE-25**: As an Employee, I want to place bids on multiple open shifts at once so that I can save time when bidding on several opportunities
- ✅**W18ADATE-26**: As a Manager, I want to create and apply reusable roster templates so that I can quickly generate common shift patterns
- ✅**W18ADATE-27**: As an Employee, I want to declare my availability in a calendar view so that managers can schedule me accurately.
- ✅**W18ADATE-34**: As an Admin, I want the actions I input and the employees/shift data to persist so that the information is saved and retrievable even after the application restarts or refreshes.
- ✅**W18ADATE-54**: As an Employee, I want to be able to set my availabilities in bulk with the ability to repeat daily/weekly/fortnightly/monthly so that I can save time when setting repetitive availabilities.

### Sprint 3 ❌

**Note**: Sprint 3 was dedicated to code quality improvements, refactoring, and testing rather than implementing new features. The focus was on:

- Comprehensive testing
- Code refactoring and removing technical debt
- Performance optimisation
- Documentation improvements
- Bug fixes and stability improvements
- Production deployment preparation

The following user stories were identified for future development:

- ❌**W18ADATE-28**: As a Manager, I want to view compliance and performance metrics so that I can monitor staffing and employee patterns.
- ❌**W18ADATE-29**: As a Manager, I want to filter and sort shifts by date, time, department, and role so that I can manage rosters efficiently
- ❌**W18ADATE-30**: As an Employee/Manager, I want to receive notifications about shift events so that I stay updated without manually checking
- ❌**W18ADATE-31**: As an Admin/Manager, I want to view a full audit trail of shift lifecycle events so that I can track actions
- ❌**W18ADATE-32**: As a Manager, I want to view and edit timecards so that shift attendance is accurately recorded for payroll processing

## 📄 License

This project is part of COMP3900 - Computer Science Project at UNSW.

## 👥 Team

**W18A-DATE**

- Liem Phan (z5419546) **(Product Manager)**
- Chloe Hu (z5418927) **(Scrum Master)**
- Adib Akbari (z5488768) **(Developer)**
- Benjamin Liu (z5425872) **(Developer)**
- Danny Li (z5416979) **(Developer)**

**Course**: COMP3900 - Computer Science Project  
**Term**: 25T3  
**University**: University of New South Wales (UNSW)

---

**Built with ❤️ by Team W18A-DATE**
