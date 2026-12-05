export const DEFAULT_PORT = 3040;

/** Loopback only: `tailscale serve` is what publishes the server, with HTTPS, to the tailnet. */
export const DEFAULT_HOST = '127.0.0.1';

export const ENV_FILES = ['../.env', '.env'];

export const PWA_DIRECTORY = '../../app/dist';

export const API_TITLE = 'Achilles';

/** Room for a message's images; Hermes itself takes up to 10 MB. */
export const REQUEST_BODY_LIMIT = '9mb';
