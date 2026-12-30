import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { exportJWK, generateKeyPair } from 'jose';
import { defineConfig } from 'vitest/config';

export default defineConfig(async () => {
  // 測試用的簽章金鑰，每次執行都重新產生
  const { publicKey, privateKey } = await generateKeyPair('RS256', { extractable: true });
  return {
    plugins: [
      cloudflareTest({
        wrangler: { configPath: './wrangler.jsonc' },
        miniflare: {
          bindings: {
            DEV_JWKS: JSON.stringify({ keys: [{ ...(await exportJWK(publicKey)), alg: 'RS256', kid: 'test' }] }),
            TEST_KEY: JSON.stringify(await exportJWK(privateKey)),
            TEST_MIGRATIONS: await readD1Migrations('./migrations'),
          },
          ratelimits: { WRITES: { namespace_id: '7301', simple: { limit: 10000, period: 60 } } },
        },
      }),
    ],
    test: { include: ['test/**/*.test.ts'], setupFiles: ['./test/setup.ts'] },
  };
});
