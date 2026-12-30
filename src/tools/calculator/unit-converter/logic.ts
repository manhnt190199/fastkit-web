/**
 * Đổi đơn vị: mỗi đơn vị có hệ số quy về đơn vị gốc của nhóm (nhiệt độ dùng hàm riêng).
 * Hệ số lấy theo định nghĩa chính xác (inch = 0,0254 m; pound = 0,45359237 kg; US gallon = 231 in³…).
 *
 * Đơn vị ruộng đất Việt Nam khác nhau theo vùng: sào Bắc Bộ 360 m², sào Trung Bộ 500 m²;
 * mẫu = 10 sào; thước = 1/15 sào; công đất Nam Bộ thường là 1.000 m² (công tầm cấy 1.296 m²).
 */

export type CategoryId =
  | 'length'
  | 'mass'
  | 'area'
  | 'volume'
  | 'temperature'
  | 'speed'
  | 'data'
  | 'time'
  | 'pressure'
  | 'energy';

export type LandRegion = 'north' | 'central';

export interface Unit {
  id: string;
  /** Ký hiệu ngắn. */
  symbol: string;
  name: { vi: string; en: string };
  /** 1 đơn vị = factor × đơn vị gốc (bỏ qua với nhiệt độ). */
  factor: number;
  /** Đơn vị phổ biến ở Việt Nam / quốc tế — để nhóm hiển thị. */
  vn?: boolean;
}

export const CATEGORY_IDS: CategoryId[] = [
  'length',
  'mass',
  'area',
  'volume',
  'temperature',
  'speed',
  'data',
  'time',
  'pressure',
  'energy',
];

const u = (id: string, symbol: string, vi: string, en: string, factor: number, vn?: boolean): Unit => ({
  id,
  symbol,
  name: { vi, en },
  factor,
  ...(vn ? { vn } : {}),
});

const INCH = 0.0254;
const FOOT = 0.3048;
const YARD = 0.9144;
const MILE = 1609.344;
const LB = 0.45359237;
const US_GAL = 3.785411784; // lít, = 231 in³
const G = 9.80665;

export const SAO_M2: Record<LandRegion, number> = { north: 360, central: 500 };

/** Danh sách đơn vị của một nhóm (diện tích phụ thuộc vùng cho sào, mẫu, thước). */
export function unitsOf(cat: CategoryId, region: LandRegion = 'north'): Unit[] {
  switch (cat) {
    case 'length':
      return [
        u('nm', 'nm', 'Nanomet', 'Nanometre', 1e-9),
        u('um', 'µm', 'Micromet', 'Micrometre', 1e-6),
        u('mm', 'mm', 'Milimet', 'Millimetre', 0.001),
        u('cm', 'cm', 'Centimet (phân)', 'Centimetre', 0.01),
        u('dm', 'dm', 'Decimet (tấc)', 'Decimetre', 0.1),
        u('m', 'm', 'Mét', 'Metre', 1),
        u('km', 'km', 'Kilomet (cây số)', 'Kilometre', 1000),
        u('in', 'in', 'Inch', 'Inch', INCH),
        u('ft', 'ft', 'Foot (bộ)', 'Foot', FOOT),
        u('yd', 'yd', 'Yard', 'Yard', YARD),
        u('mi', 'mi', 'Dặm Anh', 'Mile', MILE),
        u('nmi', 'nmi', 'Hải lý', 'Nautical mile', 1852),
      ];
    case 'mass':
      return [
        u('mg', 'mg', 'Miligam', 'Milligram', 1e-6),
        u('g', 'g', 'Gam', 'Gram', 0.001),
        u('lang', 'lạng', 'Lạng (100 g)', 'Lạng (100 g)', 0.1, true),
        u('kg', 'kg', 'Kilogam (cân, ký)', 'Kilogram', 1),
        u('yen', 'yến', 'Yến (10 kg)', 'Yến (10 kg)', 10, true),
        u('ta', 'tạ', 'Tạ (100 kg)', 'Tạ (100 kg)', 100, true),
        u('t', 't', 'Tấn (1.000 kg)', 'Tonne (metric)', 1000),
        u('chi', 'chỉ', 'Chỉ vàng (3,75 g)', 'Chỉ, gold (3.75 g)', 0.00375, true),
        u('luong', 'lượng', 'Lượng / cây vàng (37,5 g)', 'Lượng/cây, gold (37.5 g)', 0.0375, true),
        u('ct', 'ct', 'Carat', 'Carat', 0.0002),
        u('oz', 'oz', 'Ounce', 'Ounce', LB / 16),
        u('ozt', 'oz t', 'Troy ounce', 'Troy ounce', 0.0311034768),
        u('lb', 'lb', 'Pound (cân Anh)', 'Pound', LB),
        u('st', 'st', 'Stone', 'Stone', LB * 14),
        u('ston', 'sh tn', 'Tấn Mỹ (short ton)', 'US short ton', LB * 2000),
        u('lton', 'l tn', 'Tấn Anh (long ton)', 'Long ton', LB * 2240),
      ];
    case 'area': {
      const sao = SAO_M2[region];
      return [
        u('mm2', 'mm²', 'Milimet vuông', 'Square millimetre', 1e-6),
        u('cm2', 'cm²', 'Centimet vuông', 'Square centimetre', 1e-4),
        u('m2', 'm²', 'Mét vuông', 'Square metre', 1),
        u('a', 'a', 'A (are, 100 m²)', 'Are (100 m²)', 100),
        u('ha', 'ha', 'Hecta', 'Hectare', 10_000),
        u('km2', 'km²', 'Kilomet vuông', 'Square kilometre', 1e6),
        u('thuoc', 'thước', `Thước (1/15 sào)`, `Thước (1/15 sào)`, sao / 15, true),
        u('sao', 'sào', `Sào (${sao} m²)`, `Sào (${sao} m²)`, sao, true),
        u('mau', 'mẫu', `Mẫu (10 sào = ${sao * 10} m²)`, `Mẫu (10 sào = ${sao * 10} m²)`, sao * 10, true),
        u('cong', 'công', 'Công đất Nam Bộ (1.000 m²)', 'Công, southern (1,000 m²)', 1000, true),
        u('congcay', 'công tầm cấy', 'Công tầm cấy (1.296 m²)', 'Công tầm cấy (1,296 m²)', 1296, true),
        u('in2', 'in²', 'Inch vuông', 'Square inch', INCH * INCH),
        u('ft2', 'ft²', 'Foot vuông', 'Square foot', FOOT * FOOT),
        u('yd2', 'yd²', 'Yard vuông', 'Square yard', YARD * YARD),
        u('acre', 'ac', 'Mẫu Anh (acre)', 'Acre', 4840 * YARD * YARD),
        u('mi2', 'mi²', 'Dặm vuông', 'Square mile', MILE * MILE),
      ];
    }
    case 'volume':
      return [
        u('ml', 'mL', 'Mililit (cc)', 'Millilitre', 0.001),
        u('cl', 'cL', 'Centilit', 'Centilitre', 0.01),
        u('dl', 'dL', 'Decilit', 'Decilitre', 0.1),
        u('l', 'L', 'Lít', 'Litre', 1),
        u('m3', 'm³', 'Mét khối (khối)', 'Cubic metre', 1000),
        u('cm3', 'cm³', 'Centimet khối', 'Cubic centimetre', 0.001),
        u('in3', 'in³', 'Inch khối', 'Cubic inch', 0.016387064),
        u('ft3', 'ft³', 'Foot khối', 'Cubic foot', 28.316846592),
        u('tsp', 'tsp', 'Thìa cà phê (Mỹ)', 'Teaspoon (US)', US_GAL / 768),
        u('tbsp', 'tbsp', 'Thìa canh (Mỹ)', 'Tablespoon (US)', US_GAL / 256),
        u('floz', 'fl oz', 'Ounce chất lỏng (Mỹ)', 'Fluid ounce (US)', US_GAL / 128),
        u('cup', 'cup', 'Cốc (Mỹ)', 'Cup (US)', US_GAL / 16),
        u('pt', 'pt', 'Pint (Mỹ)', 'Pint (US)', US_GAL / 8),
        u('qt', 'qt', 'Quart (Mỹ)', 'Quart (US)', US_GAL / 4),
        u('gal', 'gal', 'Gallon (Mỹ)', 'Gallon (US)', US_GAL),
        u('ukgal', 'gal (UK)', 'Gallon (Anh)', 'Gallon (UK)', 4.54609),
        u('bbl', 'bbl', 'Thùng dầu (barrel)', 'Oil barrel', US_GAL * 42),
      ];
    case 'temperature':
      return [
        u('c', '°C', 'Độ C (Celsius)', 'Celsius', 1),
        u('f', '°F', 'Độ F (Fahrenheit)', 'Fahrenheit', 1),
        u('k', 'K', 'Kelvin', 'Kelvin', 1),
        u('r', '°R', 'Độ Rankine', 'Rankine', 1),
      ];
    case 'speed':
      return [
        u('ms', 'm/s', 'Mét/giây', 'Metres per second', 1),
        u('kmh', 'km/h', 'Kilomet/giờ', 'Kilometres per hour', 1 / 3.6),
        u('mph', 'mph', 'Dặm/giờ', 'Miles per hour', MILE / 3600),
        u('kn', 'kn', 'Hải lý/giờ (knot)', 'Knot', 1852 / 3600),
        u('fts', 'ft/s', 'Foot/giây', 'Feet per second', FOOT),
        u('mach', 'Mach', 'Mach (≈ 340,3 m/s, mực nước biển)', 'Mach (≈ 340.3 m/s at sea level)', 340.29),
      ];
    case 'data':
      return [
        u('bit', 'bit', 'Bit', 'Bit', 1 / 8),
        u('kbit', 'kbit', 'Kilobit (1.000 bit)', 'Kilobit (1,000 bits)', 125),
        u('mbit', 'Mbit', 'Megabit', 'Megabit', 125_000),
        u('gbit', 'Gbit', 'Gigabit', 'Gigabit', 125_000_000),
        u('B', 'B', 'Byte', 'Byte', 1),
        u('KB', 'KB', 'Kilobyte (1.000 B)', 'Kilobyte (1,000 B)', 1e3),
        u('MB', 'MB', 'Megabyte (10⁶ B)', 'Megabyte (10⁶ B)', 1e6),
        u('GB', 'GB', 'Gigabyte (10⁹ B)', 'Gigabyte (10⁹ B)', 1e9),
        u('TB', 'TB', 'Terabyte (10¹² B)', 'Terabyte (10¹² B)', 1e12),
        u('PB', 'PB', 'Petabyte (10¹⁵ B)', 'Petabyte (10¹⁵ B)', 1e15),
        u('KiB', 'KiB', 'Kibibyte (1.024 B)', 'Kibibyte (1,024 B)', 1024),
        u('MiB', 'MiB', 'Mebibyte (1.024² B)', 'Mebibyte (1,024² B)', 1024 ** 2),
        u('GiB', 'GiB', 'Gibibyte (1.024³ B)', 'Gibibyte (1,024³ B)', 1024 ** 3),
        u('TiB', 'TiB', 'Tebibyte (1.024⁴ B)', 'Tebibyte (1,024⁴ B)', 1024 ** 4),
        u('PiB', 'PiB', 'Pebibyte (1.024⁵ B)', 'Pebibyte (1,024⁵ B)', 1024 ** 5),
      ];
    case 'time':
      return [
        u('ns', 'ns', 'Nano giây', 'Nanosecond', 1e-9),
        u('us', 'µs', 'Micro giây', 'Microsecond', 1e-6),
        u('ms', 'ms', 'Mili giây', 'Millisecond', 0.001),
        u('s', 's', 'Giây', 'Second', 1),
        u('min', 'phút', 'Phút', 'Minute', 60),
        u('h', 'giờ', 'Giờ', 'Hour', 3600),
        u('d', 'ngày', 'Ngày', 'Day', 86_400),
        u('wk', 'tuần', 'Tuần', 'Week', 604_800),
        u('mo', 'tháng', 'Tháng (trung bình, 30,436875 ngày)', 'Month (average, 30.436875 days)', 2_629_746),
        u('yr', 'năm', 'Năm (trung bình, 365,2425 ngày)', 'Year (average, 365.2425 days)', 31_556_952),
      ];
    case 'pressure':
      return [
        u('pa', 'Pa', 'Pascal', 'Pascal', 1),
        u('hpa', 'hPa', 'Hectopascal', 'Hectopascal', 100),
        u('kpa', 'kPa', 'Kilopascal', 'Kilopascal', 1000),
        u('mpa', 'MPa', 'Megapascal', 'Megapascal', 1e6),
        u('bar', 'bar', 'Bar', 'Bar', 1e5),
        u('mbar', 'mbar', 'Milibar', 'Millibar', 100),
        u('atm', 'atm', 'Átmốtphe tiêu chuẩn', 'Standard atmosphere', 101_325),
        u('at', 'kgf/cm²', 'Kgf/cm² (at)', 'Kgf/cm² (technical atm)', G * 1e4),
        u('mmhg', 'mmHg', 'Milimet thuỷ ngân', 'Millimetre of mercury', 133.322387415),
        u('torr', 'Torr', 'Torr (1/760 atm)', 'Torr (1/760 atm)', 101_325 / 760),
        u('inhg', 'inHg', 'Inch thuỷ ngân', 'Inch of mercury', 3386.389),
        u('psi', 'psi', 'PSI (lbf/in²)', 'PSI (lbf/in²)', (LB * G) / (INCH * INCH)),
      ];
    case 'energy':
      return [
        u('j', 'J', 'Joule', 'Joule', 1),
        u('kj', 'kJ', 'Kilojoule', 'Kilojoule', 1000),
        u('mj', 'MJ', 'Megajoule', 'Megajoule', 1e6),
        u('cal', 'cal', 'Calo (cal)', 'Calorie (thermochemical)', 4.184),
        u('kcal', 'kcal', 'Kilocalo (kcal, Calo thực phẩm)', 'Kilocalorie (food Calorie)', 4184),
        u('wh', 'Wh', 'Oát giờ', 'Watt-hour', 3600),
        u('kwh', 'kWh', 'Kilowatt giờ (số điện)', 'Kilowatt-hour', 3.6e6),
        u('btu', 'BTU', 'BTU', 'BTU (IT)', 1055.05585262),
        u('ev', 'eV', 'Electronvolt', 'Electronvolt', 1.602176634e-19),
        u('ftlb', 'ft·lbf', 'Foot-pound', 'Foot-pound', FOOT * LB * G),
      ];
  }
}

/** Nhiệt độ → Kelvin và ngược lại. */
function toKelvin(v: number, unit: string): number {
  if (unit === 'c') return v + 273.15;
  if (unit === 'f') return ((v - 32) * 5) / 9 + 273.15;
  if (unit === 'r') return (v * 5) / 9;
  return v;
}
function fromKelvin(k: number, unit: string): number {
  if (unit === 'c') return k - 273.15;
  if (unit === 'f') return ((k - 273.15) * 9) / 5 + 32;
  if (unit === 'r') return (k * 9) / 5;
  return k;
}

/** Khử nhiễu dấu phẩy động (0,30000000000000004 → 0,3) bằng 12 chữ số có nghĩa. */
export const clean = (x: number) => (Number.isFinite(x) && x !== 0 ? Number(x.toPrecision(12)) : x);

export function convert(value: number, from: string, to: string, cat: CategoryId, region: LandRegion = 'north'): number {
  if (cat === 'temperature') return clean(fromKelvin(toKelvin(value, from), to));
  const list = unitsOf(cat, region);
  const a = list.find((x) => x.id === from);
  const b = list.find((x) => x.id === to);
  if (!a || !b) return NaN;
  return clean((value * a.factor) / b.factor);
}

/** Đổi một giá trị sang mọi đơn vị trong nhóm. */
export function convertAll(value: number, from: string, cat: CategoryId, region: LandRegion = 'north') {
  return unitsOf(cat, region).map((unit) => ({ unit, value: convert(value, from, unit.id, cat, region) }));
}

/** Nhiệt độ dưới 0 K là không có thật. */
export function belowAbsoluteZero(value: number, from: string): boolean {
  return toKelvin(value, from) < -1e-9;
}

/**
 * Hiển thị gọn: tối đa 12 chữ số có nghĩa; số rất lớn/rất nhỏ dùng dạng khoa học "1,5 × 10⁻⁹".
 */
export function formatSmart(x: number, locale: 'vi' | 'en'): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const abs = Math.abs(x);
  const tag = locale === 'vi' ? 'vi-VN' : 'en-US';
  if (abs >= 1e15 || abs < 1e-6) {
    const [m, e] = x.toExponential(6).split('e') as [string, string];
    const mant = new Intl.NumberFormat(tag, { maximumFractionDigits: 6 }).format(Number(m));
    const sup = String(Number(e)).replace(/[-0-9]/g, (c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]!);
    return `${mant} × 10${sup}`;
  }
  return new Intl.NumberFormat(tag, { maximumSignificantDigits: 12 }).format(x);
}
