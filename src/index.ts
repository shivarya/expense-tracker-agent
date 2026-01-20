#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { exec } from 'child_process';
import { promisify } from 'util';
import axios from 'axios';
import { format } from 'date-fns';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const execAsync = promisify(exec);

const API_URL = process.env.API_URL || 'http://localhost:8000';
const SCRAPER_PATH = path.resolve(__dirname, '..', process.env.SCRAPER_PATH || '../scraper');

// Define available tools
const TOOLS: Tool[] = [
  {
    name: 'scrape_stocks',
    description: 'Scrape stock portfolio data from Zerodha/Groww and sync to backend. Requires manual 2FA authentication.',
    inputSchema: {
      type: 'object',
      properties: {
        platform: {
          type: 'string',
          enum: ['zerodha', 'groww', 'both'],
          description: 'Which platform to scrape',
          default: 'zerodha'
        }
      }
    }
  },
  {
    name: 'scrape_mutual_funds',
    description: 'Fetch mutual fund statements from Gmail (CAMS/KFintech emails) and sync to backend. Requires Gmail OAuth setup.',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'parse_sms',
    description: 'Parse bank SMS messages using AI to extract transactions and sync to backend. Uses Azure OpenAI GPT-4.',
    inputSchema: {
      type: 'object',
      properties: {
        source: {
          type: 'string',
          enum: ['file', 'adb'],
          description: 'SMS source: file (from sms-export.json) or adb (from connected Android device)',
          default: 'file'
        }
      }
    }
  },
  {
    name: 'sync_all',
    description: 'Run complete sync: scrape stocks, fetch mutual funds, parse SMS, and sync all data to backend.',
    inputSchema: {
      type: 'object',
      properties: {
        sms_source: {
          type: 'string',
          enum: ['file', 'adb'],
          description: 'SMS source for parsing',
          default: 'file'
        }
      }
    }
  },
  {
    name: 'get_balance',
    description: 'Get current portfolio balance across all investments (stocks, mutual funds, fixed deposits).',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'get_transactions',
    description: 'Get recent transactions with optional filters.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Number of transactions to return',
          default: 10
        },
        type: {
          type: 'string',
          enum: ['all', 'debit', 'credit'],
          description: 'Filter by transaction type',
          default: 'all'
        },
        days: {
          type: 'number',
          description: 'Only show transactions from last N days',
          default: 7
        }
      }
    }
  },
  {
    name: 'get_portfolio_summary',
    description: 'Get comprehensive portfolio summary including stocks, mutual funds, and investment breakdown.',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'get_sync_logs',
    description: 'Get recent sync activity logs to check scraper status and errors.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Number of logs to return',
          default: 5
        }
      }
    }
  }
];

// Create MCP server
const server = new Server(
  {
    name: process.env.MCP_SERVER_NAME || 'expense-tracker',
    version: process.env.MCP_SERVER_VERSION || '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'scrape_stocks':
        return await handleScrapeStocks((args as any)?.platform || 'zerodha');
      
      case 'scrape_mutual_funds':
        return await handleScrapeMutualFunds();
      
      case 'parse_sms':
        return await handleParseSMS((args as any)?.source || 'file');
      
      case 'sync_all':
        return await handleSyncAll((args as any)?.sms_source || 'file');
      
      case 'get_balance':
        return await handleGetBalance();
      
      case 'get_transactions':
        return await handleGetTransactions((args as any)?.limit || 10, (args as any)?.type || 'all', (args as any)?.days || 7);
      
      case 'get_portfolio_summary':
        return await handleGetPortfolioSummary();
      
      case 'get_sync_logs':
        return await handleGetSyncLogs((args as any)?.limit || 5);
      
      default:
        return {
          content: [
            {
              type: 'text',
              text: `Unknown tool: ${name}`,
            },
          ],
          isError: true,
        };
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error executing ${name}: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
});

// Tool handlers
async function handleScrapeStocks(platform: string) {
  const { stdout, stderr } = await execAsync(`cd "${SCRAPER_PATH}" && npm run scrape:stocks`, {
    env: { ...process.env, STOCK_PLATFORM: platform }
  });
  
  return {
    content: [
      {
        type: 'text',
        text: `Stock scraping started for ${platform}.\n\nOutput:\n${stdout}\n${stderr ? `\nErrors:\n${stderr}` : ''}`,
      },
    ],
  };
}

async function handleScrapeMutualFunds() {
  const { stdout, stderr } = await execAsync(`cd "${SCRAPER_PATH}" && npm run scrape:mf`);
  
  return {
    content: [
      {
        type: 'text',
        text: `Mutual fund scraping completed.\n\nOutput:\n${stdout}\n${stderr ? `\nErrors:\n${stderr}` : ''}`,
      },
    ],
  };
}

async function handleParseSMS(source: string) {
  const { stdout, stderr } = await execAsync(`cd "${SCRAPER_PATH}" && npm run scrape:sms`, {
    env: { ...process.env, SMS_SOURCE: source }
  });
  
  return {
    content: [
      {
        type: 'text',
        text: `SMS parsing completed from ${source}.\n\nOutput:\n${stdout}\n${stderr ? `\nErrors:\n${stderr}` : ''}`,
      },
    ],
  };
}

async function handleSyncAll(smsSource: string) {
  const { stdout, stderr } = await execAsync(`cd "${SCRAPER_PATH}" && npm run dev`, {
    env: { ...process.env, SMS_SOURCE: smsSource }
  });
  
  return {
    content: [
      {
        type: 'text',
        text: `Complete sync finished.\n\nOutput:\n${stdout}\n${stderr ? `\nErrors:\n${stderr}` : ''}`,
      },
    ],
  };
}

async function handleGetBalance() {
  // Query backend for balance summary
  const response = await axios.get(`${API_URL}/api/summary/balance`);
  const data = response.data.data;
  
  const summary = `
💰 Portfolio Balance Summary
=============================

📊 Stocks: ₹${data.stocks?.total_value?.toLocaleString('en-IN') || '0'}
   └─ Invested: ₹${data.stocks?.invested?.toLocaleString('en-IN') || '0'}
   └─ P&L: ${data.stocks?.gain_loss >= 0 ? '+' : ''}₹${data.stocks?.gain_loss?.toLocaleString('en-IN') || '0'} (${data.stocks?.gain_loss_percent?.toFixed(2) || '0'}%)

📈 Mutual Funds: ₹${data.mutual_funds?.total_value?.toLocaleString('en-IN') || '0'}
   └─ Invested: ₹${data.mutual_funds?.invested?.toLocaleString('en-IN') || '0'}
   └─ P&L: ${data.mutual_funds?.gain_loss >= 0 ? '+' : ''}₹${data.mutual_funds?.gain_loss?.toLocaleString('en-IN') || '0'} (${data.mutual_funds?.gain_loss_percent?.toFixed(2) || '0'}%)

🏦 Fixed Deposits: ₹${data.fixed_deposits?.total_value?.toLocaleString('en-IN') || '0'}

💼 Total Portfolio: ₹${data.total_value?.toLocaleString('en-IN') || '0'}
   └─ Total Invested: ₹${data.total_invested?.toLocaleString('en-IN') || '0'}
   └─ Total P&L: ${data.total_gain_loss >= 0 ? '+' : ''}₹${data.total_gain_loss?.toLocaleString('en-IN') || '0'} (${data.total_gain_loss_percent?.toFixed(2) || '0'}%)

Last Updated: ${format(new Date(), 'PPpp')}
`;
  
  return {
    content: [
      {
        type: 'text',
        text: summary,
      },
    ],
  };
}

async function handleGetTransactions(limit: number, type: string, days: number) {
  const response = await axios.get(`${API_URL}/api/transactions`, {
    params: { limit, type: type === 'all' ? undefined : type, days }
  });
  
  const transactions = response.data.data;
  
  if (!transactions || transactions.length === 0) {
    return {
      content: [
        {
          type: 'text',
          text: 'No transactions found.',
        },
      ],
    };
  }
  
  const formatted = transactions.map((txn: any) => {
    const emoji = txn.transaction_type === 'credit' ? '💰' : '💸';
    const sign = txn.transaction_type === 'credit' ? '+' : '-';
    return `${emoji} ${sign}₹${txn.amount.toLocaleString('en-IN')} - ${txn.merchant || 'Unknown'}\n   ${txn.category_name || 'Uncategorized'} | ${format(new Date(txn.transaction_date), 'MMM dd, yyyy')}`;
  }).join('\n\n');
  
  return {
    content: [
      {
        type: 'text',
        text: `💳 Recent Transactions (Last ${days} days)\n${'='.repeat(50)}\n\n${formatted}`,
      },
    ],
  };
}

async function handleGetPortfolioSummary() {
  const response = await axios.get(`${API_URL}/api/summary/portfolio`);
  const data = response.data.data;
  
  const stocksList = data.stocks?.map((s: any) => 
    `   • ${s.symbol} (${s.platform}): ${s.quantity} @ ₹${s.current_price} = ₹${s.current_value.toLocaleString('en-IN')}`
  ).join('\n') || '   No stocks';
  
  const fundsList = data.mutual_funds?.slice(0, 5).map((f: any) => 
    `   • ${f.fund_name.substring(0, 40)}...\n     ₹${f.current_value.toLocaleString('en-IN')} (${f.gain_loss_percent >= 0 ? '+' : ''}${f.gain_loss_percent.toFixed(2)}%)`
  ).join('\n') || '   No mutual funds';
  
  const summary = `
📊 Portfolio Summary
====================

📈 Stocks (${data.stocks?.length || 0} holdings)
${stocksList}

💼 Mutual Funds (${data.mutual_funds?.length || 0} funds)
${fundsList}

🏦 Fixed Deposits: ${data.fixed_deposits?.length || 0} active FDs

💰 Total Portfolio Value: ₹${data.total_value?.toLocaleString('en-IN') || '0'}
`;
  
  return {
    content: [
      {
        type: 'text',
        text: summary,
      },
    ],
  };
}

async function handleGetSyncLogs(limit: number) {
  const response = await axios.get(`${API_URL}/sync/logs`, {
    params: { limit }
  });
  
  const logs = response.data.data;
  
  if (!logs || logs.length === 0) {
    return {
      content: [
        {
          type: 'text',
          text: 'No sync logs found.',
        },
      ],
    };
  }
  
  const formatted = logs.map((log: any) => {
    const statusEmoji = log.status === 'success' ? '✅' : log.status === 'partial' ? '⚠️' : '❌';
    return `${statusEmoji} ${log.source_type} - ${log.source_name}\n   ${format(new Date(log.synced_at), 'PPpp')}\n   Created: ${log.records_created}, Updated: ${log.records_updated}, Failed: ${log.records_failed}`;
  }).join('\n\n');
  
  return {
    content: [
      {
        type: 'text',
        text: `📋 Recent Sync Logs\n${'='.repeat(50)}\n\n${formatted}`,
      },
    ],
  };
}

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Expense Tracker MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
