// AI Provider Pricing (per 1M tokens, USD)
// Last updated: February 2026

export const PRICING = {
  anthropic: {
    name: 'Anthropic',
    models: {
      'claude-opus-4': { input: 15.00, output: 75.00, cached: 1.50 },
      'claude-sonnet-4': { input: 3.00, output: 15.00, cached: 0.30 },
      'claude-3.5-sonnet': { input: 3.00, output: 15.00, cached: 0.30 },
      'claude-3.5-haiku': { input: 0.80, output: 4.00, cached: 0.08 },
      'claude-3-opus': { input: 15.00, output: 75.00, cached: 1.50 },
      'claude-3-sonnet': { input: 3.00, output: 15.00, cached: 0.30 },
      'claude-3-haiku': { input: 0.25, output: 1.25, cached: 0.025 },
    }
  },
  openai: {
    name: 'OpenAI',
    models: {
      'gpt-4o': { input: 2.50, output: 10.00, cached: 1.25 },
      'gpt-4o-mini': { input: 0.15, output: 0.60, cached: 0.075 },
      'gpt-4-turbo': { input: 10.00, output: 30.00, cached: null },
      'gpt-4': { input: 30.00, output: 60.00, cached: null },
      'gpt-3.5-turbo': { input: 0.50, output: 1.50, cached: null },
      'o1': { input: 15.00, output: 60.00, cached: 7.50 },
      'o1-mini': { input: 3.00, output: 12.00, cached: 1.50 },
      'o3-mini': { input: 1.10, output: 4.40, cached: 0.55 },
    }
  },
  google: {
    name: 'Google',
    models: {
      'gemini-2.0-flash': { input: 0.10, output: 0.40, cached: 0.025 },
      'gemini-2.0-pro': { input: 1.25, output: 10.00, cached: 0.31 },
      'gemini-1.5-pro': { input: 1.25, output: 5.00, cached: 0.31 },
      'gemini-1.5-flash': { input: 0.075, output: 0.30, cached: 0.01875 },
    }
  },
  mistral: {
    name: 'Mistral',
    models: {
      'mistral-large': { input: 2.00, output: 6.00, cached: null },
      'mistral-small': { input: 0.20, output: 0.60, cached: null },
      'codestral': { input: 0.30, output: 0.90, cached: null },
    }
  },
  xai: {
    name: 'xAI',
    models: {
      'grok-3': { input: 3.00, output: 15.00, cached: null },
      'grok-3-mini': { input: 0.30, output: 0.50, cached: null },
      'grok-2': { input: 2.00, output: 10.00, cached: null },
    }
  },
  deepseek: {
    name: 'DeepSeek',
    models: {
      'deepseek-chat': { input: 0.14, output: 0.28, cached: 0.014 },
      'deepseek-reasoner': { input: 0.55, output: 2.19, cached: 0.14 },
    }
  }
};

export function getModelPrice(provider, model) {
  const providerData = PRICING[provider.toLowerCase()];
  if (!providerData) return null;
  return providerData.models[model] || null;
}

export function calculateCost(provider, model, inputTokens, outputTokens, cachedTokens = 0) {
  const prices = getModelPrice(provider, model);
  if (!prices) return null;
  
  const inputCost = (inputTokens / 1_000_000) * prices.input;
  const outputCost = (outputTokens / 1_000_000) * prices.output;
  const cachedCost = prices.cached ? (cachedTokens / 1_000_000) * prices.cached : 0;
  
  return {
    input: inputCost,
    output: outputCost,
    cached: cachedCost,
    total: inputCost + outputCost + cachedCost
  };
}

export function listProviders() {
  return Object.entries(PRICING).map(([key, data]) => ({
    id: key,
    name: data.name,
    models: Object.keys(data.models)
  }));
}

export function listModels(provider) {
  const providerData = PRICING[provider?.toLowerCase()];
  if (!providerData) return [];
  return Object.entries(providerData.models).map(([model, prices]) => ({
    model,
    ...prices
  }));
}
