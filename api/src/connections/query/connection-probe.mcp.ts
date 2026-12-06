import { Injectable } from '@nestjs/common';
import {
  MCP_PROTOCOL_VERSION,
  PROBE_TIMEOUT_MS,
  REFUSED_STATUSES,
  type ProbeOutcome,
} from '../connections.model.js';

@Injectable()
export class ConnectionProbeQuery {
  /** Asks a service to start an MCP session, the way Hermes will, and says how it answered. */
  async reach(url: string, token?: string) {
    const response = await globalThis
      .fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json, text/event-stream',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: {
            protocolVersion: MCP_PROTOCOL_VERSION,
            capabilities: {},
            clientInfo: { name: 'olympian', version: '1' },
          },
        }),
        signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      })
      .catch(() => null);

    return this.normaliseResponse(response);
  }

  private normaliseResponse(response: Response | null): ProbeOutcome {
    if (response?.ok) {
      return 'reachable';
    }

    return response && REFUSED_STATUSES.includes(response.status) ? 'refused' : 'unreachable';
  }
}
