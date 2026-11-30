import React, { useEffect, useRef, useState } from "react";
import HelpPopup from "./HelpPopup";
import SavedCharacterLibrary from "./SavedCharacterLibrary";
import SubjectSelector from "./SubjectSelector";
import {
  BODY_TYPES, CHARACTER_COLORS, CHARACTER_FEATURES, CHARACTER_FEATURE_CATEGORIES, PERSONALITIES,
  EXPRESSIONS, CHARACTER_RELATIONS, newCharacterSettings,
} from "../data/originalCharacterOptions";
import { ALL_LINE_POSES } from "../data/linePoseCategories";
import { ANIMAL_TYPE_LABELS, ANIMAL_TYPE_ICONS, COMBINATION_CATEGORY_ICONS } from "../data/lineSubjectCategories";
import {
  baseCharacterPrompt, differenceCharacterPrompt, randomCharacterRows, randomCharacterRow,
} from "../lib/originalCharacterPrompts";
import {
  loadCharacterProjectsOptions, loadCharacterProject,
  saveCharacterProject, saveCharacterReference, readCharacterReference,
} from "../lib/originalCharacterStorage";
import "./OriginalCharacterMaker.css";
import { isLocalLlmReady, translateCharacterFeatures } from "../lib/localLlm";

function newProject() {
  return {
    id: crypto.randomUUID(), name: "", referencePath: null,
    data: {
      settings: newCharacterSettings(), generatedSettings: null, mode: "random",
      rows: [{ prompt: "" }, ...randomCharacterRows()],
    },
  };
}

function Choice({ label, value, items, onChange, disabled = false }) {
  // 色の選択肢だけ、展開した一覧と選択後の欄の両方に見本色を付ける。
  const colorStyle = (item) => item?.backgroundColor
    ? { backgroundColor: item.backgroundColor, color: item.textColor }
    : undefined;
  return <label className="original-character-field">
    <span>{label}</span>
    <select value={value} disabled={disabled} style={colorStyle(items.find((item) => item.id === value))}
      onChange={(event) => onChange(event.target.value)}>
      {items.map((item) => <option key={item.id} value={item.id} style={colorStyle(item)}>{item.label}</option>)}
    </select>
  </label>;
}

/** 同じキャラの基準画像と8枚のプロンプトを編集・保存する画面。 */
export default function OriginalCharacterMaker({ theme, active }) {
  const [project, setProject] = useState(newProject);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [options, setOptions] = useState({ subjects: [], combinations: [], styles: [], parts: [], combinationCategories: [] });
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [referenceBlob, setReferenceBlob] = useState(null);
  const [pendingReference, setPendingReference] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [copiedIndex, setCopiedIndex] = useState(null);
  const copyTimer = useRef(null);
  const [llmReady, setLlmReady] = useState(false);
  const [translating, setTranslating] = useState(false);
  const translationRequest = useRef(null);
  const { settings, generatedSettings, rows, mode } = project.data;
  const currentSettings = JSON.stringify(settings) === JSON.stringify(generatedSettings);
  const canGenerateDifferences = Boolean(currentSettings && referenceBlob);
  const styleParts = options.parts.filter((part) => part.style_id === settings.styleId);
  const primaryButton = { background: theme.lineColor, color: theme.activeText };
  // 旧保存データは、保存した種別からカテゴリを復元する。
  const motifCategory = project.data.motifCategory ?? (settings.subject
    ? settings.subject.animal_type || options.subjects.find((item) => item.subject_id === settings.subject.subject_id)?.animal_type || "__saved__"
    : "");
  const motifCategories = Array.from(new Set([
    ...Object.keys(ANIMAL_TYPE_LABELS), ...options.subjects.map((item) => item.animal_type), motifCategory,
  ])).filter(Boolean);
  const motifSubjects = options.subjects.filter((item) => item.animal_type === motifCategory);
  // カテゴリが未保存の旧データは、種別IDで既存マスターを照合する。
  const combinationCategory = project.data.combinationCategory ?? (settings.combination
    ? settings.combination.category_id || options.combinations.find((item) => item.combination_id === settings.combination.combination_id)?.category_id || "__saved__"
    : "");
  const combinationItems = options.combinations.filter((item) => item.category_id === combinationCategory);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    loadCharacterProjectsOptions()
      .then((choices) => {
        if (!cancelled) setOptions(choices);
      })
      .catch((failure) => { if (!cancelled) setError(String(failure)); })
      .finally(() => { if (!cancelled) setBusy(false); });
    return () => { cancelled = true; };
  }, [active]);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    let timer;
    const check = async () => {
      const ready = await isLocalLlmReady({ signal: controller.signal });
      if (controller.signal.aborted) return;
      setLlmReady(ready);
      timer = window.setTimeout(check, 10000);
    };
    setLlmReady(false);
    check();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [active]);

  useEffect(() => () => {
    translationRequest.current?.abort();
  }, [active, project.id]);

  async function translateExtra() {
    if (!llmReady || translating || !project.data.extraJapanese?.trim()) return;
    if (settings.extra.trim() && !window.confirm("英語欄を日本語からの変換結果に置き換えますか？")) return;
    const controller = new AbortController();
    translationRequest.current = controller;
    setTranslating(true); setError(""); setNotice("");
    try {
      const translated = await translateCharacterFeatures(project.data.extraJapanese, { signal: controller.signal });
      if (controller.signal.aborted) return;
      changeSettings({ extra: translated });
      setNotice("英語欄に変換結果を入れました。内容を確認・編集してから「プロンプトを作成・更新」を押してください。");
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(`変換できませんでした。入力内容は残っています。 ${failure.message || String(failure)}`);
        setLlmReady(await isLocalLlmReady({ signal: controller.signal }));
      }
    } finally {
      if (translationRequest.current === controller) {
        translationRequest.current = null;
        setTranslating(false);
      }
    }
  }

  useEffect(() => {
    if (!referenceBlob) { setPreviewUrl(""); return; }
    const url = URL.createObjectURL(referenceBlob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [referenceBlob]);

  useEffect(() => {
    const warn = (event) => {
      if (dirty) { event.preventDefault(); event.returnValue = ""; }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function changeProject(update) {
    setProject((current) => update(current));
    setDirty(true);
    setCopiedIndex(null);
    setNotice("");
  }

  function changeSettings(changes) {
    changeProject((current) => ({
      ...current, data: { ...current.data, settings: { ...current.data.settings, ...changes } },
    }));
  }

  function replaceRows(nextRows) {
    changeProject((current) => ({ ...current, data: { ...current.data, rows: nextRows } }));
  }

  function confirmDiscard() {
    return !dirty || window.confirm("保存していない内容を破棄して移動しますか？");
  }

  function startNew() {
    if (!confirmDiscard()) return;
    setProject(newProject());
    setDirty(false); setPendingReference(null); setReferenceBlob(null);
    setNotice(""); setError(""); setCopiedIndex(null);
  }

  async function openProject(id) {
    if (!id || !confirmDiscard()) return false;
    setBusy(true); setError(""); setNotice("");
    try {
      const loaded = await loadCharacterProject(id);
      let blob = null;
      if (loaded.referencePath) {
        try {
          const bytes = await readCharacterReference(loaded.referencePath);
          blob = new Blob([new Uint8Array(bytes)]);
        } catch (failure) {
          setError(`基準画像を再登録してください。保存した設定とプロンプトを開きました。 ${String(failure)}`);
        }
      }
      setProject(loaded); setReferenceBlob(blob); setPendingReference(null);
      setDirty(false); setCopiedIndex(null);
      return true;
    } catch (failure) { setError(String(failure)); throw failure; }
    finally { setBusy(false); }
  }

  async function saveProject() {
    setError(""); setNotice("");
    if (!project.name.trim()) { setError("保存するキャラの名前を入力してください。"); return; }
    setBusy(true);
    try {
      let referencePath = project.referencePath;
      if (pendingReference) {
        referencePath = await saveCharacterReference(Array.from(new Uint8Array(await pendingReference.arrayBuffer())));
      }
      const saved = { ...project, name: project.name.trim(), referencePath };
      await saveCharacterProject(saved);
      setProject(saved); setPendingReference(null); setDirty(false);
      setNotice("キャラ設定・基準画像・8枚分のプロンプトを保存しました。");
    } catch (failure) { setError(`保存できませんでした。 ${String(failure)}`); }
    finally { setBusy(false); }
  }

  function generatePrompts() {
    setError("");
    try {
      const base = baseCharacterPrompt(settings);
      if (rows.some((row) => row.prompt) &&
          !window.confirm("8枚分のプロンプトを作り直しますか？直接編集した文章も置き換わります。設定を変えた場合は基準画像を再登録してください。")) return;
      const keepReference = currentSettings && referenceBlob;
      const differences = mode === "random" ? randomCharacterRows() : rows.slice(1);
      const nextRows = [{ prompt: base }, ...differences.map((row) => ({
        ...row, edited: false, prompt: keepReference ? differenceCharacterPrompt(settings, row) : "",
      }))];
      changeProject((current) => ({
        ...current,
        referencePath: currentSettings ? current.referencePath : null,
        data: { ...current.data, generatedSettings: structuredClone(settings), rows: nextRows },
      }));
      if (!currentSettings) { setReferenceBlob(null); setPendingReference(null); }
    } catch (failure) { setError(String(failure.message || failure)); }
  }

  async function chooseReference(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true); setError("");
    try {
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("PNG・JPEG・WebPの画像を選択してください。");
      if (file.size > 20 * 1024 * 1024) throw new Error("基準画像は20MB以下にしてください。");
      const bitmap = await createImageBitmap(file);
      bitmap.close();
      if (rows.slice(1).some((row) => row.prompt) &&
          !window.confirm("基準画像を差し替え、2〜8枚目のプロンプトを作り直しますか？")) return;
      const nextRows = [rows[0], ...rows.slice(1).map((row) => ({
        ...row, edited: false, prompt: differenceCharacterPrompt(generatedSettings, row),
      }))];
      replaceRows(nextRows);
      setReferenceBlob(file); setPendingReference(file);
      setNotice("基準画像を登録しました。「保存」でアプリ内に保存できます。");
    } catch (failure) { setError(String(failure.message || failure)); }
    finally { setBusy(false); }
  }

  function reroll(index) {
    if (!canGenerateDifferences) return;
    if (!window.confirm(index == null ? "2〜8枚目を再抽選し、文章を置き換えますか？" : "この1枚を再抽選し、文章を置き換えますか？")) return;
    if (index == null) {
      replaceRows([rows[0], ...randomCharacterRows().map((row) => ({
        ...row, prompt: differenceCharacterPrompt(generatedSettings, row),
      }))]);
    } else {
      const next = randomCharacterRow(rows.slice(1), index - 1);
      next.prompt = differenceCharacterPrompt(generatedSettings, next);
      replaceRows(rows.map((row, rowIndex) => rowIndex === index ? next : row));
    }
  }

  function editChoice(index, field, value) {
    if (rows[index].edited && !window.confirm("直接編集した文章を、選んだ表情・ポーズの文章に置き換えますか？")) return;
    const nextRows = rows.map((row, rowIndex) => {
      if (rowIndex !== index) return row;
      const next = { ...row, [field]: value, edited: false };
      next.prompt = differenceCharacterPrompt(generatedSettings, next);
      return next;
    });
    replaceRows(nextRows);
  }

  async function copyPrompt(index) {
    try {
      await navigator.clipboard.writeText(rows[index].prompt);
      setCopiedIndex(index);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopiedIndex(null), 2500);
    } catch (failure) { setError(`コピーできませんでした。 ${String(failure)}`); }
  }

  return <section className="original-character">
    <h2 style={{ color: theme.lineColor }}>オリジナルキャラ</h2>
    <fieldset disabled={busy || translating}>
      <div className="original-character-toolbar original-character-project-toolbar">
        <button type="button" onClick={startNew}>新しく作る</button>
        <button type="button" onClick={() => setLibraryOpen(true)}>保存したキャラを見る</button>
        <label className="original-character-field">
          <span>キャラの名前</span>
          <input value={project.name} onChange={(event) => changeProject((current) => ({ ...current, name: event.target.value }))} />
        </label>
        <button type="button" onClick={saveProject} style={primaryButton}>保存</button>
        {dirty && <span role="status">未保存の変更があります</span>}
      </div>
    </fieldset>
    {libraryOpen && active && <SavedCharacterLibrary onOpen={openProject} onClose={() => setLibraryOpen(false)} theme={theme} />}
    {busy && <p role="status">処理中…</p>}
    {notice && <p role="status" style={{ color: theme.successColor }}>{notice}</p>}
    {error && <p role="alert" style={{ color: "var(--color-error)" }}>{error}</p>}
    {translating && <p role="status">日本語を英語に変換中… <button type="button" onClick={() => translationRequest.current?.abort()}>変換を中止</button></p>}
    <fieldset disabled={busy || translating}>
      <section className="original-character-panel">
        <h3>キャラ設定 <HelpPopup label="キャラ設定" text={"モチーフ・追加モチーフはカテゴリを選んでから種別を選びます。\n追加モチーフは指定なしでも作成できます。\n見た目の特徴は複数選べます。\n画風やキャラ設定は8枚に共通して使います。"} align="left" /></h3>
        <div className="original-character-settings-tiles">
          <div role="group" aria-label="モチーフ" className="original-character-settings-tile original-character-settings-tile--motif">
          <Choice label="モチーフのカテゴリ" value={motifCategory} items={[
            { id: "", label: "カテゴリを選択してください" },
            ...motifCategories.map((id) => ({ id, label: `${ANIMAL_TYPE_ICONS[id] || "🐾"} ${ANIMAL_TYPE_LABELS[id] || (id === "__saved__" ? "保存したモチーフ" : id)}` })),
          ]} onChange={(category) => changeProject((current) => ({
            ...current, data: { ...current.data, motifCategory: category,
              settings: { ...current.data.settings, subject: null } },
          }))} />
          <SubjectSelector key={motifCategory} label="モチーフの種別" value={settings.subject?.subject_id || ""} disabled={!motifCategory || busy || translating} items={[
            { id: "", label: motifCategory ? "種別を選択してください" : "先にカテゴリを選択してください" },
            ...motifSubjects.map((item) => ({ id: item.subject_id, label: item.name_ja })),
            ...(settings.subject && !motifSubjects.some((item) => item.subject_id === settings.subject.subject_id)
              ? [{ id: settings.subject.subject_id, label: settings.subject.name_ja }] : []),
          ]} onChange={(id) => changeSettings({ subject: options.subjects.find((item) => item.subject_id === id) || null })} />
          </div>
          <div role="group" aria-label="追加モチーフ（任意）" className="original-character-settings-tile original-character-settings-tile--combination">
          <Choice label="追加モチーフのカテゴリ（任意）" value={combinationCategory} items={[
            { id: "", label: "指定なし" },
            ...options.combinationCategories.map((item) => ({ id: item.category_id, label: `${COMBINATION_CATEGORY_ICONS[item.category_id] || "🧩"} ${item.name_ja}` })),
            ...(combinationCategory && !options.combinationCategories.some((item) => item.category_id === combinationCategory)
              ? [{ id: combinationCategory, label: settings.combination?.category_name_ja || "保存したカテゴリ" }] : []),
          ]} onChange={(category) => changeProject((current) => ({
            ...current, data: { ...current.data, combinationCategory: category,
              settings: { ...current.data.settings, combination: null } },
          }))} />
          <Choice label="追加モチーフの種別（任意）" value={settings.combination?.combination_id || ""} disabled={!combinationCategory} items={[
            { id: "", label: combinationCategory ? "指定なし" : "先にカテゴリを選択してください" },
            ...combinationItems.map((item) => ({ id: item.combination_id, label: item.name_ja })),
            ...(settings.combination && !combinationItems.some((item) => item.combination_id === settings.combination.combination_id)
              ? [{ id: settings.combination.combination_id, label: settings.combination.name_ja }] : []),
          ]} onChange={(id) => changeSettings({ combination: options.combinations.find((item) => item.combination_id === id) || null })} />
          <Choice label="追加モチーフとの関係" value={settings.relationId} items={CHARACTER_RELATIONS} onChange={(relationId) => changeSettings({ relationId })} />
          </div>
          <div className="original-character-settings-tile original-character-settings-tile--single">
          <Choice label="体形" value={settings.bodyId} items={BODY_TYPES} onChange={(bodyId) => changeSettings({ bodyId })} />
          </div>
          <div role="group" aria-label="主色・差し色" className="original-character-settings-tile original-character-settings-tile--appearance">
          <Choice label="主色" value={settings.mainColorId} items={CHARACTER_COLORS} onChange={(mainColorId) => changeSettings({ mainColorId })} />
          <Choice label="差し色" value={settings.accentColorId} items={CHARACTER_COLORS} onChange={(accentColorId) => changeSettings({ accentColorId })} />
          </div>
          <div className="original-character-settings-tile original-character-settings-tile--single">
          <Choice label="性格（任意）" value={settings.personalityId} items={PERSONALITIES} onChange={(personalityId) => changeSettings({ personalityId })} />
          </div>
          <div className="original-character-settings-tile original-character-settings-tile--single">
          <Choice label="画風（任意）" value={settings.styleId} items={[
            { id: "", label: "指定なし" }, ...options.styles.map((item) => ({ id: item.style_id, label: item.style_name_ja })),
            ...(settings.styleId && !options.styles.some((item) => item.style_id === settings.styleId)
              ? [{ id: settings.styleId, label: "保存した画風" }] : []),
          ]} onChange={(styleId) => {
            const first = options.parts.find((item) => item.style_id === styleId);
            changeSettings({ styleId, styleParts: first ? [first.prompt_text] : [] });
          }} />
          </div>
        </div>
        <fieldset className="original-character-options">
          <legend>見た目の特徴（複数選択可）</legend>
          <p className="original-character-feature-hint">カテゴリをまたいで複数選べます。</p>
          {CHARACTER_FEATURE_CATEGORIES.map((category) => <fieldset className="original-character-feature-group" key={category.id}>
            <legend>{category.label}</legend>
            <div className="original-character-feature-subgroups">
              {category.groups.map((group) => <div key={group.id} className="original-character-feature-subgroup"
                role="group" aria-labelledby={`character-feature-${category.id}-${group.id}`}>
                <h4 id={`character-feature-${category.id}-${group.id}`}>{group.label}</h4>
                {group.featureIds.map((id) => CHARACTER_FEATURES.find((item) => item.id === id)).filter(Boolean).map((item) => <label key={item.id}>
                  <input type="checkbox" checked={settings.featureIds.includes(item.id)}
                    onChange={() => changeSettings({ featureIds: settings.featureIds.includes(item.id)
                      ? settings.featureIds.filter((id) => id !== item.id) : [...settings.featureIds, item.id] })} />{item.label}
                </label>)}
              </div>)}
            </div>
          </fieldset>)}
        </fieldset>
        {settings.styleId && <fieldset className="original-character-options">
          <legend>画風の特徴（複数選択可）</legend>
          {Array.from(new Set([...styleParts.map((part) => part.prompt_text), ...settings.styleParts])).map((text) => (
            <label key={text}><input type="checkbox" checked={settings.styleParts.includes(text)}
              onChange={() => changeSettings({ styleParts: settings.styleParts.includes(text)
                ? settings.styleParts.filter((part) => part !== text) : [...settings.styleParts, text] })} />
              {styleParts.find((part) => part.prompt_text === text)?.display_name_ja || text}
            </label>
          ))}
        </fieldset>}
        <label className="original-character-field">
          <span>独自の特徴・補足（日本語、任意）</span>
          <textarea value={project.data.extraJapanese || ""} disabled={!llmReady}
            onChange={(event) => changeProject((current) => ({ ...current, data: { ...current.data, extraJapanese: event.target.value } }))}
            placeholder="例：雲のような形で、頭に小さな葉っぱがある" />
        </label>
        <div className="original-character-toolbar">
          <button type="button" className="original-character-translate-button" disabled={!llmReady || !project.data.extraJapanese?.trim()} onClick={translateExtra}>日本語を英語に変換</button>
          <HelpPopup label="独自の特徴の英語変換" text={"設定画面からLLMサーバーを起動すると使えます。\n日本語を変換すると、下の英語欄を置き換えます。\n英文を確認・編集してからプロンプトを作成してください。"} align="left" />
          <span role="status">{llmReady ? "LLMサーバー接続中" : "日本語の変換は、設定画面でLLMサーバーを起動すると使えます。"}</span>
        </div>
        <label className="original-character-field">
          <span>独自の特徴・補足（英語、任意）</span>
          <textarea value={settings.extra} onChange={(event) => changeSettings({ extra: event.target.value })} placeholder="例: a tiny cloud-shaped creature" />
        </label>
        <button type="button" onClick={generatePrompts} style={primaryButton}>プロンプトを作成・更新</button>
        {generatedSettings && !currentSettings && <p>キャラ設定を変更しました。「プロンプトを作成・更新」で反映してください。</p>}
      </section>

      <section className="original-character-panel">
        <h3>基準画像 <HelpPopup label="基準画像" text={"1枚目のプロンプトをChatGPTやGeminiに貼り付けて生成し、\nダウンロードした画像をここに登録してください。"} align="left" /></h3>
        <label className="original-character-field">
          <span>基準画像を登録・差し替え（PNG・JPEG・WebP、20MBまで）</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" disabled={!generatedSettings || !currentSettings} onChange={chooseReference} />
        </label>
        {previewUrl ? <img className="original-character-reference" src={previewUrl} alt="オリジナルキャラの基準画像" /> :
          <p>1枚目のプロンプトで画像を生成して、基準画像を登録してください。</p>}
      </section>

      <section className="original-character-panel">
        <h3>8枚分のプロンプト <HelpPopup label="オリジナルキャラの8枚セット" text={"2〜8枚目を生成するときは、生成サービスに\n同じ1枚目の基準画像を毎回添付してください。"} align="left" /></h3>
        <div className="original-character-toolbar">
          <Choice label="2〜8枚目の設定方法" value={mode}
            items={[{ id: "random", label: "ランダム" }, { id: "manual", label: "手動" }]}
            onChange={(nextMode) => changeProject((current) => ({ ...current, data: { ...current.data, mode: nextMode } }))} />
          {mode === "random" && <button type="button" disabled={!canGenerateDifferences} onClick={() => reroll(null)}>2〜8枚目を再抽選</button>}
        </div>
        <div className="original-character-rows">
          {rows.map((row, index) => <section className="original-character-row" key={index}>
            <div className="original-character-toolbar">
              <h4>{index + 1}枚目 {index === 0 ? "（基準画像用）" : "（同じキャラの差分）"}</h4>
              <button type="button" disabled={!row.prompt} onClick={() => copyPrompt(index)}>
                {copiedIndex === index ? "コピーしました" : "プロンプトをコピー"}
              </button>
              {index > 0 && mode === "random" && <button type="button" disabled={!canGenerateDifferences} onClick={() => reroll(index)}>この1枚を再抽選</button>}
            </div>
            {index > 0 && <fieldset disabled={!canGenerateDifferences} className="original-character-grid">
              <Choice label={`${index + 1}枚目の表情`} value={row.expressionId} items={EXPRESSIONS} onChange={(value) => editChoice(index, "expressionId", value)} />
              <Choice label={`${index + 1}枚目のポーズ`} value={row.poseId} items={ALL_LINE_POSES} onChange={(value) => editChoice(index, "poseId", value)} />
            </fieldset>}
            <textarea aria-label={`オリジナルキャラ ${index + 1}枚目のプロンプト`} value={row.prompt}
              onChange={(event) => replaceRows(rows.map((item, rowIndex) => rowIndex === index ? { ...item, edited: true, prompt: event.target.value } : item))}
              placeholder={index === 0 ? "キャラ設定からプロンプトを作成してください。" : "基準画像を登録すると、差分プロンプトを作成します。"} />
          </section>)}
        </div>
      </section>
    </fieldset>
  </section>;
}
