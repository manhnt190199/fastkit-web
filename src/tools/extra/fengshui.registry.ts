/**
 * Công cụ nhóm "Phong thủy" (lịch ngày tốt xấu, tử vi, bát trạch, biển số, thần số học).
 * Chỉ có bản tiếng Việt (không có slug en). Kết quả là quan niệm dân gian, chỉ để tham khảo.
 * Chỉ import KIỂU từ ../registry.
 */
import type { Tool, ToolVariant } from '../registry';

const D = '2026-12-10';
const purpose = (key: string, slug: string, label: string): ToolVariant => ({
  key,
  slug: { vi: slug },
  label: { vi: label, en: label },
});

export const TOOLS_FENGSHUI: Tool[] = [
  {
    id: 'good-day',
    category: 'fengshui',
    icon: 'fs-day',
    slug: { vi: 'xem-ngay-tot-xau' },
    name: { vi: 'Xem ngày tốt xấu', en: 'Vietnamese lucky day checker' },
    short: {
      vi: 'Ngày hoàng đạo hay hắc đạo, trực, sao, giờ hoàng đạo và tuổi xung của bất kỳ ngày nào.',
      en: 'Check whether a day is auspicious in the Vietnamese folk calendar.',
    },
    keywords: {
      vi: ['ngay hoang dao', 'ngay hac dao', 'gio hoang dao', 'lich van nien', 'xem ngay', 'ngay tot hom nay', 'truc', 'nhi thap bat tu'],
      en: ['lucky day', 'auspicious day', 'hoang dao'],
    },
    updated: D,
    related: ['auspicious-date-finder', 'lunar-converter', 'tu-vi-chart'],
  },
  {
    id: 'auspicious-date-finder',
    category: 'fengshui',
    icon: 'fs-pick',
    slug: { vi: 'chon-ngay-tot' },
    name: { vi: 'Chọn ngày tốt theo việc', en: 'Auspicious date finder' },
    short: {
      vi: 'Lọc ngày tốt để cưới hỏi, khai trương, động thổ, về nhà mới, xuất hành, mua xe theo tuổi.',
      en: 'Find auspicious dates for weddings, openings and moving house.',
    },
    keywords: {
      vi: ['xem ngay cuoi', 'ngay tot cuoi hoi', 'ngay khai truong', 'ngay dong tho', 'ngay nhap trach', 've nha moi', 'ngay mua xe', 'ngay xuat hanh'],
      en: ['wedding date', 'auspicious date', 'lucky date finder'],
    },
    updated: D,
    related: ['good-day', 'house-building-age', 'couple-compatibility'],
    variantNav: { label: { vi: 'Chọn việc cần xem ngày', en: 'Choose an occasion' }, all: { vi: 'Mọi việc', en: 'All occasions' } },
    variants: [
      purpose('cuoi-hoi', 'xem-ngay-cuoi-hoi', 'Cưới hỏi'),
      purpose('khai-truong', 'xem-ngay-khai-truong', 'Khai trương'),
      purpose('dong-tho', 'xem-ngay-dong-tho', 'Động thổ'),
      purpose('nhap-trach', 'xem-ngay-nhap-trach', 'Về nhà mới'),
      purpose('xuat-hanh', 'xem-ngay-xuat-hanh', 'Xuất hành'),
      purpose('mua-xe', 'xem-ngay-mua-xe', 'Mua xe'),
    ],
  },
  {
    id: 'tu-vi-chart',
    category: 'fengshui',
    icon: 'fs-tuvi',
    slug: { vi: 'la-so-tu-vi' },
    name: { vi: 'Lập lá số tử vi', en: 'Tử Vi chart' },
    short: {
      vi: 'Lập lá số tử vi trọn đời theo ngày giờ sinh: 12 cung, chính tinh, phụ tinh, tứ hóa, đại vận.',
      en: 'Build a Tử Vi (Zi Wei Dou Shu) birth chart.',
    },
    keywords: {
      vi: ['tu vi', 'la so tu vi', 'xem tu vi', 'tu vi tron doi', 'tu vi dau so', 'cung menh than', 'dai van'],
      en: ['zi wei dou shu', 'purple star astrology', 'tu vi chart'],
    },
    updated: D,
    related: ['life-element', 'numerology', 'good-day'],
  },
  {
    id: 'life-element',
    category: 'fengshui',
    icon: 'fs-element',
    slug: { vi: 'xem-cung-menh' },
    name: { vi: 'Xem cung mệnh theo năm sinh', en: 'Element and kua by birth year' },
    short: {
      vi: 'Tra mệnh ngũ hành, nạp âm, cung phi bát trạch, màu sắc và con số hợp tuổi.',
      en: 'Find your five-element destiny, kua number and lucky colors.',
    },
    keywords: {
      vi: ['cung menh', 'menh gi', 'tuoi menh gi', 'mau hop menh', 'cung phi', 'ngu hanh nap am', 'dong tu menh', 'tay tu menh'],
      en: ['kua number', 'five elements', 'lucky color'],
    },
    updated: D,
    related: ['house-direction', 'couple-compatibility', 'license-plate'],
  },
  {
    id: 'house-direction',
    category: 'fengshui',
    icon: 'fs-house',
    slug: { vi: 'xem-huong-nha-hop-tuoi' },
    name: { vi: 'Xem hướng nhà hợp tuổi', en: 'House direction by age' },
    short: {
      vi: 'Bát trạch: 4 hướng tốt, 4 hướng xấu theo tuổi để chọn hướng nhà, cửa, bàn làm việc, giường.',
      en: 'Eight Mansions: your four good and four bad directions.',
    },
    keywords: {
      vi: ['huong nha', 'huong nha hop tuoi', 'huong ban lam viec', 'huong giuong ngu', 'bat trach', 'sinh khi', 'huong cua chinh'],
      en: ['house facing direction', 'eight mansions', 'kua directions'],
    },
    updated: D,
    related: ['life-element', 'house-building-age', 'couple-compatibility'],
  },
  {
    id: 'house-building-age',
    category: 'fengshui',
    icon: 'fs-build',
    slug: { vi: 'xem-tuoi-lam-nha' },
    name: { vi: 'Xem tuổi làm nhà', en: 'Age check for building a house' },
    short: {
      vi: 'Kiểm tra Kim Lâu, Hoang Ốc, Tam Tai để biết năm nào hợp xây, sửa nhà và cách mượn tuổi.',
      en: 'Check Kim Lâu, Hoang Ốc and Tam Tai before building a house.',
    },
    keywords: {
      vi: ['tuoi xay nha', 'kim lau', 'hoang oc', 'tam tai', 'muon tuoi lam nha', 'nam nay xay nha duoc khong', 'tuoi sua nha'],
      en: ['house building age', 'kim lau'],
    },
    updated: D,
    related: ['house-direction', 'auspicious-date-finder', 'life-element'],
  },
  {
    id: 'couple-compatibility',
    category: 'fengshui',
    icon: 'fs-couple',
    slug: { vi: 'xem-tuoi-vo-chong' },
    name: { vi: 'Xem tuổi vợ chồng', en: 'Couple age compatibility' },
    short: {
      vi: 'So tuổi hai người theo mệnh, thiên can, địa chi, cung phi và xem năm cưới phạm Kim Lâu không.',
      en: 'Compare two birth years by element, zodiac and kua.',
    },
    keywords: {
      vi: ['xem tuoi ket hon', 'tuoi vo chong', 'xem tuoi lay chong', 'xem tuoi lay vo', 'tuoi hop', 'tuoi xung khac', 'kim lau cuoi'],
      en: ['marriage compatibility', 'zodiac compatibility'],
    },
    updated: D,
    related: ['life-element', 'auspicious-date-finder', 'tu-vi-chart'],
  },
  {
    id: 'license-plate',
    category: 'fengshui',
    icon: 'fs-plate',
    slug: { vi: 'xem-bien-so-xe' },
    name: { vi: 'Xem phong thủy biển số xe', en: 'License plate feng shui' },
    short: {
      vi: 'Dịch biển số xe theo quẻ Kinh Dịch, tổng nút, âm dương, ngũ hành hợp mệnh và tỉnh đăng ký.',
      en: 'Read a Vietnamese license plate by I Ching and digit sum.',
    },
    keywords: {
      vi: ['bien so xe', 'phong thuy bien so', 'boi bien so xe', 'xem nut bien so', 'bien so dep', 'ma tinh bien so', 'que kinh dich bien so'],
      en: ['license plate meaning', 'vietnam plate code'],
    },
    updated: D,
    related: ['phone-number-fengshui', 'life-element', 'auspicious-date-finder'],
  },
  {
    id: 'phone-number-fengshui',
    category: 'fengshui',
    icon: 'fs-phone',
    slug: { vi: 'xem-so-dien-thoai' },
    name: { vi: 'Xem phong thủy số điện thoại', en: 'Phone number feng shui' },
    short: {
      vi: 'Xem số điện thoại theo quẻ Kinh Dịch, tổng nút, cân bằng âm dương và ngũ hành hợp mệnh.',
      en: 'Read a phone number by I Ching and digit balance.',
    },
    keywords: {
      vi: ['sim phong thuy', 'so dien thoai hop menh', 'boi so dien thoai', 'que kinh dich sim', 'sim dep'],
      en: ['phone number meaning', 'lucky phone number'],
    },
    updated: D,
    related: ['license-plate', 'life-element', 'numerology'],
  },
  {
    id: 'numerology',
    category: 'fengshui',
    icon: 'fs-numerology',
    slug: { vi: 'than-so-hoc' },
    name: { vi: 'Thần số học', en: 'Numerology calculator' },
    short: {
      vi: 'Tính số chủ đạo, số linh hồn, số sứ mệnh, năm cá nhân từ họ tên và ngày sinh.',
      en: 'Life path, soul urge and expression numbers from your name and birthday.',
    },
    keywords: {
      vi: ['than so hoc', 'so chu dao', 'con so chu dao', 'so linh hon', 'so su menh', 'nam ca nhan', 'pythagoras'],
      en: ['numerology', 'life path number', 'pythagorean numerology'],
    },
    updated: D,
    related: ['tu-vi-chart', 'phone-number-fengshui', 'life-element'],
  },
];
