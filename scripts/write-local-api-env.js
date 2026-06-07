const fs = require('fs');
const os = require('os');
const path = require('path');

const projectRoot = path.join(__dirname, '..');
const envLocalPath = path.join(projectRoot, '.env.local');
const configuredHost = process.env.VYOM_DEV_API_HOST?.trim();
const DEFAULT_LOCAL_API_BASE_URL = 'http://localhost:5000/api/v1';

function isPrivateIpv4(address) {
  return (
    /^10\./.test(address) ||
    /^192\.168\./.test(address) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(address)
  );
}

function findPreferredIp() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const entries of Object.values(interfaces)) {
    for (const entry of entries || []) {
      if (entry.family !== 'IPv4' || entry.internal) continue;
      candidates.push(entry.address);
    }
  }

  return candidates.find(isPrivateIpv4) || candidates[0] || null;
}

const ip = findPreferredIp();
const apiHost = configuredHost || ip;

const existing = fs.existsSync(envLocalPath)
  ? fs.readFileSync(envLocalPath, 'utf8')
  : '';

const entries = new Map();

for (const line of existing.split(/\r?\n/)) {
  if (!line.trim() || line.trim().startsWith('#')) continue;
  const idx = line.indexOf('=');
  if (idx <= 0) continue;
  const key = line.slice(0, idx).trim();
  const value = line.slice(idx + 1);
  entries.set(key, value);
}

for (const key of [
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_ANON_KEY',
]) {
  if (!entries.has(key) && process.env[key]) {
    entries.set(key, process.env[key]);
  }
}

const currentApiUrl = entries.get('EXPO_PUBLIC_API_BASE_URL')?.trim();
const forceLanApi = process.env.VYOM_FORCE_LAN_API === '1';
const shouldUseLanApi = forceLanApi || Boolean(configuredHost);
const isLocalApiUrl = (value) => {
  if (!value) return false;

  try {
    const parsed = new URL(value);
    return (
      parsed.hostname === 'localhost'
      || parsed.hostname === '127.0.0.1'
      || /^10\./.test(parsed.hostname)
      || /^192\.168\./.test(parsed.hostname)
      || /^172\.(1[6-9]|2\d|3[0-1])\./.test(parsed.hostname)
      || parsed.hostname.endsWith('.local')
    );
  } catch {
    return false;
  }
};

if (shouldUseLanApi) {
  if (!apiHost) {
    console.warn('No external IPv4 address found. Skipping .env.local API URL update.');
    process.exit(0);
  }

  entries.set('EXPO_PUBLIC_API_BASE_URL', `http://${apiHost}:5000/api/v1`);
} else if (!currentApiUrl || !isLocalApiUrl(currentApiUrl)) {
  entries.set('EXPO_PUBLIC_API_BASE_URL', DEFAULT_LOCAL_API_BASE_URL);
} else {
  console.log(`Preserving API URL in ${envLocalPath}`);
}

const content = `${Array.from(entries.entries())
  .map(([key, value]) => `${key}=${value}`)
  .join('\n')}\n`;

if (content === existing) {
  console.log(`${envLocalPath} already uses ${entries.get('EXPO_PUBLIC_API_BASE_URL')}`);
  process.exit(0);
}

fs.writeFileSync(envLocalPath, content, 'utf8');
console.log(`Wrote ${envLocalPath} with ${entries.get('EXPO_PUBLIC_API_BASE_URL')}`);
