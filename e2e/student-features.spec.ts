import { expect, test } from "@playwright/test";
import { ACCOUNTS, expectToast } from "./helpers";

test.use({ storageState: ACCOUNTS.student.state });

test("dashboard shows recommendations and upcoming registrations", async ({ page }) => {
  await page.goto("/student");
  await expect(page.getByTestId("recommendations").locator("article").first()).toBeVisible();
  await expect(page.getByTestId("upcoming-registrations")).toBeVisible();
});

test("browse filters by category and seats available", async ({ page }) => {
  await page.goto("/student/events");
  await page.getByLabel("Category").selectOption({ label: "Workshop" });
  await expect(page).toHaveURL(/category=/);
  const cards = page.getByTestId("event-grid").locator("article");
  await expect(cards.first()).toBeVisible();
  for (const text of await cards.allTextContents()) expect(text).toContain("Workshop");
});

test("profile update persists and invalid student ID is rejected", async ({ page }) => {
  await page.goto("/student/profile");
  await page.getByLabel("Student ID").fill("2023-60-45");
  await page.getByLabel("Phone").fill("+8801911000099");
  await page.getByTestId("save-profile").click();
  await expect(page.getByText("Student ID must look like 2023-1-60-045.")).toBeVisible();
  await page.getByLabel("Student ID").fill("2023-1-60-045");
  await page.getByTestId("save-profile").click();
  await expectToast(page, "Profile saved");
  await page.reload();
  await expect(page.getByLabel("Phone")).toHaveValue("+8801911000099");
  await page.getByLabel("Phone").fill("+8801911000008");
  await page.getByTestId("save-profile").click();
  await expectToast(page, "Profile saved");
});

test("join and leave a club", async ({ page }) => {
  await page.goto("/student/clubs");
  const card = page.locator("li").filter({ hasText: "EWU Debating Club" }).first();
  await card.getByTestId("join-club").click();
  await expectToast(page, "Welcome to the club!");
  await card.getByTestId("leave-club").click();
  await page.getByTestId("confirm-action").click();
  await expectToast(page, "You left the club");
  await expect(card.getByTestId("join-club")).toBeVisible();
});
