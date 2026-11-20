import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isLocalLlmReady, translateCharacterFeatures } from '../src/lib/localLlm.js';

test('サーバー停止・起動中・準備完了を接続応答で判定する', async () => {
  assert.equal(await isLocalLlmReady({ fetchImpl: async () => { throw new Error('offline'); } }), false);
  assert.equal(await isLocalLlmReady({ fetchImpl: async () => new Response('{}', { status: 503 }) }), false);
  assert.equal(await isLocalLlmReady({ fetchImpl: async () => Response.json({ status: 'ok' }) }), true);
});

test('日本語はローカルだけへ送り、返された英文を使う', async () => {
  let request;
  const translated = await translateCharacterFeatures('頭に葉っぱがある', {
    fetchImpl: async (url, options) => {
      request = { url, body: JSON.parse(options.body) };
      return Response.json({ choices: [{ message: { content: 'a small leaf on its head' }, finish_reason: 'stop' }] });
    },
  });
  assert.equal(request.url, 'http://127.0.0.1:8080/v1/chat/completions');
  assert.equal(request.body.messages[1].content, '頭に葉っぱがある');
  assert.equal(translated, 'a small leaf on its head');
});

test('空・日本語のまま・途中で切れた応答・接続失敗は適用しない', async () => {
  for (const choice of [
    { message: { content: '' } },
    { message: { content: '頭に葉っぱ' } },
    { message: { content: 'a leaf' }, finish_reason: 'length' },
  ]) {
    await assert.rejects(translateCharacterFeatures('頭に葉っぱ', {
      fetchImpl: async () => Response.json({ choices: [choice] }),
    }));
  }
  await assert.rejects(translateCharacterFeatures('頭に葉っぱ', { fetchImpl: async () => { throw new Error('offline'); } }));
  await assert.rejects(translateCharacterFeatures(' '));
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(translateCharacterFeatures('頭に葉っぱ', { signal: controller.signal,
    fetchImpl: async (_url, options) => { options.signal.throwIfAborted(); },
  }));
});
