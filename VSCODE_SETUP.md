# VS Code Copilot MCP Configuration

## MCP Server Setup

Expense Tracker uses the Model Context Protocol (MCP) to integrate with VS Code Copilot. The configuration is stored in your workspace's `.vscode/mcp.json` file.

## Configuration File

The MCP server is already configured in `.vscode/mcp.json`:

```json
{
  "servers": {
    "expenseTracker": {
      "type": "stdio",
      "command": "node",
      "args": [
        "${workspaceFolder}/expense-tracker/agent/dist/index.js"
      ],
      "env": {
        "API_URL": "http://localhost:8000",
        "SCRAPER_PATH": "${workspaceFolder}/expense-tracker/scraper"
      }
    }
  }
}
```

### Configuration Details

- **type**: `stdio` - Uses standard input/output for communication
- **command**: `node` - Runs the MCP server with Node.js
- **args**: Path to the compiled MCP server (`dist/index.js`)
- **env**: Environment variables for API URL and scraper path
- **${workspaceFolder}**: VS Code variable that resolves to workspace root

## Setup Steps

### 1. Build the MCP Server (if not already done)

```bash
cd expense-tracker/agent
npm install
npm run build
```

### 2. Start the MCP Server

**Option A: Automatic (Recommended)**
- Enable auto-start: `Ctrl+Shift+P` → Settings → Search for "chat.mcp.autostart" → Enable
- VS Code will automatically start the server when needed

**Option B: Manual**
- Open Chat view (`Ctrl+Alt+I`)
- Click the refresh button in the MCP Servers section
- Or run: `MCP: List Servers` → Select `expenseTracker` → Start Server

### 3. Trust the MCP Server

When you start the server for the first time:
1. VS Code shows a trust dialog
2. Review the server configuration
3. Click "Trust" to allow the server to run

### 4. Verify Installation

1. Open Copilot Chat (`Ctrl+Alt+I`)
2. Click the agent selector (dropdown at top)
3. You should see "Expense Tracker" agent in the list
4. Select it to activate the custom agent
5. The chat input should show: "What would you like to know about your finances?"

## Using the Expense Tracker Agent

### Activate the Agent

1. Open Copilot Chat (`Ctrl+Alt+I`)
2. Click the agent selector dropdown
3. Select "Expense Tracker"
4. Start chatting!

### Natural Conversations

The agent understands natural language queries:

```
How's my portfolio doing today?
Show me my spending from last week
What were my biggest expenses this month?
Run a complete sync of all my data
Check if there were any sync errors
```

The agent will automatically use the right MCP tools based on your request.

## Using MCP Tools in Chat

### Method 1: Natural Language (Agents)

Just ask naturally in Copilot Chat. The AI will automatically invoke the right tools:

```
Show me my portfolio balance
What were my last 10 transactions?
Parse my bank SMS messages
Run a complete sync of all data
```

### Method 2: Explicit Tool Reference

Reference tools directly using `#` followed by tool name:

```
#expenseTracker/get_balance
#expenseTracker/get_transactions with limit 20 and days 30
#expenseTracker/parse_sms from file source
```

### Method 3: Tool Picker

1. Click the "Tools" button in chat input
2. Select tools from the `expenseTracker` server
3. Ask your question - selected tools will be available

### Example Workflows

**Daily Check:**
```
Show my current portfolio balance and last 5 transactions
```

**Sync Data:**
```
Parse my SMS messages and sync to the backend
```

**Portfolio Review:**
```
Show me a detailed portfolio summary with all holdings
```

**Monitor Activity:**
```
Check recent sync logs to see if there were any errors
```

## Troubleshooting

### MCP Server Not Starting

1. **Check server status:**
   - Run: `MCP: List Servers` from Command Palette
   - Look for `expenseTracker` - it should show as "Running"

2. **View server logs:**
   - Run: `MCP: List Servers` → Select `expenseTracker` → Show Output
   - Check for error messages in the MCP output channel

3. **Rebuild the server:**
   ```bash
   cd expense-tracker/agent
   npm run build
   ```

4. **Restart the server:**
   - Run: `MCP: List Servers` → Select `expenseTracker` → Restart Server

### Tools Not Appearing

1. **Clear cached tools:**
   - Run: `MCP: Reset Cached Tools` from Command Palette

2. **Verify server is running:**
   - Check the MCP Servers section in Chat view
   - Should show green indicator for `expenseTracker`

3. **Check tool picker:**
   - Click "Tools" button in chat
   - Expand `expenseTracker` section
   - All 8 tools should be listed

### Backend Connection Errors

1. **Verify backend is running:**
   ```bash
   curl http://localhost:8000/health
   ```

2. **Check API_URL in mcp.json:**
   - Should be `http://localhost:8000`
   - Update if your backend runs on a different port

3. **Test backend endpoints:**
   - `/api/summary/balance`
   - `/api/transactions`
   - `/sync/logs`

### Permission Issues

- **Windows:** Ensure Node.js has execution permissions
- **Trust Dialog:** If prompted, review and trust the server configuration
- **Firewall:** Allow Node.js through Windows Firewall if needed

## Advanced Configuration

### Enable Development Mode

Add `dev` configuration to auto-restart on file changes:

```json
{
  "servers": {
    "expenseTracker": {
      "type": "stdio",
      "command": "node",
      "args": ["${workspaceFolder}/expense-tracker/agent/dist/index.js"],
      "env": {
        "API_URL": "http://localhost:8000",
        "SCRAPER_PATH": "${workspaceFolder}/expense-tracker/scraper"
      },
      "dev": {
        "watch": "${workspaceFolder}/expense-tracker/agent/src/**/*.ts"
      }
    }
  }
}
```

### Use Different Backend URL

If your backend runs on a different port or host:

```json
"env": {
  "API_URL": "http://192.168.1.100:8080",
  "SCRAPER_PATH": "${workspaceFolder}/expense-tracker/scraper"
}
```

## MCP Server Logs

To debug issues, view the MCP server output:

1. Run: `MCP: List Servers`
2. Select `expenseTracker`
3. Click "Show Output"
4. Review logs for errors or warnings

## Security

- **Trust Model:** VS Code prompts you to trust the MCP server before starting it
- **Local Execution:** The server runs locally on your machine
- **No External Access:** All data stays on your local system
- **Review Config:** Always review the `mcp.json` before trusting

## Learn More

- [VS Code MCP Documentation](https://code.visualstudio.com/docs/copilot/customization/mcp-servers)
- [Model Context Protocol](https://modelcontextprotocol.io/)
- [MCP Server Repository](https://github.com/modelcontextprotocol/servers)
