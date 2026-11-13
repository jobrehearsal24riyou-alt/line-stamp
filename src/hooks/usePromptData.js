import { useState, useEffect, useRef } from "react";
import Database from "@tauri-apps/plugin-sql";
import { initDatabase } from "../lib/initDatabase";
import { iconSeedData } from "../data/iconSeedData";

export const usePromptData = () => {
  // ==========================================
  // アイコン用 state
  // ==========================================
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [styles, setStyles] = useState([]);
  const [substyles, setSubstyles] = useState([]);

  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubCategoryName, setSelectedSubCategoryName] = useState("");
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [selectedStyle, setSelectedStyle] = useState("");
  const [selectedPromptParts, setSelectedPromptParts] = useState([]);

  const [editablePrompt, setEditablePrompt] = useState("");
  const [isCopied, setIsCopied] = useState(false);

  // ==========================================
  // LINEスタンプ用 state
  // ==========================================
  const [lineSubjects, setLineSubjects] = useState([]);
  const [lineCombinationCategories, setLineCombinationCategories] = useState([]);
  const [lineCombinations, setLineCombinations] = useState([]);

  const [selectedAnimalType, setSelectedAnimalType] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [selectedCombinationCategoryId, setSelectedCombinationCategoryId] = useState("");
  const [selectedCombinationId, setSelectedCombinationId] = useState("");

  // LINE用サブスタイル
  const [lineSelectedStyle, setLineSelectedStyle] = useState("");
  const [lineSubstyles, setLineSubstyles] = useState([]);
  const [lineSelectedPromptParts, setLineSelectedPromptParts] = useState([]);
  const loadedLineStyleRef = useRef("");

  const [lineEditablePrompt, setLineEditablePrompt] = useState("");
  const [lineIsCopied, setLineIsCopied] = useState(false);
  const [masterRevision, setMasterRevision] = useState(0);

  // ==========================================
  // テーマ
  // ==========================================
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const currentHour = new Date().getHours();
    return currentHour >= 21 || currentHour < 5;
  });

  // ==========================================
  // 1. DB初期化 → マスターデータをロード（管理画面保存後にも再利用）
  // ==========================================
  const reloadMasterData = async () => {
    try {
      await initDatabase();
      const db = await Database.load("sqlite:app.db");

      const catResult = await db.select("SELECT category_id, category_name_ja FROM categories WHERE is_enabled = 1 ORDER BY id ASC;");
      setCategories(catResult);

      const styleResult = await db.select("SELECT style_id, style_name_ja FROM styles WHERE is_enabled = 1 ORDER BY id ASC;");
      setStyles(styleResult);

      const subjectResult = await db.select("SELECT subject_id, animal_type, name_ja, name_en FROM line_subjects WHERE is_enabled = 1 ORDER BY id ASC;");
      setLineSubjects(subjectResult);

      const combCatResult = await db.select("SELECT category_id, name_ja FROM line_combination_categories WHERE is_enabled = 1 ORDER BY id ASC;");
      setLineCombinationCategories(combCatResult);
      setMasterRevision((revision) => revision + 1);
    } catch (error) {
      console.warn("DB unavailable, falling back to built-in seed data:", error);
      setCategories(iconSeedData.categories);
      setStyles(iconSeedData.styles);
      setLineSubjects([]);
      setLineCombinationCategories([]);
    }
  };

  useEffect(() => { reloadMasterData(); }, []);
  // ==========================================
  // 2. 大カテゴリ選択時：連動データ取得（アイコン用）
  // ==========================================
  useEffect(() => {
    if (!selectedCategory) {
      setSubcategories([]);
      setSelectedSubCategoryName("");
      setSelectedItemId(null);
      return;
    }

    const fetchLinkedSubcategories = async () => {
      try {
        const db = await Database.load("sqlite:app.db");
        const result = await db.select(
          `SELECT id, subcategory_id, subcategory_name_ja, item_name_ja, item_name_en
           FROM subcategories
           WHERE category_id = $1
             AND is_enabled = 1
           ORDER BY id ASC;`,
          [selectedCategory]
        );
        setSubcategories(result);

        if (result.length > 0) {
          const firstMiddleName = result[0].subcategory_name_ja;
          setSelectedSubCategoryName(firstMiddleName);
          const firstItem = result.find(sub => sub.subcategory_name_ja === firstMiddleName);
          setSelectedItemId(firstItem ? firstItem.id : result[0].id);
        } else {
          setSelectedSubCategoryName("");
          setSelectedItemId(null);
        }
      } catch (error) {
        console.warn("Using fallback subcategory data:", error);
        const fallback = iconSeedData.subcategories.filter((sub) => sub.category_id === selectedCategory);
        setSubcategories(fallback);

        if (fallback.length > 0) {
          const firstMiddleName = fallback[0].subcategory_name_ja;
          setSelectedSubCategoryName(firstMiddleName);
          setSelectedItemId(fallback[0].id);
        } else {
          setSelectedSubCategoryName("");
          setSelectedItemId(null);
        }
      }
    };
    fetchLinkedSubcategories();
  }, [selectedCategory, masterRevision]);

  // ==========================================
  // 3. 画風スタイル連動（アイコン用）
  // ==========================================
  useEffect(() => {
    if (!selectedStyle) {
      setSubstyles([]);
      return;
    }

    const fetchLinkedSubstyles = async () => {
      try {
        const db = await Database.load("sqlite:app.db");
        const result = await db.select(
          `SELECT style_prompts.prompt_id AS substyle_id,
                  style_prompts.prompt_text AS substyle_name_ja,
                  style_prompts.prompt_text AS prompt_text
           FROM style_prompts
           INNER JOIN styles ON style_prompts.style_id = styles.style_id
           WHERE styles.style_id = $1
             AND styles.is_enabled = 1
             AND style_prompts.is_enabled = 1
           ORDER BY style_prompts.sort_order ASC, style_prompts.id ASC;`,
          [selectedStyle]
        );
        setSubstyles(result);
        setSelectedPromptParts([]);
      } catch (error) {
        console.warn("Using fallback prompt data:", error);
        setSubstyles([]);
        setSelectedPromptParts([]);
      }
    };
    fetchLinkedSubstyles();
  }, [selectedStyle, masterRevision]);

  // ==========================================
  // 4. 掛け合わせカテゴリ選択時：掛け合わせ一覧取得（LINE用）
  // ==========================================
  useEffect(() => {
    if (!selectedCombinationCategoryId) {
      setLineCombinations([]);
      setSelectedCombinationId("");
      return;
    }

    const fetchLinkedCombinations = async () => {
      try {
        const db = await Database.load("sqlite:app.db");
        const result = await db.select(
          `SELECT lc.combination_id, lc.category_id, lc.name_ja, lc.name_en, c.name_ja as category_name_ja
           FROM line_combinations lc
           INNER JOIN line_combination_categories c ON lc.category_id = c.category_id
           WHERE lc.category_id = $1
             AND lc.is_enabled = 1
             AND c.is_enabled = 1
           ORDER BY lc.id ASC;`,
          [selectedCombinationCategoryId]
        );
        setLineCombinations(result);
        setSelectedCombinationId("");
      } catch (error) {
        console.warn("LINE combinations fallback is not available in the browser build.", error);
        setLineCombinations([]);
        setSelectedCombinationId("");
      }
    };
    fetchLinkedCombinations();
  }, [selectedCombinationCategoryId, masterRevision]);

  // ==========================================
  // 5. LINE用スタイル連動
  // ==========================================
  useEffect(() => {
    let cancelled = false;
    if (!lineSelectedStyle) {
      loadedLineStyleRef.current = "";
      setLineSubstyles([]);
      setLineSelectedPromptParts([]);
      return () => { cancelled = true; };
    }

    const styleChanged = loadedLineStyleRef.current !== lineSelectedStyle;
    if (styleChanged) {
      loadedLineStyleRef.current = "";
      setLineSubstyles([]);
      setLineSelectedPromptParts([]);
    }

    const fetchLineSubstyles = async () => {
      try {
        const db = await Database.load("sqlite:app.db");
        const result = await db.select(
          `SELECT style_prompts.prompt_id AS substyle_id,
                  COALESCE(NULLIF(TRIM(style_prompts.display_name_ja), ''), style_prompts.prompt_text) AS substyle_name_ja,
                  style_prompts.prompt_text AS prompt_text
           FROM style_prompts
           INNER JOIN styles ON style_prompts.style_id = styles.style_id
           WHERE styles.style_id = $1
             AND styles.is_enabled = 1
             AND style_prompts.is_enabled = 1
           ORDER BY style_prompts.sort_order ASC, style_prompts.id ASC;`,
          [lineSelectedStyle]
        );
        if (cancelled) return;
        setLineSubstyles(result);
        if (styleChanged) {
          setLineSelectedPromptParts(result.length ? [result[0].prompt_text] : []);
          loadedLineStyleRef.current = lineSelectedStyle;
        } else {
          const available = new Set(result.map((item) => item.prompt_text));
          setLineSelectedPromptParts((current) => current.filter((part) => available.has(part)));
        }
      } catch (error) {
        if (cancelled) return;
        console.warn("LINE substyle fallback is not available in the browser build:", error);
        setLineSubstyles([]);
        setLineSelectedPromptParts([]);
        loadedLineStyleRef.current = "";
      }
    };
    fetchLineSubstyles();
    return () => { cancelled = true; };
  }, [lineSelectedStyle, masterRevision]);

  // ==========================================
  // アイコン用：派生データ
  // ==========================================
  const middleCategoryList = Array.from(
    new Set(subcategories.map((sub) => sub.subcategory_name_ja).filter(Boolean))
  );

  const filteredItems = subcategories.filter(
    (sub) => sub.subcategory_name_ja === selectedSubCategoryName
  );

  const handleMiddleCategoryChange = (middleName) => {
    setSelectedSubCategoryName(middleName);
    const targetGroupItems = subcategories.filter(sub => sub.subcategory_name_ja === middleName);
    if (targetGroupItems.length > 0) {
      setSelectedItemId(targetGroupItems[0].id);
    }
  };

  const handleCheckboxChange = (promptText) => {
    if (selectedPromptParts.includes(promptText)) {
      setSelectedPromptParts(selectedPromptParts.filter(p => p !== promptText));
    } else {
      setSelectedPromptParts([...selectedPromptParts, promptText]);
    }
  };

  // ==========================================
  // LINE用：animal_typeで絞り込んだ主役一覧
  // ==========================================
  const filteredSubjects = selectedAnimalType
    ? lineSubjects.filter(s => s.animal_type === selectedAnimalType)
    : lineSubjects;

  // ==========================================
  // LINE用：サブスタイルチェックボックス
  // ==========================================
  const handleLineCheckboxChange = (promptText) => {
    setLineSelectedPromptParts((current) => current.includes(promptText)
      ? current.filter((part) => part !== promptText)
      : [...current, promptText]);
  };

  // ==========================================
  // アイコン用：プロンプト自動生成
  // ==========================================
  useEffect(() => {
    const activeSubData = subcategories.find(sub => sub.id === selectedItemId);
    const objectPrompt = activeSubData ? activeSubData.item_name_en : "";
    const stylePromptTexts = substyles
      .map((sub) => sub.prompt_text)
      .filter(Boolean);
    const generated = [objectPrompt, ...stylePromptTexts].filter(Boolean).join(", ");
    setEditablePrompt(generated);
  }, [selectedItemId, substyles, subcategories]);

  // ==========================================
  // アイコン用：コピー
  // ==========================================
  const handleCopy = async () => {
    if (!editablePrompt) return;
    try {
      await navigator.clipboard.writeText(editablePrompt);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (error) {
      console.error("プロンプトのコピーに失敗しました:", error);
    }
  };

  // ==========================================
  // LINE用：コピー
  // ==========================================
  const handleLineCopy = async () => {
    if (!lineEditablePrompt) return;
    try {
      await navigator.clipboard.writeText(lineEditablePrompt);
      setLineIsCopied(true);
      setTimeout(() => setLineIsCopied(false), 2000);
    } catch (error) {
      console.error("LINEプロンプトのコピーに失敗しました:", error);
    }
  };

  return {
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
    reloadMasterData,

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

    // テーマ
    isDarkMode, setIsDarkMode,
  };
};
