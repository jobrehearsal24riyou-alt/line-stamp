import React from "react";
import ReactDOM from "react-dom/client";

import CategorySelector from "./components/CategorySelector";
import SubcategorySelector from "./components/SubcategorySelector";
import SelectorCard from "./components/SelectorCard";
import SubstyleSelector from "./components/SubstyleSelector";
import PromptPreview from "./components/PromptPreview";
import LineStampMaker from "./components/LineStampMaker";
import LinePromptSet from "./components/LinePromptSet";
import StampGallery from "./components/StampGallery";
import OriginalCharacterMaker from "./components/OriginalCharacterMaker";
import DataManagement from "./components/DataManagement";
import HelpPopup, { HelpVisibilityContext } from "./components/HelpPopup";

import { usePromptData } from "./hooks/usePromptData";
import { createTheme, THEME_OPTIONS } from "./constants/theme";
import "./App.css";
// 以下テスト用import
import { invoke } from "@tauri-apps/api/core";
import { check } from "@tauri-apps/plugin-updater";

const ICON_FEATURE_AVAILABLE = false;

function MainApp() {
  const {
    // アイコン用
    categories, styles, substyles,
    middleCategoryList, filteredItems,
    selectedCategory, setSelectedCategory,
    selectedSubCategoryName,
    selectedItemId, setSelectedItemId,
    selectedStyle, setSelectedStyle,
    selectedPromptParts,
    editablePrompt, setEditablePrompt,
    isCopied,
    handleMiddleCategoryChange,
    handleCheckboxChange,
    handleCopy,

    // LINE用
    lineSubjects, lineCombinationCategories, lineCombinations,
    filteredSubjects,
    selectedAnimalType, setSelectedAnimalType,
    selectedSubjectId, setSelectedSubjectId,
    selectedCombinationCategoryId, setSelectedCombinationCategoryId,
    selectedCombinationId, setSelectedCombinationId,
    lineSelectedStyle, setLineSelectedStyle,
    lineSubstyles,
    lineSelectedPromptParts,
    lineEditablePrompt, setLineEditablePrompt,
    lineIsCopied,
    handleLineCheckboxChange,
    handleLineCopy,
    reloadMasterData,

    // テーマ
    isDarkMode: startsInDarkMode,
  } = usePromptData();

  const [themeId, setThemeId] = React.useState(() => {
    const savedTheme = window.localStorage.getItem("app-theme");
    return THEME_OPTIONS.some(({ id }) => id === savedTheme)
      ? savedTheme
      : startsInDarkMode ? "dark" : "light";
  });
  const theme = createTheme(themeId);
  const { isDarkMode } = theme;
  function changeTheme(nextThemeId) {
    setThemeId(nextThemeId);
    window.localStorage.setItem("app-theme", nextThemeId);
  }
  const [activeTab, setActiveTab] = React.useState("stamps");
  const [setCount, setSetCount] = React.useState(8);
  const [isHelpVisible, setIsHelpVisible] = React.useState(true);
  const [lineBubbleSettings, setLineBubbleSettings] = React.useState({
    enabled: false,
    bubbleId: "none",
    sizeId: "medium",
    colorId: "none",
  });
  const [isIconTabVisible, setIsIconTabVisible] = React.useState(() => {
    const savedValue = window.localStorage.getItem("icon-tab-visible");
    return ICON_FEATURE_AVAILABLE && savedValue === "true";
  });
  const [isCheckingForUpdates, setIsCheckingForUpdates] = React.useState(false);
  const [updateStatus, setUpdateStatus] = React.useState("");
  const inactiveTabBackground = "var(--inactive-tab-bg)";
  const inactiveTabText = "var(--inactive-tab-text)";
  const topTabStyle = (tabKey, activeColor = theme.activeBg) => ({
    color: activeTab === tabKey ? "var(--color-on-accent)" : inactiveTabText,
    background: activeTab === tabKey ? activeColor : inactiveTabBackground,
  });

  React.useEffect(() => {
    if (!ICON_FEATURE_AVAILABLE && isIconTabVisible) {
      setIsIconTabVisible(false);
      return;
    }
    window.localStorage.setItem("icon-tab-visible", String(isIconTabVisible));
    if (!isIconTabVisible && activeTab === "icons") {
      setActiveTab("stamps");
    }
  }, [activeTab, isIconTabVisible]);


  // ↓↓↓ test用 ↓↓↓
  async function handleStartLLM() {
    try {
      await invoke("start_llm_server");
      alert("LLMサーバー起動リクエストを送信しました");
    } catch (e) {
      console.error("LLMサーバー起動エラー:", e);
      alert("エラー: " + e);
    }
  }

  async function handleCheckForUpdates() {
    if (isCheckingForUpdates) return;

    setIsCheckingForUpdates(true);
    setUpdateStatus("更新を確認しています…");

    try {
      const update = await check();
      if (!update) {
        setUpdateStatus("現在、利用可能な更新はありません。");
        return;
      }

      const notes = update.body ? `\n\n${update.body}` : "";
      if (!window.confirm(`バージョン ${update.version} に更新できます。ダウンロードしてインストールしますか？${notes}`)) {
        setUpdateStatus("更新をキャンセルしました。");
        return;
      }

      await update.downloadAndInstall((event) => {
        if (event.event === "Started") {
          setUpdateStatus("更新ファイルをダウンロードしています…");
        } else if (event.event === "Progress") {
          setUpdateStatus("更新ファイルをダウンロードしています…");
        } else if (event.event === "Finished") {
          setUpdateStatus("更新をインストールしています…");
        }
      });
      setUpdateStatus("更新をインストールしました。アプリを再起動してください。");
    } catch (error) {
      console.error("アプリ更新エラー:", error);
      setUpdateStatus(`更新の確認に失敗しました: ${error}`);
    } finally {
      setIsCheckingForUpdates(false);
    }
  }
  // ↑↑↑ ここまで ↑↑↑
  return (
    <HelpVisibilityContext.Provider value={isHelpVisible}>
    <main className={`container ${isDarkMode ? "" : "light-mode"}`} style={{ ...theme.cssVariables, color: theme.textMain }}>

      <div className="help-visibility-bar">
        <label className="theme-picker">
          テーマ
          <select value={themeId} onChange={(event) => changeTheme(event.target.value)}>
            {THEME_OPTIONS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <button type="button" className="help-visibility-toggle" aria-pressed={isHelpVisible}
          onClick={() => setIsHelpVisible((visible) => !visible)}>
          {isHelpVisible ? "？ヘルプを非表示" : "？ヘルプを表示"}
        </button>
      </div>

      <div className="tab-menu">
        {isIconTabVisible && <span className="button-help-pair"><button className={`tab-button ${activeTab === "icons" ? "active" : ""}`} onClick={() => setActiveTab("icons")} style={topTabStyle("icons")}>アイコン</button><HelpPopup label="アイコン" text={"種類と画風を選び、アイコン画像用の\nプロンプトを作成します。"} align="left" /></span>}
        <span className="button-help-pair">
          <button
            className={`tab-button ${activeTab === "stamps" ? "active" : ""}`}
            onClick={() => setActiveTab("stamps")}
            style={topTabStyle("stamps", theme.lineColor)}
          >LINEスタンプ</button>
          <HelpPopup label="LINEスタンプ" text={"キャラクターや画風などを選び、1枚分の\n画像生成プロンプトを作成します。"} align="left" />
        </span>
        <span className="button-help-pair"><button className={`tab-button ${activeTab === "set" ? "active" : ""}`} onClick={() => setActiveTab("set")} style={topTabStyle("set", theme.lineColor)}>セット用プロンプト</button><HelpPopup label="セット用プロンプト" text={"1枚目を基準に、8枚または16枚のセット用\nプロンプトをまとめて作成します。"} /></span>
        <span className="button-help-pair">
          <button className={`tab-button ${activeTab === "original" ? "active" : ""}`}
            onClick={() => setActiveTab("original")} style={topTabStyle("original", theme.lineColor)}>オリジナルキャラ</button>
          <HelpPopup label="オリジナルキャラ" text={"同じキャラクターで表情・ポーズを変えた\n8枚のプロンプトを作成し、保存できます。"} />
        </span>
        <span className="button-help-pair"><button className={`tab-button ${activeTab === "gallery" ? "active" : ""}`} onClick={() => setActiveTab("gallery")} style={topTabStyle("gallery", theme.lineColor)}>ギャラリー</button><HelpPopup label="ギャラリー" text={"生成した画像を取り込み、スタンプの\nセットごとに整理・管理します。"} /></span>
        <span className="button-help-pair"><button className={`tab-button ${activeTab === "data" ? "active" : ""}`} onClick={() => setActiveTab("data")} style={topTabStyle("data", theme.lineColor)}>データ追加</button><HelpPopup label="データ追加" text={"キャラクターや画風などの選択肢を\n追加・編集します。"} /></span>
        <span className="button-help-pair"><button className={`tab-button ${activeTab === "settings" ? "active" : ""}`} onClick={() => setActiveTab("settings")} style={topTabStyle("settings")}>設定</button><HelpPopup label="設定" text={"表示モードやタブ表示、アプリの\n更新確認などを設定します。"} /></span>
      </div>

      {/* アイコンタブ */}
      <div className={`tab-content ${activeTab === "icons" ? "active" : ""}`}>
        <h2>アイコン制作</h2>

        <CategorySelector
          categories={categories}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          theme={theme}
        />

        <SubcategorySelector
          selectedCategory={selectedCategory}
          middleCategoryList={middleCategoryList}
          filteredItems={filteredItems}
          selectedSubCategoryName={selectedSubCategoryName}
          selectedItemId={selectedItemId}
          handleMiddleCategoryChange={handleMiddleCategoryChange}
          setSelectedItemId={setSelectedItemId}
          theme={theme}
        />

        <SelectorCard
          label="■ 2. 画風スタイルを選択してください"
          items={styles}
          idKey="style_id"
          nameKey="style_name_ja"
          icon="✨"
          selectedId={selectedStyle}
          setSelectedId={setSelectedStyle}
          theme={theme}
        />

        <SubstyleSelector
          selectedStyle={selectedStyle}
          substyles={substyles}
          selectedPromptParts={selectedPromptParts}
          handleCheckboxChange={handleCheckboxChange}
          theme={theme}
        />

        <PromptPreview
          editablePrompt={editablePrompt}
          setEditablePrompt={setEditablePrompt}
          handleCopy={handleCopy}
          isCopied={isCopied}
          theme={theme}
        />
      </div>

      {/* LINEスタンプタブ */}
      <div className={`tab-content ${activeTab === "stamps" ? "active" : ""}`}>
        <h2 style={{ color: theme.lineColor }}>LINEスタンプ制作</h2>
        <LineStampMaker
          lineSubjects={lineSubjects}
          lineCombinationCategories={lineCombinationCategories}
          lineCombinations={lineCombinations}
          filteredSubjects={filteredSubjects}
          selectedAnimalType={selectedAnimalType}
          setSelectedAnimalType={setSelectedAnimalType}
          selectedSubjectId={selectedSubjectId}
          setSelectedSubjectId={setSelectedSubjectId}
          selectedCombinationCategoryId={selectedCombinationCategoryId}
          setSelectedCombinationCategoryId={setSelectedCombinationCategoryId}
          selectedCombinationId={selectedCombinationId}
          setSelectedCombinationId={setSelectedCombinationId}
          styles={styles}
          lineSelectedStyle={lineSelectedStyle}
          setLineSelectedStyle={setLineSelectedStyle}
          lineSubstyles={lineSubstyles}
          lineSelectedPromptParts={lineSelectedPromptParts}
          handleLineCheckboxChange={handleLineCheckboxChange}
          lineEditablePrompt={lineEditablePrompt}
          setLineEditablePrompt={setLineEditablePrompt}
          lineIsCopied={lineIsCopied}
          handleLineCopy={handleLineCopy}
          onBubbleSettingsChange={setLineBubbleSettings}
          theme={theme}
        />
      </div>

      {/* セット用プロンプトタブ */}
      <div className={`tab-content ${activeTab === "set" ? "active" : ""}`}>
        <h2 style={{ color: theme.lineColor }}>セット用プロンプト</h2>
        <div role="group" aria-label="セットの枚数" style={{ display: "flex", gap: 8 }}>
          {[8, 16].map((count) => (
            <button key={count} type="button" className="tab-button"
              aria-pressed={setCount === count}
              style={topTabStyle(setCount === count ? "set" : "", theme.lineColor)}
              onClick={() => setSetCount(count)}>
              {count}枚セット
            </button>
          ))}
        </div>
        {[8, 16].map((count) => (
          <div key={count} hidden={setCount !== count}>
            <LinePromptSet
              count={count}
              basePrompt={lineEditablePrompt}
              lineSubjects={lineSubjects}
              lineCombinations={lineCombinations}
              selectedSubjectId={selectedSubjectId}
              selectedAnimalType={selectedAnimalType}
              selectedCombinationCategoryId={selectedCombinationCategoryId}
              selectedCombinationId={selectedCombinationId}
              bubbleSettings={lineBubbleSettings}
              theme={theme}
            />
          </div>
        ))}
      </div>

      {/* オリジナルキャラタブ */}
      <div className={`tab-content ${activeTab === "original" ? "active" : ""}`}>
        <OriginalCharacterMaker theme={theme} active={activeTab === "original"} />
      </div>

      {/* ギャラリータブ */}
      <div className={`tab-content ${activeTab === "gallery" ? "active" : ""}`}>
        <StampGallery theme={theme} />
      </div>

      {/* データ追加タブ */}
      <div className={`tab-content ${activeTab === "data" ? "active" : ""}`}>
        <DataManagement theme={theme} onDataChanged={reloadMasterData} />
      </div>

      {/* 設定タブ */}
      <div className={`tab-content ${activeTab === "settings" ? "active" : ""}`}>
        <h2>設定</h2>
        <p className="setting-description">アプリの表示モードや全体設定を変更できます。</p>
        <span className="button-help-pair">
          <button className="theme-toggle-btn" onClick={() => changeTheme(isDarkMode ? "light" : "dark")}>
            {isDarkMode ? "☀️ ライトモードにする" : "🌙 ダークモードにする"}
          </button>
          <HelpPopup label="表示モード" text={"画面全体の色をライトモードと\nダークモードで切り替えます。"} align="left" />
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "20px", color: theme.textMain }}>
          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 600, cursor: "not-allowed", opacity: 0.55 }}>
            <input
              type="checkbox"
              checked={false}
              disabled
              aria-describedby="icon-feature-status"
              style={{ width: "16px", height: "16px", accentColor: theme.activeColor, cursor: "not-allowed" }}
            />
            <span>アイコンタブボタンを表示する</span>
          </label>
          <HelpPopup label="アイコンタブ" text={"アイコン機能は現在開発中のため、\nまだ有効にできません。"} align="left" />
        </div>
        <p id="icon-feature-status" className="setting-description">アイコン機能は現在開発中です。完成するまで選択できません。</p>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px" }}>
          <span className="button-help-pair">
            <button className="theme-toggle-btn" onClick={handleCheckForUpdates} disabled={isCheckingForUpdates}>
              {isCheckingForUpdates ? "更新を確認中…" : "アプリの更新を確認"}
            </button>
            <HelpPopup label="アプリの更新を確認" text={"GitHub Releasesの最新版を確認します。毎回押す必要はなく、\n更新を確認したいときだけ使用してください。"} align="left" />
          </span>
          <span className="button-help-pair">
            <button className="theme-toggle-btn" onClick={handleStartLLM}>
              🤖 LLMサーバーを起動（テスト用）
            </button>
            <HelpPopup label="LLMサーバーを起動" text={"日本語の指示でプロンプトを変更したいときに起動します。\n起動したままでも、通常の操作が遅くなることはありません。"} />
          </span>
        </div>
        {updateStatus && <p className="setting-description">{updateStatus}</p>}
      </div>
    </main>
    </HelpVisibilityContext.Provider>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <MainApp />
  </React.StrictMode>
);
