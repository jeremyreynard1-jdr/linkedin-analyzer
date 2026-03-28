import { readFileSync } from 'fs';
import { join } from 'path';

let _apiKey = null;

export function getApiKey() {
  // Use cached value if already resolved
  if (_apiKey) return _apiKey;

  // Try process.env first (only if non-empty)
  if (process.env.ANTHROPIC_API_KEY?.trim()) {
    _apiKey = process.env.ANTHROPIC_API_KEY.trim();
    return _apiKey;
  }

  // Fall back to reading .env.local directly
  try {
    const envPath = join(process.cwd(), '.env.local');
    const content = readFileSync(envPath, 'utf8');
    const match = content.match(/^ANTHROPIC_API_KEY=(.+)$/m);
    if (match?.[1]?.trim()) {
      _apiKey = match[1].trim();
      return _apiKey;
    }
  } catch {
    // .env.local not found, that's ok
  }

  return null;
}
