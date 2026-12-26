// Loaded into the staff site under test only: Google's public keys come from the test, which signs as Google would.
const real = globalThis.fetch;
globalThis.fetch = (url, ...rest) => real(String(url?.url ?? url) === 'https://www.googleapis.com/oauth2/v3/certs' ? process.env.PRETEND_GOOGLE_KEYS : url, ...rest);
