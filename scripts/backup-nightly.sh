#!/usr/bin/env bash
# The backup the nightly timer runs: one archive into BACKUP_DIR, then the oldest beyond
# BACKUP_KEEP removed. Only archives this script names are ever removed.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
set -a; . "${REPO}/.env.example"; . "${REPO}/.env"; set +a
BACKUP_DIR="${BACKUP_DIR/#\~/${HOME}}"
[ -n "${BACKUP_DIR}" ] || { echo "BACKUP_DIR is empty; nightly backups are off."; exit 0; }

# The archive holds the keys in .env, so the folder is this user's alone.
mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"
"${REPO}/scripts/backup.sh" "${BACKUP_DIR}/olympian-nightly-$(date +%Y-%m-%d_%H-%M-%S).tar.gz"

# Names sort by date, so the newest come first and everything after BACKUP_KEEP is old.
find "${BACKUP_DIR}" -maxdepth 1 -name 'olympian-nightly-*.tar.gz' | sort -r \
  | tail -n "+$((BACKUP_KEEP + 1))" | while read -r old_archive; do
    rm -f "${old_archive}"
    echo "Removed ${old_archive##*/}"
  done
