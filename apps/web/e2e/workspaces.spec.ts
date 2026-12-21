import { expect, test, type Page } from '@playwright/test';
import type { SessionProfile } from '@cahyodev/database';
import { canAccessWorkspace, sessionDestination } from '../src/lib/session';

const employee: SessionProfile = {
  userId: 'browser-user', email: 'employee@example.test', role: 'EMPLOYEE', mustChangePassword: false,
  tenant: { id: 'browser-tenant', name: 'Perusahaan pengujian' },
  employee: { id: 'browser-employee', fullName: 'Karyawan pengujian' },
};
const roles: SessionProfile['role'][] = ['SUPER_ADMIN', 'COMPANY_ADMIN', 'HR_ADMIN', 'FINANCE_ADMIN', 'MANAGER', 'EMPLOYEE'];
async function session(page: Page, role: SessionProfile['role'] = 'EMPLOYEE', mandatory = false) {
  await page.context().addCookies([{ name: 'token', value: 'browser-test-session', url: 'http://127.0.0.1:3100', httpOnly: true, sameSite: 'Lax' }]);
  await page.route('**/api/auth/profile', route => route.fulfill({ json: { data: { ...employee, role, mustChangePassword: mandatory, tenant: role === 'SUPER_ADMIN' ? null : employee.tenant } } }));
  await page.route('**/api/dashboard/summary?*', route => route.fulfill({ json: { data: { totalEmployees: 0, pendingLeaves: 0, present: 0, late: 0, absent: 0, recentAuditLogs: [] } } }));
  await page.route('**/api/payroll?*', route => route.fulfill({ headers: { 'x-pagination': JSON.stringify({ total: 0, totalPages: 0, page: 1, limit: 100 }) }, json: { data: [] } }));
}

test('six-role access policy rejects adjacent prefixes and cross-workspace access', () => {
  const destinations = ['/superadmin', '/dashboard', '/dashboard', '/dashboard/payroll', '/dashboard/team', '/portal'];
  roles.forEach((role, index) => {
    expect(sessionDestination(role)).toBe(destinations[index]);
    expect(canAccessWorkspace(role, destinations[index])).toBe(true);
    expect(canAccessWorkspace(role, '/superadmin-other')).toBe(false);
  });
  expect(canAccessWorkspace('FINANCE_ADMIN', '/dashboard/payroll-other')).toBe(false);
  expect(canAccessWorkspace('FINANCE_ADMIN', '/dashboard/employees')).toBe(false);
  expect(canAccessWorkspace('MANAGER', '/dashboard/payroll')).toBe(false);
  expect(canAccessWorkspace('EMPLOYEE', '/dashboard/team')).toBe(false);
  expect(canAccessWorkspace('SUPER_ADMIN', '/dashboard/employees')).toBe(false);
  expect(canAccessWorkspace('HR_ADMIN', '/superadmin')).toBe(false);
  expect(canAccessWorkspace('HR_ADMIN', '/dashboard/access')).toBe(false);
  expect(canAccessWorkspace('COMPANY_ADMIN', '/dashboard/access')).toBe(true);
});

test('official identity and Inter typography are applied to the rendered document', async ({ page }) => {
  await page.goto('/login');
  await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  expect(await page.locator('body').evaluate(el => getComputedStyle(el).fontFamily)).toMatch(/Inter/);
  expect(await page.getByRole('heading', { level: 1 }).evaluate(el => getComputedStyle(el).fontFamily)).toMatch(/Plus Jakarta Sans/);
  await expect(page.locator('head link[rel="icon"]')).toHaveAttribute('href', '/logo-icon.png');
  await expect(page.locator('main').getByRole('heading', { level: 1 })).toHaveCount(1);
});

test('company registration uses the shared auth frame and shows password mismatch', async ({ page }) => {
  let registrationRequests = 0;
  await page.route('**/api/auth/register', route => {
    registrationRequests++;
    return route.fulfill({ json: { message: 'Akun perusahaan berhasil dibuat.' } });
  });
  await page.goto('/register');
  await expect(page.getByRole('heading', { name: 'Buat akun perusahaan' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'StackPlus HRIS, beranda' })).toBeVisible();
  await page.getByLabel('Nama perusahaan').fill('Studio Uji');
  await expect(page.getByLabel('Subdomain perusahaan')).toHaveValue('studio-uji');
  await page.getByLabel('Email administrator').fill('admin@example.test');
  await page.getByLabel('Password', { exact: true }).fill('Browser-only-password!123');
  await page.getByLabel('Konfirmasi password', { exact: true }).fill('Browser-only-password!456');
  await expect(page.getByText('Password belum cocok.')).toBeVisible();
  await page.getByRole('button', { name: 'Buat akun perusahaan' }).click();
  expect(registrationRequests).toBe(0);
  await expect(page.getByText('Password belum cocok.')).toBeVisible();
  await page.getByLabel('Konfirmasi password', { exact: true }).fill('Browser-only-password!123');
  await page.getByRole('button', { name: 'Buat akun perusahaan' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(registrationRequests).toBe(1);
});

for (const role of roles) test('login and workspace destination: ' + role, async ({ page }, info) => {
  await session(page, role);
  await page.route('**/api/auth/login', route => route.fulfill({ json: { data: { user: { id: employee.userId, email: employee.email, role, mustChangePassword: false } } } }));
  await page.goto('/login');
  await page.getByLabel('Alamat email').fill(employee.email);
  await page.getByLabel('Password', { exact: true }).fill('Browser-only-password!123');
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(sessionDestination(role) + '$'));
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('.workspace-shell')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (role === 'FINANCE_ADMIN') await expect(page.getByRole('button', { name: /Hitung Payroll/ })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath(role.toLowerCase() + '.png'), fullPage: true });
});

test('forbidden page never renders tenant data and has a working return route', async ({ page }, info) => {
  await session(page);
  let employeeRequests = 0;
  await page.route('**/api/employees?*', route => { employeeRequests++; return route.fulfill({ json: { data: [] } }); });
  await page.goto('/dashboard/employees');
  await expect(page.getByRole('heading', { name: 'Halaman ini di luar akses akun Anda' })).toBeVisible();
  expect(employeeRequests).toBe(0);
  await page.screenshot({ path: info.outputPath('forbidden.png'), fullPage: true });
  await page.getByRole('link', { name: 'Buka ruang kerja saya' }).click();
  await expect(page).toHaveURL(/\/portal$/);
  await expect(page.getByRole('heading', { name: 'Beranda saya' })).toBeVisible();
});

test('mandatory password gate does not mount the requested business page', async ({ page }) => {
  await session(page, 'COMPANY_ADMIN', true);
  let summaryRequests = 0;
  await page.route('**/api/dashboard/summary?*', route => { summaryRequests++; return route.fulfill({ json: { data: {} } }); });
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/change-password$/);
  await expect(page.getByRole('heading', { name: 'Perbarui password' })).toBeVisible();
  expect(summaryRequests).toBe(0);
});

test('legacy routes preserve paths, queries and canonical navigation', async ({ page }) => {
  await session(page, 'COMPANY_ADMIN');
  await page.goto('/admin?period=2026-11');
  await expect(page).toHaveURL(/\/dashboard\?period=2026-11$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('drawer traps focus, closes with Escape, and restores the trigger', async ({ page }, info) => {
  await session(page);
  await page.goto('/portal');
  await expect(page.getByRole('heading', { name: 'Beranda saya' })).toBeVisible();
  if (info.project.name === 'desktop') {
    await page.getByRole('button', { name: 'Ringkas navigasi' }).click();
    await expect(page.getByRole('link', { name: 'Cuti dan izin', exact: true })).toHaveAccessibleName('Cuti dan izin');
    await page.getByRole('button', { name: 'Perluas navigasi' }).click();
    await page.keyboard.press('Tab');
    return;
  }
  const trigger = page.getByRole('button', { name: 'Buka menu' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Navigasi karyawan dan akun' });
  await expect(dialog).toBeVisible();
  expect(await page.locator('.workspace-main').evaluate(el => (el as HTMLElement).inert)).toBe(true);
  const first = dialog.getByRole('link', { name: 'StackPlus HRIS, beranda ruang kerja' });
  await expect(first).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Keluar akun' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await page.screenshot({ path: info.outputPath('navigation-drawer.png'), fullPage: true });
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(dialog).toHaveCount(0);
});

test('ESS mobile navigation opens the five primary destinations and profile', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'The bottom-navigation check runs at the phone breakpoint.');
  await session(page);
  await page.goto('/portal');
  const navigation = page.getByRole('navigation', { name: 'Navigasi karyawan' });
  await expect(navigation).toBeVisible();
  const labels = await navigation.locator('a span').allTextContents();
  expect(labels.map(label => label.trim())).toEqual(['Beranda', 'Absensi', 'Cuti', 'Slip gaji', 'Profil']);
  await navigation.getByRole('link', { name: 'Profil', exact: true }).click();
  await expect(page).toHaveURL(/\/portal\/profile$/);
  await expect(page.getByRole('main').getByRole('heading', { name: 'Profil saya' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ganti password' })).toHaveAttribute('href', '/change-password');
  const bottomBar = await navigation.boundingBox();
  const passwordLink = await page.getByRole('link', { name: 'Ganti password' }).boundingBox();
  expect(bottomBar).toBeTruthy();
  expect(passwordLink).toBeTruthy();
  expect(passwordLink!.y + passwordLink!.height).toBeLessThan(bottomBar!.y);
});

test('a refreshable session retries profile once and an expired session returns to login', async ({ page }) => {
  await session(page);
  let attempts = 0, refreshes = 0;
  await page.route('**/api/auth/profile', route => {
    attempts++;
    return attempts === 1 ? route.fulfill({ status: 401, json: { code: 'HTTP_401' } }) : route.fulfill({ json: { data: employee } });
  });
  await page.route('**/api/auth/refresh', route => { refreshes++; return route.fulfill({ json: { data: { message: 'Refreshed' } } }); });
  await page.goto('/portal');
  await expect(page.getByRole('heading', { name: 'Beranda saya' })).toBeVisible();
  expect(attempts).toBe(2); expect(refreshes).toBe(1);
  await page.route('**/api/auth/profile', route => route.fulfill({ status: 401, json: { code: 'HTTP_401' } }));
  await page.route('**/api/auth/refresh', route => route.fulfill({ status: 401, json: { code: 'HTTP_401' } }));
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('.workspace-shell')).toHaveCount(0);
});

test('recovery shows invalid-code feedback and keeps the form usable', async ({ page }, info) => {
  await page.route('**/api/auth/reset-password', route => route.fulfill({ status: 401, json: { code: 'HTTP_401' } }));
  await page.goto('/forgot-password');
  await page.getByLabel('Kode pemulihan').fill('a'.repeat(64));
  await page.getByLabel('Password baru', { exact: true }).fill('Browser-only-password!123');
  await page.getByLabel('Konfirmasi password baru', { exact: true }).fill('Browser-only-password!123');
  await page.getByRole('button', { name: 'Simpan password baru' }).click();
  await expect(page.locator('#recovery-error')).toContainText('Minta kode baru');
  await expect(page.locator('#recovery-error')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Simpan password baru' })).toBeEnabled();
  await page.screenshot({ path: info.outputPath('recovery-invalid.png'), fullPage: true });
});

test('company administrator issues a private recovery code after password confirmation', async ({ page }, info) => {
  await session(page, 'COMPANY_ADMIN');
  const target = { id: '00000000-0000-4000-8000-000000000001', email: 'employee@example.test', role: 'EMPLOYEE', status: true };
  const inactive = { ...target, id: '00000000-0000-4000-8000-000000000002', email: 'inactive@example.test', status: false };
  await page.route('**/api/users?*', route => route.fulfill({ headers: { 'x-pagination': JSON.stringify({ total: 2, totalPages: 1 }) }, json: { data: [target, inactive] } }));
  let submitted: unknown;
  await page.route('**/api/auth/password-reset-tokens', route => {
    submitted = route.request().postDataJSON() as unknown;
    return route.fulfill({ json: { data: { token: 'a'.repeat(64), expiresAt: '2026-11-30T10:15:00Z' } } });
  });
  await page.goto('/dashboard/access');
  await page.getByLabel('Akun yang dipulihkan').selectOption(target.id);
  await expect(page.getByRole('option', { name: /inactive@example.test/ })).toHaveCount(0);
  await page.getByLabel('Password Anda saat ini', { exact: true }).fill('Browser-only-password!123');
  await page.getByRole('button', { name: 'Buat kode pemulihan' }).click();
  await expect(page.getByLabel('Kode sekali pakai')).toHaveValue('a'.repeat(64));
  expect(submitted).toEqual({ userId: target.id, currentPassword: 'Browser-only-password!123' });
  await expect(page.getByLabel('Password Anda saat ini', { exact: true })).toHaveValue('');
  await page.screenshot({ path: info.outputPath('issue-recovery-code.png'), fullPage: true });
  await page.getByRole('button', { name: 'Sembunyikan kode' }).click();
  await expect(page.getByLabel('Kode sekali pakai')).toHaveCount(0);
});

test('HR administrators cannot open the recovery code issuer', async ({ page }) => {
  await session(page, 'HR_ADMIN');
  let userRequests = 0;
  await page.route('**/api/users?*', route => { userRequests++; return route.fulfill({ json: { data: [] } }); });
  await page.goto('/dashboard/access');
  await expect(page.getByRole('heading', { name: 'Halaman ini di luar akses akun Anda' })).toBeVisible();
  expect(userRequests).toBe(0);
});

test('foundation reflows at every UI-system breakpoint and enlarged text', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'The breakpoint matrix runs once.');
  await session(page);
  for (const path of ['/login', '/forgot-password', '/portal', '/superadmin']) {
    if (path === '/superadmin') await session(page, 'SUPER_ADMIN');
    await page.goto(path);
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
    for (const width of [375, 640, 768, 1024, 1280, 1536]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ':' + width).toBe(true);
      expect(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth), 'content:' + path + ':' + width).toBe(true);
    }
  }
  await page.goto('/portal');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addStyleTag({ content: 'html {font-size:200%}' });
  expect(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});
