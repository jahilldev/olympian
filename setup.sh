#!/usr/bin/env bash
# Installs Olympian on this machine and starts it, now and on every boot.
# Safe to run again: it updates what is there. Linux with systemd; run as your own user.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROFILE="olympian"
PROFILE_DIR="${HOME}/.hermes/profiles/${PROFILE}"
UNIT_DIR="${HOME}/.config/systemd/user"
HERMES_INSTALLER="https://hermes-agent.nousresearch.com/install.sh"

step() { printf '\n\033[1m%s\033[0m\n' "$1"; }
note() { printf '  %s\n' "$1"; }
fail() { printf '\n\033[31m%s\033[0m\n' "$1" >&2; exit 1; }

# Sets KEY=value in .env, replacing the line if the key is already there.
set_env() {
  if grep -q "^$1=" "${REPO}/.env"; then
    sed -i "s|^$1=.*|$1=$2|" "${REPO}/.env"
  else
    printf '%s=%s\n' "$1" "$2" >> "${REPO}/.env"
  fi
}

step "Checking this machine"
command -v systemctl >/dev/null || fail "systemd is required: Olympian runs as two user services."
command -v node >/dev/null || fail "Node.js 22 or newer is required (https://nodejs.org)."
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ] || fail "Node.js 22 or newer is required; found $(node -v)."
for tool in git curl openssl; do
  command -v "${tool}" >/dev/null || fail "${tool} is required."
done
note "node $(node -v), $(systemctl --version | head -1)"

step "Reading settings"
if [ ! -f "${REPO}/.env" ]; then
  cp "${REPO}/.env.example" "${REPO}/.env"
  chmod 600 "${REPO}/.env"
  note "Created .env from .env.example. The defaults suit Lemonade on this machine;"
  note "edit .env and run ./setup.sh again to change the model, search or sandbox."
fi
# .env.example is read first, so a setting added since this .env was written has its default.
set -a; . "${REPO}/.env.example"; . "${REPO}/.env"; set +a
WORKSPACE_DIR="${WORKSPACE_DIR/#\~/${HOME}}"
export WORKSPACE_DIR

if [ "${TERMINAL_BACKEND}" = "docker" ]; then
  docker info >/dev/null 2>&1 || fail "TERMINAL_BACKEND=docker needs a running Docker this user can use. Install Docker, or set TERMINAL_BACKEND=local in .env to run commands as this user."
fi
if [ "${SEARCH_BACKEND}" = "tavily" ] && [ -z "${TAVILY_API_KEY}" ]; then
  fail "SEARCH_BACKEND=tavily needs TAVILY_API_KEY in .env."
fi
if [ "${SEARCH_BACKEND}" = "searxng" ] && [ -z "${SEARXNG_URL}" ]; then
  fail "SEARCH_BACKEND=searxng needs SEARXNG_URL in .env."
fi
mkdir -p "${WORKSPACE_DIR}"

if [ "${TERMINAL_BACKEND}" = "docker" ] && ! docker image inspect "${SANDBOX_IMAGE}" >/dev/null 2>&1; then
  step "Downloading the sandbox image"
  note "${SANDBOX_IMAGE} is several gigabytes; this happens once."
  docker pull "${SANDBOX_IMAGE}" \
    || note "Could not download it now. Hermes will try again at the first command, which will be slow."
fi

if [ "${SEARCH_BACKEND}" = "searxng" ]; then
  step "Starting the search server"
  "${REPO}/scripts/searxng.sh" || fail "No SearXNG answers at ${SEARXNG_URL}, and one could not be started."
  note "SearXNG answers at ${SEARXNG_URL}"
fi

step "Building the server and the app"
cd "${REPO}"
npm ci --no-audit --no-fund
# Pictures are shrunk by sharp, whose libvips comes prebuilt for this machine's platform with
# npm ci; a platform it has no build for would stop the server at start, so it stops setup here.
(cd "${REPO}/api" && node -e 'require("sharp")') \
  || fail "The image library (sharp) has no build for this machine. See https://sharp.pixelplumbing.com/install"
if [ -z "${HERMES_API_KEY}" ]; then
  HERMES_API_KEY="$(openssl rand -hex 32)"
  set_env HERMES_API_KEY "${HERMES_API_KEY}"
  note "Generated the key the server uses to talk to Hermes."
fi
if [ -z "${VAPID_PUBLIC_KEY}" ]; then
  VAPID_KEYS="$(npx --no-install web-push generate-vapid-keys --json)"
  set_env VAPID_PUBLIC_KEY "$(node -p 'JSON.parse(process.argv[1]).publicKey' "${VAPID_KEYS}")"
  set_env VAPID_PRIVATE_KEY "$(node -p 'JSON.parse(process.argv[1]).privateKey' "${VAPID_KEYS}")"
  note "Generated the keys that sign notifications."
fi
npm run build

step "Installing Hermes"
export PATH="${HOME}/.local/bin:${PATH}"
if command -v hermes >/dev/null; then
  note "Found $(hermes --version 2>/dev/null | head -1)"
else
  curl -fsSL "${HERMES_INSTALLER}" | bash -s -- --non-interactive --skip-browser --skip-computer-use
fi
command -v hermes >/dev/null || fail "Hermes did not install to ~/.local/bin. See the installer output above."

step "Configuring the Hermes profile"
[ -d "${PROFILE_DIR}" ] || hermes profile create "${PROFILE}"
mkdir -p "${PROFILE_DIR}/plugins"
export SPILLOVER_DIR="${PROFILE_DIR}/cache/spillover"
mkdir -p "${SPILLOVER_DIR}"
node "${REPO}/scripts/render-config.mjs" "${REPO}/hermes/config.yaml" > "${PROFILE_DIR}/config.yaml"
# A character changed in the app is kept in data/ and wins over the one this repo ships.
if [ -f "${REPO}/data/SOUL.md" ]; then
  cp "${REPO}/data/SOUL.md" "${PROFILE_DIR}/SOUL.md"
else
  cp "${REPO}/hermes/SOUL.md" "${PROFILE_DIR}/SOUL.md"
fi
node "${REPO}/scripts/apply-connections.mjs" "${PROFILE_DIR}/config.yaml" "${REPO}/data/connections.json"
node "${REPO}/scripts/apply-thinking.mjs" "${PROFILE_DIR}/config.yaml" "${REPO}/data/thinking.json"
for plugin in "${REPO}"/hermes/plugins/*/; do
  rm -rf "${PROFILE_DIR}/plugins/$(basename "${plugin}")"
  cp -r "${plugin%/}" "${PROFILE_DIR}/plugins/$(basename "${plugin}")"
done
# Hermes' own file, which an update puts back: see the script for what it changes and why.
node "${REPO}/scripts/patch-hermes.mjs" "${HOME}/.hermes/hermes-agent"
# The profile's own .env: what Hermes reads at start. Rewritten whole on every run. A scheduled
# job holds for up to 30 minutes while a chat is answered (the olympian plugin), so the time
# Hermes lets a job sit idle before failing it is raised from 10 minutes to 40.
cat > "${PROFILE_DIR}/.env" <<ENV
API_SERVER_ENABLED=true
API_SERVER_HOST=127.0.0.1
API_SERVER_PORT=${HERMES_API_URL##*:}
API_SERVER_KEY=${HERMES_API_KEY}
TAVILY_API_KEY=${TAVILY_API_KEY}
CAMOFOX_URL=${CAMOFOX_URL}
OLYMPIAN_URL=http://127.0.0.1:${PORT:-3040}
HERMES_CRON_TIMEOUT=2400
ENV
chmod 600 "${PROFILE_DIR}/.env"
if [ "${SEARCH_BACKEND}" = "searxng" ]; then
  printf 'SEARXNG_URL=%s\n' "${SEARXNG_URL}" >> "${PROFILE_DIR}/.env"
fi
# An OpenRouter key is saved from the app's settings, into data/cloud.json. It is carried over
# here because the file above is written whole, which would otherwise drop it.
if [ -f "${REPO}/data/cloud.json" ]; then
  node -e '
    const { key } = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    if (key) require("fs").appendFileSync(process.argv[2], `OPENROUTER_API_KEY=${key}\n`);
  ' "${REPO}/data/cloud.json" "${PROFILE_DIR}/.env"
fi
if [ "${SEARCH_BACKEND}" = "ddgs" ]; then
  # Hermes ships without the DuckDuckGo package and keeps its packages in an environment of its
  # own, so only its own command can add one. Without it every search fails over to Hermes'
  # free search. `hermes update` can drop the package; running this again puts it back.
  hermes -p "${PROFILE}" tools post-setup ddgs </dev/null >/dev/null 2>&1 \
    && note "DuckDuckGo search is installed." \
    || note "Could not install DuckDuckGo search; Hermes will use its own free search instead."
fi
# Gives llama.cpp one flag through Lemonade, and succeeds when that changed anything. Lemonade
# passes a backend's own arguments (llamacpp.vulkan_args) and then ignores the general ones
# (llamacpp.args), so the flag is added to every set that has arguments, and to the general set
# only when none has. A set that gives the flag another value is changed to this one, so that
# the figure in .env is the one in force. A switch is given with no value.
set_llama_flag() {
  local flag="$1" value="${2:-}" changed=1 llama_args args_key args_value wanted_args
  local setting="${flag}${value:+ ${value}}"
  llama_args="$(lemonade config 2>/dev/null | grep -E '^\s*llamacpp\.([a-z]+_)?args\s' || true)"
  if ! grep -qv '(empty)' <<<"${llama_args}"; then
    llama_args="  llamacpp.args  "
  fi
  while read -r args_key args_value; do
    [ -n "${args_key}" ] || continue
    case " ${args_value} " in
      " (empty) " | *" ${setting} "*) continue ;;
      *" ${flag} "*) wanted_args="$(sed -E "s/${flag} +[^ ]+/${setting}/" <<<"${args_value}")" ;;
      *) wanted_args="${args_value:+${args_value} }${setting}" ;;
    esac
    if lemonade config set "${args_key}=${wanted_args}" >/dev/null 2>&1; then
      changed=0
    fi
  done <<<"${llama_args}"
  return "${changed}"
}
if [ -n "${MODEL_PROMPT_CACHE_MB:-}" ] && command -v lemonade >/dev/null; then
  set_llama_flag --cache-ram "${MODEL_PROMPT_CACHE_MB}" \
    && note "The model server keeps at most ${MODEL_PROMPT_CACHE_MB} MiB of past prompts in memory; it applies when the model next loads."
fi
if [ -n "${MODEL_PRESENCE_PENALTY:-}" ] && command -v lemonade >/dev/null; then
  set_llama_flag --presence-penalty "${MODEL_PRESENCE_PENALTY}" \
    && note "The model is held back from repeating itself by ${MODEL_PRESENCE_PENALTY}; it applies when the model next loads."
fi
# Qwen's template keeps every earlier turn's thinking in the prompt, and Hermes sends it back to
# a local server, so in a chat that thinks most of the context was old thinking (60% in one).
# Without it a turn sees its own thinking between tool calls and only the answers before it.
# This is the default for a caller that does not say; Hermes always says, from the app's
# "Keep earlier thinking" setting (scripts/apply-thinking.mjs).
if command -v lemonade >/dev/null; then
  set_llama_flag --no-reasoning-preserve \
    && note "The model no longer rereads the thinking of earlier turns; it applies when the model next loads."
fi
if [ -n "${MODEL_SLOTS:-}" ] && command -v lemonade >/dev/null; then
  # llama.cpp shares the context it is loaded with between its slots, so Lemonade is given the
  # window times the slots for each conversation to have the whole window.
  slots_context=$((MODEL_CONTEXT * MODEL_SLOTS))
  slots_changed=1
  if set_llama_flag --parallel "${MODEL_SLOTS}"; then
    slots_changed=0
  fi
  if ! lemonade config 2>/dev/null | grep -qE "^\s*ctx_size\s+${slots_context}\s*$"; then
    lemonade config set "ctx_size=${slots_context}" >/dev/null 2>&1 && slots_changed=0
  fi
  [ "${slots_changed}" -ne 0 ] \
    || note "The model server answers ${MODEL_SLOTS} conversations at once, each with ${MODEL_CONTEXT} tokens; it applies when the model next loads."
fi
for voice_model in "${VOICE_TRANSCRIPTION_MODEL}" "${VOICE_SPEECH_MODEL}"; do
  [ -n "${voice_model}" ] || continue
  # Lemonade's own command fetches a model it does not have; another model server is left alone.
  if command -v lemonade >/dev/null; then
    lemonade pull "${voice_model}" >/dev/null 2>&1 \
      && note "The voice model ${voice_model} is ready." \
      || note "Could not download ${voice_model}; the phone's own speech is used until it is there. Run: lemonade pull ${voice_model}"
  fi
done
if [ -n "${CAMOFOX_URL}" ]; then
  # The config written above lists only this repo's plugins, so a Camofox plugin already
  # installed is enabled again; installing it twice is refused.
  if [ -d "${PROFILE_DIR}/plugins/camofox" ]; then
    hermes -p "${PROFILE}" plugins enable camofox >/dev/null \
      && note "The Camofox plugin is enabled." \
      || note "Could not enable the Camofox plugin; the browser tools stay off. Run: hermes -p ${PROFILE} plugins enable camofox"
  else
    hermes -p "${PROFILE}" plugins install camofox --enable \
      || note "Could not install the Camofox plugin; the browser tools stay off. Run: hermes -p ${PROFILE} plugins install camofox"
  fi
  curl -fs -m 3 "${CAMOFOX_URL}/health" >/dev/null 2>&1 \
    || note "Nothing answers at ${CAMOFOX_URL}. Start Camofox, or empty CAMOFOX_URL in .env."
fi

step "Installing the services"
mkdir -p "${UNIT_DIR}"
# The installer asks whether to start the gateway now and at boot; both answers are yes.
hermes -p "${PROFILE}" gateway install --force < <(yes)
# A drop-in, not the unit: the installer above writes the unit again each time.
mkdir -p "${UNIT_DIR}/hermes-gateway-${PROFILE}.service.d"
cat > "${UNIT_DIR}/hermes-gateway-${PROFILE}.service.d/docker.conf" <<UNIT
[Service]
Environment=DOCKER_HOST=${DOCKER_HOST}
UNIT
cat > "${UNIT_DIR}/olympian.service" <<UNIT
[Unit]
Description=Olympian
After=network-online.target hermes-gateway-${PROFILE}.service
Wants=hermes-gateway-${PROFILE}.service

[Service]
WorkingDirectory=${REPO}/api
Environment=NODE_ENV=production
ExecStart=$(command -v node) --enable-source-maps dist/main.js
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
UNIT
# The nightly backup: a timer that survives a machine that was off at the time, which then
# backs up when it is next on.
BACKUP_DIR="${BACKUP_DIR/#\~/${HOME}}"
if [ -n "${BACKUP_DIR}" ]; then
  cat > "${UNIT_DIR}/olympian-backup.service" <<UNIT
[Unit]
Description=Olympian nightly backup

[Service]
Type=oneshot
ExecStart=${REPO}/scripts/backup-nightly.sh
UNIT
  cat > "${UNIT_DIR}/olympian-backup.timer" <<UNIT
[Unit]
Description=Olympian nightly backup

[Timer]
OnCalendar=*-*-* 03:30:00
Persistent=true

[Install]
WantedBy=timers.target
UNIT
  systemctl --user daemon-reload
  systemctl --user enable --now olympian-backup.timer >/dev/null
  note "Backups are saved nightly to ${BACKUP_DIR}, the newest ${BACKUP_KEEP} kept."
else
  systemctl --user disable --now olympian-backup.timer >/dev/null 2>&1 || true
  rm -f "${UNIT_DIR}/olympian-backup.service" "${UNIT_DIR}/olympian-backup.timer"
fi
systemctl --user daemon-reload
hermes -p "${PROFILE}" gateway restart || hermes -p "${PROFILE}" gateway start
systemctl --user enable olympian.service >/dev/null
systemctl --user restart olympian.service
# Without lingering, user services stop at logout and do not start at boot.
loginctl enable-linger "${USER}" 2>/dev/null \
  || note "To start at boot, run once: sudo loginctl enable-linger ${USER}"

step "Checking it works"
for attempt in $(seq 1 30); do
  HEALTH="$(curl -fs -m 3 "http://127.0.0.1:${PORT}/api/health" || true)"
  [ "${HEALTH}" = '{"hermes":true}' ] && break
  sleep 2
done
if [ "${HEALTH}" != '{"hermes":true}' ]; then
  note "The server answered: ${HEALTH:-nothing}"
  note "Server log:  journalctl --user -u olympian -n 50"
  note "Hermes log:  journalctl --user -u hermes-gateway-${PROFILE} -n 50"
  fail "Olympian is installed but is not healthy yet."
fi
curl -fs -m 5 -H "Authorization: Bearer ${MODEL_KEY}" "${MODEL_URL}/models" >/dev/null 2>&1 \
  || note "The model server at ${MODEL_URL} is not answering; chats will fail until it is."

step "Publishing to your tailnet"
if command -v tailscale >/dev/null && tailscale status >/dev/null 2>&1; then
  tailscale serve --bg "http://127.0.0.1:${PORT}" >/dev/null 2>&1 \
    && note "Open on your phone: https://$(tailscale status --json | node -p 'JSON.parse(require("fs").readFileSync(0,"utf8")).Self.DNSName.replace(/\.$/,"")')" \
    || note "Run once, then ./setup.sh again: sudo tailscale set --operator=${USER}"
else
  note "Tailscale is not signed in. Run 'sudo tailscale up', then ./setup.sh again."
  note "A phone needs the HTTPS address Tailscale gives: the app cannot be installed without it."
fi

printf '\n\033[32mOlympian is running at http://127.0.0.1:%s\033[0m\n' "${PORT}"
