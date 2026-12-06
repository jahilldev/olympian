#!/usr/bin/env bash
# Makes sure a SearXNG answers at SEARXNG_URL with JSON, which is what Hermes asks it for.
# One that already answers is left alone. Otherwise, when the address is on this machine and
# Docker is here, a container is started for it, published on loopback only. Safe to run again.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
set -a; . "${REPO}/.env.example"; . "${REPO}/.env"; set +a
CONTAINER="achilles-searxng"
SETTINGS="${REPO}/data/searxng/settings.yml"

answers() { curl -fs -m 10 "${SEARXNG_URL}/search?q=test&format=json" >/dev/null 2>&1; }

answers && exit 0
case "${SEARXNG_URL}" in
  http://127.0.0.1:*|http://localhost:*) ;;
  *) echo "Nothing answers at ${SEARXNG_URL} with JSON. Start it, and allow the json format in its settings." >&2; exit 1 ;;
esac
docker info >/dev/null 2>&1 || { echo "Docker is needed to run SearXNG here." >&2; exit 1; }

if [ ! -f "${SETTINGS}" ]; then
  mkdir -p "$(dirname "${SETTINGS}")"
  # SearXNG answers in HTML only until json is allowed, and its limiter refuses a program
  # that searches without a browser's headers.
  cat > "${SETTINGS}" <<YAML
use_default_settings: true
server:
  secret_key: "$(openssl rand -hex 32)"
  limiter: false
search:
  formats:
    - html
    - json
YAML
  chmod 644 "${SETTINGS}"
fi

if docker container inspect "${CONTAINER}" >/dev/null 2>&1; then
  docker start "${CONTAINER}" >/dev/null
else
  docker run -d --name "${CONTAINER}" --restart unless-stopped \
    -p "127.0.0.1:${SEARXNG_URL##*:}:8080" \
    -v "${SETTINGS}:/etc/searxng/settings.yml:ro" \
    "${SEARXNG_IMAGE}" >/dev/null
fi

for attempt in $(seq 1 30); do
  answers && exit 0
  sleep 2
done
echo "The SearXNG container started but does not answer. See: docker logs ${CONTAINER}" >&2
exit 1
