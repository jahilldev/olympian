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
  OWN_CLIENT_MISSING,
  OWN_CLIENT_SERVICES,
  PROBE_FAILURES,
  SIGN_IN_REDIRECT_PORT,
  PROFILE_CONFIG_FILE,
  SIGN_IN_QUIET_POLL_MS,
  type Connection,
  TOKEN_SUGGESTIONS,
  type ConnectionCreateInput,
  type ConnectionSuggestion,
  type ConnectionUpdateInput,
  type SignIn,
  type SignInStartInput,
  type StoredConnection,
} from './connections.model.js';
import { storedConnectionsSchema } from './connections.schema.js';
import { needsOwnClient } from './connections.utility.js';
import { ConnectionCatalogueQuery } from './query/connection-catalogue.hermes.js';
import { ConnectionSignInMutation, type SignInAttempt } from './query/connection-sign-in.hermes.js';
import { ConnectionSignOutMutation } from './query/connection-sign-out.hermes.js';
import { ConnectionProbeQuery } from './query/connection-probe.mcp.js';

/**
 * Outside services the assistant can use, each an MCP server reached by URL. The list is kept in
 * this server's data folder; Hermes reads it from its config, where a script writes it.
 */
@Injectable()
export class ConnectionsService {
  private readonly logger = new Logger(ConnectionsService.name);

  /** Sign-ins begun and not yet looked at since they ended, by the name of the connection. */
  private readonly signIns = new Map<string, { attempt: SignInAttempt; state: SignIn }>();

  constructor(
    private readonly config: ConnectionsConfig,
    private readonly hermesConfig: HermesConfig,
    private readonly connectionProbe: ConnectionProbeQuery,
    private readonly connectionCatalogue: ConnectionCatalogueQuery,
    private readonly connectionSignIn: ConnectionSignInMutation,
    private readonly connectionSignOut: ConnectionSignOutMutation,
    private readonly chat: ChatService,
  ) {}

  async list(): Promise<Connection[]> {
    const storedConnections = await this.readConnections();

    return storedConnections.map(({ name, url, token, askFirst, enabled, signIn }) => ({
      name,
      url,
      secured: Boolean(token),
      askFirst,
      enabled,
      signIn,
    }));
  }

  /** Services that connect with an address, a token or a sign-in and are not connected yet. */
  async suggestions(): Promise<ConnectionSuggestion[]> {
    const [storedConnections, catalogueEntries] = await Promise.all([
      this.readConnections(),
      this.connectionCatalogue.connectable(),
    ]);
    const connectedUrls = new Set(storedConnections.map((stored) => stored.url));

    return [...OWN_CLIENT_SERVICES, ...TOKEN_SUGGESTIONS, ...catalogueEntries].filter(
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

    await this.writeConnections([...storedConnections, { ...input, enabled: true, signIn: false }]);

    return this.list();
  }

  /**
   * Connects a service no token was given for. The service itself says what it needs: one that
   * answers is connected at once, and one that refuses is signed in to through a browser. Hermes
   * runs the sign-in and keeps the grant; the connection is added when the service has allowed
   * it, at the first moment no reply is being written, since adding it restarts Hermes.
   *
   * @throws ConflictException when the name is taken, or the service needs nothing and a reply
   *   is being written.
   * @throws BadRequestException when nothing answers at the address, or the service takes a
   *   registered client and none was given.
   */
  async startSignIn(input: SignInStartInput): Promise<SignIn> {
    const storedConnections = await this.readConnections();

    if (storedConnections.some((stored) => stored.name === input.name)) {
      throw new ConflictException('A connection already has that name');
    }

    if (!input.client && needsOwnClient(input.url, OWN_CLIENT_SERVICES)) {
      throw new BadRequestException(OWN_CLIENT_MISSING);
    }

    // A service that takes a registered client answers a stranger too, and asks who is calling
    // only when a tool is used: asking it first would find nothing to sign in to.
    const probeOutcome = input.client ? 'refused' : await this.connectionProbe.reach(input.url);

    if (probeOutcome === 'unreachable') {
      throw new BadRequestException(PROBE_FAILURES.unreachable);
    }

    if (probeOutcome === 'reachable') {
      this.refuseWhileBusy();
      await this.writeConnections([
        ...storedConnections,
        { ...input, enabled: true, signIn: false },
      ]);

      return { name: input.name, authUrl: null, status: 'approved', error: null };
    }

    this.signIns.get(input.name)?.attempt.cancel();

    const attempt = await this.connectionSignIn.begin(
      input.name,
      input.url,
      input.client ? { ...input.client, redirectPort: SIGN_IN_REDIRECT_PORT } : null,
    );
    const state: SignIn = {
      name: input.name,
      authUrl: attempt.authUrl,
      status: 'pending',
      error: null,
    };

    this.signIns.set(input.name, { attempt, state });
    void attempt.outcome.then(async (outcome) => {
      if (this.signIns.get(input.name)?.attempt !== attempt) {
        return;
      }

      if (!outcome.approved) {
        Object.assign(state, { status: 'failed', error: outcome.error });

        return;
      }

      await this.addSignedIn(input);
      state.status = 'approved';
    });

    return state;
  }

  /** @throws NotFoundException when no sign-in was begun under that name. */
  signIn(name: string): SignIn {
    const signIn = this.signIns.get(name);

    if (!signIn) {
      throw new NotFoundException('Sign-in not found');
    }

    return signIn.state;
  }

  /**
   * Passes on the address the browser was sent back to. The service sends it to this machine,
   * which a browser on a phone cannot reach, so the person copies it across instead.
   *
   * @throws NotFoundException when no sign-in was begun under that name.
   */
  sendSignInRedirect(name: string, url: string): SignIn {
    const signIn = this.signIns.get(name);

    if (!signIn) {
      throw new NotFoundException('Sign-in not found');
    }

    signIn.attempt.sendRedirect(url);

    return signIn.state;
  }

  /**
   * Gives up a sign-in, or clears one that has ended. One that never began is left alone. One
   * given up part-way has what Hermes kept for it forgotten: that holds the client's secret.
   */
  async cancelSignIn(name: string): Promise<void> {
    const signIn = this.signIns.get(name);

    if (!signIn) {
      return;
    }

    signIn.attempt.cancel();
    this.signIns.delete(name);

    if (signIn.state.status === 'pending') {
      await this.connectionSignOut.forget(name);
    }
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

    if (storedConnections.some((stored) => stored.name === name && stored.signIn)) {
      await this.connectionSignOut.forget(name);
    }

    await this.writeConnections(storedConnections.filter((stored) => stored.name !== name));

    return this.list();
  }

  private async addSignedIn(input: SignInStartInput): Promise<void> {
    while (this.chat.isBusy()) {
      await new Promise((resolve) => setTimeout(resolve, SIGN_IN_QUIET_POLL_MS));
    }

    const storedConnections = await this.readConnections();

    await this.writeConnections([
      ...storedConnections.filter((stored) => stored.name !== input.name),
      { ...input, enabled: true, signIn: true },
    ]);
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
