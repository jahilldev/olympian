# Project conventions

Guidance for anyone, human or AI, changing this repository.

## What Achilles owns, and what it does not

Achilles is a harness over the Hermes Agent gateway. Hermes owns the conversations, the tools,
the memory, the scheduler and the model; Achilles reads and changes them through Hermes' API
server and never keeps a copy.

| What                                                               | Owner                                                                                                                                                                                                                                                                                                    | Read through                                                                                |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Sessions and their messages                                        | Hermes (`state.db`)                                                                                                                                                                                                                                                                                      | `chat/query/*.hermes.ts`                                                                    |
| Searching messages, and going back to one                          | Hermes' storage, through the Achilles plugin (`hermes/plugins/achilles`)                                                                                                                                                                                                                                 | `MessageSearchQuery`, `MessageRewindMutation`                                               |
| An approval a run is waiting on                                    | Hermes; `ChatService` holds it while the run is held                                                                                                                                                                                                                                                     | The `approval` run event                                                                    |
| Scheduled jobs, and when they run                                  | Hermes (`cron/jobs.json`)                                                                                                                                                                                                                                                                                | `schedule/query/*.hermes.ts`                                                                |
| What a job's run produced                                          | Hermes (`cron/output/<job>/<time>.md`)                                                                                                                                                                                                                                                                   | `ScheduleService.listRuns`                                                                  |
| What changed, for every open copy of the app                       | `ChatService`, which announces it as it happens                                                                                                                                                                                                                                                          | `GET /api/chat/sessions/changes` (server-sent events), read through `useChatChanges`        |
| The machine's memory and graphics load                             | Linux (`/proc/meminfo`, the AMD driver's files under `/sys/class/drm`)                                                                                                                                                                                                                                   | `GET /api/health/load`                                                                      |
| How each reply went: speed, tokens, time                           | `UsageService` (`data/reply-stats.json`), since Hermes keeps totals for a session only                                                                                                                                                                                                                   | `stats` on the answer in `GET /api/chat/sessions/:id`                                       |
| A reply while it is being written                                  | `ChatService`, which holds the connection to Hermes                                                                                                                                                                                                                                                      | `GET /api/chat/sessions/:id/run`                                                            |
| What is remembered between chats                                   | Hermes (`memories/MEMORY.md`, `USER.md`)                                                                                                                                                                                                                                                                 | `MemoryService`                                                                             |
| Installed skills                                                   | Hermes                                                                                                                                                                                                                                                                                                   | `skills/query/*.hermes.ts`                                                                  |
| Files in the workspace                                             | The sandbox's workspace (`WORKSPACE_DIR`)                                                                                                                                                                                                                                                                | `FilesService`                                                                              |
| Projects: which chat is in which, and what a project's chats share | `ProjectsService` (`data/projects.json`); the notes are the project's `NOTES.md` in the workspace, which the assistant writes itself. Hermes has no projects, so they reach it only as each turn's `instructions`                                                                                        | `GET /api/projects`, `projectId` on a session; `ProjectsService.instructionsFor(sessionId)` |
| Which models exist and are loaded                                  | The model server (Lemonade)                                                                                                                                                                                                                                                                              | `model/query/*.server.ts`                                                                   |
| Which model answers a chat                                         | Hermes: the lock each message sends with its model                                                                                                                                                                                                                                                       | `SessionChatMutation.stream`                                                                |
| How the assistant is told to be                                    | `CharacterService` (`data/SOUL.md`, copied to the profile's `SOUL.md`)                                                                                                                                                                                                                                   | `GET /api/character`                                                                        |
| Which services it can use as tools, and whether each asks first    | `ConnectionsService` (`data/connections.json`), written into the profile's `mcp_servers` by `scripts/apply-connections.mjs`. Hermes does the asking: a server marked `trust: untrusted` has every call that can change something approved first, through the same approval a command waits on            | `GET /api/connections`                                                                      |
| Which services are suggested                                       | Hermes' catalogue (`optional-mcps/`), through the plugin's `connectors` command; the few that connect with a token and are not in it are `TOKEN_SUGGESTIONS`                                                                                                                                             | `GET /api/connections/suggestions`                                                          |
| Who is signed in to a service that signs in through a browser      | Hermes (the profile's token store). The plugin's `sign-in` and `sign-out` commands run Hermes' own sign-in; Achilles keeps only that the connection signs in (`signIn`), never a token                                                                                                                   | `ConnectionSignInMutation`, `ConnectionSignOutMutation`                                     |
| What waits on the person                                           | The module that owns each kind: `ChatService` (approvals), `FlowsService` (go-aheads, failed runs). `InboxService` gathers them and keeps nothing                                                                                                                                                        | `GET /api/inbox`                                                                            |
| What was done outside the sandbox, and what was allowed            | `ActivityService` (`data/activity.json`), noted by `ChatService` as a reply uses a connected service's tool or an approval is answered. A scheduled job runs inside Hermes, so the plugin's `post_tool_call` hook reports its uses to `POST /api/activity/hooks/job-tool`, let in by `HermesPluginGuard` | `GET /api/activity`                                                                         |
| What a flow's run cost                                             | `UsageService`: the sum of what the replies in the run's chat were charged. A run stores no figure of its own                                                                                                                                                                                            | `runCosts` and `monthCost` on a flow                                                        |
| A sign-in client registered by hand (Google)                       | `ConnectionsService` (`data/connections.json`, with its secret), written into the profile's `mcp_servers.<name>.oauth`; Hermes runs the sign-in with it. Which services need one, and what each asks for, is `OWN_CLIENT_SERVICES`                                                                       | `client` on a suggestion                                                                    |
| Which release of a repository a flow has already seen              | `FlowsService` (`data/flow-releases.json`)                                                                                                                                                                                                                                                               | `FlowsService.checkReleases`                                                                |
| Speech to text and text to speech                                  | The model server                                                                                                                                                                                                                                                                                         | `voice/query/*.server.ts`                                                                   |
| Which devices are notified                                         | `NotifyService` (`data/push-subscriptions.json`)                                                                                                                                                                                                                                                         | `NotifyService.send`                                                                        |
| Model, tools, sandbox, search                                      | `hermes/config.yaml` and `.env`, rendered by `setup.sh`                                                                                                                                                                                                                                                  | Hermes                                                                                      |

Before adding a feature, check whether Hermes already has it. A database, a queue, a prompt or
a tool in this repository is a sign that something Hermes owns is being rebuilt. The one piece
of state the server holds is the run in progress, and only because Hermes interrupts a run when
its client disconnects and a phone disconnects all the time.

What Hermes' API server does not offer is added to Hermes, not rebuilt here: the plugin in
`hermes/plugins/achilles` registers `hermes -p achilles achilles <command>`, which uses Hermes'
own storage interface and prints one line of JSON. `HermesService.command` runs it. A new need
of that kind is a new command there, never a second reader of `state.db`.

## Server modules (`api/src/<module>/`)

A module has at most one file of each kind, and each holds only what fits it:

| File                  | Contains                                                                    |
| --------------------- | --------------------------------------------------------------------------- |
| `<module>.module.ts`  | The `@Module` registration. Wiring only.                                    |
| `<module>.service.ts` | The one `@Injectable()` service class. No helpers below it.                 |
| `<module>.utility.ts` | Pure functions. No types, no constants.                                     |
| `<module>.model.ts`   | Types, interfaces and constants. No functions.                              |
| `<module>.schema.ts`  | Zod schemas: request bodies, responses, and the shapes Hermes returns.      |
| `<module>.dto.ts`     | `createZodDto` classes built from the schemas, for controllers and OpenAPI. |
| `<module>.config.ts`  | The module's environment variables, as getters over `ConfigService`.        |

- **Controllers live in `controllers/`, one file per surface**, named for who calls it:
  `app.controller.ts` is the PWA's data API behind `AccessGuard`; `public.controller.ts` is
  open; `hook.controller.ts` is called by other programs, which have no login, and lets each
  in by the key in its address. The class is `<Module><Surface>Controller`. One guard per file.
- **Calls to Hermes live in `query/`, one class per operation**, in `<name>.hermes.ts`:
  `<Name>Query` reads, `<Name>Mutation` writes. Each has a `private normaliseResponse` that
  maps Hermes' response to what the service uses; operations share a class only when they share
  that normaliser. All of them call through `HermesService`, by its API or by a plugin
  command. A call to the model server itself, which Hermes does not relay, has the same shape
  in `<name>.server.ts`, a call to an MCP server in `<name>.mcp.ts`, and a call to GitHub in
  `<name>.github.ts`.
- **Hermes rewrites its `config.yaml`** when it saves a setting of its own: comments go and
  keys move. Anything this repository writes there after setup is found by its key, never by a
  marker or a position (`scripts/apply-connections.mjs`).
- **A change that restarts the gateway is refused while a reply is being written**
  (`ChatService.isBusy`), since the restart would end it. Tests name a unit that does not
  exist in `HERMES_GATEWAY_UNIT`, so they never restart the real one.
- **A path the assistant is given is the path it sees.** The sandbox mounts the workspace at
  `/workspace`, so a file is named to it through `FilesService.agentPath`, and a path in its
  reply is mapped back with `FilesService.mentioned`. Nothing else builds either form.
- **A request's shape is defined once**, as a Zod schema. The controller takes its DTO; the
  service takes the type inferred from the same schema, declared in `<module>.model.ts`.
- **Parse with `parseSchema`** (`common/schema.utility.ts`), never `safeParse` directly. A
  Hermes response that does not fit is logged and treated as empty.
- **Validation is global**: `AppModule` registers `ZodValidationPipe` once. Never add
  `@UsePipes` to a controller or a route; it would validate twice.
- **Data routes are under `/api/`** and document their response with `@ApiOkResponse`. Run
  `npm run build` after changing a route or DTO: it rewrites `openapi/schema.json`, which is
  committed.

## The app (`app/src/`)

```
app.client.tsx              ← entry: routes, composed into the shell
service.ts                  ← the typed openapi-fetch client, one function per operation
model.ts                    ← types (derived from the generated schema) and constants
hooks/use-<name>.ts         ← state and effects
utility/<name>.ts           ← pure functions, tested beside them
components/<Name>/index.tsx ← one component per directory; a child sits beside it
```

- **Hooks decide; components draw.** A component renders the props it is given and holds no
  fetching of its own. A decision with more than two outcomes is a named utility with a test
  (`applyRunEvent`, `pushState`, `toolLabel`).
- **Every call to the server goes through `service.ts`.** Types come from the generated
  `schema.d.ts`, never redeclared. Five calls are plain `fetch`, since OpenAPI describes none
  of them: the run stream, a file's bytes, a multipart upload, a recording sent to be
  transcribed, and the audio of a reply read aloud.
- **A reply is drawn from one model, live or stored.** `WorkEntry` is a thought, a tool or
  words written on the way, in the order they happened. A run's events build them
  (`applyRunEvent`), stored messages are folded into them (`conversationTurns`), and
  `WorkBlocks` draws both, so a reply reads the same while it is written, after a reload half
  way through, and opened from its folded log afterwards.
- **Another device's change arrives as an announcement, never as data.** A hook that holds
  server state listens with `useChatChanges` and reads again through `service.ts`.
- **Colours are the tokens in `styles.css`** (`bg-surface`, `text-muted`, `text-accent`), which
  carry light and dark. No raw colour values in components.

## Naming, branching and comments

- A name says what the value is: `storedSession`, `finishedJobs`, `toolsSinceLastReply`, not
  `data`, `result`, `item`.
- No nested ternaries, and no decision with more than two outcomes in one. Use early returns or
  a named utility.
- A function takes at most three parameters; more become an options object. Constructors are
  exempt: their parameters are injected dependencies.
- Comments say why, never what. Write one only for a hidden constraint, a subtle invariant or a
  deliberate departure from the obvious. Public service and query methods carry a JSDoc block.

## Checks

`npm test`, `npm run lint` and `npm run check` must pass. Tests sit beside the code
(`*.spec.ts` in the server, `*.test.ts` in the app); `api/test/app.e2e-spec.ts` runs the whole
server against a stub Hermes whose responses follow Hermes' source. Never skip git hooks.
