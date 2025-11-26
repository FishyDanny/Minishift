# Cypress README

## Quick Start

### Prerequisites

1. Application running backend and frontend:
   - Frontend: `http://localhost:3000`
   - Backend: `http://localhost:3080`
2. Dependencies in root directory installed: npm install
3. On Ubuntu/Linux, Cypress requires system libraries. If you get an error about missing libraries:

```bash
sudo apt-get update && sudo apt-get install -y \
  libgtk2.0-0 libgtk-3-0 libgbm-dev libnotify-dev \
  libnss3 libxss1 libasound2 libxtst6 xauth xvfb
```

### Run Tests

```bash
# Start your application first
# Terminal 1: Backend
cd server && npm run dev

# Terminal 2: Frontend
cd client && npm start

# Terminal 3: Run tests
npm run cypress:open  # Interactive mode
# OR
npm run test:e2e      # Headless mode
```
