import React, { useEffect, useRef, useState } from "react";
import { listCharacterProjects, readCharacterReference } from "../lib/originalCharacterStorage";

/** 表示範囲付近の画像だけ読み込み、画面外に出た画像のURLは解放する。 */
function CharacterThumbnail({ path, name }) {
  const container = useRef(null);
  const [visible, setVisible] = useState(false);
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "160px" });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setUrl(""); setFailed(false);
    if (!path || !visible) return;
    let cancelled = false;
    let objectUrl;
    readCharacterReference(path).then((bytes) => {
      if (cancelled) return;
      objectUrl = URL.createObjectURL(new Blob([new Uint8Array(bytes)]));
      setUrl(objectUrl);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [path, visible]);

  return <div ref={container} className="original-character-library-thumbnail">
    {url && !failed ? <img src={url} alt={`${name}の基準画像`} onError={() => setFailed(true)} />
      : <span>{!path ? "画像なし" : failed ? "画像を読み込めません" : "画像を読み込み中…"}</span>}
  </div>;
}

/** 保存したキャラを名前と基準画像で探す一覧。Escape・フォーカス移動は標準dialogで扱う。 */
export default function SavedCharacterLibrary({ onOpen, onClose, theme }) {
  const dialog = useRef(null);
  const [projects, setProjects] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    let cancelled = false;
    listCharacterProjects().then((rows) => { if (!cancelled) setProjects(rows); })
      .catch((failure) => { if (!cancelled) setError(`一覧を読み込めませんでした。 ${String(failure)}`); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const normalizedQuery = query.normalize("NFKC").trim().toLocaleLowerCase("ja");
  const filtered = projects.filter((item) => item.name.normalize("NFKC").toLocaleLowerCase("ja").includes(normalizedQuery));

  async function open(id) {
    if (opening) return;
    setOpening(true); setError("");
    try { if (await onOpen(id)) onClose(); }
    catch (failure) { setError(`キャラを開けませんでした。 ${String(failure)}`); }
    finally { setOpening(false); }
  }

  return <dialog ref={dialog} className="original-character-library" aria-labelledby="character-library-title"
    onCancel={(event) => { event.preventDefault(); if (!opening) onClose(); }}>
    <header className="original-character-library-header">
      <h3 id="character-library-title">保存したキャラ</h3>
      <button type="button" disabled={opening} onClick={onClose}>閉じる</button>
    </header>
    <label className="original-character-field">
      <span>名前で検索</span>
      <input type="search" autoFocus value={query} disabled={opening} placeholder="キャラの名前を入力"
        onChange={(event) => setQuery(event.target.value)} />
    </label>
    <p className="original-character-feature-hint" role="status">{loading ? "読み込み中…" : `${filtered.length}件 ／ 全${projects.length}件（更新が新しい順）`}</p>
    {error && <p role="alert" style={{ color: "var(--color-error)" }}>{error}</p>}
    {opening && <p role="status">キャラを開いています…</p>}
    <div className="original-character-library-list" aria-busy={loading || opening}>
      {!loading && !filtered.length && <p>{projects.length ? "一致するキャラがありません。" : "保存したキャラはまだありません。"}</p>}
      {filtered.map((item) => {
        const date = new Date(item.updated_at);
        const dateLabel = Number.isNaN(date.getTime()) ? "未記録" : date.toLocaleString("ja-JP", {
          year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
        });
        return <article key={item.project_id} className="original-character-library-card">
          <CharacterThumbnail path={item.reference_image_path} name={item.name} />
          <h4>{item.name}</h4>
          <p className="original-character-feature-hint">最終更新：{dateLabel}</p>
          <button type="button" aria-label={`${item.name}を開く`} disabled={opening}
            style={{ background: theme.lineColor, color: theme.activeText }} onClick={() => open(item.project_id)}>開く</button>
        </article>;
      })}
    </div>
  </dialog>;
}
