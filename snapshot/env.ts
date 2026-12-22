import { existsSync, readFileSync } from 'node:fs';

/** Load `.env` without overriding variables already in the process. */
export function loadEnv(path: string, env: NodeJS.ProcessEnv = process.env): void {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (!match) continue;
    const name = match[1]!;
    const raw = match[2]!;
    if (env[name] !== undefined || !raw) continue;
    env[name] = raw.replace(/^(['"])(.*)\1$/, '$2');
  }
}

/** Read one named secret. Empty strings count as missing. */
export function secret(name: string, env: NodeJS.ProcessEnv = process.env): string | undefined {
  const value = env[name]?.trim();
  return value ? value : undefined;
}
