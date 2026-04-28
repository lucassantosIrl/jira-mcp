# jira-mcp

A **Model Context Protocol (MCP) Server** built with Node.js + TypeScript that exposes Jira timesheet data to AI assistants.

---

## Features

- Exposes a `get_timesheet` MCP tool for AI consumption
- Exposes a `get_myself` MCP tool to fetch the authenticated Jira user profile
- Returns all worklogs for a user within a specific week
- Validates that `weekStartDate` is always a **Sunday** (first day of the week)
- Clean Architecture — domain, application, infrastructure, presentation layers fully separated
- Pagination with `nextPageToken` for Jira enhanced search (`/search/jql`)
- Concurrency-limited worklog fetching (configurable worker pool)
- Exponential backoff retry on transient Jira API errors
- Full Vitest test suite

---

## Project Structure

```
src/
├── domain/
│   ├── entities/
│   │   ├── worklog.entity.ts        # WorklogEntry interface
│   │   └── timesheet.entity.ts      # TimesheetResult interface
│   ├── errors/
│   │   ├── domain.error.ts          # Base DomainError class
│   │   ├── invalid-week-start-date.error.ts
│   │   └── jira-api.error.ts
│   └── validators/
│       └── week-date.validator.ts   # isFirstDayOfWeek, addDays, formatLocalDate…
│
├── application/
│   ├── ports/
│   │   └── jira-repository.port.ts  # IJiraRepository interface
│   └── use-cases/
│       └── get-weekly-timesheet/
│           ├── get-weekly-timesheet.dto.ts
│           └── get-weekly-timesheet.use-case.ts
│
├── infrastructure/
│   ├── config/
│   │   └── env.config.ts            # Environment variable loading & validation
│   ├── concurrency/
│   │   └── run-with-concurrency.ts  # Worker-pool utility
│   ├── http/
│   │   └── http-client.ts           # Axios instance with retry/backoff
│   └── jira/
│       ├── dto/
│       │   ├── jira-search-response.dto.ts
│       │   └── jira-worklog-response.dto.ts
│       └── jira-repository.ts       # Implements IJiraRepository
│
├── presentation/
│   └── mcp/
│       ├── tools/
│       │   └── get-timesheet.tool.ts  # MCP tool handler + Zod schema
│       └── mcp-server.ts             # MCP Server wiring
│
└── main.ts                           # Composition root & server bootstrap
```

---

## Prerequisites

- **Node.js** >= 20
- **Jira Cloud** account with API token

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env`:

```env
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_USER_EMAIL=your-email@example.com
JIRA_API_TOKEN=your-jira-api-token
```

### 3. Build

```bash
npm run build
```

---

## Running

### Development (tsx, no build needed)

```bash
npm run dev
```

### Production

```bash
npm run build
npm start
```

---

## MCP Tool: `get_timesheet`

### Input

| Field           | Type   | Description                                         |
|-----------------|--------|-----------------------------------------------------|
| `accountId`     | string | Jira account ID of the user                         |
| `weekStartDate` | string | Start of the week in `YYYY-MM-DD` (must be Sunday)  |

### Example Input

```json
{
  "accountId": "5f3a2b1c0e4d8a001234abcd",
  "weekStartDate": "2026-03-22"
}
```

### Example Output

```json
{
  "weekStartDate": "2026-03-22",
  "weekEndDate": "2026-03-28",
  "totalSeconds": 14400,
  "byDay": {
    "2026-03-22": 3600,
    "2026-03-24": 7200,
    "2026-03-25": 3600
  },
  "entries": [
    { "issue": "EON-1175", "date": "2026-03-22", "timeSpentSeconds": 3600, "summary": "[Front-End][Portal] Histórico de participantes do chat privado offline" },
    { "issue": "EON-1175", "date": "2026-03-24", "timeSpentSeconds": 7200, "summary": "[Front-End][Portal] Histórico de participantes do chat privado offline" },
    { "issue": "EON-1177", "date": "2026-03-25", "timeSpentSeconds": 3600, "summary": "[Front-end] Alterar layout da tela de transmissão para status do evento encerrado" }
  ]
}
```

### Error: invalid weekStartDate

If you pass a date that is **not a Sunday**, the tool returns:

```json
{
  "error": "Invalid weekStartDate. The provided date must be the first date of the week."
}
```

---

## MCP Tool: `get_myself`

Returns the currently authenticated Jira user profile (`/rest/api/3/myself`), useful for AI flows that need:

- `accountId`
- `emailAddress`
- `displayName`
- timezone/locale and other identity fields

### Input

This tool does not require input.

### Example Input

```json
{}
```

### Example Output

```json
{
  "self": "https://your-domain.atlassian.net/rest/api/3/user?accountId=712020:b4c80cfa-d70b-4b99-8836-4e5454fd14c3",
  "accountId": "712020:b4c80cfa-d70b-4b99-8836-4e5454fd14c3",
  "accountType": "atlassian",
  "emailAddress": "user@example.com",
  "displayName": "Lucas Santos",
  "active": true,
  "timeZone": "America/Porto_Velho",
  "locale": "pt_BR",
  "groups": {
    "size": 3,
    "items": []
  },
  "applicationRoles": {
    "size": 1,
    "items": []
  },
  "expand": "groups,applicationRoles"
}
```

---

## Connecting to an AI assistant (Cursor / Claude Desktop)

Add to your MCP client config:

### Cursor (`~/.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "jira-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/jira-mcp/dist/main.js"],
      "env": {
        "JIRA_BASE_URL": "https://your-domain.atlassian.net",
        "JIRA_USER_EMAIL": "your-email@example.com",
        "JIRA_API_TOKEN": "your-api-token"
      }
    }
  }
}
```

### Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "jira-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/jira-mcp/dist/main.js"],
      "env": {
        "JIRA_BASE_URL": "https://your-domain.atlassian.net",
        "JIRA_USER_EMAIL": "your-email@example.com",
        "JIRA_API_TOKEN": "your-api-token"
      }
    }
  }
}
```

---

## Scripts

| Command                 | Description                             |
|-------------------------|-----------------------------------------|
| `npm run build`         | Compile TypeScript to `dist/`           |
| `npm start`             | Run the compiled server                 |
| `npm run dev`           | Run with `tsx` (no build needed)        |
| `npm test`              | Run all tests once                      |
| `npm run test:watch`    | Run tests in watch mode                 |
| `npm run test:coverage` | Generate coverage report                |
| `npm run lint`          | Lint all source files                   |
| `npm run lint:fix`      | Auto-fix linting issues                 |
| `npm run format`        | Prettier-format all source files        |
| `npm run typecheck`     | Type-check without emitting files       |
| `npm run inspector`     | Launch MCP Inspector for manual testing |

---

## Environment Variables Reference

| Variable                    | Required | Default | Description                             |
|-----------------------------|----------|---------|-----------------------------------------|
| `JIRA_BASE_URL`             | ✅       | —       | Jira Cloud base URL                     |
| `JIRA_USER_EMAIL`           | ✅       | —       | Your Jira user email                    |
| `JIRA_API_TOKEN`            | ✅       | —       | Jira API token (from Atlassian account) |
| `HTTP_TIMEOUT_MS`           | ❌       | 30000   | HTTP request timeout                    |
| `HTTP_MAX_RETRIES`          | ❌       | 3       | Max retry attempts on transient errors  |
| `HTTP_RETRY_DELAY_MS`       | ❌       | 1000    | Base delay for exponential backoff      |
| `WORKLOG_FETCH_CONCURRENCY` | ❌       | 5       | Parallel issue worklog fetch limit      |
| `JIRA_SEARCH_PAGE_SIZE`     | ❌       | 50      | Issues per search page                  |
| `JIRA_WORKLOG_PAGE_SIZE`    | ❌       | 100     | Worklogs per issue page                 |

---

## Architecture Decisions

### Why Dependency Injection?
Each layer depends on interfaces, not concrete implementations. This makes unit testing trivial — mock the `IJiraRepository` and test the use case in complete isolation.

### Why fail-fast validation?
The `InvalidWeekStartDateError` is thrown before any network call is made. This avoids wasting quota and returns a clear, actionable error to the AI consumer.

### Why a worker-pool for concurrency?
Fetching worklogs per-issue requires one HTTP call per issue. A naive `Promise.all` would saturate the Jira rate limit. The `runWithConcurrency` utility limits simultaneous in-flight requests.

### Why `parseLocalDate` instead of `new Date("YYYY-MM-DD")`?
`new Date("2026-03-22")` is parsed as UTC midnight. Calling `.getDay()` in a timezone behind UTC would return the wrong day. Parsing manually into a local `Date` avoids this footgun entirely.
# jira-mcp
