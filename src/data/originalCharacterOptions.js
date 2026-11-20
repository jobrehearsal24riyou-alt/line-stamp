// 表示名と生成用の英語を分けて管理する。
export const BODY_TYPES = [
  { id: "round", label: "丸い", prompt: "a round body" },
  { id: "stocky", label: "ずんぐり", prompt: "a stocky body" },
  { id: "long", label: "細長い", prompt: "an elongated body" },
  { id: "chibi", label: "頭が大きい・手足が短い", prompt: "a large head and short limbs" },
];
export const CHARACTER_COLORS = [
  { id: "cream", label: "クリーム", prompt: "cream", backgroundColor: "#fff7df", textColor: "#111111" },
  { id: "white", label: "白", prompt: "white", backgroundColor: "#ffffff", textColor: "#111111" },
  { id: "brown", label: "茶色", prompt: "brown", backgroundColor: "#dfc5b2", textColor: "#111111" },
  { id: "gray", label: "グレー", prompt: "gray", backgroundColor: "#e2e5ea", textColor: "#111111" },
  { id: "black", label: "黒", prompt: "black", backgroundColor: "#6b7280", textColor: "#ffffff" },
  { id: "pink", label: "ピンク", prompt: "pink", backgroundColor: "#fce0e9", textColor: "#111111" },
  { id: "blue", label: "青", prompt: "blue", backgroundColor: "#d6e9fa", textColor: "#111111" },
  { id: "green", label: "緑", prompt: "green", backgroundColor: "#d9efdf", textColor: "#111111" },
  { id: "yellow", label: "黄", prompt: "yellow", backgroundColor: "#fff2ba", textColor: "#111111" },
  { id: "purple", label: "紫", prompt: "purple", backgroundColor: "#e8ddf5", textColor: "#111111" },
  { id: "red", label: "赤", prompt: "red", backgroundColor: "#f8d1d1", textColor: "#111111" },
];
export const CHARACTER_FEATURE_CATEGORIES = [
  { id: "face", label: "顔・ほっぺ" },
  { id: "head", label: "耳・頭" },
  { id: "body", label: "体・模様" },
  { id: "clothing", label: "服・身につけるもの" },
  { id: "accessories", label: "小物・飾り" },
];

// 既存のIDと英語を保ち、保存済みキャラにも同じ特徴を復元する。
export const CHARACTER_FEATURES = [
  { id: "cheeks", categoryId: "face", label: "赤いほっぺ", prompt: "red cheeks" },
  { id: "stars", categoryId: "face", label: "星形のほっぺ", prompt: "star-shaped cheek markings" },
  { id: "freckles", categoryId: "face", label: "そばかす", prompt: "freckles" },
  { id: "round-eyes", categoryId: "face", label: "まんまるの目", prompt: "large round eyes" },
  { id: "droopy-eyes", categoryId: "face", label: "たれ目", prompt: "gently downturned eyes" },
  { id: "eyebrows", categoryId: "face", label: "太いまゆげ", prompt: "thick eyebrows" },
  { id: "leaf", categoryId: "head", label: "頭に葉っぱ", prompt: "a small leaf on top of its head" },
  { id: "ear", categoryId: "head", label: "片耳だけ違う色", prompt: "one ear in the accent color" },
  { id: "horns", categoryId: "head", label: "小さな角", prompt: "small horns" },
  { id: "round-ears", categoryId: "head", label: "丸い耳", prompt: "small round ears" },
  { id: "floppy-ears", categoryId: "head", label: "たれ耳", prompt: "soft floppy ears" },
  { id: "tuft", categoryId: "head", label: "頭にひと房の毛", prompt: "a small tuft of hair on top of its head" },
  { id: "stripes", categoryId: "body", label: "縞模様", prompt: "striped markings" },
  { id: "dots", categoryId: "body", label: "水玉模様", prompt: "polka-dot markings" },
  { id: "belly", categoryId: "body", label: "白いおなか", prompt: "a white belly patch" },
  { id: "chest-heart", categoryId: "body", label: "胸にハート模様", prompt: "a heart-shaped marking on its chest" },
  { id: "back-star", categoryId: "body", label: "背中に星模様", prompt: "a star-shaped marking on its back" },
  { id: "fluffy-tail", categoryId: "body", label: "ふわふわのしっぽ", prompt: "a fluffy tail" },
  { id: "scarf", categoryId: "clothing", label: "スカーフ", prompt: "a scarf" },
  { id: "hat", categoryId: "clothing", label: "帽子", prompt: "a small hat" },
  { id: "ribbon", categoryId: "clothing", label: "リボン", prompt: "a ribbon" },
  { id: "bow-tie", categoryId: "clothing", label: "蝶ネクタイ", prompt: "a bow tie" },
  { id: "cape", categoryId: "clothing", label: "小さなマント", prompt: "a short cape" },
  { id: "vest", categoryId: "clothing", label: "ベスト", prompt: "a small vest" },
  { id: "bag", categoryId: "accessories", label: "ポシェット", prompt: "a small crossbody pouch" },
  { id: "bell", categoryId: "accessories", label: "鈴", prompt: "a small bell pendant" },
  { id: "badge", categoryId: "accessories", label: "丸いバッジ", prompt: "a plain round badge without text" },
  { id: "flower", categoryId: "accessories", label: "花飾り", prompt: "a small flower ornament beside one ear" },
  { id: "crown", categoryId: "accessories", label: "小さな王冠", prompt: "a tiny crown" },
  { id: "glasses", categoryId: "accessories", label: "丸メガネ", prompt: "round glasses" },
];
export const PERSONALITIES = [
  { id: "", label: "指定なし", prompt: "" },
  { id: "relaxed", label: "のんびり", prompt: "a relaxed, easygoing demeanor" },
  { id: "shy", label: "照れ屋", prompt: "a shy demeanor" },
  { id: "energetic", label: "元気", prompt: "a lively, energetic demeanor" },
  { id: "sleepy", label: "眠そう", prompt: "a sleepy demeanor" },
  { id: "gentle", label: "やさしい", prompt: "a gentle, caring demeanor" },
  { id: "curious", label: "好奇心旺盛", prompt: "a curious, inquisitive demeanor" },
  { id: "mischievous", label: "いたずら好き", prompt: "a playful, mischievous demeanor" },
  { id: "timid", label: "怖がり", prompt: "a timid, easily startled demeanor" },
  { id: "confident", label: "自信満々", prompt: "a confident, self-assured demeanor" },
  { id: "cool", label: "クール", prompt: "a cool, composed demeanor" },
  { id: "clumsy", label: "おっちょこちょい", prompt: "a lovable, clumsy demeanor" },
  { id: "affectionate", label: "甘えん坊", prompt: "an affectionate, cuddly demeanor" },
  { id: "serious", label: "まじめ", prompt: "an earnest, diligent demeanor" },
  { id: "dreamy", label: "夢見がち", prompt: "a dreamy, absent-minded demeanor" },
  { id: "stubborn", label: "頑固", prompt: "a stubborn, determined demeanor" },
  { id: "proud", label: "得意げ", prompt: "a proud, pleased-with-itself demeanor" },
];
export const EXPRESSIONS = [
  { id: "smile", label: "笑顔", prompt: "smiling" },
  { id: "laugh", label: "大笑い", prompt: "laughing" },
  { id: "surprise", label: "驚き", prompt: "a surprised expression" },
  { id: "sad", label: "悲しい", prompt: "a sad expression" },
  { id: "angry", label: "怒り", prompt: "an angry expression" },
  { id: "blush", label: "照れ", prompt: "a shy, blushing expression" },
  { id: "sleepy", label: "眠そう", prompt: "a sleepy expression" },
  { id: "confused", label: "困り顔", prompt: "a puzzled expression" },
];
export const CHARACTER_RELATIONS = [
  { id: "holding", label: "持っている", prompt: "holding" },
  { id: "merged", label: "一体化", prompt: "merged with" },
  { id: "disguised", label: "擬態", prompt: "disguised as" },
];

export function newCharacterSettings() {
  return {
    subject: null, combination: null, relationId: "holding",
    bodyId: "round", mainColorId: "cream", accentColorId: "blue",
    featureIds: [], personalityId: "", extra: "", styleId: "", styleParts: [],
  };
}
