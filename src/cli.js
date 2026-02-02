#!/usr/bin/env node

import { program } from 'commander';
import chalk from 'chalk';
import { PRICING, listProviders, listModels, calculateCost } from './providers/pricing.js';
import {
  logUsage,
  getUsage,
  getUsageStats,
  setBudget,
  getBudgets,
  removeBudget,
  checkBudgetStatus,
  setAlertThreshold,
  clearUsage,
  exportData,
  importData
} from './utils/storage.js';
import {
  displayStats,
  displayBudgets,
  displayUsageLog,
  displayPricing,
  formatCost,
  formatTokens,
  success,
  error,
  warn,
  info
} from './utils/display.js';
import fs from 'fs';

program
  .name('ai-spend')
  .description('Track AI API spending across providers')
  .version('1.0.0');

// Log usage
program
  .command('log')
  .description('Log API usage')
  .requiredOption('-p, --provider <provider>', 'Provider (anthropic, openai, google, mistral, xai, deepseek)')
  .requiredOption('-m, --model <model>', 'Model name')
  .option('-i, --input <tokens>', 'Input tokens', parseInt)
  .option('-o, --output <tokens>', 'Output tokens', parseInt)
  .option('-c, --cached <tokens>', 'Cached tokens', parseInt)
  .option('-n, --note <note>', 'Optional note')
  .action((opts) => {
    const record = logUsage({
      provider: opts.provider,
      model: opts.model,
      inputTokens: opts.input || 0,
      outputTokens: opts.output || 0,
      cachedTokens: opts.cached || 0,
      note: opts.note
    });
    
    if (record.cost) {
      success(`Logged ${formatTokens(opts.input || 0)} in / ${formatTokens(opts.output || 0)} out tokens`);
      info(`Cost: ${formatCost(record.cost.total)}`);
    } else {
      warn('Usage logged but cost could not be calculated (unknown model)');
    }
    
    // Check budgets after logging
    const budgetStatus = checkBudgetStatus();
    const alerts = budgetStatus.filter(b => b.nearLimit || b.overBudget);
    if (alerts.length > 0) {
      console.log();
      for (const alert of alerts) {
        if (alert.overBudget) {
          error(`Budget "${alert.name}" exceeded! Spent ${formatCost(alert.spent)} of ${formatCost(alert.budget)}`);
        } else {
          warn(`Budget "${alert.name}" at ${Math.round(alert.percentage)}% (${formatCost(alert.spent)} of ${formatCost(alert.budget)})`);
        }
      }
    }
  });

// Quick log (shorthand)
program
  .command('q <provider> <model> <inputTokens> <outputTokens>')
  .description('Quick log (shorthand): ai-spend q anthropic claude-sonnet-4 1000 500')
  .action((provider, model, input, output) => {
    const record = logUsage({
      provider,
      model,
      inputTokens: parseInt(input),
      outputTokens: parseInt(output)
    });
    
    if (record.cost) {
      console.log(`${chalk.green('+')} ${formatCost(record.cost.total)} (${provider}/${model})`);
    }
  });

// Show stats
program
  .command('stats')
  .description('Show usage statistics')
  .option('-p, --provider <provider>', 'Filter by provider')
  .option('-m, --model <model>', 'Filter by model')
  .option('-s, --since <date>', 'Since date (YYYY-MM-DD)')
  .option('-u, --until <date>', 'Until date (YYYY-MM-DD)')
  .option('--today', 'Show today only')
  .option('--week', 'Show this week')
  .option('--month', 'Show this month')
  .action((opts) => {
    const filters = {};
    
    if (opts.provider) filters.provider = opts.provider;
    if (opts.model) filters.model = opts.model;
    if (opts.since) filters.since = opts.since;
    if (opts.until) filters.until = opts.until;
    
    const now = new Date();
    if (opts.today) {
      filters.since = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    } else if (opts.week) {
      const dayOfWeek = now.getDay();
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - dayOfWeek);
      weekStart.setHours(0, 0, 0, 0);
      filters.since = weekStart.toISOString();
    } else if (opts.month) {
      filters.since = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    }
    
    const stats = getUsageStats(filters);
    let title = 'Usage Statistics';
    if (opts.today) title = "Today's Usage";
    else if (opts.week) title = "This Week's Usage";
    else if (opts.month) title = "This Month's Usage";
    
    displayStats(stats, title);
  });

// Show usage log
program
  .command('history')
  .description('Show usage history')
  .option('-l, --limit <count>', 'Number of records', parseInt, 20)
  .option('-p, --provider <provider>', 'Filter by provider')
  .action((opts) => {
    const filters = {};
    if (opts.provider) filters.provider = opts.provider;
    const records = getUsage(filters);
    displayUsageLog(records, opts.limit);
  });

// Budget commands
const budget = program.command('budget').description('Manage spending budgets');

budget
  .command('set <name> <amount>')
  .description('Set a budget')
  .option('-p, --period <period>', 'Period (daily, weekly, monthly)', 'monthly')
  .action((name, amount, opts) => {
    setBudget(name, parseFloat(amount), opts.period);
    success(`Budget "${name}" set to ${formatCost(parseFloat(amount))} ${opts.period}`);
  });

budget
  .command('remove <name>')
  .description('Remove a budget')
  .action((name) => {
    if (removeBudget(name)) {
      success(`Budget "${name}" removed`);
    } else {
      error(`Budget "${name}" not found`);
    }
  });

budget
  .command('status')
  .description('Check budget status')
  .action(() => {
    const status = checkBudgetStatus();
    displayBudgets(status);
  });

budget
  .command('alert <threshold>')
  .description('Set alert threshold percentage (e.g., 80)')
  .action((threshold) => {
    setAlertThreshold(parseInt(threshold));
    success(`Alert threshold set to ${threshold}%`);
  });

// Show pricing
program
  .command('pricing')
  .description('Show model pricing')
  .option('-p, --provider <provider>', 'Show only specific provider')
  .action((opts) => {
    let providers;
    if (opts.provider) {
      const models = listModels(opts.provider);
      if (models.length === 0) {
        error(`Unknown provider: ${opts.provider}`);
        return;
      }
      providers = [{ name: PRICING[opts.provider.toLowerCase()]?.name || opts.provider, models }];
    } else {
      providers = listProviders().map(p => ({
        name: p.name,
        models: listModels(p.id)
      }));
    }
    displayPricing(providers);
  });

// Calculate cost
program
  .command('calc <provider> <model> <inputTokens> <outputTokens>')
  .description('Calculate cost for token counts')
  .option('-c, --cached <tokens>', 'Cached tokens', parseInt, 0)
  .action((provider, model, input, output, opts) => {
    const cost = calculateCost(provider, model, parseInt(input), parseInt(output), opts.cached);
    if (!cost) {
      error(`Unknown provider/model: ${provider}/${model}`);
      return;
    }
    
    console.log(chalk.bold.cyan('\nCost Calculation\n'));
    console.log(`Provider: ${provider}`);
    console.log(`Model: ${model}`);
    console.log(`Input tokens: ${formatTokens(parseInt(input))} → ${formatCost(cost.input)}`);
    console.log(`Output tokens: ${formatTokens(parseInt(output))} → ${formatCost(cost.output)}`);
    if (opts.cached > 0) {
      console.log(`Cached tokens: ${formatTokens(opts.cached)} → ${formatCost(cost.cached)}`);
    }
    console.log(chalk.bold(`\nTotal: ${formatCost(cost.total)}`));
  });

// Clear data
program
  .command('clear')
  .description('Clear usage data')
  .option('-p, --provider <provider>', 'Clear only specific provider')
  .option('--before <date>', 'Clear records before date')
  .option('-y, --yes', 'Skip confirmation')
  .action((opts) => {
    if (!opts.yes) {
      warn('This will delete usage records. Use --yes to confirm.');
      return;
    }
    
    const filters = {};
    if (opts.provider) filters.provider = opts.provider;
    if (opts.before) filters.before = opts.before;
    
    const result = clearUsage(filters);
    success(`Cleared ${result.cleared === 'all' ? 'all' : result.cleared} records`);
  });

// Export data
program
  .command('export <file>')
  .description('Export data to JSON file')
  .action((file) => {
    const data = exportData();
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
    success(`Data exported to ${file}`);
  });

// Import data
program
  .command('import <file>')
  .description('Import data from JSON file')
  .action((file) => {
    try {
      const data = JSON.parse(fs.readFileSync(file, 'utf-8'));
      importData(data);
      success(`Data imported from ${file}`);
    } catch (e) {
      error(`Failed to import: ${e.message}`);
    }
  });

// Dashboard (default command)
program
  .command('dashboard', { isDefault: true })
  .description('Show spending dashboard')
  .action(() => {
    console.log(chalk.bold.cyan('\n═══════════════════════════════════════'));
    console.log(chalk.bold.cyan('           AI SPEND TRACKER            '));
    console.log(chalk.bold.cyan('═══════════════════════════════════════\n'));
    
    // This month's stats
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthStats = getUsageStats({ since: monthStart.toISOString() });
    
    displayStats(monthStats, `${now.toLocaleString('default', { month: 'long' })} ${now.getFullYear()}`);
    
    // Budget status
    const budgetStatus = checkBudgetStatus();
    if (budgetStatus.length > 0) {
      displayBudgets(budgetStatus);
    }
  });

program.parse();
