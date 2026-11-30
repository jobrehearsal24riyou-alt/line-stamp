// アプリ全体で使うカラー定数とテーマ生成関数
// 画面色とCSS変数はここで管理する（吹き出しの色見本は除く）

const COLORS = {
  active: "#3b82f6",      // 選択時のボーダー・アクセント色
  success: "#10b981",     // コピー完了時のボタン色
  line: "#06C755",        // LINEタブ：ライム色（ライトモード）
  lineDark: "#049A41",    // LINEタブ：暗めライム色（ダークモード）
};

const SHARED_CSS_COLORS = {
  "--color-translate-bg": "#d6efff",
  "--color-translate-text": "#204a65",
  "--color-translate-border": "#a8d6ef",
  "--color-on-accent": "#ffffff",
  "--color-subdued-on-accent": "rgba(255,255,255,0.8)",
  "--color-error": "#dc2626",
  "--color-error-text": "#b91c1c",
  "--color-error-bg": "#fef2f2",
  "--color-notice": "#16a34a",
  "--color-ai": "#7c3aed",
  "--color-analysis": "#0891b2",
  "--color-import": "#0f766e",
  "--color-copy-confirmation": "#ea580c",
  "--color-image-bg": "#f8fafc",
  "--color-overlay": "rgba(15,23,42,.62)",
  "--color-swatch-border": "rgba(0,0,0,0.15)",
  "--color-button-shadow": "rgba(0,0,0,0.1)",
  "--color-card-shadow": "rgba(0, 0, 0, 0.05)",
  "--color-popup-shadow": "rgba(15, 23, 42, 0.24)",
  "--color-selected-dark": "rgba(59, 130, 246, 0.08)",
  "--color-selected-light": "rgba(37, 99, 235, 0.06)",
  "--color-button-hover": "#1d4ed8",
};

const createBaseTheme = (isDarkMode) => ({
  cssVariables: {
    ...SHARED_CSS_COLORS,
    "--color-character-motif-bg": isDarkMode ? "#193c35" : "#e9f6ef",
    "--color-character-combination-bg": isDarkMode ? "#233852" : "#eaf3fc",
    "--color-character-appearance-bg": isDarkMode ? "#3b2e4e" : "#f3edfa",
    "--bg-main": isDarkMode ? "#0f172a" : "#f8fafc",
    "--bg-card": isDarkMode ? "#1e293b" : "#ffffff",
    "--bg-card-hover": isDarkMode ? "#334155" : "#f1f5f9",
    "--border-color": isDarkMode ? "rgba(255, 255, 255, 0.08)" : "#e2e8f0",
    "--text-main": isDarkMode ? "#f8fafc" : "#0f172a",
    "--text-muted": isDarkMode ? "#94a3b8" : "#64748b",
    "--accent-color": isDarkMode ? "#3b82f6" : "#2563eb",
    "--accent-shadow": isDarkMode ? "rgba(59, 130, 246, 0.4)" : "rgba(37, 99, 235, 0.15)",
    "--inactive-tab-bg": isDarkMode ? "#475569" : "#e5e7eb",
    "--inactive-tab-text": isDarkMode ? "#e2e8f0" : "#475569",
  },
  textMain: isDarkMode ? "#f8fafc" : "#334155",
  textMuted: isDarkMode ? "#94a3b8" : "#64748b",
  cardBg: isDarkMode ? "rgba(255, 255, 255, 0.03)" : "#ffffff",
  cardBorder: isDarkMode ? "#475569" : "#cbd5e1",
  activeBg: isDarkMode ? "#1e3a8a" : "#3b82f6",
  activeText: "#ffffff",
  panelBg: isDarkMode ? "#1e293b" : "#f8fafc",
  // アコーディオン内部の背景（全体背景より少し違う色）
  accordionBg: isDarkMode ? "#162032" : "#f0f4f8",
  previewBg: isDarkMode ? "#0f172a" : "#f1f5f9",
  previewText: isDarkMode ? "#e2e8f0" : "#1e293b",
  inputBg: isDarkMode ? "#1e293b" : "#ffffff",
  activeColor: COLORS.active,
  successColor: COLORS.success,
  lineColor: isDarkMode ? COLORS.lineDark : COLORS.line,
});

const PALETTES = {
  mint: { label: "ミント", background: "#f0faf5", surface: "#ffffff", panel: "#e0f2e9", border: "#abcdbd", text: "#203b30", muted: "#4d695c", accent: "#287456", onAccent: "#ffffff" },
  sakura: { label: "さくら", background: "#fff5f7", surface: "#fffdfd", panel: "#fbe5ec", border: "#ddbac7", text: "#492c39", muted: "#795463", accent: "#a04368", onAccent: "#ffffff" },
  sky: { label: "そら", background: "#eff8ff", surface: "#fbfdff", panel: "#e0effd", border: "#aec9e1", text: "#213b54", muted: "#4b657d", accent: "#256aa2", onAccent: "#ffffff" },
  lavender: { label: "ラベンダー", background: "#f8f4fd", surface: "#fefcff", panel: "#eee4f8", border: "#cdbddd", text: "#3d3052", muted: "#665678", accent: "#7045a0", onAccent: "#ffffff" },
  cafe: { label: "カフェ", background: "#fff8e9", surface: "#fffdf7", panel: "#f4e8d4", border: "#d0b99e", text: "#493627", muted: "#725c49", accent: "#845536", onAccent: "#ffffff" },
  navy: { label: "ネイビー", background: "#101d33", surface: "#1a2b45", panel: "#223652", border: "#4b6382", text: "#eef6ff", muted: "#b4c5da", accent: "#86d3ff", onAccent: "#10243a" },
};

export const THEME_OPTIONS = [
  { id: "light", label: "ライト" },
  { id: "dark", label: "ダーク" },
  ...Object.entries(PALETTES).map(([id, { label }]) => ({ id, label })),
];

/** @param {string} themeId 選択したテーマのID */
export function createTheme(themeId) {
  const isDarkMode = themeId === "dark" || themeId === "navy";
  const base = createBaseTheme(isDarkMode);
  if (!Object.hasOwn(PALETTES, themeId)) return { ...base, isDarkMode };

  const { background, surface, panel, border, text, muted, accent, onAccent } = PALETTES[themeId];
  return {
    ...base,
    isDarkMode,
    textMain: text,
    textMuted: muted,
    cardBg: surface,
    cardBorder: border,
    activeBg: accent,
    activeText: onAccent,
    activeColor: accent,
    lineColor: accent,
    panelBg: panel,
    accordionBg: panel,
    previewBg: panel,
    previewText: text,
    inputBg: surface,
    cssVariables: {
      ...base.cssVariables,
      "--bg-main": background,
      "--bg-card": surface,
      "--bg-card-hover": panel,
      "--border-color": border,
      "--text-main": text,
      "--text-muted": muted,
      "--accent-color": accent,
      "--accent-shadow": `${accent}40`,
      "--inactive-tab-bg": panel,
      "--inactive-tab-text": text,
      "--color-on-accent": onAccent,
      "--color-subdued-on-accent": onAccent,
      "--color-button-hover": accent,
      "--color-selected-dark": `${accent}20`,
      "--color-selected-light": `${accent}18`,
      ...(isDarkMode ? {
        "--color-ai": "#c4a5ff",
        "--color-analysis": "#7ee4f5",
        "--color-error": "#fca5a5",
        "--color-import": "#80dfd0",
        "--color-copy-confirmation": "#fdba74",
      } : {}),
    },
  };
}
