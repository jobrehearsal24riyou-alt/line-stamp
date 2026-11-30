import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { createTables } from '../src/lib/createTables.js';

// ブラウザー用モジュールを実SQLiteに接続し、利用者のDBに触れず保存と復元を検証する。
async function bundled(entry, mocks = false) {
  const result = await build({ entryPoints: [entry], bundle: true, write: false, platform: 'node', format: 'esm',
    plugins: mocks ? [{ name: 'tauri-test', setup(builder) {
      builder.onResolve({ filter: /^@tauri-apps\// }, args => ({ path: args.path, namespace: 'mock' }));
      builder.onResolve({ filter: /^\.\/initDatabase$/ }, () => ({ path: 'init', namespace: 'mock' }));
      builder.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({ contents: path === 'init'
        ? 'export async function initDatabase() {}'
        : path.includes('plugin-sql') ? 'export default {load: async () => globalThis.characterTestDatabase}'
        : 'export async function invoke() { throw new Error("Unexpected native call"); }' }));
    }}] : [],
  });
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
}
const prompts = await bundled('src/lib/originalCharacterPrompts.js');
const { newCharacterSettings } = await bundled('src/data/originalCharacterOptions.js');

test('同じキャラの特徴と固定指示を8枚すべてに残す', () => {
  const settings = { ...newCharacterSettings(), subject: { name_en: 'fox' },
    featureIds: ['leaf', 'scarf'], styleParts: ['storybook illustration'] };
  const base = prompts.baseCharacterPrompt(settings);
  assert.match(base, /fox/);
  assert.match(base, /storybook illustration/);
  assert.match(base, /a small leaf on top of its head, a scarf/);
  for (const row of prompts.randomCharacterRows()) {
    const text = prompts.differenceCharacterPrompt(settings, row);
    assert.match(text, /SAME original character/);
    assert.match(text, /fox/);
    assert.match(text, /storybook illustration/);
    assert.match(text, /a small leaf on top of its head, a scarf/);
    assert.match(text, /transparent background, no text/);
    assert.ok(!text.includes('Pose: .'));
  }
  assert.throws(() => prompts.baseCharacterPrompt(newCharacterSettings()));
  assert.match(prompts.baseCharacterPrompt({ ...newCharacterSettings(), extra: 'tiny cloud' }), /tiny cloud/);
});

test('一括・個別の再抽選で7ポーズが重複しない', () => {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const rows = prompts.randomCharacterRows();
    assert.equal(rows.length, 7);
    assert.equal(new Set(rows.map(row => row.poseId)).size, 7);
    rows[3] = prompts.randomCharacterRow(rows, 3);
    assert.equal(new Set(rows.map(row => row.poseId)).size, 7);
  }
});

test('新規・既存DBへの追加と手動編集の保存・復元・再保存', async () => {
  const db = await open({ filename: ':memory:', driver: sqlite3.Database });
  globalThis.characterTestDatabase = {
    select: (sql, values = []) => db.all(sql, values),
    execute: (sql, values = []) => db.run(sql, values),
  };
  try {
    await createTables(globalThis.characterTestDatabase);
    await db.run("INSERT INTO categories(category_id,category_name_en,category_code_en,category_name_ja) VALUES ('custom','custom','custom','利用者データ')");
    await createTables(globalThis.characterTestDatabase);
    assert.equal((await db.get("SELECT category_name_ja FROM categories WHERE category_id='custom'")).category_name_ja, '利用者データ');
    const storage = await bundled('src/lib/originalCharacterStorage.js', true);
    const project = { id: 'test-project', name: ' テストキャラ ', referencePath: 'original_characters/test.png',
      data: { settings: newCharacterSettings(), generatedSettings: null, mode: 'manual',
        rows: [{ prompt: 'directly edited base' }, ...prompts.randomCharacterRows().map(row => ({ ...row, prompt: 'directly edited difference' }))] } };
    await storage.saveCharacterProject(project);
    const loaded = await storage.loadCharacterProject(project.id);
    assert.equal(loaded.name, 'テストキャラ');
    assert.equal(loaded.referencePath, project.referencePath);
    assert.deepEqual(loaded.data, project.data);
    loaded.data.rows[4].prompt = 'changed manually';
    await storage.saveCharacterProject(loaded);
    assert.equal((await storage.loadCharacterProject(project.id)).data.rows[4].prompt, 'changed manually');
    const library = await storage.listCharacterProjects();
    assert.equal(library.length, 1);
    assert.equal(library[0].name, 'テストキャラ');
    assert.equal(library[0].reference_image_path, project.referencePath);
    assert.ok(!Number.isNaN(Date.parse(library[0].updated_at)));
    assert.deepEqual(await storage.loadCharacterProjectsOptions(), { subjects: [], combinations: [], styles: [], parts: [], combinationCategories: [] });
    await db.run("INSERT INTO line_combination_categories(category_id,name_ja) VALUES ('custom-tools','独自の道具')");
    await db.run("INSERT INTO line_combinations(combination_id,category_id,name_ja,name_en) VALUES ('custom-pen','custom-tools','ペン','pen')");
    const choices = await storage.loadCharacterProjectsOptions();
    assert.deepEqual(choices.combinationCategories, [{ category_id: 'custom-tools', name_ja: '独自の道具' }]);
    assert.equal(choices.combinations[0].category_id, 'custom-tools');
    assert.equal(choices.combinations[0].category_name_ja, '独自の道具');
    await db.run("UPDATE line_combination_categories SET is_enabled=0 WHERE category_id='custom-tools'");
    assert.equal((await storage.loadCharacterProjectsOptions()).combinations.length, 0);
    await assert.rejects(storage.loadCharacterProject('missing'));
    await db.run("UPDATE original_character_projects SET data_json='{}' WHERE project_id='test-project'");
    await assert.rejects(storage.loadCharacterProject(project.id));
  } finally { await db.close(); delete globalThis.characterTestDatabase; }
});
