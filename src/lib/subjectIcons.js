import fallback from "../assets/subject-icons/custom.svg";

// パッケージに同封した画像だけを参照する。利用者が追加したIDは共通画像にする。
const icons = import.meta.glob("../assets/subject-icons/*.svg", { eager: true, query: "?url", import: "default" });
export function getSubjectIcon(id) {
  return icons[`../assets/subject-icons/${id}.svg`] || fallback;
}
