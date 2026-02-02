import chalk from 'chalk';
import Table from 'cli-table3';

export function formatCost(amount) {
  if (amount === null || amount === undefined) return '-';
  return `$${amount.toFixed(4)}`;
}

export function formatTokens(tokens) {
  if (tokens >= 1_000_000) {
    return `${(tokens / 1_000_000).toFixed(2)}M`;
  }
  if (tokens >= 1_000) {
    return `${(tokens / 1_000).toFixed(1)}K`;
  }
  return tokens.toString();
}

export function formatPercentage(percentage) {
  const rounded = Math.round(percentage);
  if (percentage >= 100) return chalk.red(`${rounded}%`);
  if (percentage >= 80) return chalk.yellow(`${rounded}%`);
  return chalk.green(`${rounded}%`);
}

export function createProgressBar(percentage, width = 20) {
  const filled = Math.min(Math.round((percentage / 100) * width), width);
  const empty = width - filled;
  
  let color = chalk.green;
  if (percentage >= 100) color = chalk.red;
  else if (percentage >= 80) color = chalk.yellow;
  
  return color('█'.repeat(filled)) + chalk.gray('░'.repeat(empty));
}

export function displayStats(stats, title = 'Usage Statistics') {
  console.log(chalk.bold.cyan(`\n${title}\n`));
  
  const summaryTable = new Table({
    head: [chalk.white('Metric'), chalk.white('Value')],
    style: { head: [], border: [] }
  });
  
  summaryTable.push(
    ['Total Requests', stats.totalRequests.toLocaleString()],
    ['Input Tokens', formatTokens(stats.totalInputTokens)],
    ['Output Tokens', formatTokens(stats.totalOutputTokens)],
    ['Cached Tokens', formatTokens(stats.totalCachedTokens)],
    ['Total Cost', chalk.bold.green(formatCost(stats.totalCost))]
  );
  
  console.log(summaryTable.toString());
  
  if (Object.keys(stats.byProvider).length > 0) {
    console.log(chalk.bold.cyan('\nBy Provider:\n'));
    
    const providerTable = new Table({
      head: [chalk.white('Provider'), chalk.white('Requests'), chalk.white('Tokens'), chalk.white('Cost')],
      style: { head: [], border: [] }
    });
    
    for (const [provider, data] of Object.entries(stats.byProvider)) {
      providerTable.push([
        provider,
        data.requests.toLocaleString(),
        formatTokens(data.tokens),
        formatCost(data.cost)
      ]);
    }
    
    console.log(providerTable.toString());
  }
  
  if (Object.keys(stats.byModel).length > 0) {
    console.log(chalk.bold.cyan('\nBy Model:\n'));
    
    const modelTable = new Table({
      head: [chalk.white('Model'), chalk.white('Requests'), chalk.white('Tokens'), chalk.white('Cost')],
      style: { head: [], border: [] }
    });
    
    const sorted = Object.entries(stats.byModel).sort((a, b) => b[1].cost - a[1].cost);
    for (const [model, data] of sorted.slice(0, 10)) {
      modelTable.push([
        model,
        data.requests.toLocaleString(),
        formatTokens(data.tokens),
        formatCost(data.cost)
      ]);
    }
    
    console.log(modelTable.toString());
  }
}

export function displayBudgets(budgets) {
  if (budgets.length === 0) {
    console.log(chalk.yellow('\nNo budgets configured. Use `ai-spend budget set <name> <amount>` to create one.\n'));
    return;
  }
  
  console.log(chalk.bold.cyan('\nBudget Status\n'));
  
  for (const budget of budgets) {
    const status = budget.overBudget 
      ? chalk.red('OVER BUDGET') 
      : budget.nearLimit 
        ? chalk.yellow('NEAR LIMIT') 
        : chalk.green('OK');
    
    console.log(chalk.bold(`${budget.name} (${budget.period}): `) + status);
    console.log(`  ${createProgressBar(budget.percentage)} ${formatPercentage(budget.percentage)}`);
    console.log(`  Spent: ${chalk.white(formatCost(budget.spent))} / Budget: ${chalk.white(formatCost(budget.budget))}`);
    console.log(`  Remaining: ${chalk.green(formatCost(budget.remaining))}`);
    console.log();
  }
}

export function displayUsageLog(records, limit = 20) {
  if (records.length === 0) {
    console.log(chalk.yellow('\nNo usage records found.\n'));
    return;
  }
  
  console.log(chalk.bold.cyan(`\nRecent Usage (${Math.min(records.length, limit)} of ${records.length})\n`));
  
  const table = new Table({
    head: [
      chalk.white('Time'),
      chalk.white('Provider'),
      chalk.white('Model'),
      chalk.white('In'),
      chalk.white('Out'),
      chalk.white('Cost')
    ],
    style: { head: [], border: [] },
    colWidths: [20, 12, 20, 10, 10, 10]
  });
  
  const recent = records.slice(-limit).reverse();
  
  for (const record of recent) {
    const time = new Date(record.timestamp).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    table.push([
      time,
      record.provider,
      record.model.slice(0, 18),
      formatTokens(record.inputTokens),
      formatTokens(record.outputTokens),
      formatCost(record.cost?.total)
    ]);
  }
  
  console.log(table.toString());
}

export function displayPricing(providers) {
  console.log(chalk.bold.cyan('\nAI Model Pricing (per 1M tokens)\n'));
  
  for (const provider of providers) {
    console.log(chalk.bold.white(`\n${provider.name}:`));
    
    const table = new Table({
      head: [chalk.white('Model'), chalk.white('Input'), chalk.white('Output'), chalk.white('Cached')],
      style: { head: [], border: [] }
    });
    
    for (const model of provider.models) {
      table.push([
        model.model,
        formatCost(model.input),
        formatCost(model.output),
        model.cached ? formatCost(model.cached) : '-'
      ]);
    }
    
    console.log(table.toString());
  }
}

export function success(message) {
  console.log(chalk.green('✓ ') + message);
}

export function error(message) {
  console.log(chalk.red('✗ ') + message);
}

export function warn(message) {
  console.log(chalk.yellow('⚠ ') + message);
}

export function info(message) {
  console.log(chalk.blue('ℹ ') + message);
}
