#!/usr/bin/env node
// Writes whether the model rereads earlier turns' thinking into a Hermes config.
// Usage: apply-thinking.mjs <config.yaml> <thinking.json>
// The setting lives in the request Hermes sends to the local model server
// (providers.custom.extra_body.chat_template_kwargs.preserve_thinking), which hermes/config.yaml
// writes as false. Hermes rewrites its config when it saves a setting of its own and moves keys,
// so the line is found by its key. `setup.sh` runs this after rendering the config, and the
// server after each change.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const KEY_LINE = /^([ \t]+preserve_thinking:)[ \t]*\S+[ \t]*$/m;
const [configFile, thinkingFile] = process.argv.slice(2);

const keepEarlierThinking = existsSync(thinkingFile)
  ? JSON.parse(readFileSync(thinkingFile, 'utf8')).keepEarlierThinking === true
  : false;
const configText = readFileSync(configFile, 'utf8');

if (!KEY_LINE.test(configText)) {
  console.error(`${configFile} has no preserve_thinking setting: run ./setup.sh to render it.`);
  process.exit(1);
}

writeFileSync(configFile, configText.replace(KEY_LINE, `$1 ${keepEarlierThinking}`), {
  mode: 0o600,
});
