/**
 * Giới hạn tần suất trong bộ nhớ (API chạy 1 tiến trình). Cửa sổ trượt theo khoá (IP, email…).
 * Nginx đã giới hạn chung; đây là lớp riêng cho đăng nhập/đăng ký/quên mật khẩu.
 */
export class RateLimiter {
  private hits = new Map<string, number[]>();
  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** true = được phép (và ghi nhận lần này). */
  take(key: string, at = Date.now()): boolean {
    const from = at - this.windowMs;
    const arr = (this.hits.get(key) ?? []).filter((t) => t > from);
    if (arr.length >= this.limit) {
      this.hits.set(key, arr);
      return false;
    }
    arr.push(at);
    this.hits.set(key, arr);
    return true;
  }

  /** true = đã chạm giới hạn (KHÔNG ghi nhận lần này). Dùng cùng hit() khi chỉ đếm lần thất bại. */
  blocked(key: string, at = Date.now()): boolean {
    const from = at - this.windowMs;
    const arr = (this.hits.get(key) ?? []).filter((t) => t > from);
    if (arr.length) this.hits.set(key, arr);
    else this.hits.delete(key);
    return arr.length >= this.limit;
  }

  /** Ghi nhận 1 lần (VD 1 lần đăng nhập sai). */
  hit(key: string, at = Date.now()): void {
    const arr = this.hits.get(key) ?? [];
    arr.push(at);
    this.hits.set(key, arr);
  }

  reset(key: string): void {
    this.hits.delete(key);
  }

  /** Dọn khoá hết hạn (gọi định kỳ để không phình bộ nhớ). */
  sweep(at = Date.now()): void {
    const from = at - this.windowMs;
    for (const [k, arr] of this.hits) {
      const kept = arr.filter((t) => t > from);
      if (kept.length) this.hits.set(k, kept);
      else this.hits.delete(k);
    }
  }
}

/**
 * Chống dò mật khẩu nhưng không cho người khác khoá tài khoản của nạn nhân: CHỈ đếm lần đăng nhập SAI.
 * - Khoá cứng theo cặp (email, IP): kẻ dò từ IP của họ bị chặn, chủ tài khoản ở IP khác vẫn vào được.
 * - Trần theo IP: chặn 1 IP dò nhiều email.
 * - Trần theo email cao hơn nhiều (chống "rải" từ rất nhiều IP) — chỉ là lớp chặn cuối.
 * Đăng nhập đúng → xoá bộ đếm của cặp (email, IP).
 */
export class LoginThrottle {
  private readonly pair: RateLimiter;
  private readonly email: RateLimiter;
  private readonly ip: RateLimiter;

  constructor(o: { pair: number; email: number; ip: number; windowMs: number }) {
    this.pair = new RateLimiter(o.pair, o.windowMs);
    this.email = new RateLimiter(o.email, o.windowMs);
    this.ip = new RateLimiter(o.ip, o.windowMs);
  }

  private static key = (email: string, ip: string) => `${email}\n${ip}`;

  limited(email: string, ip: string): boolean {
    return this.pair.blocked(LoginThrottle.key(email, ip)) || this.ip.blocked(ip) || this.email.blocked(email);
  }

  fail(email: string, ip: string): void {
    this.pair.hit(LoginThrottle.key(email, ip));
    this.ip.hit(ip);
    this.email.hit(email);
  }

  success(email: string, ip: string): void {
    this.pair.reset(LoginThrottle.key(email, ip));
  }

  sweep(at = Date.now()): void {
    this.pair.sweep(at);
    this.email.sweep(at);
    this.ip.sweep(at);
  }
}
