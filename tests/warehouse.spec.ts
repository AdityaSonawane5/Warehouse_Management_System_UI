import { expect, test, type Page } from '@playwright/test';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required test environment variable: ${name}`);
  }
  return value;
}

const CREDS = {
  admin: () => ({
    username: requireEnv('EVAL_ADMIN_USERNAME'),
    password: requireEnv('EVAL_ADMIN_PASSWORD'),
  }),
  auditor: () => ({
    username: requireEnv('EVAL_AUDITOR_USERNAME'),
    password: requireEnv('EVAL_AUDITOR_PASSWORD'),
  }),
  technician: () => ({
    username: requireEnv('EVAL_TECHNICIAN_USERNAME'),
    password: requireEnv('EVAL_TECHNICIAN_PASSWORD'),
  }),
};

async function loginThroughUI(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Warehouse Floor Map' })).toBeVisible();
}

test.describe('Warehouse Management System E2E', () => {
  test('renders 5x5 grid with A1 transfer point, pallet inspection, and DB-backed shuttle status', async ({
    page,
  }) => {
    const tech = CREDS.technician();
    await loginThroughUI(page, tech.username, tech.password);

    // All 25 cells present, A1 distinguished as transfer point
    await expect(page.locator('[data-location]')).toHaveCount(25);
    await expect(page.locator('[data-location="A1"]')).toHaveAttribute(
      'data-location-state',
      'transfer'
    );

    // Inspect seeded occupied pallet at B1
    await page.locator('[data-location="B1"]').click();
    const detailPanel = page.getByTestId('location-detail-panel');
    await expect(detailPanel).toContainText('PLT-1001');
    await expect(detailPanel).toContainText('BC-900101');
    await expect(detailPanel).toContainText('Industrial Bearings 6205');

    // Inspect shuttle status page
    await page.getByRole('link', { name: 'Shuttle Status' }).click();
    await expect(page.getByTestId('shuttle-identifier')).toHaveText('SHUTTLE-01');
    await expect(page.getByTestId('shuttle-status')).toBeVisible();
    await expect(page.getByTestId('shuttle-battery')).toContainText('%');
  });

  test('technician load/unload syncs to another active session within 5s and enforces validation', async ({
    browser,
  }) => {
    const auditor = CREDS.auditor();
    const tech = CREDS.technician();

    const auditorContext = await browser.newContext();
    const techContext = await browser.newContext();
    const auditorPage = await auditorContext.newPage();
    const techPage = await techContext.newPage();

    try {
      await loginThroughUI(auditorPage, auditor.username, auditor.password);
      await loginThroughUI(techPage, tech.username, tech.password);

      // Ensure B2 starts free
      await expect(techPage.locator('[data-location="B2"]')).toHaveAttribute(
        'data-location-state',
        'free'
      );

      const uniquePallet = `PLT-E2E-${Date.now().toString().slice(-6)}`;

      // Technician loads a pallet into B2
      await techPage.locator('[data-location="B2"]').click();
      await techPage.getByRole('button', { name: 'Load Pallet into B2' }).click();

      const dialog = techPage.getByRole('dialog');
      await dialog.getByLabel(/Pallet number/i).fill(uniquePallet);
      await dialog.getByLabel(/Barcode/i).fill('BC-E2E-777');
      await dialog.getByLabel(/Item \/ product name/i).fill('E2E Steel Coupling');
      await dialog.getByLabel(/Quantity/i).fill('18');
      await dialog.getByRole('button', { name: 'Confirm Load' }).click();

      await expect(techPage.locator('[data-location="B2"]')).toHaveAttribute(
        'data-location-state',
        'occupied'
      );
      await expect(techPage.getByTestId('location-detail-panel')).toContainText(
        uniquePallet
      );

      // Auditor's open session observes B2 occupied within 5 seconds via polling
      await expect(auditorPage.locator('[data-location="B2"]')).toHaveAttribute(
        'data-location-state',
        'occupied',
        { timeout: 6000 }
      );

      // Validation check: duplicate pallet number is rejected clearly
      await techPage.locator('[data-location="C2"]').click();
      await techPage.getByRole('button', { name: 'Load Pallet into C2' }).click();
      const dupDialog = techPage.getByRole('dialog');
      await dupDialog.getByLabel(/Pallet number/i).fill(uniquePallet);
      await dupDialog.getByLabel(/Barcode/i).fill('BC-E2E-888');
      await dupDialog.getByLabel(/Item \/ product name/i).fill('Duplicate Check');
      await dupDialog.getByLabel(/Quantity/i).fill('5');
      await dupDialog.getByRole('button', { name: 'Confirm Load' }).click();
      await expect(dupDialog).toContainText(/already in warehouse stock/i);
      await dupDialog.getByRole('button', { name: 'Cancel' }).click();

      // Technician unloads B2
      await techPage.locator('[data-location="B2"]').click();
      await techPage.getByRole('button', { name: 'Unload Pallet' }).click();
      await techPage.getByRole('button', { name: 'Confirm Unload' }).click();

      await expect(techPage.locator('[data-location="B2"]')).toHaveAttribute(
        'data-location-state',
        'free'
      );

      // Auditor session observes B2 returning to free within 5 seconds
      await expect(auditorPage.locator('[data-location="B2"]')).toHaveAttribute(
        'data-location-state',
        'free',
        { timeout: 6000 }
      );
    } finally {
      await auditorContext.close();
      await techContext.close();
    }
  });

  test('enforces role permissions and renders auditor dashboard with 7-day chart', async ({
    browser,
  }) => {
    const auditor = CREDS.auditor();
    const tech = CREDS.technician();

    // Auditor checks read-only map and dashboard
    const auditorContext = await browser.newContext();
    const auditorPage = await auditorContext.newPage();
    try {
      await loginThroughUI(auditorPage, auditor.username, auditor.password);
      await expect(auditorPage.getByText('Read-only Auditor View')).toBeVisible();
      await expect(auditorPage.getByRole('button', { name: 'Load Pallet' })).toHaveCount(0);
      await expect(
        auditorPage.getByRole('link', { name: 'User Administration' })
      ).toHaveCount(0);

      await auditorPage.getByRole('link', { name: 'Auditor Dashboard' }).click();
      await expect(auditorPage.getByTestId('audit-occupied-count')).toContainText('/ 24');
      await expect(auditorPage.getByTestId('audit-free-count')).toContainText('/ 24');
      await expect(auditorPage.getByTestId('occupancy-chart')).toBeVisible();
      await expect(auditorPage.getByText(/Current Pallets in Stock/i)).toBeVisible();
    } finally {
      await auditorContext.close();
    }

    // Technician cannot access Auditor Dashboard or User Administration
    const techContext = await browser.newContext();
    const techPage = await techContext.newPage();
    try {
      await loginThroughUI(techPage, tech.username, tech.password);
      await expect(techPage.getByRole('link', { name: 'Auditor Dashboard' })).toHaveCount(0);
      await expect(techPage.getByRole('link', { name: 'User Administration' })).toHaveCount(0);

      await techPage.goto('/audit');
      await expect(techPage.getByText('Access Denied')).toBeVisible();

      await techPage.goto('/users');
      await expect(techPage.getByText('Access Denied')).toBeVisible();
    } finally {
      await techContext.close();
    }
  });

  test('admin manages user lifecycle and warehouse map works on mobile viewport', async ({
    browser,
  }) => {
    const admin = CREDS.admin();
    const tempUsername = `e2e_user_${Date.now().toString().slice(-5)}`;
    const initialPassword = 'TempPassword123!';
    const updatedPassword = 'UpdatedPassword456!';

    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();

    try {
      await loginThroughUI(adminPage, admin.username, admin.password);
      await adminPage.getByRole('link', { name: 'User Administration' }).click();

      // Create user
      await adminPage.getByRole('button', { name: 'Create User' }).click();
      const createDialog = adminPage.getByRole('dialog');
      await createDialog.getByLabel('Username').fill(tempUsername);
      await createDialog.getByLabel('Initial Password').fill(initialPassword);
      await createDialog.getByRole('button', { name: 'Create User' }).click();

      const userRow = adminPage.getByTestId(`user-row-${tempUsername}`);
      await expect(userRow).toBeVisible();

      // Reset password
      await userRow.getByRole('button', { name: 'Reset Password' }).click();
      const resetDialog = adminPage.getByRole('dialog');
      await resetDialog.getByLabel('New Password').fill(updatedPassword);
      await resetDialog.getByRole('button', { name: 'Update Password' }).click();

      // Verify new user can log in with updated password
      const tempContext = await browser.newContext({
        viewport: { width: 375, height: 812 },
      });
      const tempPage = await tempContext.newPage();
      try {
        await loginThroughUI(tempPage, tempUsername, updatedPassword);
        // Mobile viewport check: grid visible without horizontal page overflow
        await expect(tempPage.locator('[data-location="A1"]')).toBeVisible();
        await expect(tempPage.locator('[data-location="E5"]')).toBeVisible();
        const noOverflow = await tempPage.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 2
        );
        expect(noOverflow).toBe(true);
      } finally {
        await tempContext.close();
      }

      // Remove user access
      await userRow.getByRole('button', { name: 'Remove' }).click();
      await adminPage.getByRole('button', { name: 'Remove User' }).click();
      await expect(adminPage.getByTestId(`user-row-${tempUsername}`)).toHaveCount(0);
    } finally {
      await adminContext.close();
    }
  });
});
