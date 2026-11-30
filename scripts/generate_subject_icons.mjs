import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// 小さく表示しても見分けやすい、同じ輪郭線とパステル配色のオリジナルSVG。
const ink = '#584c4a';
const cream = '#fff5df';
const tan = '#dcb58e';
const gray = '#b9c6cd';
const brown = '#b98966';
const orange = '#edba7f';
const white = '#fffdf8';
const dark = '#6f737c';
const pink = '#edb7bc';
const green = '#b3d5b3';
const blue = '#a4cddd';
const path = (d, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const ellipse = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const circle = (x, y, r, fill) => ellipse(x, y, r, r, fill);
const eye = (x, y, r = 1.8) => ellipse(x, y, r, r, ink, 'stroke="none"');
const eyes = () => eye(24, 32) + eye(40, 32);
const muzzle = (fill = cream) => ellipse(32, 40, 10, 7, fill, 'stroke="none"') + path('M29 37 Q32 35 35 37 L32 40 Z', ink) + path('M32 40 V43 M28 43 Q32 46 36 43');
const roundEars = (fill, r = 8) => circle(15, 15, r, fill) + circle(49, 15, r, fill);
const pointEars = (fill, tall = false) => path(`M12 26 L${tall ? 10 : 12} ${tall ? 4 : 8} L27 19 M37 19 L${tall ? 54 : 52} ${tall ? 4 : 8} L52 26`, fill);
const floppyEars = (fill) => ellipse(13, 29, 7, 16, fill) + ellipse(51, 29, 7, 16, fill);
const face = (fill, ears = roundEars(fill), markings = '', snout = muzzle()) => ears + ellipse(32, 33, 22, 21, fill) + markings + eyes() + snout;
const cat = (fill, markings = '', folded = false, fluffy = false) => face(fill,
  folded ? path('M11 24 Q6 10 24 16 M40 16 Q58 10 53 24', fill) : pointEars(fill),
  markings + path('M11 35 L5 33 M11 40 L5 41 M53 35 L59 33 M53 40 L59 41'),
  muzzle(fluffy ? white : cream));
const tabby = (fill, stripe) => cat(fill, path('M23 15 L26 23 M32 13 V22 M41 15 L38 23', 'none', `stroke="${stripe}" stroke-width="3"`));
const fox = (fill = orange) => pointEars(fill) + path('M10 25 Q32 10 54 25 L48 43 L32 56 L16 43 Z', fill) + path('M12 29 L32 48 L52 29 L46 46 L32 55 L18 46 Z', cream, 'stroke="none"') + eyes() + path('M28 43 Q32 40 36 43 L32 47 Z', ink);
const raccoon = (fill = gray) => face(fill, roundEars(fill, 7), path('M13 25 Q22 18 32 28 Q42 18 51 25 L48 37 Q39 39 32 34 Q25 39 16 37 Z', dark, 'stroke="none"'));
const dog = (fill, earKind = 'floppy', marks = '') => face(fill, earKind === 'point' ? pointEars(fill) : floppyEars(fill), marks);
const horse = (fill, ears = pointEars(fill, true), mane = dark) => ears + ellipse(32, 34, 18, 23, fill) + path('M20 16 Q32 7 43 15 L37 25 L30 18 L22 24 Z', mane) + ellipse(32, 45, 16, 10, cream) + eye(25, 31) + eye(39, 31) + eye(27, 45, 1.4) + eye(37, 45, 1.4);
const bird = (fill, wing = cream, beak = orange, decoration = '') => ellipse(33, 35, 19, 22, fill) + ellipse(24, 41, 8, 12, wing) + path('M47 28 L59 33 L47 38 Z', beak) + eye(39, 25, 2) + path('M24 56 L20 60 M36 56 L40 60', 'none', `stroke="${ink}"`) + decoration;
const seaBody = (fill, d, details = '') => path(d, fill) + details;
const wings = (fill) => path('M26 34 Q6 4 5 25 L19 44 M38 34 Q58 4 59 25 L45 44', fill);
const reptile = (fill, decorations = '') => decorations + path('M12 41 Q7 26 22 24 L34 26 L42 16 Q59 15 59 28 Q57 38 43 36 L39 49 L21 49 L13 55 L13 46 L5 47 Z', fill) + eye(49, 24) + path('M45 32 H55 M23 48 V56 M35 48 V56');

const icons = {
  cat_chatora: tabby(orange, brown), cat_sabatora: tabby(gray, dark),
  cat_kuro: cat(dark) + circle(24, 32, 3, cream) + circle(40, 32, 3, cream) + eye(24, 32, 1.2) + eye(40, 32, 1.2), cat_shiro: cat(white),
  cat_mike: cat(white, path('M12 25 Q12 12 27 15 L27 30 Z', orange, 'stroke="none"') + path('M37 16 Q53 14 53 30 L39 28 Z', dark, 'stroke="none"')),
  cat_kijitora: tabby(tan, brown), cat_scottish: cat(gray, '', true),
  cat_persian: cat(cream, path('M13 26 L7 31 L12 36 L6 40 L14 45 M51 26 L57 31 L52 36 L58 40 L50 45', cream), false, true),
  dog_shiba: dog(orange, 'point'), dog_poodle: face(brown, roundEars(brown, 11), circle(20, 18, 7, brown) + circle(31, 15, 8, brown) + circle(43, 18, 7, brown)),
  dog_chihuahua: face(tan, pointEars(tan, true)), dog_golden: dog('#e7c58d'),
  dog_french: dog(gray, 'point', ellipse(32, 28, 5, 13, cream, 'stroke="none"')),
  dog_dachshund: face(brown, floppyEars(dark), '', ellipse(32, 42, 13, 8, tan) + circle(32, 39, 3, ink)),
  dog_pomeranian: face(orange, pointEars(orange), path('M12 27 L7 33 L11 40 L8 45 L18 51 M52 27 L57 33 L53 40 L56 45 L46 51', orange)),
  dog_corgi: face(orange, pointEars(orange, true), path('M28 14 L36 14 L39 43 L25 43 Z', cream, 'stroke="none"')),
  zoo_panda: face(white, roundEars(dark), ellipse(23, 31, 7, 9, dark) + ellipse(41, 31, 7, 9, dark), muzzle(white)) + circle(24, 31, 2.5, white) + circle(40, 31, 2.5, white) + eye(24, 31, 1) + eye(40, 31, 1),
  zoo_koala: face(gray, roundEars(gray, 11), '', ellipse(32, 36, 6, 9, dark)),
  zoo_kangaroo: face(tan, ellipse(19, 13, 6, 12, tan) + ellipse(45, 13, 6, 12, tan)),
  zoo_lion: circle(32, 32, 28, brown) + face('#f0d49c', roundEars(brown, 7)),
  zoo_elephant: ellipse(13, 30, 11, 17, gray) + ellipse(51, 30, 11, 17, gray) + ellipse(32, 29, 18, 19, gray) + eyes() + path('M27 33 V49 Q27 60 39 55 L40 50 Q33 53 36 43 V33', gray),
  zoo_giraffe: path('M23 38 L20 60 H44 L41 38', '#f0d49c') + path('M22 15 V6 M42 15 V6') + circle(22, 6, 3, brown) + circle(42, 6, 3, brown) + face('#f0d49c', pointEars('#f0d49c'), circle(18, 32, 4, brown) + circle(44, 44, 4, brown)),
  zoo_fox: fox(), zoo_raccoon: raccoon(),
  aquarium_dolphin: seaBody(blue, 'M7 42 Q11 23 30 24 L34 12 L41 25 Q49 27 51 34 L61 36 L50 42 Q42 56 24 49 L17 56 L18 45 L6 48 L2 38 Z', path('M21 45 Q35 52 48 41', cream, 'stroke="none"') + eye(45, 33) + path('M28 41 L37 49 L38 39', blue)),
  aquarium_otter: face(brown, roundEars(brown, 6), ellipse(32, 41, 17, 11, cream, 'stroke="none"')),
  aquarium_seal: ellipse(32, 41, 23, 16, '#d8e0e4') + ellipse(33, 28, 19, 18, '#d8e0e4') + path('M10 43 L3 53 L19 51 M53 43 L61 53 L46 51', '#d8e0e4') + eyes() + muzzle(white) + path('M23 39 L13 37 M23 42 L12 43 M41 39 L51 37 M41 42 L52 43'),
  aquarium_jellyfish: path('M16 39 Q12 54 20 57 M27 40 Q33 53 26 60 M40 40 Q34 54 42 59 M49 39 Q54 50 49 55', 'none', 'stroke="#bd9ec8" stroke-width="4"') + path('M8 37 Q6 9 32 8 Q58 9 56 37 Q49 43 44 37 Q37 43 32 37 Q25 43 20 37 Q13 43 8 37 Z', '#dcc2e8') + eye(24, 28) + eye(40, 28),
  aquarium_whale: ellipse(29, 36, 24, 18, '#91bad4') + path('M49 36 L59 25 L61 40 L55 47 L44 46', '#91bad4') + path('M12 43 Q26 55 44 44', cream, 'stroke="none"') + eye(15, 32) + path('M21 14 V5 M21 8 L15 5 M21 8 L27 5', 'none', `stroke="${blue}"`),
  aquarium_seaturtle: ellipse(32, 33, 19, 15, green) + ellipse(32, 13, 8, 9, green) + path('M17 22 L7 17 L10 31 M47 22 L57 17 L54 31 M18 43 L11 55 L25 49 M46 43 L53 55 L39 49', green) + ellipse(32, 34, 13, 11, '#cbdbaa') + path('M32 24 L25 29 V39 L32 45 L39 39 V29 Z') + eye(29, 12, 1.3) + eye(35, 12, 1.3),
  aquarium_mantaray: path('M32 17 Q19 16 3 38 Q17 36 24 48 L32 42 L40 48 Q47 36 61 38 Q45 16 32 17 Z', '#a7bed5') + path('M31 42 Q25 56 38 61') + eye(27, 24) + eye(37, 24),
  aquarium_seahorse: path('M36 10 L44 5 L45 16 L52 19 L52 25 L40 28 Q49 37 40 46 Q30 49 33 55 Q37 60 41 54 Q45 62 35 62 Q21 61 24 48 L28 37 L21 37 L26 29 L23 21 Q21 10 36 10 Z', '#edc79f') + eye(36, 19) + path('M30 33 L39 36 M28 40 L37 43'),
  bird_penguin: bird(dark, white), bird_owl: face(tan, pointEars(tan), circle(23, 31, 10, cream) + circle(41, 31, 10, cream), path('M28 38 L32 44 L36 38 Z', orange)),
  bird_parrot: bird(green, '#8fbeb5', '#e7b582', path('M25 13 L29 5 L34 14', green)),
  bird_flamingo: path('M24 41 L22 59 M35 42 L40 59', 'none', `stroke="${pink}" stroke-width="3"`) + ellipse(23, 36, 16, 11, pink) + path('M32 35 Q49 35 45 22 Q34 15 42 9 Q55 3 57 15 L47 19 Q56 38 36 44', pink) + path('M51 14 L61 17 L57 23 L50 21', cream) + path('M57 18 L61 17 L57 23', dark) + eye(47, 12),
  bird_swan: ellipse(28, 43, 23, 13, white) + path('M39 42 Q56 41 51 24 Q41 20 43 13 Q45 7 51 13', white, 'stroke-width="8"') + path('M17 43 L34 31 L37 47', white) + path('M52 12 L61 17 L52 19', orange) + eye(49, 11, 1.2),
  bird_crow: bird(dark, '#8a8d96', '#877b72'), bird_duck: bird('#f0dca1', '#eacb7e', orange),
  bird_sparrow: bird(tan, brown, '#d3a479', path('M26 16 Q34 7 45 16 L42 22 L26 23 Z', brown, 'stroke="none"') + circle(46, 36, 3, dark)),
  small_rabbit: face(white, ellipse(20, 14, 7, 13, white) + ellipse(44, 14, 7, 13, white)),
  small_hamster: face(tan, roundEars(tan, 7), ellipse(19, 39, 8, 8, white, 'stroke="none"') + ellipse(45, 39, 8, 8, white, 'stroke="none"')),
  small_squirrel: path('M15 50 Q-1 17 14 10 Q31 8 22 29 Q11 40 21 50', orange) + face(orange, pointEars(orange)),
  small_hedgehog: path('M5 42 L4 29 L10 28 L8 17 L17 19 L20 8 L27 14 L34 4 L39 14 L49 9 L49 21 L59 23 L54 32 L61 41 L51 49 H15 Z', brown) + ellipse(32, 37, 20, 17, cream) + eyes() + muzzle(),
  small_ferret: face(cream, roundEars(cream, 6), path('M13 27 Q24 20 32 29 Q40 20 51 27 L46 36 H18 Z', brown, 'stroke="none"')),
  small_mouse: face(gray, roundEars(gray, 12), '', muzzle(pink)),
  small_chinchilla: face('#c9c6d7', roundEars('#c9c6d7', 12), ellipse(32, 41, 17, 10, cream, 'stroke="none"')),
  small_chipmunk: face(tan, roundEars(tan, 7), path('M27 14 L29 28 M37 14 L35 28', 'none', `stroke="${brown}" stroke-width="4"`)),
  forest_fox: fox(), forest_tanuki: raccoon(tan), forest_bear: face(brown),
  forest_deer: path('M19 19 L15 5 M15 12 L7 8 M45 19 L49 5 M49 12 L57 8') + face(tan, pointEars(tan), circle(18, 37, 2, cream) + circle(46, 37, 2, cream)),
  forest_raccoon: raccoon(), forest_wolf: fox(gray),
  forest_boar: face(brown, pointEars(brown), '', ellipse(32, 40, 13, 9, tan) + eye(27, 40, 2) + eye(37, 40, 2) + path('M17 44 L16 35 L23 44 M47 44 L48 35 L41 44', cream)),
  forest_badger: face(white, roundEars(gray, 6), path('M16 18 L24 18 L29 47 L19 42 Z M40 18 L48 18 L45 42 L35 47 Z', dark, 'stroke="none"')),
  farm_cow: path('M15 17 L8 7 L7 22 M49 17 L56 7 L57 22', cream) + face(white, pointEars(tan), ellipse(20, 24, 8, 9, dark, 'stroke="none"'), ellipse(32, 43, 16, 10, pink) + eye(27, 43) + eye(37, 43)),
  farm_horse: horse(tan), farm_sheep: roundEars(cream, 10) + circle(14, 31, 11, cream) + circle(21, 17, 11, cream) + circle(36, 13, 11, cream) + circle(50, 23, 11, cream) + circle(50, 40, 10, cream) + circle(32, 49, 11, cream) + circle(16, 46, 10, cream) + ellipse(32, 34, 14, 18, tan) + eyes() + muzzle(),
  farm_goat: path('M19 22 Q10 7 23 4 M45 22 Q54 7 41 4', cream, 'stroke-width="5"') + face(cream, pointEars(cream), '', muzzle() + path('M26 50 L32 60 L38 50', white)),
  farm_pig: face(pink, pointEars(pink), '', ellipse(32, 41, 13, 9, '#e89da7') + eye(27, 41) + eye(37, 41)),
  farm_donkey: horse(gray, ellipse(20, 12, 5, 12, gray) + ellipse(44, 12, 5, 12, gray)),
  farm_alpaca: path('M22 36 V60 H44 V36', cream) + face(cream, pointEars(cream), circle(20, 17, 7, cream) + circle(32, 15, 7, cream) + circle(44, 17, 7, cream)),
  farm_llama: path('M23 37 V60 H43 V37', tan) + face(tan, ellipse(20, 12, 5, 11, tan) + ellipse(44, 12, 5, 11, tan)),
  prehistoric_tyrannosaurus: reptile(green, '' ) + path('M45 34 L48 40 L51 34', white),
  prehistoric_triceratops: path('M9 35 L5 24 L14 22 L16 12 L26 15 L32 7 L38 16 L49 12 L51 24 L59 28 L53 40', '#a6c9be') + face(green, '', '', muzzle(green)) + path('M17 28 L15 14 L24 26 M40 26 L49 14 L47 29 M30 39 L32 31 L35 39', cream),
  prehistoric_stegosaurus: path('M8 31 L10 20 L18 25 L25 12 L33 23 L43 15 L48 29', '#dfb0b0') + reptile('#b4cfad'),
  prehistoric_brachiosaurus: ellipse(24, 43, 19, 12, '#c1c8df') + path('M36 44 L38 16 Q37 6 47 6 Q60 7 57 17 L49 20 L49 46 Z', '#c1c8df') + eye(49, 12) + path('M13 48 V58 M28 49 V58') + path('M8 41 L2 33 L6 48', '#c1c8df'),
  prehistoric_pteranodon: wings('#d9c2dd') + ellipse(32, 34, 9, 18, '#c8b5d8') + path('M30 20 L25 5 L37 17 L57 23 L36 28', '#dfc39d') + eye(34, 20),
  prehistoric_ankylosaurus: ellipse(31, 36, 22, 16, '#bbceac') + path('M15 36 L20 22 L28 32 L35 20 L43 32 L48 25', '#9fb892') + ellipse(52, 39, 9, 9, green) + eye(54, 36) + path('M11 37 L3 43 L7 49', green) + circle(7, 48, 5, '#9fb892') + path('M20 48 V57 M40 48 V57'),
  prehistoric_mammoth: ellipse(13, 30, 11, 17, brown) + ellipse(51, 30, 11, 17, brown) + ellipse(32, 28, 18, 20, brown) + eyes() + path('M27 33 V49 Q27 60 39 55 L40 50 Q33 53 36 43 V33', brown) + path('M19 36 Q8 62 23 48 M45 36 Q56 62 41 48', cream, 'stroke-width="3"'),
  prehistoric_saber_toothed_cat: tabby(orange, brown) + path('M23 42 L24 59 L29 44 M35 44 L40 59 L41 42', white),
  fantasy_dragon: wings(green) + face(green, pointEars(green), '', muzzle(green)) + path('M18 19 L19 5 L26 17 M38 17 L45 5 L46 19', cream),
  fantasy_unicorn: horse(white, pointEars(white), '#d5b7e2') + path('M27 19 L32 2 L37 19 Z', '#efd6a2'),
  fantasy_pegasus: wings(white) + horse(cream, pointEars(cream), '#b4d6e6'),
  fantasy_phoenix: path('M20 45 L14 61 L30 51 L34 62 L42 48', '#edc57f') + wings('#eab092') + bird('#e9b39f', '#f2d19a', orange, path('M30 13 L33 3 L39 13', '#edc57f')),
  fantasy_griffin: wings(tan) + face(cream, pointEars(cream), '', path('M27 36 L43 39 L31 47 Z', orange)),
  fantasy_cerberus: `<g transform="translate(1 12) scale(.58)">${dog(gray, 'point')}</g><g transform="translate(26 12) scale(.58)">${dog(gray, 'point')}</g><g transform="translate(13 10) scale(.65)">${dog(dark, 'point')}</g>`,
  fantasy_nine_tailed_fox: Array.from({ length: 9 }, (_, i) => `<g transform="rotate(${(i - 4) * 20} 32 48)">${ellipse(32, 24, 5, 21, '#f1d8ac')}</g>`).join('') + `<g transform="translate(9 15) scale(.72)">${fox(cream)}</g>`,
  fantasy_slime: path('M6 46 Q7 29 21 25 Q28 20 32 8 Q36 20 45 25 Q58 31 58 46 Q58 58 32 58 Q6 58 6 46 Z', '#aedbe1') + eye(24, 41, 2.2) + eye(40, 41, 2.2) + path('M28 48 Q32 52 36 48') + ellipse(21, 29, 4, 2, white, 'stroke="none"'),
};

const palette = { cat: '#f7ebda', dog: '#f6eadf', zoo: '#edf2df', aquarium: '#e5f3f8', bird: '#eef4e3', small: '#f6e9ee', forest: '#e5f0e5', farm: '#f4eeda', prehistoric: '#eaf1dd', fantasy: '#f0eafa' };
const wrap = (content, background) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="32" r="31" fill="${background}"/><g stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${content}</g></svg>\n`;
const root = new URL('../src/assets/subject-icons/', import.meta.url);
const { line_subjects: subjects } = JSON.parse(await readFile(new URL('../src/data/line_subjects.json', import.meta.url), 'utf8'));
await mkdir(root, { recursive: true });
for (const subject of subjects) {
  if (!icons[subject.subject_id]) throw new Error(`アイコン未定義: ${subject.subject_id}`);
  await writeFile(new URL(`${subject.subject_id}.svg`, root), wrap(icons[subject.subject_id], palette[subject.animal_type]));
}
const paw = circle(22, 21, 5, tan) + circle(34, 17, 5, tan) + circle(45, 23, 5, tan) + ellipse(33, 39, 14, 11, tan);
await writeFile(new URL('custom.svg', root), wrap(paw, '#eef0f5'));
console.log(`${subjects.length}種類と共通アイコンを作成: ${fileURLToPath(root)}`);
