#!/usr/bin/env bash
# Puts a backup made by scripts/backup.sh onto this machine, then runs setup.
# Usage: scripts/restore.sh <backup.tar.gz> [--replace]
# --replace is needed when Achilles is already set up here: its chats, memory and schedule are
# deleted and the backup's take their place. Files already in the workspace are kept.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROFILE="achilles"
PROFILE_DIR="${HOME}/.hermes/profiles/${PROFILE}"
ARCHIVE="${1:-}"
REPLACE="${2:-}"
STAGING="$(mktemp -d)"
trap 'rm -rf "${STAGING}"' EXIT

[ -f "${ARCHIVE}" ] || { echo "Usage: scripts/restore.sh <backup.tar.gz> [--replace]" >&2; exit 1; }
tar -xzf "${ARCHIVE}" -C "${STAGING}"
[ -f "${STAGING}/profile.tar.gz" ] && [ -f "${STAGING}/env" ] \
  || { echo "${ARCHIVE} is not an Achilles backup." >&2; exit 1; }

if [ -d "${PROFILE_DIR}" ] && [ "${REPLACE}" != "--replace" ]; then
  echo "Achilles is already set up here. To replace its chats, memory and schedule with the" >&2
  echo "backup's, run: scripts/restore.sh ${ARCHIVE} --replace" >&2
  exit 1
fi

export PATH="${HOME}/.local/bin:${PATH}"
if ! command -v hermes >/dev/null; then
  echo "Hermes is not installed yet. Run ./setup.sh once, then:" >&2
  echo "  scripts/restore.sh ${ARCHIVE} --replace" >&2
  exit 1
fi

install -m 600 "${STAGING}/env" "${REPO}/.env"
# Replaced whole, not merged: a character or connection made here after the backup would
# otherwise outlive the restore and be applied over it by setup.
rm -rf "${REPO}/data"
[ ! -d "${STAGING}/data" ] || cp -r "${STAGING}/data" "${REPO}/data"

set -a; . "${REPO}/.env.example"; . "${REPO}/.env"; set +a
WORKSPACE_DIR="${WORKSPACE_DIR/#\~/${HOME}}"
if [ -f "${STAGING}/workspace.tar.gz" ]; then
  mkdir -p "${WORKSPACE_DIR}"
  tar -xzf "${STAGING}/workspace.tar.gz" -C "${WORKSPACE_DIR}"
fi

if [ -d "${PROFILE_DIR}" ]; then
  systemctl --user stop achilles.service "hermes-gateway-${PROFILE}.service" 2>/dev/null || true
  # Hermes can report the delete as failed while it settles routing records for the name, with
  # the profile itself already gone; the import below takes the name again, so only a profile
  # that is still there stops the restore.
  hermes profile delete "${PROFILE}" --yes >/dev/null 2>&1 || true
  [ ! -d "${PROFILE_DIR}" ] || { echo "Could not remove the existing profile, so its chats, memory and schedule are unchanged." >&2; exit 1; }
fi
hermes profile import "${STAGING}/profile.tar.gz" --name "${PROFILE}" >/dev/null
echo "Restored the backup. Running setup."

exec "${REPO}/setup.sh"
