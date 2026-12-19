// Playwright gọi hàm này cho mỗi tab: trang chính chỉ được nằm trong --mien.
// Miền phụ chỉ để tải tài nguyên; trang chính nhảy sang đó (chuyển hướng, bấm link, popup) thì bị đưa về trang trắng.
import { docMien, kiemUrl } from './gioi-han.mjs';

const mien = docMien(process.env.TRINH_DUYET_MIEN_DA_KIEM);
const ngoai = (u) => /^https?:/.test(u) && kiemUrl(u, mien) !== null;

export default async ({ page }) => {
  const ve = () => page.goto('about:blank').catch(() => {});
  await page.route((u) => ngoai(u.href), (r) =>
    r.request().isNavigationRequest() && r.request().frame() === page.mainFrame() ? r.abort('blockedbyclient') : r.fallback());
  page.on('framenavigated', (f) => { if (f === page.mainFrame() && ngoai(f.url())) ve(); });
  if (ngoai(page.url())) await ve();
};
