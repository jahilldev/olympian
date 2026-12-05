#!/usr/bin/env node
// Prints a template with each ${NAME} replaced by that environment variable.
// Fails on a name with no value, so a typo in .env stops setup instead of reaching Hermes.
import { readFileSync } from 'node:fs';

const template = readFileSync(process.argv[2], 'utf8');
const missing = new Set();

const rendered = template.replace(/\$\{([A-Z_]+)\}/g, (placeholder, name) => {
  if (!process.env[name]) {
    missing.add(name);
  }

  return process.env[name] ?? placeholder;
});

// Comment lines may mention ${NAME} as documentation; only a placeholder left in a setting matters.
const unresolved = [...missing].filter((name) =>
  rendered.split('\n').some((line) => !line.trim().startsWith('#') && line.includes(`\${${name}}`)),
);

if (unresolved.length > 0) {
  console.error(`Missing in .env: ${unresolved.join(', ')}`);
  process.exit(1);
}

process.stdout.write(rendered);
