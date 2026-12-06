#!/usr/bin/env node
// Writes the services connected in the app into a Hermes config as its `mcp_servers`.
// Usage: apply-connections.mjs <config.yaml> <connections.json>
// Hermes rewrites its config when it saves a setting of its own, which drops the marker comment
// and can leave keys after the block, so the block is found by its key, wherever it now sits,
// and written again at the end. `setup.sh` runs this after rendering the config, and the server
// after each change.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const MARKER = '# ── Connections, from data/connections.json (scripts/apply-connections.mjs) ──';
// The same port as SIGN_IN_REDIRECT_PORT in the server's connections model.
const REDIRECT_PORT = 8976;
const [configFile, connectionsFile] = process.argv.slice(2);

const connections = existsSync(connectionsFile)
  ? JSON.parse(readFileSync(connectionsFile, 'utf8'))
  : [];

/** The config without its `mcp_servers` key: that line and the indented lines beneath it. */
function withoutServers(configText) {
  const keptLines = [];
  let insideServers = false;

  for (const line of configText.split('\n')) {
    if (line === MARKER) {
      continue;
    }

    if (/^mcp_servers:/.test(line)) {
      insideServers = true;
    } else if (insideServers && /^\S/.test(line)) {
      insideServers = false;
    }

    if (!insideServers) {
      keptLines.push(line);
    }
  }

  return keptLines.join('\n').trimEnd();
}

const ownConfig = withoutServers(readFileSync(configFile, 'utf8'));

// JSON strings are valid YAML double-quoted scalars, so nothing in a name, URL or token can
// break out of its value.
const serverBlock = (connection) =>
  [
    `  ${JSON.stringify(connection.name)}:`,
    `    url: ${JSON.stringify(connection.url)}`,
    `    enabled: ${connection.enabled !== false}`,
    // Hermes asks before a server it is told not to trust uses a tool that can change something.
    ...(connection.askFirst === false ? [] : ['    trust: untrusted']),
    // Signed in to through Hermes, which keeps the grant in the profile and renews it.
    ...(connection.signIn ? ['    auth: oauth'] : []),
    // A client registered by hand, for a service that will not register Hermes itself. The port
    // is the one in the return address that was registered with it.
    ...(connection.client
      ? [
          '    oauth:',
          `      client_id: ${JSON.stringify(connection.client.id)}`,
          `      client_secret: ${JSON.stringify(connection.client.secret)}`,
          `      redirect_port: ${REDIRECT_PORT}`,
          '      redirect_host: localhost',
        ]
      : []),
    // Hermes tries the older handshake first and stays with it when a server answers; one that
    // only confirms with a client of the newer protocol has to be asked that way from the start.
    ...(connection.protocol ? [`    protocol: ${JSON.stringify(connection.protocol)}`] : []),
    ...(connection.token
      ? ['    headers:', `      Authorization: ${JSON.stringify(`Bearer ${connection.token}`)}`]
      : []),
  ].join('\n');

const block =
  connections.length > 0
    ? `\n\n${MARKER}\nmcp_servers:\n${connections.map(serverBlock).join('\n')}`
    : '';

writeFileSync(configFile, `${ownConfig}${block}\n`, { mode: 0o600 });
