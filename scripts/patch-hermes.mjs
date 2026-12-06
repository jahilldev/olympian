#!/usr/bin/env node
// Makes Hermes stream the model's reasoning on the session chat route, as it is thought.
// Usage: patch-hermes.mjs <hermes-agent directory>
// Hermes passes reasoning on live through its OpenAI-compatible routes but not through
// /api/sessions/<id>/chat/stream, which is the one Olympian reads: there a thought arrives only
// when it is finished, cut to 500 characters, or not at all. This hands that route the same
// callback, sending each piece as a `reasoning.delta` event. An update of Hermes puts its own
// file back, so `setup.sh` runs this every time; it changes nothing when the change is already
// there, and leaves the file alone, saying so, when Hermes has moved the lines it looks for.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MARKER = '# achilles: live reasoning';
const serverFile = join(process.argv[2] ?? '', 'gateway', 'platforms', 'api_server.py');

const CALLBACK_ANCHOR =
  '        def _commentary(text: str, *, already_streamed: bool = False) -> None:';
const CALLBACK = `        def _reasoning(text: str) -> None:  ${MARKER}
            if text:
                events.enqueue("reasoning.delta", {"message_id": message_id, "delta": text})

`;
const WIRING_ANCHOR =
  'tool_progress_callback=_tool_progress, interim_assistant_callback=_commentary,';
const WIRING = `${WIRING_ANCHOR} reasoning_callback=_reasoning,`;

if (!existsSync(serverFile)) {
  console.log(`patch-hermes: ${serverFile} not found; reasoning will not stream live`);
  process.exit(0);
}

const serverCode = readFileSync(serverFile, 'utf8');

if (serverCode.includes(MARKER)) {
  console.log('patch-hermes: already applied');
  process.exit(0);
}

const occurrences = (anchor) => serverCode.split(anchor).length - 1;

if (occurrences(CALLBACK_ANCHOR) !== 1 || occurrences(WIRING_ANCHOR) !== 1) {
  console.log(
    'patch-hermes: this version of Hermes has changed the lines this looks for; left as it is, and reasoning will not stream live',
  );
  process.exit(0);
}

writeFileSync(
  serverFile,
  serverCode
    .replace(CALLBACK_ANCHOR, `${CALLBACK}${CALLBACK_ANCHOR}`)
    .replace(WIRING_ANCHOR, WIRING),
);
console.log('patch-hermes: applied; restart the Hermes gateway for it to take effect');
