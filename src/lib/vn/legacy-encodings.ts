/**
 * Chuyển văn bản tiếng Việt mã cũ (TCVN3/ABC, VNI Windows) sang Unicode dựng sẵn (NFC) và ngược lại.
 *
 * Văn bản gõ bằng font .VnTime (TCVN3) hoặc VNI-Times khi chép sang nơi khác sẽ hiện thành ký tự
 * Latin-1 lạ ("Céng hoµ x· héi…"). Bảng dưới đây ánh xạ các ký tự đó (theo bảng mã Windows-1252)
 * về chữ Unicode. Bảng mã đối chiếu với bảng chuyển mã của Unikey (vnconv) và bộ gõ Bamboo.
 *
 * - TCVN3 (ABC): mỗi chữ = 1 byte. Font thường (.VnTime) chỉ có chữ hoa Ă Â Ê Ô Ơ Ư Đ;
 *   các chữ hoa có dấu thanh dùng font chữ hoa (.VnTimeH) — cùng mã với chữ thường.
 * - VNI Windows: nhiều chữ = nguyên âm gốc + 1 ký tự dấu (2 byte), ví dụ "ộ" = "oä".
 *   Khi giải mã luôn so khớp chuỗi DÀI NHẤT trước.
 */

export type LegacyEncoding = 'tcvn3' | 'tcvn3h' | 'vni';

/** Bảng TCVN3: Unicode (chữ thường + 7 chữ hoa có trong font thường) → ký tự mã cũ. */
const TCVN3_PAIRS: [string, string][] = [
  ['à', 'µ'], ['á', '¸'], ['ả', '¶'], ['ã', '·'], ['ạ', '¹'],
  ['ă', '¨'], ['ằ', '»'], ['ắ', '¾'], ['ẳ', '¼'], ['ẵ', '½'], ['ặ', 'Æ'],
  ['â', '©'], ['ầ', 'Ç'], ['ấ', 'Ê'], ['ẩ', 'È'], ['ẫ', 'É'], ['ậ', 'Ë'],
  ['đ', '®'],
  ['è', 'Ì'], ['é', 'Ð'], ['ẻ', 'Î'], ['ẽ', 'Ï'], ['ẹ', 'Ñ'],
  ['ê', 'ª'], ['ề', 'Ò'], ['ế', 'Õ'], ['ể', 'Ó'], ['ễ', 'Ô'], ['ệ', 'Ö'],
  ['ì', '×'], ['í', 'Ý'], ['ỉ', 'Ø'], ['ĩ', 'Ü'], ['ị', 'Þ'],
  ['ò', 'ß'], ['ó', 'ã'], ['ỏ', 'á'], ['õ', 'â'], ['ọ', 'ä'],
  ['ô', '«'], ['ồ', 'å'], ['ố', 'è'], ['ổ', 'æ'], ['ỗ', 'ç'], ['ộ', 'é'],
  ['ơ', '¬'], ['ờ', 'ê'], ['ớ', 'í'], ['ở', 'ë'], ['ỡ', 'ì'], ['ợ', 'î'],
  ['ù', 'ï'], ['ú', 'ó'], ['ủ', 'ñ'], ['ũ', 'ò'], ['ụ', 'ô'],
  ['ư', '­'], ['ừ', 'õ'], ['ứ', 'ø'], ['ử', 'ö'], ['ữ', '÷'], ['ự', 'ù'],
  ['ỳ', 'ú'], ['ý', 'ý'], ['ỷ', 'û'], ['ỹ', 'ü'], ['ỵ', 'þ'],
  // Chữ hoa có sẵn trong font thường
  ['Ă', '¡'], ['Â', '¢'], ['Ê', '£'], ['Ô', '¤'], ['Ơ', '¥'], ['Ư', '¦'], ['Đ', '§'],
];

/** Bảng VNI Windows (chữ thường; chữ hoa sinh tự động bên dưới). */
const VNI_LOWER: [string, string][] = [
  ['à', 'aø'], ['á', 'aù'], ['ả', 'aû'], ['ã', 'aõ'], ['ạ', 'aï'],
  ['ă', 'aê'], ['ằ', 'aè'], ['ắ', 'aé'], ['ẳ', 'aú'], ['ẵ', 'aü'], ['ặ', 'aë'],
  ['â', 'aâ'], ['ầ', 'aà'], ['ấ', 'aá'], ['ẩ', 'aå'], ['ẫ', 'aã'], ['ậ', 'aä'],
  ['đ', 'ñ'],
  ['è', 'eø'], ['é', 'eù'], ['ẻ', 'eû'], ['ẽ', 'eõ'], ['ẹ', 'eï'],
  ['ê', 'eâ'], ['ề', 'eà'], ['ế', 'eá'], ['ể', 'eå'], ['ễ', 'eã'], ['ệ', 'eä'],
  ['ì', 'ì'], ['í', 'í'], ['ỉ', 'æ'], ['ĩ', 'ó'], ['ị', 'ò'],
  ['ò', 'oø'], ['ó', 'où'], ['ỏ', 'oû'], ['õ', 'oõ'], ['ọ', 'oï'],
  ['ô', 'oâ'], ['ồ', 'oà'], ['ố', 'oá'], ['ổ', 'oå'], ['ỗ', 'oã'], ['ộ', 'oä'],
  ['ơ', 'ô'], ['ờ', 'ôø'], ['ớ', 'ôù'], ['ở', 'ôû'], ['ỡ', 'ôõ'], ['ợ', 'ôï'],
  ['ù', 'uø'], ['ú', 'uù'], ['ủ', 'uû'], ['ũ', 'uõ'], ['ụ', 'uï'],
  ['ư', 'ö'], ['ừ', 'öø'], ['ứ', 'öù'], ['ử', 'öû'], ['ữ', 'öõ'], ['ự', 'öï'],
  ['ỳ', 'yø'], ['ý', 'yù'], ['ỷ', 'yû'], ['ỹ', 'yõ'], ['ỵ', 'î'],
];

/** Chữ hoa VNI: viết hoa cả ký tự gốc lẫn ký tự dấu (VD "Ộ" = "OÄ"). */
const VNI_PAIRS: [string, string][] = [
  ...VNI_LOWER,
  ...VNI_LOWER.map(([u, v]) => [u.toUpperCase(), v.toUpperCase()] as [string, string]),
];

/**
 * Biến thể gặp trong thực tế: chữ gốc viết hoa nhưng ký tự dấu viết thường (VD "Aù" thay vì "AÙ")
 * do người gõ bật Caps/Shift không đều. Chỉ dùng khi giải mã.
 */
const VNI_MIXED: [string, string][] = VNI_LOWER.filter(([, v]) => v.length === 2).map(
  ([u, v]) => [u.toUpperCase(), v[0]!.toUpperCase() + v[1]!] as [string, string],
);

interface Codec {
  decode: Map<string, string>;
  encode: Map<string, string>;
  maxLen: number;
}

function buildCodec(pairs: [string, string][], decodeOnly: [string, string][] = []): Codec {
  const decode = new Map<string, string>();
  const encode = new Map<string, string>();
  for (const [u, l] of pairs) {
    if (!decode.has(l)) decode.set(l, u);
    if (!encode.has(u)) encode.set(u, l);
  }
  for (const [u, l] of decodeOnly) if (!decode.has(l)) decode.set(l, u);
  let maxLen = 1;
  for (const k of decode.keys()) maxLen = Math.max(maxLen, k.length);
  return { decode, encode, maxLen };
}

const TCVN3 = buildCodec(TCVN3_PAIRS);
const VNI = buildCodec(VNI_PAIRS, VNI_MIXED);

/** Giải mã bằng so khớp dài nhất (longest match) — tránh đổi hai lần một ký tự. */
function decodeWith(codec: Codec, text: string): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    let matched = false;
    for (let len = Math.min(codec.maxLen, text.length - i); len >= 1; len--) {
      const u = codec.decode.get(text.slice(i, i + len));
      if (u !== undefined) {
        out += u;
        i += len;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out += text[i];
      i++;
    }
  }
  return out;
}

/** Đổi văn bản mã cũ sang Unicode dựng sẵn. */
export function legacyToUnicode(text: string, enc: LegacyEncoding): string {
  // Văn bản dán vào có thể đã bị chuẩn hoá NFD ở đâu đó → đưa về NFC trước khi tra bảng.
  const src = text.normalize('NFC');
  if (enc === 'vni') return decodeWith(VNI, src);
  const s = decodeWith(TCVN3, src);
  // Font .VnTimeH hiển thị mọi chữ thành chữ hoa.
  return enc === 'tcvn3h' ? s.toUpperCase() : s;
}

/** Đổi Unicode sang mã cũ (dùng để kiểm thử vòng tròn và cho ai cần xuất ngược). */
export function unicodeToLegacy(text: string, enc: LegacyEncoding): string {
  const src = text.normalize('NFC');
  const codec = enc === 'vni' ? VNI : TCVN3;
  let out = '';
  for (const ch of src) {
    let c = ch;
    // TCVN3 không có chữ hoa có dấu thanh: font .VnTimeH dùng chung mã chữ thường.
    if (enc === 'tcvn3h' || (enc === 'tcvn3' && !codec.encode.has(c))) {
      const lower = c.toLowerCase();
      if (codec.encode.has(lower)) c = lower;
    }
    out += codec.encode.get(c) ?? c;
  }
  return out;
}

// ───────────────────────── Tự nhận dạng bảng mã ─────────────────────────

const TONE_STRIP: Record<string, string> = {};
for (const [base, chars] of Object.entries({
  a: 'àáảãạ', ă: 'ằắẳẵặ', â: 'ầấẩẫậ', e: 'èéẻẽẹ', ê: 'ềếểễệ', i: 'ìíỉĩị',
  o: 'òóỏõọ', ô: 'ồốổỗộ', ơ: 'ờớởỡợ', u: 'ùúủũụ', ư: 'ừứửữự', y: 'ỳýỷỹỵ',
})) {
  for (const c of chars) TONE_STRIP[c] = base;
}

/** Cấu trúc âm tiết tiếng Việt (đã bỏ dấu thanh, chữ thường). */
const SYLLABLE =
  /^(ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdđghklmnpqrstvx])?(uyê|uya|uyu|iêu|yêu|oai|oay|oeo|uây|uôi|ươi|ươu|ai|ao|au|ay|âu|ây|eo|êu|ia|iê|iu|oa|oă|oe|oi|ôi|ơi|oo|ua|uâ|uê|ui|uô|uơ|uy|ưa|ưi|ươ|ưu|yê|a|ă|â|e|ê|i|o|ô|ơ|u|ư|y)(ch|nh|ng|[cmnpt])?$/;

/** Một từ (sau khi giải mã) có giống âm tiết tiếng Việt hợp lệ không. */
export function isPlausibleSyllable(word: string): boolean {
  const w = word.normalize('NFC').toLowerCase();
  let tones = 0;
  let plain = '';
  for (const ch of w) {
    const b = TONE_STRIP[ch];
    if (b) {
      tones++;
      plain += b;
    } else plain += ch;
  }
  if (tones > 1) return false;
  // "gi" + "i" (gì), "qu" + "y"… regex xử lý được; chấp nhận thêm "gi" đứng một mình.
  return SYLLABLE.test(plain) || plain === 'gi';
}

/** Ký tự Latin-1 không phải chữ tiếng Việt → dấu hiệu văn bản chưa được giải mã đúng. */
const LEFTOVER = /[¡-¿Ä-ÇËÎ-ÑÖ-ØÛÜÞßä-çëî-ñö-øûüþÿ]/g;

function scoreDecoded(original: string, decoded: string): number {
  const origWords = original.split(/[\s.,;:!?()"'“”‘’\-–—/\\[\]{}0-9]+/).filter(Boolean);
  const decWords = decoded.split(/[\s.,;:!?()"'“”‘’\-–—/\\[\]{}0-9]+/).filter(Boolean);
  let score = 0;
  // Chỉ chấm các từ chứa ký tự ngoài ASCII (từ ASCII thuần không giúp phân biệt bảng mã).
  const n = Math.min(origWords.length, decWords.length);
  for (let i = 0; i < n; i++) {
    if (/^[\x20-\x7e]*$/.test(origWords[i]!)) continue;
    score += isPlausibleSyllable(decWords[i]!) ? 1 : -1;
  }
  score -= 2 * (decoded.match(LEFTOVER) ?? []).length;
  return score;
}

export type DetectResult =
  | { kind: 'ascii' }
  | { kind: 'unicode' }
  | { kind: 'legacy'; encoding: LegacyEncoding; confident: boolean; scores: Record<'tcvn3' | 'vni', number> };

/**
 * Đoán bảng mã: giải mã thử theo từng bảng rồi chấm điểm (số từ thành âm tiết tiếng Việt hợp lệ
 * trừ số ký tự lạ còn sót lại).
 */
export function detectEncoding(text: string): DetectResult {
  const src = text.normalize('NFC');
  if (!/[^\x20-\x7e\t\r\n]/.test(src)) return { kind: 'ascii' };
  // Có chữ chỉ tồn tại trong Unicode tiếng Việt (ơ, ư, ă, chữ có dấu thuộc khối U+1EA0–U+1EF9) → đã là Unicode.
  const uniOnly = (src.match(/[ăĂơƠưƯđĐẠ-ỹ]/g) ?? []).length;
  if (uniOnly >= 2 || (uniOnly >= 1 && src.length < 20)) return { kind: 'unicode' };

  const tc = scoreDecoded(src, legacyToUnicode(src, 'tcvn3'));
  const vn = scoreDecoded(src, legacyToUnicode(src, 'vni'));
  // Văn bản Unicode chỉ dùng chữ Latin-1 (VD "Tôi là ai") vẫn đọc được nguyên trạng → không cần đổi.
  if (scoreDecoded(src, src) >= Math.max(tc, vn)) return { kind: 'unicode' };
  let encoding: LegacyEncoding = tc >= vn ? 'tcvn3' : 'vni';
  if (encoding === 'tcvn3' && looksLikeTcvn3Upper(src)) encoding = 'tcvn3h';
  return { kind: 'legacy', encoding, confident: Math.abs(tc - vn) >= 2, scores: { tcvn3: tc, vni: vn } };
}

/**
 * Văn bản TCVN3 gõ bằng font chữ hoa (.VnTimeH): phần ASCII toàn chữ hoa nhưng ký tự mã cũ lại
 * là "chữ thường" (VD "CéNG HOµ"). Đếm từ có kiểu này.
 */
function looksLikeTcvn3Upper(src: string): boolean {
  const words = src.split(/\s+/).filter((w) => /[^\x20-\x7e]/.test(w) && /[A-Za-z]/.test(w));
  if (words.length === 0) return false;
  const upper = words.filter((w) => !/[a-z]/.test(w) && /[A-Z]/.test(w)).length;
  return upper / words.length > 0.6;
}
