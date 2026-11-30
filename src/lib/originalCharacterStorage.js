import Database from "@tauri-apps/plugin-sql";
import { invoke } from "@tauri-apps/api/core";
import { initDatabase } from "./initDatabase";
import { newCharacterSettings } from "../data/originalCharacterOptions";

let initialized;
async function database() {
  if (!initialized) initialized = initDatabase().catch((error) => { initialized = null; throw error; });
  await initialized;
  return Database.load("sqlite:app.db");
}

export async function listCharacterProjects() {
  const db = await database();
  return db.select("SELECT project_id, name, updated_at, reference_image_path FROM original_character_projects ORDER BY updated_at DESC, project_id;");
}

export async function loadCharacterProjectsOptions() {
  const db = await database();
  const [subjects, combinations, styles, parts, combinationCategories] = await Promise.all([
    db.select("SELECT subject_id, animal_type, name_ja, name_en FROM line_subjects WHERE is_enabled = 1 ORDER BY id;"),
    db.select(`SELECT lc.combination_id, lc.category_id, lc.name_ja, lc.name_en, c.name_ja AS category_name_ja
      FROM line_combinations lc INNER JOIN line_combination_categories c ON lc.category_id = c.category_id
      WHERE lc.is_enabled = 1 AND c.is_enabled = 1 ORDER BY lc.id;`),
    db.select("SELECT style_id, style_name_ja FROM styles WHERE is_enabled = 1 ORDER BY sort_order, id;"),
    db.select("SELECT style_id, prompt_id, display_name_ja, prompt_text FROM style_prompts WHERE is_enabled = 1 ORDER BY sort_order, id;"),
    db.select("SELECT category_id, name_ja FROM line_combination_categories WHERE is_enabled = 1 ORDER BY id;"),
  ]);
  return { subjects, combinations, styles, parts, combinationCategories };
}

/** 設定全体を1つのSQL文で保存する。失敗した場合は直前の保存内容が残る。 */
export async function saveCharacterProject(project) {
  const name = project.name.trim();
  if (!name) throw new Error("保存するキャラの名前を入力してください。");
  const db = await database();
  const now = new Date().toISOString();
  await db.execute(
    `INSERT INTO original_character_projects
      (project_id, name, format_version, data_json, reference_image_path, created_at, updated_at)
      VALUES ($1, $2, 1, $3, $4, $5, $5)
      ON CONFLICT(project_id) DO UPDATE SET name = excluded.name, data_json = excluded.data_json,
        reference_image_path = excluded.reference_image_path, updated_at = excluded.updated_at;`,
    [project.id, name, JSON.stringify(project.data), project.referencePath, now],
  );
}

export async function loadCharacterProject(id) {
  const db = await database();
  const rows = await db.select("SELECT * FROM original_character_projects WHERE project_id = $1;", [id]);
  if (!rows.length) throw new Error("保存したキャラが見つかりません。");
  const row = rows[0];
  if (row.format_version !== 1) throw new Error("この保存形式は読み込めません。");
  const data = JSON.parse(row.data_json);
  const validSettings = (settings) => settings && typeof settings === "object" &&
    typeof settings.extra === "string" && Array.isArray(settings.featureIds) &&
    settings.featureIds.every((id) => typeof id === "string") &&
    Array.isArray(settings.styleParts) && settings.styleParts.every((text) => typeof text === "string");
  if (!validSettings(data?.settings) ||
      (data.generatedSettings !== null && !validSettings(data.generatedSettings)) ||
      !["random", "manual"].includes(data.mode) || !Array.isArray(data.rows) || data.rows.length !== 8 ||
      data.rows.some((item, index) => !item || typeof item.prompt !== "string" ||
        (index > 0 && (typeof item.poseId !== "string" || typeof item.expressionId !== "string")))) {
    throw new Error("保存したキャラのデータを読み込めません。");
  }
  return {
    id: row.project_id, name: row.name, referencePath: row.reference_image_path,
    data: { ...data, settings: { ...newCharacterSettings(), ...data.settings } },
  };
}

export const saveCharacterReference = (bytes) => invoke("save_character_reference", { bytes });
export const readCharacterReference = (relativePath) => invoke("read_character_reference", { relativePath });
