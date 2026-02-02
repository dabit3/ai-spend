import Conf from 'conf';
import { calculateCost } from '../providers/pricing.js';

const config = new Conf({
  projectName: 'ai-spend',
  schema: {
    usage: {
      type: 'array',
      default: []
    },
    budgets: {
      type: 'object',
      default: {}
    },
    alerts: {
      type: 'object',
      default: {
        enabled: true,
        threshold: 80 // percentage
      }
    }
  }
});

export function logUsage(entry) {
  const usage = config.get('usage') || [];
  const record = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    timestamp: new Date().toISOString(),
    provider: entry.provider,
    model: entry.model,
    inputTokens: entry.inputTokens || 0,
    outputTokens: entry.outputTokens || 0,
    cachedTokens: entry.cachedTokens || 0,
    cost: calculateCost(
      entry.provider,
      entry.model,
      entry.inputTokens || 0,
      entry.outputTokens || 0,
      entry.cachedTokens || 0
    ),
    note: entry.note || null
  };
  
  usage.push(record);
  config.set('usage', usage);
  return record;
}

export function getUsage(filters = {}) {
  let usage = config.get('usage') || [];
  
  if (filters.provider) {
    usage = usage.filter(u => u.provider.toLowerCase() === filters.provider.toLowerCase());
  }
  
  if (filters.model) {
    usage = usage.filter(u => u.model === filters.model);
  }
  
  if (filters.since) {
    const since = new Date(filters.since);
    usage = usage.filter(u => new Date(u.timestamp) >= since);
  }
  
  if (filters.until) {
    const until = new Date(filters.until);
    usage = usage.filter(u => new Date(u.timestamp) <= until);
  }
  
  return usage;
}

export function getUsageStats(filters = {}) {
  const usage = getUsage(filters);
  
  const stats = {
    totalRequests: usage.length,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    totalCachedTokens: 0,
    totalCost: 0,
    byProvider: {},
    byModel: {}
  };
  
  for (const record of usage) {
    stats.totalInputTokens += record.inputTokens;
    stats.totalOutputTokens += record.outputTokens;
    stats.totalCachedTokens += record.cachedTokens;
    stats.totalCost += record.cost?.total || 0;
    
    // By provider
    if (!stats.byProvider[record.provider]) {
      stats.byProvider[record.provider] = { requests: 0, cost: 0, tokens: 0 };
    }
    stats.byProvider[record.provider].requests++;
    stats.byProvider[record.provider].cost += record.cost?.total || 0;
    stats.byProvider[record.provider].tokens += record.inputTokens + record.outputTokens;
    
    // By model
    const modelKey = `${record.provider}/${record.model}`;
    if (!stats.byModel[modelKey]) {
      stats.byModel[modelKey] = { requests: 0, cost: 0, tokens: 0 };
    }
    stats.byModel[modelKey].requests++;
    stats.byModel[modelKey].cost += record.cost?.total || 0;
    stats.byModel[modelKey].tokens += record.inputTokens + record.outputTokens;
  }
  
  return stats;
}

export function setBudget(name, amount, period = 'monthly') {
  const budgets = config.get('budgets') || {};
  budgets[name] = {
    amount,
    period,
    createdAt: new Date().toISOString()
  };
  config.set('budgets', budgets);
  return budgets[name];
}

export function getBudgets() {
  return config.get('budgets') || {};
}

export function removeBudget(name) {
  const budgets = config.get('budgets') || {};
  if (budgets[name]) {
    delete budgets[name];
    config.set('budgets', budgets);
    return true;
  }
  return false;
}

export function checkBudgetStatus() {
  const budgets = getBudgets();
  const alerts = config.get('alerts');
  const results = [];
  
  for (const [name, budget] of Object.entries(budgets)) {
    let since;
    const now = new Date();
    
    switch (budget.period) {
      case 'daily':
        since = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'weekly':
        const dayOfWeek = now.getDay();
        since = new Date(now);
        since.setDate(now.getDate() - dayOfWeek);
        since.setHours(0, 0, 0, 0);
        break;
      case 'monthly':
      default:
        since = new Date(now.getFullYear(), now.getMonth(), 1);
    }
    
    const stats = getUsageStats({ since: since.toISOString() });
    const spent = stats.totalCost;
    const percentage = (spent / budget.amount) * 100;
    
    results.push({
      name,
      budget: budget.amount,
      period: budget.period,
      spent,
      remaining: Math.max(0, budget.amount - spent),
      percentage,
      overBudget: spent > budget.amount,
      nearLimit: alerts.enabled && percentage >= alerts.threshold
    });
  }
  
  return results;
}

export function setAlertThreshold(threshold) {
  const alerts = config.get('alerts');
  alerts.threshold = threshold;
  config.set('alerts', alerts);
}

export function toggleAlerts(enabled) {
  const alerts = config.get('alerts');
  alerts.enabled = enabled;
  config.set('alerts', alerts);
}

export function clearUsage(filters = {}) {
  if (Object.keys(filters).length === 0) {
    config.set('usage', []);
    return { cleared: 'all' };
  }
  
  const usage = config.get('usage') || [];
  const filtered = usage.filter(u => {
    if (filters.provider && u.provider.toLowerCase() === filters.provider.toLowerCase()) {
      return false;
    }
    if (filters.before) {
      const before = new Date(filters.before);
      if (new Date(u.timestamp) < before) return false;
    }
    return true;
  });
  
  const cleared = usage.length - filtered.length;
  config.set('usage', filtered);
  return { cleared };
}

export function exportData() {
  return {
    usage: config.get('usage'),
    budgets: config.get('budgets'),
    alerts: config.get('alerts'),
    exportedAt: new Date().toISOString()
  };
}

export function importData(data) {
  if (data.usage) config.set('usage', data.usage);
  if (data.budgets) config.set('budgets', data.budgets);
  if (data.alerts) config.set('alerts', data.alerts);
}
