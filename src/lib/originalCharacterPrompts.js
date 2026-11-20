import { ALL_LINE_POSES } from "../data/linePoseCategories";
import {
  BODY_TYPES, CHARACTER_COLORS, CHARACTER_FEATURES, PERSONALITIES,
  EXPRESSIONS, CHARACTER_RELATIONS,
} from "../data/originalCharacterOptions";

const promptFor = (items, id) => items.find((item) => item.id === id)?.prompt || "";

/** 保存済みの英語名を使い、マスターデータ更新後もキャラ設定を復元できるようにする。 */
export function characterDescription(settings) {
  const motif = settings.subject?.name_en?.trim();
  if (!motif && !settings.extra.trim()) throw new Error("モチーフを選ぶか、英語の補足を入力してください。");
  const combination = settings.combination?.name_en;
  return [
    "an original cute mascot character",
    motif,
    combination && `${promptFor(CHARACTER_RELATIONS, settings.relationId)} ${combination}`,
    promptFor(BODY_TYPES, settings.bodyId),
    `main body color: ${promptFor(CHARACTER_COLORS, settings.mainColorId)}`,
    `accent color: ${promptFor(CHARACTER_COLORS, settings.accentColorId)}`,
    ...settings.featureIds.map((id) => promptFor(CHARACTER_FEATURES, id)),
    promptFor(PERSONALITIES, settings.personalityId),
    settings.extra.trim(),
  ].filter(Boolean).join(", ");
}

export function baseCharacterPrompt(settings) {
  return [
    characterDescription(settings), ...settings.styleParts,
    "front view, full body, standing in a neutral pose",
    "LINE sticker style, white outline, transparent background, no text",
  ].join(", ");
}

export function differenceCharacterPrompt(settings, row) {
  return [
    "Use the uploaded first image as the reference for the SAME original character.",
    "Preserve its identity, body proportions, main and accent colors, markings, clothing, accessories, linework, and art style.",
    `Character description: ${characterDescription(settings)}.`,
    settings.styleParts.length ? `Art style: ${settings.styleParts.join(", ")}.` : "",
    `Expression: ${promptFor(EXPRESSIONS, row.expressionId)}. Pose: ${ALL_LINE_POSES.find((pose) => pose.id === row.poseId)?.prompt || ""}.`,
    "Keep all distinguishing features from the reference. White outline, transparent background, no text.",
  ].filter(Boolean).join(" ");
}

/** 7つの異なるポーズを抽選する。乱数を渡せるようにして抽選の検証にも使う。 */
export function randomCharacterRows(random = Math.random) {
  const poses = [...ALL_LINE_POSES];
  for (let index = poses.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [poses[index], poses[swap]] = [poses[swap], poses[index]];
  }
  return poses.slice(0, 7).map((pose) => ({
    poseId: pose.id,
    expressionId: EXPRESSIONS[Math.floor(random() * EXPRESSIONS.length)].id,
    prompt: "",
  }));
}

export function randomCharacterRow(rows, rowIndex) {
  const used = new Set(rows.filter((_, index) => index !== rowIndex).map((row) => row.poseId));
  const candidates = ALL_LINE_POSES.filter((pose) => !used.has(pose.id));
  return {
    poseId: candidates[Math.floor(Math.random() * candidates.length)].id,
    expressionId: EXPRESSIONS[Math.floor(Math.random() * EXPRESSIONS.length)].id,
    prompt: "",
  };
}
