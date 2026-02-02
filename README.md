# ai-spend

Track AI API spending across Claude, OpenAI, Gemini, and more from your terminal.

A developer-focused CLI alternative to GUI usage trackers. Open source, privacy-first, works offline.

## Why ai-spend?

- **Multi-provider**: Track Claude, OpenAI, Gemini, Mistral, xAI, and DeepSeek in one place
- **Budget alerts**: Set spending limits and get warnings before you blow through them
- **Terminal-native**: Designed for developers who live in the CLI
- **Offline-first**: Your data stays on your machine
- **Open source**: No SaaS subscription, no telemetry

## Installation

```bash
npm install -g ai-spend
```

Or run directly with npx:

```bash
npx ai-spend
```

## Quick Start

```bash
# Log some usage
ai-spend log -p anthropic -m claude-sonnet-4 -i 10000 -o 2000

# Quick log (shorthand)
ai-spend q openai gpt-4o 5000 1500

# See your spending
ai-spend stats --month

# Set a monthly budget
ai-spend budget set main 50 --period monthly

# Check budget status
ai-spend budget status
```

## Commands

### Dashboard

```bash
ai-spend              # Show spending dashboard (default)
ai-spend dashboard    # Same as above
```

### Log Usage

```bash
# Full syntax
ai-spend log -p <provider> -m <model> -i <input-tokens> -o <output-tokens> [-c <cached-tokens>] [-n <note>]

# Examples
ai-spend log -p anthropic -m claude-opus-4 -i 50000 -o 10000
ai-spend log -p openai -m gpt-4o -i 8000 -o 3000 -n "Code review task"
ai-spend log -p google -m gemini-2.0-flash -i 100000 -o 5000 -c 80000

# Quick log (shorthand)
ai-spend q anthropic claude-sonnet-4 10000 2000
```

### View Statistics

```bash
ai-spend stats              # All time
ai-spend stats --today      # Today only
ai-spend stats --week       # This week
ai-spend stats --month      # This month
ai-spend stats -p anthropic # Filter by provider
ai-spend stats --since 2024-01-01 --until 2024-01-31
```

### View History

```bash
ai-spend history           # Last 20 records
ai-spend history -l 50     # Last 50 records
ai-spend history -p openai # Filter by provider
```

### Manage Budgets

```bash
# Set budgets
ai-spend budget set main 100              # $100/month (default)
ai-spend budget set dev 20 --period weekly
ai-spend budget set testing 5 --period daily

# Check status
ai-spend budget status

# Remove budget
ai-spend budget remove testing

# Set alert threshold (warns at X% of budget)
ai-spend budget alert 75
```

### Pricing Reference

```bash
ai-spend pricing              # All providers
ai-spend pricing -p anthropic # Specific provider
```

### Calculate Costs

```bash
ai-spend calc anthropic claude-sonnet-4 100000 20000
ai-spend calc openai gpt-4o 50000 10000 -c 30000
```

### Data Management

```bash
# Export data
ai-spend export backup.json

# Import data
ai-spend import backup.json

# Clear all data
ai-spend clear --yes

# Clear specific provider
ai-spend clear -p anthropic --yes

# Clear old records
ai-spend clear --before 2024-01-01 --yes
```

## Supported Providers

| Provider  | Models |
|-----------|--------|
| Anthropic | claude-opus-4, claude-sonnet-4, claude-3.5-sonnet, claude-3.5-haiku, claude-3-opus, claude-3-sonnet, claude-3-haiku |
| OpenAI    | gpt-4o, gpt-4o-mini, gpt-4-turbo, gpt-4, gpt-3.5-turbo, o1, o1-mini, o3-mini |
| Google    | gemini-2.0-flash, gemini-2.0-pro, gemini-1.5-pro, gemini-1.5-flash |
| Mistral   | mistral-large, mistral-small, codestral |
| xAI       | grok-3, grok-3-mini, grok-2 |
| DeepSeek  | deepseek-chat, deepseek-reasoner |

## Integration Tips

### With Shell Aliases

Add to your `.bashrc` or `.zshrc`:

```bash
alias ais="ai-spend"
alias ailog="ai-spend q"
alias aistats="ai-spend stats --today"
```

### With Git Hooks

Track AI-assisted coding sessions:

```bash
# .git/hooks/post-commit
#!/bin/bash
# Log estimated usage after AI-assisted commits
ai-spend q anthropic claude-sonnet-4 50000 10000 2>/dev/null || true
```

### Automated Logging

If your AI tool exports usage data, pipe it to ai-spend:

```bash
# Example: parse Claude API response and log
echo '{"input_tokens": 10000, "output_tokens": 2000}' | \
  jq -r '"ai-spend q anthropic claude-sonnet-4 \(.input_tokens) \(.output_tokens)"' | \
  bash
```

## Data Storage

Data is stored locally using [conf](https://github.com/sindresorhus/conf):

- Linux: `~/.config/ai-spend/config.json`
- macOS: `~/Library/Preferences/ai-spend/config.json`
- Windows: `%APPDATA%/ai-spend/config.json`

## Philosophy

1. **Your data is yours** - Everything stays on your machine
2. **CLI-first** - Designed for developers, not product managers
3. **Offline-capable** - No network requests, no accounts
4. **Transparent pricing** - Open source pricing data you can verify

## Contributing

PRs welcome. Areas of interest:

- Additional providers (Cohere, AI21, etc.)
- Automatic usage scraping from provider dashboards
- Integration with specific AI tools (aider, cursor, etc.)
- Charts and visualizations

## License

MIT
