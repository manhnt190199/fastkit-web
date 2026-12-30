/**
 * Xem tuổi theo quan niệm dân gian: Kim Lâu, Hoang Ốc, Tam Tai (làm nhà, cưới hỏi) và chấm điểm hợp tuổi vợ chồng.
 * Mọi năm là NĂM ÂM LỊCH. Tuổi dùng tuổi mụ: năm xem − năm sinh + 1.
 * Chỉ để tham khảo; không phải khoa học.
 */
import {
  canRelation,
  chiRelation,
  elementRelation,
  napAm,
  tuHanhXungGroup,
  yearPillar,
  type CanRelation,
  type ChiRelation,
  type ElementRelation,
  type NapAm,
} from './ganzhi';
import { GOOD_STARS, eightMansions, kuaNumber, trigramByKua, type Star } from './kua';

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Tuổi mụ (tuổi âm) trong năm âm `year`. */
export const tuoiMu = (birthLunarYear: number, year: number): number => year - birthLunarYear + 1;

// ───────────── Kim Lâu ─────────────

export type KimLauKind = 'than' | 'the' | 'tu' | 'lucSuc';
export interface KimLau {
  kind: KimLauKind;
  name: string;
  /** Đối tượng bị ảnh hưởng theo quan niệm. */
  affects: string;
}

const KIM_LAU: Record<number, KimLau> = {
  1: { kind: 'than', name: 'Kim Lâu Thân', affects: 'bản thân người đứng tên' },
  3: { kind: 'the', name: 'Kim Lâu Thê', affects: 'vợ (hoặc chồng)' },
  6: { kind: 'tu', name: 'Kim Lâu Tử', affects: 'con cái' },
  8: { kind: 'lucSuc', name: 'Kim Lâu Lục Súc', affects: 'vật nuôi, kinh tế gia đình' },
};

/** Kim Lâu theo tuổi mụ: chia 9 dư 1, 3, 6, 8 là phạm. */
export const kimLau = (age: number): KimLau | null => KIM_LAU[mod(age, 9)] ?? null;

// ───────────── Hoang Ốc ─────────────

export interface HoangOc {
  index: number;
  name: string;
  good: boolean;
  meaning: string;
}

export const HOANG_OC: Omit<HoangOc, 'index'>[] = [
  { name: 'Nhất Cát', good: true, meaning: 'được xem là tốt, mọi việc yên ổn' },
  { name: 'Nhì Nghi', good: true, meaning: 'được xem là tốt, thuận lợi' },
  { name: 'Tam Địa Sát', good: false, meaning: 'được xem là xấu, dễ gặp trục trặc, ốm đau' },
  { name: 'Tứ Tấn Tài', good: true, meaning: 'được xem là tốt, thêm tài lộc' },
  { name: 'Ngũ Thọ Tử', good: false, meaning: 'được xem là xấu, kiêng kỵ nhiều' },
  { name: 'Lục Hoang Ốc', good: false, meaning: 'được xem là xấu, khó thành' },
];

/**
 * Hoang Ốc: đếm trên 6 cung, 10 tuổi bắt đầu ở cung 1, mỗi chục tuổi tiến một cung, mỗi tuổi lẻ tiến một cung.
 * Chỉ số = (floor(a/10) − 1 + a mod 10) mod 6. Tuổi dưới 10 không áp dụng (null).
 */
export function hoangOc(age: number): HoangOc | null {
  if (age < 10) return null;
  const index = mod(Math.floor(age / 10) - 1 + (age % 10), 6);
  return { index, ...HOANG_OC[index]! };
}

// ───────────── Tam Tai ─────────────

/** Chi đầu tiên của 3 năm Tam Tai theo nhóm tam hợp (chi mod 4): Thân Tý Thìn → Dần; Tỵ Dậu Sửu → Hợi; Dần Ngọ Tuất → Thân; Hợi Mão Mùi → Tỵ. */
const TAM_TAI_START = [2, 11, 8, 5];

/** 3 chi của năm Tam Tai cho người có chi năm sinh `birthChi`. */
export const tamTaiChis = (birthChi: number): number[] => {
  const s = TAM_TAI_START[mod(birthChi, 4)]!;
  return [s, mod(s + 1, 12), mod(s + 2, 12)];
};

/** Năm âm `year` có phải năm Tam Tai của người sinh năm âm `birthLunarYear` không. */
export const isTamTai = (birthLunarYear: number, year: number): boolean =>
  tamTaiChis(yearPillar(birthLunarYear).chi).includes(yearPillar(year).chi);

// ───────────── Xem tuổi làm nhà ─────────────

export interface BuildCheck {
  year: number;
  pillar: string;
  age: number;
  kimLau: KimLau | null;
  hoangOc: HoangOc | null;
  tamTai: boolean;
  /** Không phạm cả ba. */
  ok: boolean;
}

export function buildCheck(birthLunarYear: number, year: number): BuildCheck {
  const age = tuoiMu(birthLunarYear, year);
  const kl = kimLau(age);
  const ho = hoangOc(age);
  const tt = isTamTai(birthLunarYear, year);
  return {
    year,
    pillar: yearPillar(year).name,
    age,
    kimLau: kl,
    hoangOc: ho,
    tamTai: tt,
    ok: !kl && (!ho || ho.good) && !tt,
  };
}

// ───────────── Xem tuổi vợ chồng ─────────────

export interface CoupleResult {
  husband: { year: number; pillar: string; napAm: NapAm; kua: number };
  wife: { year: number; pillar: string; napAm: NapAm; kua: number };
  /** Quan hệ hành nạp âm (a = chồng, b = vợ). */
  menh: { relation: ElementRelation; points: number };
  can: { relation: CanRelation; points: number };
  chi: { relation: ChiRelation; points: number; tuHanhXung: boolean };
  /** Sao mà quẻ của vợ rơi vào trong bát trạch của chồng. */
  cungPhi: { star: Star; good: boolean; points: number };
  total: number;
  /** Quy ra thang 10. */
  score10: number;
  label: string;
}

const MENH_POINTS: Record<ElementRelation, number> = {
  aGeneratesB: 2,
  bGeneratesA: 2,
  same: 1,
  aControlsB: 0,
  bControlsA: 0,
};
const CAN_POINTS: Record<CanRelation, number> = { hop: 2, neutral: 1, khac: 0 };
const CHI_POINTS: Record<ChiRelation, number> = {
  tamHop: 2,
  lucHop: 2,
  same: 1,
  neutral: 1,
  lucXung: 0,
  tuongHinh: 0,
  lucHai: 0,
};

export function coupleLabel(total: number): string {
  if (total >= 7) return 'Rất hợp';
  if (total >= 5) return 'Hợp';
  if (total >= 3) return 'Trung bình';
  return 'Ít hợp';
}

/** Chấm 4 tiêu chí (0–2 điểm mỗi tiêu chí): mệnh nạp âm, thiên can, địa chi, cung phi. */
export function coupleScore(husbandYear: number, wifeYear: number): CoupleResult {
  const hp = yearPillar(husbandYear);
  const wp = yearPillar(wifeYear);
  const hn = napAm(husbandYear);
  const wn = napAm(wifeYear);
  const hk = kuaNumber(husbandYear, 'male');
  const wk = kuaNumber(wifeYear, 'female');

  const menhRel = elementRelation(hn.element, wn.element);
  const canRel = canRelation(hp.can, wp.can);
  const chiRel = chiRelation(hp.chi, wp.chi);
  const tuHanhXung = hp.chi !== wp.chi && tuHanhXungGroup(hp.chi).includes(wp.chi);

  const mansions = eightMansions(hk);
  const wifeDir = trigramByKua(wk).direction;
  const star = (Object.keys(mansions) as Star[]).find((s) => mansions[s] === wifeDir)!;
  const good = GOOD_STARS.includes(star);

  const menh = { relation: menhRel, points: MENH_POINTS[menhRel] };
  const can = { relation: canRel, points: CAN_POINTS[canRel] };
  const chi = { relation: chiRel, points: CHI_POINTS[chiRel], tuHanhXung };
  const cungPhi = { star, good, points: good ? 2 : 0 };
  const total = menh.points + can.points + chi.points + cungPhi.points;
  return {
    husband: { year: husbandYear, pillar: hp.name, napAm: hn, kua: hk },
    wife: { year: wifeYear, pillar: wp.name, napAm: wn, kua: wk },
    menh,
    can,
    chi,
    cungPhi,
    total,
    score10: (total / 8) * 10,
    label: coupleLabel(total),
  };
}

export interface WeddingYear {
  year: number;
  pillar: string;
  /** Tuổi mụ của cô dâu. */
  age: number;
  kimLau: KimLau | null;
}

/** Kim Lâu theo tuổi mụ cô dâu cho `count` năm âm bắt đầu từ `fromYear`. */
export function weddingYears(wifeYear: number, fromYear: number, count = 5): WeddingYear[] {
  return Array.from({ length: count }, (_, i) => {
    const year = fromYear + i;
    const age = tuoiMu(wifeYear, year);
    return { year, pillar: yearPillar(year).name, age, kimLau: kimLau(age) };
  });
}
