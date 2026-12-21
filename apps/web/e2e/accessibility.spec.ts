import { test, expect, type Page } from '@playwright/test';

const account = { userId: 'browser-user', email: 'employee@example.test', role: 'EMPLOYEE', mustChangePassword: false, tenant: { id: 'browser-tenant', name: 'Perusahaan pengujian' }, employee: { id: 'browser-employee', fullName: 'Karyawan pengujian' } };
async function authenticate(page: Page, role = 'EMPLOYEE') {
  await page.context().addCookies([{ name: 'token', value: 'browser-test-session', url: 'http://127.0.0.1:3100', httpOnly: true }]);
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    const data: unknown = path === '/api/auth/profile' ? { ...account, role }
      : path === '/api/dashboard/summary' ? { totalEmployees: 0, pendingLeaves: 0, present: 0, late: 0, absent: 0, recentAuditLogs: [] } : [];
    return route.fulfill({ headers: { 'x-pagination': JSON.stringify({ total: 0, totalPages: 0, page: 1, limit: 100 }) }, json: { data } });
  });
}

test('rendered foundation text meets AA contrast and mobile controls have touch targets', async ({ page }) => {
  await authenticate(page);
  for (const path of ['/login', '/forgot-password', '/portal']) {
    await page.goto(path);
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
    const violations = await page.evaluate(() => {
      const rgba = (value: string): number[] => {
        const channels = value.match(/[\d.]+/g)?.map(Number) ?? [];
        return channels.length === 3 ? [...channels, 1] : channels;
      };
      const luminance = (rgb: number[]) => rgb.slice(0, 3).map(channel => {
        const value = channel / 255;
        return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
      return Array.from(document.querySelectorAll<HTMLElement>('body *')).flatMap(element => {
        if (!element.getClientRects().length || !Array.from(element.childNodes).some(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())) return [];
        const style = getComputedStyle(element), rect = element.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2 || style.visibility === 'hidden' || style.opacity === '0') return [];
        const color = rgba(style.color);
        if (color.length !== 4 || color[3] !== 1) return [];
        let background = [255, 255, 255, 1];
        for (let parent: HTMLElement | null = element; parent; parent = parent.parentElement) {
          const candidate = rgba(getComputedStyle(parent).backgroundColor);
          if (candidate[3] === 1) { background = candidate; break; }
        }
        const a = luminance(color), b = luminance(background), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        const large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700);
        return ratio < (large ? 3 : 4.5) ? [{ text: element.textContent?.trim().slice(0, 60), color: style.color, ratio }] : [];
      });
    });
    expect(violations, path).toEqual([]);
    if (page.viewportSize()!.width < 768) {
      const undersized = await page.locator('main button:visible, main a:visible, main input:visible, header button:visible').evaluateAll(elements => elements.flatMap(element => {
        const rect = element.getBoundingClientRect();
        return rect.width < 44 || rect.height < 44 ? [{ text: element.getAttribute('aria-label') ?? element.textContent, width: rect.width, height: rect.height }] : [];
      }));
      expect(undersized, path).toEqual([]);
    }
  }
});

test('skip link and reduced motion preserve keyboard access', async ({ page }) => {
  await authenticate(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/portal');
  await expect(page.getByRole('heading', { name: 'Beranda saya' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Lewati ke konten' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#workspace-content')).toBeFocused();
  await page.getByRole('main').getByRole('link', { name: /Cuti dan izin/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/portal\/leaves$/);
});

test('administrator navigation preserves all existing destinations', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'The route inventory runs once; responsive navigation is covered separately.');
  await authenticate(page, 'COMPANY_ADMIN');
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const paths = await page.locator('#primary-navigation a').evaluateAll(links => links.map(link => link.getAttribute('href')!));
  expect(paths).toHaveLength(10);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const path of paths) {
    await page.locator('#primary-navigation a[href="' + path + '"]').click();
    await expect(page).toHaveURL(new RegExp(path + '$'));
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page).not.toHaveTitle(/404/);
  }
  expect(errors).toEqual([]);
});

test('password visibility does not duplicate the native Edge reveal control', async ({ page }) => {
  await page.goto('/forgot-password');
  const input = page.getByLabel('Konfirmasi password baru', { exact: true });
  await input.fill('Browser-only-password!123');
  await expect(page.getByRole('button', { name: 'Tampilkan konfirmasi password baru', exact: true })).toBeVisible();
  const nativeSupported = await page.evaluate(() => CSS.supports('selector(input::-ms-reveal)'));
  if (!nativeSupported) return;
  const protocol = await page.context().newCDPSession(page);
  await protocol.send('DOM.enable');
  await protocol.send('CSS.enable');
  const documentTree = await protocol.send('DOM.getDocument', { depth: -1, pierce: true });
  type TreeNode = { nodeId: number; attributes?: string[]; children?: TreeNode[]; shadowRoots?: TreeNode[] };
  const find = (node: TreeNode, attribute: string): TreeNode | undefined => {
    if (node.attributes?.some((value, index, attributes) => index % 2 === 1 && value === attribute && ['id', 'pseudo'].includes(attributes[index - 1]))) return node;
    for (const child of [...(node.children ?? []), ...(node.shadowRoots ?? [])]) {
      const result = find(child, attribute);
      if (result) return result;
    }
  };
  const field = find(documentTree.root as TreeNode, 'recovery-confirmation');
  const reveal = field && find(field, '-ms-reveal');
  expect(reveal, 'Edge native reveal control must be inspected').toBeTruthy();
  const computed = await protocol.send('CSS.getComputedStyleForNode', { nodeId: reveal!.nodeId });
  expect(computed.computedStyle.find((property: { name: string; value: string }) => property.name === 'display')?.value).toBe('none');
});
