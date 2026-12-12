# <img src="assets/logo.svg" alt="" width="50" valign="middle" /> Olympian

A personal assistant you talk to from your phone. It answers questions, searches the web, uses
a browser, writes and runs small scripts, and does things on a schedule, on a model that runs
on your own machine.

Olympian is a thin layer over [Hermes Agent](https://github.com/NousResearch/hermes-agent).
Hermes does the thinking and the work: the conversations, the tools, the memory and the
scheduler are all its own. Olympian adds what Hermes does not have: an app for a phone, replies
that keep being written while the phone is locked, and a notification when one is ready.

In the app you can:

- chat, with images and files attached, by typing or by voice, and have a reply read aloud;
  the listening and the speaking are done by the model server, so neither leaves your machine
- ask for pictures and see them in the reply: ones it found on the web, and ones it saved or
  made, each where the answer put it
- change a message you sent, or have a reply written again; the chat goes back to that point
- let it know roughly where your phone is, when you turn that on
- answer from the chat or from a notification when it asks before running a risky command
- share a link, some text or a file to it from another app on Android
- add a note to a reply while it is being written, or stop it
- watch a reply arrive in order, each search and step where it happened, then fold into one
  line above the answer; open it to see the reasoning and each tool it used
- use it on two devices at once: a chat started or answered on one appears on the other
- search chats and the messages in them, and rename, pin, duplicate and delete chats
- choose how each message is answered: quickly without thinking first, thoroughly, or as
  research that reads the sources and saves a report
- see how full the model's context is in a chat, as a ring beside the message box, and make
  the chat shorter from it: its earlier turns are replaced with a summary the model writes, quickly or, at about
  three times the wait, thoroughly. A chat that is six tenths full when a reply ends is made
  shorter by itself, and a message sent meanwhile is answered as soon as that is done
- build flows: a few steps the assistant works through one after another, started by hand, by
  asking for it in a chat, by a task or watch, by a new release of a public GitHub repository, by
  another program calling the flow's own address, or by another flow, with the result sent to your
  phone, kept as a file or handed to the next flow, at once or after your go-ahead. A flow cannot
  be saved to lead back to itself, and no more than five run in a row. A flow is a stack
  of cards to edit, and the same stack shows a run live, step by step, with a way into its
  chat and a Stop. Flows can belong to a project, whose instructions and notes their runs are told
- send harder work to the cloud: save an OpenRouter key in Settings, search its models and
  shortlist a few, and they are offered beside the local ones, always in a group of their own,
  for a chat, a task, a watch or a flow step. A reply from one shows about what it cost. What
  such a model is sent, the chat so far included, leaves this machine; everything else stays
  local. The key is kept in `data/cloud.json`, readable by this user only
- schedule tasks, limit how many times one runs, give it skills to load, and start a chat
  about what a run produced
- have it watch something, such as a price, a page or a release: it checks on a schedule,
  keeps what it found in the workspace, and tells you only when that changes
- keep a project: chats that share instructions, which you write or a chat proposes
  for you to approve, a folder of their own in the
  workspace, and notes the assistant adds to by itself, so a new chat in the project already
  knows what the earlier ones decided
- browse, upload, download and delete the files in its workspace, and open a file a reply or
  a scheduled run wrote straight from that reply, and the chat that wrote a file from the
  file; scripts open with their lines numbered and
  coloured, tables as tables, and PDFs and images in the page
- read replies and files with pictures in even collages and YouTube, Vimeo and video files
  that play in the page; a picture from the web is kept once as a small copy in its project's
  `images` folder (or `images/` at the workspace root), so it loads fast and outlives its page,
  and a Markdown file a project's chat writes is pointed at those copies
- see which model is loaded and choose the one that answers
- see how many tokens each day and each chat has used, and under each reply how fast it was
  written, how many tokens it took and how long
- stop a long reply from its notification
- read and edit what it remembers between chats, and see the skills it has
- rewrite its character: how it is told to be
- connect services as tools, each an MCP server at an address: pick one of the suggestions, which
  come from Hermes' catalogue, or give an address and a token. A service asks you before it uses
  a tool that can change something unless you tell it not to, and can be switched off without
  being removed. A service that signs you in through a
  browser is connected from the same page: the app opens its sign-in page, and when the sign-in
  ends on an address that does not load, which it does on a phone, you paste that address back
- connect Gmail and Google Calendar through Google's own servers. Google registers no assistant
  by itself, so the page walks you through making a sign-in client in Google's console, once
  for both; reading mail and calendar then goes ahead, and sending, changing or deleting asks
- see what is waiting on you in one place: a reply stopped until you allow something, a flow
  waiting for your go-ahead, and a flow whose last run failed. The menu shows how many there
  are, and a go-ahead can be given or skipped from its notification
- give a flow's step a condition in plain words, such as "the price has dropped": the flow ends
  there, without sending anything on, when it does not hold. A step can also name a second
  model to try once more with when it fails, so a step can start on the local model and fall
  back to a cloud one
- see about what each run of a flow cost, and what its runs have cost this month, when a cloud
  model did the work. Only the twenty runs that are kept are counted
- move a chat into a project or out of one, and drag a flow's steps into another order
- read a record of what it did outside its sandbox: each use of a connected service, by a chat
  or by a scheduled task, and each command it asked about, with how you answered
- watch the machine's memory and graphics card live, see whether each service is running, and
  what was last logged as wrong

```
 phone (PWA) ──HTTPS, Tailscale──▶ Olympian server ──▶ Hermes gateway ──▶ model server
                                    127.0.0.1:3040      127.0.0.1:8642     (Lemonade)
                                                              │
                                                              ├─▶ sandbox container (commands, scripts)
                                                              ├─▶ web search, web fetch
                                                              └─▶ Camofox browser
```

## Install

On Linux with systemd, Node.js 22 and, for the default sandbox, Docker Engine (the `docker-ce` package, with this user in the `docker` group):

```bash
git clone git@github.com:jahilldev/olympian.git && cd olympian
./setup.sh
```

The script is the whole installation, and is safe to run again after any change:

1. Creates `.env` from `.env.example` and generates the keys it needs.
2. Builds the server and the app.
3. Installs Hermes if it is missing, and writes its `olympian` profile from `hermes/`. It also
   changes one file of Hermes itself (`scripts/patch-hermes.mjs`) so that the model's reasoning
   reaches the app as it is thought; an update of Hermes undoes that, so run `./setup.sh` again
   after one.
4. Installs two user services, `hermes-gateway-olympian` and `olympian`, that start at boot.
5. Checks that the server and Hermes answer, and publishes the app to your tailnet.

It ends by printing the address to open on your phone. Add it to the home screen, then turn on
notifications under Settings.

To update: `git pull && ./setup.sh`.

## Settings

Everything is in `.env`; run `./setup.sh` after changing it.

| Setting                                                                 | What it decides                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `MODEL_URL`, `MODEL_NAME`, `MODEL_KEY`                                  | The OpenAI-compatible model server. The defaults are Lemonade's.                                                                                                                                                                                                                                                                                                                                                                           |
| `MODEL_CONTEXT`                                                         | The context window the model is loaded with. Hermes needs at least 64,000 tokens.                                                                                                                                                                                                                                                                                                                                                          |
| `TERMINAL_BACKEND`                                                      | `docker` runs commands in one long-lived container that sees only `WORKSPACE_DIR`. `local` runs them as you.                                                                                                                                                                                                                                                                                                                               |
| `SANDBOX_IMAGE`                                                         | The image the sandbox container runs. Setup downloads it, so the first command does not wait for it.                                                                                                                                                                                                                                                                                                                                       |
| `DOCKER_HOST`                                                           | The Docker the sandbox runs in, for setup and the gateway alike. Docker Engine by default: it starts at boot, as the gateway does, whereas Docker Desktop starts only when someone logs in, and a scheduled run before then finds no sandbox.                                                                                                                                                                                              |
| `WORKSPACE_DIR`                                                         | The folder the assistant works in, shared with the sandbox as `/workspace`.                                                                                                                                                                                                                                                                                                                                                                |
| `SEARCH_BACKEND`                                                        | `ddgs` (DuckDuckGo) needs no key; setup installs it, and Hermes falls back to its own free search when DuckDuckGo returns nothing. `tavily` needs `TAVILY_API_KEY` (1,000 free searches a month) and is the dependable choice.                                                                                                                                                                                                             |
| `SEARXNG_URL`, `SEARXNG_IMAGE`                                          | With `SEARCH_BACKEND=searxng`, the SearXNG that is searched: private, and without a key. When the address is on this machine and nothing answers there, setup runs one in Docker, published on loopback only, with its settings in `data/searxng/`.                                                                                                                                                                                        |
| `BACKUP_DIR`, `BACKUP_KEEP`                                             | Where the nightly backup is saved (03:30, or when the machine is next on) and how many are kept. Empty `BACKUP_DIR` turns it off.                                                                                                                                                                                                                                                                                                          |
| `CAMOFOX_URL`                                                           | A running [Camofox](https://github.com/jo-inc/camofox-browser) server for the browser tools. Empty turns them off.                                                                                                                                                                                                                                                                                                                         |
| `MODEL_PROMPT_CACHE_MB`                                                 | The most ordinary memory the model server may use to keep past prompts ready. llama.cpp's own limit is 8 GB, which a few long chats fill. A conversation set down while another chat is answered is kept only if it fits, at about 33 MiB for each 1,000 tokens, so 4096 keeps one of up to about 120,000 tokens. Setup writes it into Lemonade's llama.cpp arguments; it applies when the model next loads.                               |
| `MODEL_SLOTS`                                                           | How many conversations the model server answers at once, each keeping its own place: with 3, the default, a scheduled task and a watch can run beside the chat you are in, and none reads its conversation again afterwards. Each slot takes about 4 GB of GPU memory for a 131,072-token window. Setup writes it into Lemonade's llama.cpp arguments, with a context of the window times the slots; it applies when the model next loads. |
| `MODEL_PRESENCE_PENALTY`                                                | How much the model is held back from words it has already used, from 0 to 2: Qwen's card gives it as the way to stop endless repetition, and a higher value can mix languages and answer slightly worse. 1.0 by default. Hermes sends none, so setup writes it into Lemonade's llama.cpp arguments; it applies when the model next loads.                                                                                                  |
| `MODEL_REASONING`                                                       | How hard the model thinks in a scheduled task, which picks no mode (a chat's Standard asks for `low`, Thorough and Research for `high`): a level its chat template accepts. Qwen takes `low`, `high` and `xhigh`; a level it does not take costs every new chat a failed first request.                                                                                                                                                    |
| `VOICE_TRANSCRIPTION_MODEL`, `VOICE_SPEECH_MODEL`, `VOICE_SPEECH_VOICE` | The model server's models for dictation and reading aloud. Setup downloads them. Empty leaves that half to the phone's own speech.                                                                                                                                                                                                                                                                                                         |
| `ALLOWED_LOGINS`                                                        | Tailscale logins allowed in. Empty allows your whole tailnet.                                                                                                                                                                                                                                                                                                                                                                              |

The assistant's character starts as `hermes/SOUL.md`; one written in the app is kept in
`data/SOUL.md` and takes its place. Services connected in the app are kept in
`data/connections.json`, and which chats are in which project in `data/projects.json`; a
project's files and its `NOTES.md` are in the workspace, under `projects/<name>/`. Its Hermes settings are `hermes/config.yaml`.

A connected service can hold several accounts, such as a personal and a business mailbox:
**Add account** on its card signs in to another. Each account is used only where you say, in
the projects you pick or in chats outside any project, and a new one is used nowhere until you
choose; **Everywhere** covers projects you make later too. **Read without asking** answers yes to a
service's own question before it reads something, which Gmail asks for each message from
outside. A chat that reaches for an account not allowed there is refused before anything is
sent, and the attempt is listed under Activity.

Editing a message, or asking for a reply again, removes that message and everything after it
from the chat for good. Duplicate the chat first to keep the old thread.

With the `docker` sandbox Hermes runs most commands without asking, since they cannot reach past
the workspace. It asks more often with `TERMINAL_BACKEND=local`.

### The sandbox

The assistant reads pages from the open web and can run commands, so a page can try to talk it
into running something. With `TERMINAL_BACKEND=docker` the most that reaches is the workspace
folder. With `local` it is everything your user can read, including keys and other projects.
The container is started once and reused, so the sandbox costs nothing per command.

## Running it

```bash
systemctl --user status olympian hermes-gateway-olympian
journalctl --user -u olympian -f                  # the server
journalctl --user -u hermes-gateway-olympian -f   # Hermes
hermes -p olympian chat                           # talk to the same assistant in a terminal
```

To back up and restore:

```bash
scripts/backup-nightly.sh               # what the nightly timer runs: one archive into BACKUP_DIR, the oldest removed
scripts/backup.sh                       # one archive: conversations, memory, schedule, skills, character, connections, .env, workspace
scripts/restore.sh <archive>            # on a new machine, after cloning; ends by running setup
scripts/restore.sh <archive> --replace  # over an installation that already has conversations
```

The archive holds your keys, so keep it somewhere private.

To remove it:

```bash
systemctl --user disable --now olympian olympian-backup.timer
rm ~/.config/systemd/user/olympian.service ~/.config/systemd/user/olympian-backup.*
docker rm -f olympian-searxng   # only if setup started a search server
# Stops and removes the gateway service too, and deletes the conversations, memory and schedule.
hermes profile delete olympian
```

## Development

```bash
npm install
npm run dev      # server on :3040 (watch) and the app on :5180, proxying /api
npm test         # unit tests, and the API end to end against a stub Hermes
npm run lint && npm run check
```

`api/` is the NestJS server and `app/` the Preact PWA. The app's API types are generated from
the server's OpenAPI document (`api/src/openapi/schema.json`), which `npm run build` rewrites.
Conventions are in [AGENTS.md](AGENTS.md).
