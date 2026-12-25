# Deploy to Cloudflare Workers

This repository is configured for Cloudflare Workers with static assets. No build step is required.

## One-time setup

1. Sign in to the Cloudflare dashboard.
2. Open **Workers & Pages**.
3. Select **Create application** and choose **GitHub**.
4. Authorize Cloudflare to access GitHub, then choose `richman258/china-bond-yield-tv`.
5. Select the `main` branch.
6. Set the Worker name to exactly `china-bond-yield-tv` (it must match `wrangler.jsonc`).
7. Leave the build command empty.
8. Set the deploy command to `npx wrangler deploy`.
9. Save and deploy.

Cloudflare should publish a `workers.dev` address after a successful deployment.

## Expected checks

- Open the Worker root URL: the chart interface should load.
- Open `/api/status`: it should return JSON with `marketDataEnabled: false`.
- This is expected until the live and historical market-data retrieval paths are verified.

## Security

Do not paste Cloudflare API tokens into chat or commit them to this repository. If an automated GitHub Actions deployment is chosen later, store the token only as a GitHub Actions secret and use a token scoped to the required Cloudflare account and Workers permissions.

## Official Cloudflare guide

https://developers.cloudflare.com/workers/ci-cd/builds/
