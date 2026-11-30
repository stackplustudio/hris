import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
const profile = { userId:'test-user', email:'employee@example.test', role:'EMPLOYEE', mustChangePassword:true, tenant:{id:'test-tenant',name:'Perusahaan pengujian'}, employee:{id:'test-employee',fullName:'Karyawan pengujian'} };
async function assertFits(page:Page) {
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.locator('main h1')).toHaveCount(1);
}
async function mockSession(page:Page) {
  await page.context().addCookies([{name:'token',value:'browser-test-session',url:'http://127.0.0.1:3100',httpOnly:true,sameSite:'Lax'}]);
  await page.route('**/api/auth/profile',route=>route.fulfill({json:{data:profile}}));
}

test('login layout, keyboard focus, password visibility and failure state',async({page},info)=>{
  await page.route('**/api/auth/login',route=>route.fulfill({status:401,json:{code:'HTTP_401',message:'Invalid login'}}));
  await page.goto('/login');
  await expect(page).toHaveTitle(/Masuk/);
  await assertFits(page);
  const email=page.getByLabel('Alamat email');
  await email.focus();
  await expect(email).toBeFocused();
  expect(await email.evaluate(el=>{const css=getComputedStyle(el);return css.outlineStyle!=='none'||css.boxShadow!=='none';})).toBe(true);
  await email.fill('employee@example.test');
  await page.keyboard.press('Tab');
  await page.getByLabel('Password',{exact:true}).fill('Wrong-password!123');
  const toggle=page.getByRole('button',{name:'Tampilkan password'});
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Password',{exact:true})).toHaveAttribute('type','text');
  await page.getByRole('button',{name:'Masuk',exact:true}).click();
  await expect(page.locator('#login-error')).toHaveText('Email atau password tidak sesuai. Periksa kembali isian Anda.');
  await expect(page.locator('#login-error')).toBeFocused();
  await expect(page.getByRole('button',{name:'Masuk',exact:true})).toBeEnabled();
  expect(await page.evaluate(()=>localStorage.getItem('token'))).toBeNull();
  await page.screenshot({path:info.outputPath('login.png'),fullPage:true});
});
test('password recovery requires a one-time code and reports success',async({page},info)=>{
  let submitted:unknown;
  await page.route('**/api/auth/reset-password',route=>{submitted=route.request().postDataJSON() as unknown;return route.fulfill({json:{data:{message:'Password diperbarui.'}}});});
  await page.goto('/forgot-password');
  await assertFits(page);
  await page.getByLabel('Kode pemulihan').fill('a'.repeat(64));
  await page.getByLabel('Password baru',{exact:true}).fill('Unique-password!123');
  await page.getByLabel('Konfirmasi password baru', { exact: true }).fill('Unique-password!123');
  await page.screenshot({path:info.outputPath('password-recovery.png'),fullPage:true});
  await page.getByRole('button',{name:/Perbarui|Simpan|Reset/}).click();
  await expect(page.getByRole('heading',{name:'Password diperbarui'})).toBeVisible();
  expect(submitted).toEqual({token:'a'.repeat(64),newPassword:'Unique-password!123'});
});
test('mandatory password change validates confirmation and clears the session flow',async({page},info)=>{
  await mockSession(page);
  let submitted:unknown;
  await page.route('**/api/auth/password',route=>{submitted=route.request().postDataJSON() as unknown;return route.fulfill({json:{data:{message:'Password diperbarui.'}}});});
  await page.goto('/change-password');
  await expect(page.getByRole('heading',{name:'Perbarui password'})).toBeVisible();
  await assertFits(page);
  await page.getByLabel('Password saat ini', { exact: true }).fill('Temporary-password!123');
  await page.getByLabel('Password baru',{exact:true}).fill('Unique-password!123');
  await page.getByLabel('Konfirmasi password baru', { exact: true }).fill('Mismatch-password!123');
  await page.getByRole('button',{name:'Simpan password baru'}).click();
  await expect(page.locator('main').getByRole('alert')).toHaveText('Konfirmasi password belum sesuai.');
  await page.getByLabel('Konfirmasi password baru', { exact: true }).fill('Unique-password!123');
  await page.screenshot({path:info.outputPath('change-password.png'),fullPage:true});
  await page.getByRole('button',{name:'Simpan password baru'}).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(submitted).toEqual({currentPassword:'Temporary-password!123',newPassword:'Unique-password!123'});
});
test('unauthenticated protected navigation returns to login',async({page})=>{
  await page.goto('/admin/employees');
  await expect(page).toHaveURL(/\/login/);
});
test('session failure has a working retry',async({page},info)=>{
  await page.context().addCookies([{name:'token',value:'browser-test-session',url:'http://127.0.0.1:3100',httpOnly:true}]);
  let retryAllowed=false;
  await page.route('**/api/auth/profile',route=>{return !retryAllowed?route.fulfill({status:503,json:{code:'DATABASE_UNAVAILABLE'}}):route.fulfill({json:{data:profile}});});
  await page.goto('/change-password');
  await expect(page.getByRole('heading',{name:'Sesi gagal dimuat'})).toBeVisible();
  await page.screenshot({path:info.outputPath('session-error.png'),fullPage:true});
  retryAllowed=true;
  await page.getByRole('button',{name:'Muat ulang sesi'}).click();
  await expect(page.getByRole('heading',{name:'Perbarui password'})).toBeVisible();
});
test('auth screens reflow at 200 percent text size',async({page})=>{
  await page.goto('/login');
  await page.addStyleTag({content:'html { font-size: 200%; }'});
  await assertFits(page);
  const submit = page.getByRole('button', { name: 'Masuk', exact: true });
  await submit.scrollIntoViewIfNeeded();
  await expect(submit).toBeInViewport();
  await expect(submit).toBeEnabled();
  await assertFits(page);
});

test('workspace logout calls the server and recovers after a failed attempt', async ({ page }, info) => {
  await page.context().addCookies([{ name: 'token', value: 'browser-test-session', url: 'http://127.0.0.1:3100', httpOnly: true }]);
  await page.route('**/api/auth/profile', route => route.fulfill({ json: { data: { ...profile, role: 'COMPANY_ADMIN', mustChangePassword: false } } }));
  await page.route('**/api/dashboard/summary?*', route => route.fulfill({ json: { data: { totalEmployees: 0, pendingLeaves: 0, present: 0, late: 0, absent: 0, recentAuditLogs: [] } } }));
  let logoutAttempts = 0;
  await page.route('**/api/auth/logout', route => {
    logoutAttempts++;
    return logoutAttempts === 1 ? route.fulfill({ status: 503, json: { code: 'DATABASE_UNAVAILABLE' } }) : route.fulfill({ json: { data: { message: 'Anda berhasil keluar.' } } });
  });
  await page.goto('/admin');
  const menu = page.getByRole('button', { name: 'Buka menu' });
  if (info.project.name !== 'desktop') {
    await menu.click();
    await expect(page.getByRole('button', { name: 'Tutup menu' })).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await menu.click();
  }
  await assertFits(page);
  const logout = page.getByRole('button', { name: 'Keluar akun' });
  await expect(logout).toBeVisible();
  await page.screenshot({ path: info.outputPath('workspace-logout.png'), fullPage: true });
  await logout.focus();
  await page.keyboard.press('Enter');
  await expect(logout).toBeEnabled();
  await expect(page.getByText('Layanan sedang tidak tersedia. Silakan coba lagi.')).toBeVisible();
  expect(logoutAttempts).toBe(1);
  await logout.click();
  await expect(page).toHaveURL(/\/login$/);
  expect(logoutAttempts).toBe(2);
});
