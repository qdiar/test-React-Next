import { test, expect } from "@playwright/test";

test.describe("Withdraw page — E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/withdraw");
  });

  test("full happy-path: fill form → submit → see success", async ({ page }) => {
    // Form is visible
    await expect(page.getByRole("heading", { name: /withdraw/i })).toBeVisible();

    // Fill amount
    const amountInput = page.getByLabel(/amount/i);
    await amountInput.fill("10.5");

    // Fill destination
    const destinationInput = page.getByLabel(/destination/i);
    await destinationInput.fill("0xAbC123def456");

    // Check confirmation
    const confirmCheckbox = page.getByLabel(/i confirm/i);
    await confirmCheckbox.check();

    // Submit button should now be enabled
    const submitBtn = page.getByRole("button", { name: /withdraw/i });
    await expect(submitBtn).toBeEnabled();

    // Submit
    await submitBtn.click();

    // Should show loading state
    await expect(page.getByRole("button", { name: /processing/i })).toBeVisible();

    // Wait for success view
    await expect(page.getByText(/withdrawal submitted/i)).toBeVisible({
      timeout: 10_000,
    });

    // Verify withdrawal details are rendered
    await expect(page.getByText("10.5")).toBeVisible();
    await expect(page.getByText("0xAbC123def456")).toBeVisible();
    await expect(page.getByText(/pending/i)).toBeVisible();

    // Can start over
    const startOverBtn = page.getByRole("button", {
      name: /make another withdrawal/i,
    });
    await startOverBtn.click();

    // Back to form
    await expect(page.getByRole("heading", { name: /withdraw/i })).toBeVisible();
  });

  test("form validation prevents submission with empty fields", async ({ page }) => {
    const submitBtn = page.getByRole("button", { name: /withdraw/i });

    // Button should be disabled when form is empty
    await expect(submitBtn).toBeDisabled();

    // Fill only amount — still disabled
    await page.getByLabel(/amount/i).fill("5");
    await expect(submitBtn).toBeDisabled();

    // Fill destination — still disabled (no confirm)
    await page.getByLabel(/destination/i).fill("0xABC");
    await expect(submitBtn).toBeDisabled();

    // Check confirm — now enabled
    await page.getByLabel(/i confirm/i).check();
    await expect(submitBtn).toBeEnabled();
  });

  test("persists success state across reload within 5-minute window", async ({
    page,
  }) => {
    // Submit a withdrawal
    await page.getByLabel(/amount/i).fill("1");
    await page.getByLabel(/destination/i).fill("0xPersistTest");
    await page.getByLabel(/i confirm/i).check();
    await page.getByRole("button", { name: /withdraw/i }).click();

    // Wait for success
    await expect(page.getByText(/withdrawal submitted/i)).toBeVisible({
      timeout: 10_000,
    });

    // Reload the page
    await page.reload();

    // Success state should be restored from sessionStorage
    await expect(page.getByText(/withdrawal submitted/i)).toBeVisible({
      timeout: 5_000,
    });
    await expect(page.getByText("0xPersistTest")).toBeVisible();
  });

  test("success view shows pending status badge", async ({ page }) => {
    await page.getByLabel(/amount/i).fill("2.5");
    await page.getByLabel(/destination/i).fill("0xStatusBadge");
    await page.getByLabel(/i confirm/i).check();
    await page.getByRole("button", { name: /withdraw/i }).click();

    await expect(page.getByText(/withdrawal submitted/i)).toBeVisible({
      timeout: 10_000,
    });

    // Status badge should show "Pending"
    await expect(page.getByText("Pending")).toBeVisible();
    // Destination should match what was entered
    await expect(page.getByText("0xStatusBadge")).toBeVisible();
  });

  test("success view displays all withdrawal details", async ({ page }) => {
    await page.getByLabel(/amount/i).fill("7.25");
    await page.getByLabel(/destination/i).fill("0xDetailsCheck");
    await page.getByLabel(/i confirm/i).check();
    await page.getByRole("button", { name: /withdraw/i }).click();

    await expect(page.getByText(/withdrawal submitted/i)).toBeVisible({
      timeout: 10_000,
    });

    // All detail rows should be present
    await expect(page.getByText("ID")).toBeVisible();
    await expect(page.getByText("Amount")).toBeVisible();
    await expect(page.getByText("Destination")).toBeVisible();
    await expect(page.getByText("Status")).toBeVisible();
    await expect(page.getByText("Created")).toBeVisible();
  });

  test("'Make another withdrawal' resets to empty form", async ({ page }) => {
    // Complete a withdrawal
    await page.getByLabel(/amount/i).fill("5");
    await page.getByLabel(/destination/i).fill("0xResetTest");
    await page.getByLabel(/i confirm/i).check();
    await page.getByRole("button", { name: /withdraw/i }).click();

    await expect(page.getByText(/withdrawal submitted/i)).toBeVisible({
      timeout: 10_000,
    });

    // Click start over
    await page.getByRole("button", { name: /make another withdrawal/i }).click();

    // Form should be visible again with empty fields
    await expect(page.getByRole("heading", { name: /withdraw/i })).toBeVisible();
    await expect(page.getByLabel(/amount/i)).toHaveValue("");
    await expect(page.getByLabel(/destination/i)).toHaveValue("");
  });

  test("shows validation error for zero amount", async ({ page }) => {
    const amountInput = page.getByLabel(/amount/i);
    await amountInput.fill("0");

    // Tab away to trigger validation
    await page.getByLabel(/destination/i).focus();

    // Should show validation error
    await expect(page.getByText(/must be greater than 0/i)).toBeVisible();
  });

  test("shows validation error for negative amount", async ({ page }) => {
    const amountInput = page.getByLabel(/amount/i);
    await amountInput.fill("-5");

    // Tab away to trigger validation
    await page.getByLabel(/destination/i).focus();

    // Should show validation error
    await expect(page.getByText(/must be greater than 0/i)).toBeVisible();
  });

  test("submit button disabled without confirmation checkbox", async ({ page }) => {
    // Fill all fields except checkbox
    await page.getByLabel(/amount/i).fill("10");
    await page.getByLabel(/destination/i).fill("0xNoConfirm");

    const submitBtn = page.getByRole("button", { name: /withdraw/i });
    await expect(submitBtn).toBeDisabled();

    // Check and uncheck
    await page.getByLabel(/i confirm/i).check();
    await expect(submitBtn).toBeEnabled();

    await page.getByLabel(/i confirm/i).uncheck();
    await expect(submitBtn).toBeDisabled();
  });

  test("page title and description are visible", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /withdraw/i })).toBeVisible();
    await expect(
      page.getByText(/send funds to an external wallet/i),
    ).toBeVisible();

    // Back link is present
    await expect(page.getByText("Back")).toBeVisible();
  });
});
