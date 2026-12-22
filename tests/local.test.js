import test from 'node:test';
import assert from 'node:assert/strict';
import {
  guest,
  mockAccount as account,
  mockDatabases as db,
} from '../src/lib/localMock.js';
import { buildMessages } from '../src/lib/localModel.js';
import prompts from '../src/data/prompts.json' with { type: 'json' };

test('local context includes recent complete turns in chronological order', () => {
  const chats = ['one', 'two', 'three'].map((word) => ({
    user_prompt: word,
    ai_response: word.toUpperCase(),
  }));
  const messages = buildMessages('four', chats, (turns) => turns.length * 330);
  assert.deepEqual(
    messages.slice(1).map(({ content }) => content),
    ['two', 'TWO', 'three', 'THREE', 'four'],
  );
  assert.throws(() => buildMessages('too long', chats, () => 2050), /too long/);
});

test('all prompts have distinct roles and an editable example', () => {
  assert.equal(new Set(prompts.map(({ act }) => act)).size, prompts.length);
  for (const group of ['Write', 'Code', 'Brainstorm', 'Learn']) {
    assert.ok(prompts.some(({ category }) => category === group));
  }
  for (const entry of prompts) assert.ok(entry.prompt.trim());
});

test('guest and profile chat data stay separate across sign in, sign out and deletion', async () => {
  const storage = new Map();
  globalThis.localStorage = {
    getItem: (key) => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  };
  await db.createDocument('', 'conversation', 'g', {
    user_id: guest.$id,
    title: 'Guest chat',
  });
  await db.createDocument('', 'chats', 'm', {
    conversation: 'g',
    user_prompt: 'hi',
    ai_response: 'hello',
  });
  await account.create('avery', 'avery@example.org', 'test password', 'Avery');
  assert.ok(!storage.get('fang_users').includes('test password'));
  await assert.rejects(
    account.createEmailPasswordSession('avery@example.org', 'wrong password'),
  );
  await account.createEmailPasswordSession(
    'avery@example.org',
    'test password',
  );
  assert.equal((await db.listDocuments()).total, 0);
  await assert.rejects(db.getDocument('', 'conversation', 'g'));
  await assert.rejects(db.deleteDocument('', 'conversation', 'g'));
  await assert.rejects(
    db.createDocument('', 'chats', 'other', { conversation: 'g' }),
  );
  await db.createDocument('', 'conversation', 'a', {
    user_id: 'avery',
    title: 'Profile chat',
  });
  await account.deleteSession();
  assert.equal((await db.listDocuments()).total, 1);
  assert.equal((await db.getDocument('', 'conversation', 'g')).chats.length, 1);
  await db.deleteDocument('', 'conversation', 'g');
  assert.equal((await db.listDocuments()).total, 0);
  assert.equal(storage.get('fang_chats'), '[]');
  await account.createEmailPasswordSession(
    'avery@example.org',
    'test password',
  );
  assert.equal((await db.listDocuments()).total, 1);
});
