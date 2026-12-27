// Loaded into the public site under test only: Stripe is answered by the test, so no real account and no money.
const real = globalThis.fetch;
globalThis.fetch = (url, ...rest) => real(String(url?.url ?? url).replace('https://api.stripe.com', process.env.PRETEND_STRIPE), ...rest);
