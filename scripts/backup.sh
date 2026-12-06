#!/usr/bin/env bash
# Saves everything that is yours into one archive: chats, memory, schedule and skills (the
# Hermes profile), the workspace, notification subscriptions and the settings in .env.
# Usage: scripts/backup.sh [output.tar.gz]
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROFILE="olympian"
OUTPUT="${1:-${PWD}/olympian-backup-$(date +%Y-%m-%d_%H-%M-%S).tar.gz}"
STAGING="$(mktemp -d)"
trap 'rm -rf "${STAGING}"' EXIT

export PATH="${HOME}/.local/bin:${PATH}"
command -v hermes >/dev/null || { echo "Hermes is not installed; there is nothing to back up." >&2; exit 1; }
[ -f "${REPO}/.env" ] || { echo "No .env in ${REPO}; run ./setup.sh first." >&2; exit 1; }

set -a; . "${REPO}/.env.example"; . "${REPO}/.env"; set +a
WORKSPACE_DIR="${WORKSPACE_DIR/#\~/${HOME}}"

hermes profile export "${PROFILE}" -o "${STAGING}/profile.tar.gz" >/dev/null
cp "${REPO}/.env" "${STAGING}/env"
[ -d "${REPO}/data" ] && cp -r "${REPO}/data" "${STAGING}/data"
[ -d "${WORKSPACE_DIR}" ] && tar -czf "${STAGING}/workspace.tar.gz" -C "${WORKSPACE_DIR}" .

# The archive holds the keys in .env, so it is readable by this user only.
(umask 077 && tar -czf "${OUTPUT}" -C "${STAGING}" .)
echo "Saved ${OUTPUT} ($(du -h "${OUTPUT}" | cut -f1))"
echo "Restore it on any machine with: scripts/restore.sh ${OUTPUT##*/}"
