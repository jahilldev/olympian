export const DEFAULT_PORT = 3040;

/** Loopback only: `tailscale serve` is what publishes the server, with HTTPS, to the tailnet. */
export const DEFAULT_HOST = '127.0.0.1';

/** First wins. The example file comes last, so a setting added since `.env` was made has its default. */
export const ENV_FILES = ['../.env', '.env', '../.env.example'];

/** Where this server keeps what is its own: notification subscriptions, a changed character. Relative to `api/`. */
export const DEFAULT_DATA_DIR = '../data';

export const PWA_DIRECTORY = '../../app/dist';

export const API_TITLE = 'Olympian';

/** Room for a message's images; Hermes itself takes up to 10 MB. */
export const REQUEST_BODY_LIMIT = '9mb';
