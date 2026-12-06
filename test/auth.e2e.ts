import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

async function visitProtectedFeatures(page: Page) {
  await page.goto("/scan-bill");
  await expect(
    page.getByRole("heading", { name: "Quét hóa đơn, chia tiền gọn lẹ" }),
  ).toBeVisible();

  await page.goto("/groups");
  await expect(page.getByRole("heading", { name: "Nhóm của tôi" })).toBeVisible();

  await page.goto("/notifications");
  await expect(page.getByRole("heading", { name: "Thông báo" })).toBeVisible();

  await page.goto("/minigames");
  await expect(page.getByRole("heading", { name: "Minigame" })).toBeVisible();
}

async function deleteTestAccount(
  page: Page,
  email: string,
  password: string,
) {
  await page.goto("/profile");
  const confirmation = page.locator('input[name="confirmation"]');

  if (!(await confirmation.isVisible().catch(() => false))) {
    await page.goto("/login");
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page).toHaveURL(`${baseURL}/`);
    await page.goto("/profile");
  }

  await expect(confirmation).toBeVisible();
  await confirmation.fill("XÓA TÀI KHOẢN");
  await page.getByRole("button", { name: "Xóa tài khoản" }).click();
  await expect(page).toHaveURL(`${baseURL}/login`);
}

test.describe("Better Auth browser flow", () => {
  test.skip(
    !process.env.E2E_DATABASE_URL,
    "Cần E2E_DATABASE_URL trỏ tới database test riêng để tránh ghi dữ liệu vào database thường.",
  );

  test("đăng ký, truy cập trang chức năng, đăng xuất và đăng nhập lại", async ({
    page,
  }) => {
    const suffix = randomUUID().replace(/-/g, "").slice(0, 12);
    const email = `e2e-${suffix}@example.com`;
    const password = `TestPass${suffix}1`;
    const givenName = `E2E${suffix.slice(0, 6)}`;
    const username = `e2e_${suffix}`;
    const phone = `09${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;
    let accountCreated = false;

    await page.route("**/api/users/*/groups", (route) =>
      route.fulfill({ json: [] }),
    );
    await page.route("**/api/notifications/*", (route) =>
      route.fulfill({ json: [] }),
    );

    try {
      await page.goto("/scan-bill");
      await expect(page).toHaveURL(/\/login$/);

      await page.goto("/login?mode=signup");
      await page.locator('input[name="hodem"]').fill("E2E");
      await page.locator('input[name="tenlot"]').fill("Test");
      await page.locator('input[name="ten"]').fill(givenName);
      await page.locator('input[name="username"]').fill(username);
      await page.locator('input[name="email"]').fill(email);
      await page.locator('input[name="dienthoai"]').fill(phone);
      await page.locator('input[name="password"]').fill(password);
      await page.getByRole("button", { name: "Đăng ký", exact: true }).click();

      await expect(page).toHaveURL(`${baseURL}/`);
      accountCreated = true;
      await expect(page.getByText(givenName, { exact: true })).toBeVisible();

      await visitProtectedFeatures(page);

      await page.getByText(givenName, { exact: true }).click();
      await page.getByRole("button", { name: "Đăng xuất" }).click();
      await expect(page).toHaveURL(`${baseURL}/login`);

      await page.locator('input[name="email"]').fill(email);
      await page.locator('input[name="password"]').fill(password);
      await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
      await expect(page).toHaveURL(`${baseURL}/`);

      await visitProtectedFeatures(page);
    } finally {
      if (accountCreated) {
        await deleteTestAccount(page, email, password);
      }
    }
  });
});
