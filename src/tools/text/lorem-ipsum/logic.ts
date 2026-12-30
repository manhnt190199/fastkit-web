/**
 * Văn bản giữ chỗ: Lorem ipsum cổ điển hoặc câu tiếng Việt trung tính (do FastKit tự viết).
 * Ngẫu nhiên qua tham số `rand` (mặc định randomInt dùng crypto) → kiểm thử được.
 */
import { randomInt } from '@/lib/random';

export type Lang = 'latin' | 'vi';
export type Unit = 'paragraphs' | 'sentences' | 'words';

export const LIMITS: Record<Unit, number> = { paragraphs: 100, sentences: 500, words: 5000 };

export const CLASSIC = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

const LATIN = (
  'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore ' +
  'magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo ' +
  'consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint ' +
  'occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum praesent ' +
  'vestibulum molestie lacus aenean nonummy hendrerit mauris phasellus porta fusce suscipit varius mi cum ' +
  'sociis natoque penatibus magnis dis parturient montes nascetur ridiculus mus nulla dui fusce feugiat ' +
  'malesuada odio morbi nunc odio gravida at cursus nec luctus a lorem maecenas tristique orci ac sem'
).split(' ');

export const VI_SENTENCES = [
  'Buổi sáng ở thành phố bắt đầu bằng tiếng xe cộ và mùi cà phê từ những quán nhỏ ven đường.',
  'Mỗi dự án tốt đều bắt đầu từ một ý tưởng đơn giản và một kế hoạch rõ ràng.',
  'Nội dung này chỉ dùng để giữ chỗ trong bản thiết kế và sẽ được thay bằng văn bản chính thức sau.',
  'Người đọc cần tìm thấy thông tin quan trọng chỉ sau vài giây nhìn vào trang.',
  'Cơn mưa chiều đi qua nhanh, để lại những con phố sạch sẽ và mát mẻ hơn.',
  'Một bố cục gọn gàng giúp người đọc tập trung vào điều thực sự cần thiết.',
  'Cả nhóm đã cùng nhau thảo luận để chọn ra phương án phù hợp nhất.',
  'Chợ quê họp từ sớm, người mua kẻ bán trao đổi rộn ràng dưới những mái lá.',
  'Hãy giữ câu chữ ngắn gọn, dễ hiểu và đi thẳng vào vấn đề.',
  'Ánh nắng nhẹ len qua khung cửa sổ, chiếu lên chồng sách cũ trên bàn.',
  'Sản phẩm được hoàn thiện qua nhiều vòng thử nghiệm và góp ý.',
  'Con đường ven sông rợp bóng cây là nơi nhiều người chọn để đi bộ mỗi tối.',
  'Mỗi tiêu đề nên cho người đọc biết ngay họ sẽ nhận được điều gì.',
  'Bữa cơm gia đình đơn giản nhưng luôn ấm áp và đầy tiếng cười.',
  'Màu sắc hài hoà giúp giao diện trông nhẹ nhàng và dễ chịu hơn.',
  'Kế hoạch tuần này gồm ba việc chính cần hoàn thành trước thứ sáu.',
  'Những cánh đồng lúa chín vàng trải dài đến tận chân núi.',
  'Khoảng trắng hợp lý làm cho đoạn văn dễ đọc hơn trên màn hình nhỏ.',
  'Thư viện nhỏ ở cuối phố luôn yên tĩnh vào những buổi chiều trong tuần.',
  'Một bản hướng dẫn tốt chia công việc thành từng bước ngắn, dễ làm theo.',
  'Gió biển thổi lồng lộng, mang theo vị mặn và tiếng sóng rì rào.',
  'Mọi ý kiến đóng góp đều được ghi nhận để cải thiện phiên bản tiếp theo.',
  'Chiếc xe đạp cũ vẫn chạy tốt sau nhiều năm gắn bó.',
  'Văn bản mẫu giúp hình dung bố cục trước khi có nội dung thật.',
  'Trên bàn làm việc có một cuốn sổ tay, vài chiếc bút và một tách trà nóng.',
  'Thông tin liên hệ nên được đặt ở vị trí dễ tìm.',
  'Mùa thu có tiết trời se lạnh và hương hoa sữa thoang thoảng trên phố.',
  'Một hình minh hoạ phù hợp có thể thay cho nhiều dòng giải thích.',
  'Cả nhóm hẹn gặp nhau vào cuối tuần để chuẩn bị cho buổi giới thiệu.',
  'Đèn đường bật sáng khi trời vừa tối, phố xá bắt đầu nhộn nhịp hơn.',
  'Nút bấm chính cần nổi bật để người dùng biết bước tiếp theo.',
  'Vườn rau sau nhà xanh tốt nhờ được tưới đều mỗi sáng.',
  'Câu chuyện được kể lại bằng giọng văn nhẹ nhàng và gần gũi.',
  'Lịch trình chuyến đi được sắp xếp hợp lý để có thời gian nghỉ ngơi.',
  'Bản nháp đầu tiên không cần hoàn hảo, chỉ cần đủ để bắt đầu.',
  'Tiếng chim hót vang lên từ hàng cây trước cổng trường.',
];

const VI_WORDS = [
  ...new Set(
    VI_SENTENCES.join(' ')
      .toLocaleLowerCase('vi')
      .replace(/[.,]/g, '')
      .split(/\s+/)
      .filter(Boolean),
  ),
];

export type Rand = (max: number) => number;

export interface LoremOptions {
  lang: Lang;
  unit: Unit;
  count: number;
  /** Lorem: bắt đầu bằng "Lorem ipsum dolor sit amet…". */
  startClassic: boolean;
  /** Bọc mỗi đoạn trong thẻ <p> (chỉ là chữ, để dán vào mã HTML). */
  html: boolean;
}

export function clampCount(unit: Unit, n: number): number {
  if (!Number.isFinite(n)) return 1;
  return Math.min(LIMITS[unit], Math.max(1, Math.round(n)));
}

const cap = (s: string) => s.charAt(0).toLocaleUpperCase('vi') + s.slice(1);
const between = (rand: Rand, min: number, max: number) => min + rand(max - min + 1);

function latinSentence(rand: Rand): string {
  const n = between(rand, 6, 14);
  const words: string[] = [];
  for (let i = 0; i < n; i++) {
    let w = LATIN[rand(LATIN.length)]!;
    if (i > 2 && i < n - 2 && rand(8) === 0) w += ',';
    words.push(w);
  }
  return cap(words.join(' ')).replace(/,$/, '') + '.';
}

/** Rút câu tiếng Việt kiểu "bốc thăm không hoàn lại" để không lặp sát nhau. */
function viBag(rand: Rand): () => string {
  let bag: string[] = [];
  return () => {
    if (!bag.length) bag = [...VI_SENTENCES];
    return bag.splice(rand(bag.length), 1)[0]!;
  };
}

export function generate(o: LoremOptions, rand: Rand = randomInt): string {
  const count = clampCount(o.unit, o.count);
  const nextVi = viBag(rand);
  const sentence = () => (o.lang === 'vi' ? nextVi() : latinSentence(rand));
  const classic = o.lang === 'latin' && o.startClassic;

  if (o.unit === 'words') {
    const bank = o.lang === 'vi' ? VI_WORDS : LATIN;
    const words: string[] = [];
    if (classic) words.push(...CLASSIC.replace(/[.,]/g, '').toLowerCase().split(' ').slice(0, count));
    while (words.length < count) words.push(bank[rand(bank.length)]!);
    const text = cap(words.join(' ')) + '.';
    return o.html ? `<p>${text}</p>` : text;
  }

  const sentences = (n: number, first: boolean) => {
    const out: string[] = [];
    if (first && classic) out.push(CLASSIC);
    while (out.length < n) out.push(sentence());
    return out.join(' ');
  };

  if (o.unit === 'sentences') {
    const text = sentences(count, true);
    return o.html ? `<p>${text}</p>` : text;
  }

  const paras: string[] = [];
  for (let i = 0; i < count; i++) paras.push(sentences(between(rand, 3, 6), i === 0));
  return o.html ? paras.map((p) => `<p>${p}</p>`).join('\n') : paras.join('\n\n');
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}
