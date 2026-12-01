import { expect, test } from "@playwright/test";
import { ACCOUNTS, login } from "./helpers";

test.describe("public & auth", () => {
  test("landing page shows featured events and footer", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Upcoming at EWU/ })).toBeVisible();
    await expect(page.getByText("CSE302 Database Systems — East West University")).toBeVisible();
  });

  test("signed-out visitor is redirected from every panel to login", async ({ page }) => {
    for (const p of ["/admin", "/organizer/events", "/student/registrations"]) {
      await page.goto(p);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test("wrong password shows a friendly error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("student@ewu.demo");
    await page.getByLabel("Password").fill("nope-nope");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: "Incorrect email or password" })).toBeVisible();
  });

  test("each demo account logs in to its own panel", async ({ page }) => {
    for (const role of ["admin", "organizer", "student"] as const) {
      await page.context().clearCookies();
      await login(page, role);
      await expect(page).toHaveURL(new RegExp(`${ACCOUNTS[role].home}$`));
      await expect(page.getByTestId("current-user-name")).toBeVisible();
    }
  });
});

test.describe("student cannot reach other panels", () => {
  test.use({ storageState: ACCOUNTS.student.state });
  test("middleware redirects /admin and /organizer back to /student", async ({ page }) => {
    await page.goto("/admin/users");
    await expect(page).toHaveURL(/\/student$/);
    await page.goto("/organizer/events/new");
    await expect(page).toHaveURL(/\/student$/);
  });
});

test.describe("organizer cannot reach admin panel", () => {
  test.use({ storageState: ACCOUNTS.organizer.state });
  test("redirected to /organizer", async ({ page }) => {
    await page.goto("/admin/approvals");
    await expect(page).toHaveURL(/\/organizer$/);
    await page.goto("/student");
    await expect(page).toHaveURL(/\/organizer$/);
  });
});

test.describe("admin cannot open student panel", () => {
  test.use({ storageState: ACCOUNTS.admin.state });
  test("redirected to /admin", async ({ page }) => {
    await page.goto("/student/profile");
    await expect(page).toHaveURL(/\/admin$/);
  });
});
