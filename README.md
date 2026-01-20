# Expense Tracker MCP Server

Model Context Protocol (MCP) server for Expense Tracker that enables VS Code Copilot to control the scraper and query financial data through natural language.

## Features

### 🤖 Scraper Control
- **scrape_stocks** - Scrape stock portfolio from Zerodha/Groww
- **scrape_mutual_funds** - Fetch mutual fund statements from Gmail  
- **parse_sms** - Parse bank SMS using Azure OpenAI
- **sync_all** - Run complete sync of all data sources

### 📊 Data Queries
- **get_balance** - View current portfolio balance and P&L
- **get_transactions** - Get recent transactions with filters
- **get_portfolio_summary** - Comprehensive portfolio breakdown
- **get_sync_logs** - Check scraper activity and errors

## Installation

### 1. Install Dependencies
```bash
cd agent
npm install
```

### 2. Build the Server
```bash
npm run build
```

### 3. Configure VS Code

Add this to your VS Code `settings.json`:

#### Windows
```json
{
  "github.copilot.chat.mcp.servers": {
    "expense-tracker": {
      "command": "node",
      "args": ["C:\\Users\\Ash\\Documents\\Projects\\apps\\expense-tracker\\agent\\dist\\index.js"],
      "env": {
        "API_URL": "http://localhost:8000",
        "SCRAPER_PATH": "C:\\Users\\Ash\\Documents\\Projects\\apps\\expense-tracker\\scraper"
      }
    }
  }
}
```

#### macOS/Linux
```json
{
  "github.copilot.chat.mcp.servers": {
    "expense-tracker": {
      "command": "node",
      "args": ["/path/to/expense-tracker/agent/dist/index.js"],
      "env": {
        "API_URL": "http://localhost:8000",
        "SCRAPER_PATH": "/path/to/expense-tracker/scraper"
      }
    }
  }
}
```

### 4. Restart VS Code
After adding the configuration, restart VS Code for changes to take effect.

## Usage

Open GitHub Copilot Chat in VS Code and use natural language commands:

### Scraper Operations
```
@expense-tracker scrape my stocks from zerodha
@expense-tracker fetch mutual fund statements
@expense-tracker parse my bank SMS messages
@expense-tracker run a complete sync
```

### Data Queries
```
@expense-tracker show my portfolio balance
@expense-tracker get my last 10 transactions
@expense-tracker show portfolio summary
@expense-tracker check recent sync logs
```

## Available Tools

### scrape_stocks
Scrape stock portfolio data from trading platforms.
- **Parameters:**
  - `platform` (string): 'zerodha', 'groww', or 'both' (default: 'zerodha')

### scrape_mutual_funds
Fetch mutual fund statements from Gmail (CAMS/KFintech emails).
- **No parameters required**
- Requires Gmail OAuth setup

### parse_sms
Parse bank SMS messages using AI to extract transactions.
- **Parameters:**
  - `source` (string): 'file' or 'adb' (default: 'file')

### sync_all
Run complete sync of all data sources.
- **Parameters:**
  - `sms_source` (string): 'file' or 'adb' (default: 'file')

### get_balance
Get current portfolio balance across all investments.
- **No parameters required**
- Returns: Stocks, Mutual Funds, FDs with P&L

### get_transactions
Get recent transactions with optional filters.
- **Parameters:**
  - `limit` (number): Number of transactions (default: 10)
  - `type` (string): 'all', 'debit', or 'credit' (default: 'all')
  - `days` (number): Last N days (default: 7)

### get_portfolio_summary
Get comprehensive portfolio breakdown.
- **No parameters required**
- Returns: Detailed view of all holdings

### get_sync_logs
Get recent sync activity logs.
- **Parameters:**
  - `limit` (number): Number of logs (default: 5)

## Development

### Run in Development Mode
```bash
npm run dev
```

### Watch Mode (Auto-rebuild)
```bash
npm run watch
```

### Build for Production
```bash
npm run build
```

## Prerequisites

1. **Backend Server** must be running on `http://localhost:8000`
2. **Scraper** must be set up in `../scraper` directory
3. **Azure OpenAI** credentials configured in scraper `.env`
4. **GitHub Copilot** subscription active in VS Code

## Troubleshooting

### MCP Server Not Found
- Ensure you've built the project: `npm run build`
- Verify the path in VS Code settings.json
- Check that Node.js is in your PATH
- Restart VS Code after configuration changes

### API Connection Errors
- Verify backend server is running: `http://localhost:8000`
- Check `API_URL` in settings.json matches your backend
- Test with: `curl http://localhost:8000/health`

### Scraper Errors
- Ensure scraper dependencies are installed: `cd ../scraper && npm install`
- Verify Azure OpenAI credentials in scraper `.env`
- Check `SCRAPER_PATH` in settings.json

### Permission Issues (Windows)
- Run VS Code as Administrator if needed
- Ensure Node.js has execution permissions
- Check Windows PowerShell execution policy

## Architecture

```
┌─────────────────┐
│   VS Code       │
│   Copilot Chat  │
└────────┬────────┘
         │ MCP Protocol
         ↓
┌─────────────────┐
│  MCP Server     │
│  (This Project) │
└────┬───────┬────┘
     │       │
     │       ↓
     │  ┌─────────────┐
     │  │  Scraper    │
     │  │  (Phase 3)  │
     │  └─────────────┘
     ↓
┌─────────────────┐
│  PHP Backend    │
│  (API Server)   │
└─────────────────┘
```

## License

MIT
