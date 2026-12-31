// 音訊轉錄沿用原設定，文字文案只使用下方的 subscriptionCopy。
const OPENAI_DIRECT = 'https://api.openai.com/v1/chat/completions';

/** 同專案內走 Zeabur 內網，不繞公網；本機開發時用公開網址。 */
const BRIDGE_URL =
  process.env.NODE_ENV === 'production'
    ? 'http://singple-chatgpt-bridge.zeabur.internal:8080/v1/chat/completions'
    : 'https://singple-chatgpt-bridge.zeabur.app/v1/chat/completions';

/** 有設 AI_GATEWAY_KEY 才走橋接。 */
export const USING_GATEWAY = !!process.env.AI_GATEWAY_KEY;

export const AI_CHAT_URL =
  process.env.AI_GATEWAY_URL || (USING_GATEWAY ? BRIDGE_URL : OPENAI_DIRECT);

/** 呼叫時該帶的金鑰：走橋接用橋接的，否則用原本的 OpenAI 金鑰。 */
export const AI_CHAT_KEY = process.env.AI_GATEWAY_KEY || process.env.OPENAI_API_KEY || '';

/** 埋點該標的 provider——走橋接是訂閱制（成本 0），否則仍是按量。 */
export const AI_PROVIDER: 'chatgpt-subscription' | 'openai' =
  USING_GATEWAY ? 'chatgpt-subscription' : 'openai';

export const COPY_MODEL = 'gpt-6.3-astra';
export const COPY_PROVIDER = 'chatgpt-subscription' as const;

export function subscriptionCopy(
  feature: string, messages: Record<string, unknown>[], signal: AbortSignal,
): Promise<Response> {
  const key = process.env.AI_GATEWAY_KEY?.trim();
  if (!key) throw new Error('未設定 AI_GATEWAY_KEY，停止生成文案');
  const url = new URL('/v1/subscription/chat/completions', process.env.AI_GATEWAY_URL || 'https://bridge.thisissingple.com');
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.hostname === 'api.openai.com') {
    throw new Error('AI_GATEWAY_URL 必須是訂閱橋接');
  }
  return fetch(url, {
    method: 'POST', signal, redirect: 'error',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
      'X-Bridge-Feature': feature,
    },
    body: JSON.stringify({ model: COPY_MODEL, reasoning_effort: 'high', messages }),
  });
}
