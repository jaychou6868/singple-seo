import test from 'node:test';
import assert from 'node:assert/strict';
import { subscriptionCopy } from '../src/services/aiGateway.js';

test('三種文案都限定訂閱且失敗不換服務', async (t) => {
  const signal = new AbortController().signal;
  const calls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: URL, init: RequestInit) => {
    calls.push(String(url));
    assert.equal(init.redirect, 'error');
    assert.equal((init.headers as Record<string, string>).Authorization, 'Bearer test');
    const body = JSON.parse(String(init.body));
    assert.equal(body.model, 'gpt-6.3-astra');
    assert.equal(body.reasoning_effort, 'high');
    return new Response(null, { status: 503 });
  });
  process.env.AI_GATEWAY_URL = 'https://bridge.invalid/v1/chat/completions';
  process.env.OPENAI_API_KEY = 'unused';
  process.env.AI_GATEWAY_KEY = '';
  assert.throws(() => subscriptionCopy('seo-video', [], signal), /AI_GATEWAY_KEY/);
  process.env.AI_GATEWAY_KEY = 'test';
  for (const feature of ['seo-video', 'viral-learner', 'academic-to-karen']) {
    const response = await subscriptionCopy(feature, [], signal);
    assert.equal(response.status, 503);
  }
  assert.deepEqual(calls, Array(3).fill('https://bridge.invalid/v1/subscription/chat/completions'));
});
