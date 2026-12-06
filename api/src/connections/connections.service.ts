import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { ChatService } from '../chat/chat.service.js';
import { parseSchema } from '../common/schema.utility.js';
import { HermesConfig } from '../hermes/hermes.config.js';
import { ConnectionsConfig } from './connections.config.js';
import {
  PROBE_FAILURES,
  PROFILE_CONFIG_FILE,
  type Connection,
  TOKEN_SUGGESTIONS,
  type ConnectionCreateInput,
  type ConnectionSuggestion,
  type ConnectionUpdateInput,
  type StoredConnection,
} from './connections.model.js';
import { storedConnectionsSchema } from './connections.schema.js';
import { ConnectionCatalogueQuery } from './query/connection-catalogue.hermes.js';
import { ConnectionProbeQuery } from './query/connection-probe.mcp.js';

/**
 * Outside services the assistant can use, each an MCP server reached by URL. The list is kept in
 * this server's data folder; Hermes reads it from its config, where a script writes it.
 */
@Injectable()
export class ConnectionsService {
  private readonly logger = new Logger(ConnectionsService.name);

  constructor(
    private readonly config: ConnectionsConfig,
    private readonly hermesConfig: HermesConfig,
    private readonly connectionProbe: ConnectionProbeQuery,
    private readonly connectionCatalogue: ConnectionCatalogueQuery,
    private readonly chat: ChatService,
  ) {}

  async list(): Promise<Connection[]> {
    const storedConnections = await this.readConnections();

    return storedConnections.map(({ name, url, token, askFirst, enabled }) => ({
      name,
      url,
      secured: Boolean(token),
      askFirst,
      enabled,
    }));
  }

  /** Services that connect with an address or a token and are not connected yet. */
  async suggestions(): Promise<ConnectionSuggestion[]> {
    const [storedConnections, catalogueEntries] = await Promise.all([
      this.readConnections(),
      this.connectionCatalogue.withoutSignIn(),
    ]);
    const connectedUrls = new Set(storedConnections.map((stored) => stored.url));

    return [...TOKEN_SUGGESTIONS, ...catalogueEntries].filter(
      (suggestion) => !connectedUrls.has(suggestion.url),
    );
  }

  /**
   * Connects a service, once it has answered as an MCP server.
   *
   * @throws ConflictException when the name is taken, or a reply is being written.
   * @throws BadRequestException when the service does not answer or refuses the token.
   */
  async add(input: ConnectionCreateInput): Promise<Connection[]> {
    const storedConnections = await this.readConnections();

    if (storedConnections.some((stored) => stored.name === input.name)) {
      throw new ConflictException('A connection already has that name');
    }

    this.refuseWhileBusy();

    const outcome = await this.connectionProbe.reach(input.url, input.token);

    if (outcome !== 'reachable') {
      throw new BadRequestException(PROBE_FAILURES[outcome]);
    }

    await this.writeConnections([...storedConnections, { ...input, enabled: true }]);

    return this.list();
  }

  /**
   * Switches a connection on or off, or changes whether it asks before a tool that can change
   * something. Hermes does the asking: a server it is told not to trust has every such call
   * approved first.
   *
   * @throws NotFoundException when no connection has that name.
   * @throws ConflictException when a reply is being written.
   */
  async update(name: string, change: ConnectionUpdateInput): Promise<Connection[]> {
    const storedConnections = await this.readConnections();

    if (!storedConnections.some((stored) => stored.name === name)) {
      throw new NotFoundException('Connection not found');
    }

    this.refuseWhileBusy();
    await this.writeConnections(
      storedConnections.map((stored) => (stored.name === name ? { ...stored, ...change } : stored)),
    );

    return this.list();
  }

  /**
   * @throws NotFoundException when no connection has that name.
   * @throws ConflictException when a reply is being written.
   */
  async remove(name: string): Promise<Connection[]> {
    const storedConnections = await this.readConnections();

    if (!storedConnections.some((stored) => stored.name === name)) {
      throw new NotFoundException('Connection not found');
    }

    this.refuseWhileBusy();
    await this.writeConnections(storedConnections.filter((stored) => stored.name !== name));

    return this.list();
  }

  /** Hermes connects to its services when it starts, and a restart ends any reply in progress. */
  private refuseWhileBusy(): void {
    if (this.chat.isBusy()) {
      throw new ConflictException('Wait for the reply being written to finish');
    }
  }

  private async readConnections(): Promise<StoredConnection[]> {
    const fileText = await readFile(this.config.connectionsFile, 'utf8').catch(() => '[]');
    const [storedConnections] = parseSchema(storedConnectionsSchema, JSON.parse(fileText));

    return storedConnections ?? [];
  }

  private async writeConnections(storedConnections: StoredConnection[]): Promise<void> {
    await mkdir(dirname(this.config.connectionsFile), { recursive: true });
    await writeFile(this.config.connectionsFile, JSON.stringify(storedConnections, null, 2), {
      mode: 0o600,
    });
    await promisify(execFile)(process.execPath, [
      this.config.applyScript,
      join(this.hermesConfig.home, PROFILE_CONFIG_FILE),
      this.config.connectionsFile,
    ]);
    await promisify(execFile)('systemctl', ['--user', 'restart', this.config.gatewayUnit]).catch(
      (error: Error) =>
        this.logger.warn(`The gateway did not restart, so the change waits: ${error.message}`),
    );
  }
}
