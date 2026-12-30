/**
 * Trang /ung-ho: chọn mức gợi ý (đổi mã QR dựng sẵn), sao chép số tài khoản / nội dung, lưu ảnh QR (PNG).
 * Không gửi gì đi đâu, không ghi nhận ai đã ủng hộ.
 */
import { DONATE, formatVnd, groupDigits } from '@/config/donate';
import { buildVietQrPayload } from '@/lib/vn/vietqr';

const box = document.querySelector<HTMLElement>('[data-donate]');
let current: number | null = null;

if (box) {
  const label = box.querySelector<HTMLElement>('[data-amount-label]');
  box.querySelectorAll<HTMLButtonElement>('button[data-amount]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.amount ?? 'free';
      current = key === 'free' ? null : Number(key);
      box
        .querySelectorAll<HTMLButtonElement>('button[data-amount]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      box.querySelectorAll<SVGElement>('[data-qr]').forEach((svg) => {
        const on = svg.dataset.qr === key;
        svg.classList.toggle('hidden', !on);
        svg.classList.toggle('block', on);
      });
      if (label) label.textContent = current == null ? 'Số tiền: tuỳ tâm' : `Số tiền: ${formatVnd(current)}`;
    });
  });

  const save = box.querySelector<HTMLButtonElement>('[data-save-qr]');
  save?.addEventListener('click', async () => {
    save.disabled = true;
    try {
      const [{ encode }, { renderCard }] = await Promise.all([
        import('uqr'),
        import('@/tools/vietnam/vietqr/render'),
      ]);
      const payload = buildVietQrPayload({
        bin: DONATE.bin,
        accountNumber: DONATE.account,
        amount: current,
        message: DONATE.message,
      });
      const canvas = await renderCard(encode(payload, { ecc: 'M', border: 4 }).data, {
        bank: DONATE.bank,
        account: groupDigits(DONATE.account),
        holder: DONATE.holder,
        amount: current == null ? undefined : formatVnd(current),
        message: DONATE.message,
      });
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
      if (!blob) throw new Error('png');
      const name = 'fastkit-ung-ho-qr.png';
      const file = new File([blob], name, { type: 'image/png' });
      // Điện thoại: mở bảng chia sẻ → "Lưu hình ảnh" vào thư viện ảnh. Máy tính: tải file.
      const touch = matchMedia('(pointer: coarse)').matches;
      if (touch && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          return;
        } catch (e) {
          if (e instanceof DOMException && e.name === 'AbortError') return;
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      alert('Không lưu được ảnh. Bạn có thể chụp màn hình mã QR thay thế.');
    } finally {
      save.disabled = false;
    }
  });
}

const status = document.querySelector<HTMLElement>('[data-copy-status]');
document.querySelectorAll<HTMLButtonElement>('button[data-copy]').forEach((btn) => {
  const text = btn.querySelector<HTMLElement>('[data-copy-label]');
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy ?? '');
      if (text) text.textContent = 'Đã chép ✓';
      if (status) status.textContent = 'Đã sao chép';
      setTimeout(() => {
        if (text) text.textContent = 'Sao chép';
      }, 2000);
    } catch {
      if (text) text.textContent = 'Không chép được';
    }
  });
});
