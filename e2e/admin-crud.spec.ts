import { expect, test, type Page } from "@playwright/test";
import { ACCOUNTS, expectToast, uid } from "./helpers";

test.use({ storageState: ACCOUNTS.admin.state });

async function search(page: Page, text: string) {
  await page.getByLabel("Search table").fill(text);
}

async function rowActions(page: Page, label: string) {
  return page.locator("tbody tr").filter({ hasText: label });
}

test("departments: create, read, update, delete", async ({ page }) => {
  const code = `T${uid().slice(-4)}`.replace(/[^A-Z]/g, "X").slice(0, 5);
  const name = `Test Department ${uid()}`;
  await page.goto("/admin/departments");
  await page.getByTestId("add-button").click();
  await page.getByLabel("Code").fill(code);
  await page.getByLabel("Name").fill(name);
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "Department created");

  await search(page, name);
  await expect(await rowActions(page, name)).toHaveCount(1);

  await page.getByRole("button", { name: `Edit ${code} \u2014 ${name}` }).click();
  await page.getByLabel("Name").fill(`${name} Renamed`);
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "Department updated");
  await search(page, `${name} Renamed`);
  await expect(await rowActions(page, `${name} Renamed`)).toHaveCount(1);

  await page.getByRole("button", { name: `Delete ${code} \u2014 ${name} Renamed` }).click();
  await page.getByTestId("confirm-action").click();
  await expectToast(page, "Department deleted");
  await expect(page.getByText("No matching results")).toBeVisible();
});

test("duplicate department code shows friendly constraint message", async ({ page }) => {
  await page.goto("/admin/departments");
  await page.getByTestId("add-button").click();
  await page.getByLabel("Code").fill("CSE");
  await page.getByLabel("Name").fill(`Another CSE ${uid()}`);
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "A department with this code already exists.");
});

test("venues: full CRUD + capacity validation", async ({ page }) => {
  const name = `E2E Hall ${uid()}`;
  await page.goto("/admin/venues");
  await page.getByTestId("add-button").click();
  await page.getByLabel("Venue name").fill(name);
  await page.getByLabel("Room no.").fill(`E2E-${uid().slice(-5)}`);
  await page.getByLabel("Capacity").fill("0");
  await page.getByTestId("entity-submit").click();
  await expect(page.getByText("Capacity must be at least 1.")).toBeVisible();
  await page.getByLabel("Capacity").fill("75");
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "Venue created");

  await search(page, name);
  await page.getByRole("button", { name: `Edit ${name}` }).click();
  await page.getByLabel("Capacity").fill("90");
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "Venue updated");
  await expect((await rowActions(page, name)).getByText("90")).toBeVisible();

  await page.getByRole("button", { name: `Delete ${name}` }).click();
  await page.getByTestId("confirm-action").click();
  await expectToast(page, "Venue deleted");
});

test("categories and clubs: create, edit, delete", async ({ page }) => {
  const cat = `E2E Category ${uid()}`;
  await page.goto("/admin/categories");
  await page.getByTestId("add-button").click();
  await page.getByLabel("Category name").fill(cat);
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "Category created");
  await search(page, cat);
  await page.getByRole("button", { name: `Edit ${cat}` }).click();
  await page.getByLabel("Category name").fill(`${cat} 2`);
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "Category updated");
  await page.getByLabel("Search table").fill(`${cat} 2`);
  await page.getByRole("button", { name: `Delete ${cat} 2` }).click();
  await page.getByTestId("confirm-action").click();
  await expectToast(page, "Category deleted");

  const club = `E2E Club ${uid()}`;
  await page.goto("/admin/clubs");
  await page.getByTestId("add-button").click();
  await page.getByLabel("Club name").fill(club);
  await page.getByLabel("Faculty advisor").fill("Dr. Test Advisor");
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "Club created");
  await search(page, club);
  await page.getByRole("button", { name: `Edit ${club}` }).click();
  await page.getByLabel("Description").fill("Edited by Playwright");
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "Club updated");
  await expect(page.getByText("Edited by Playwright")).toBeVisible();
  await page.getByRole("button", { name: `Delete ${club}` }).click();
  await page.getByTestId("confirm-action").click();
  await expectToast(page, "Club deleted");
});

test("users: create with role, promote, delete", async ({ page }) => {
  const email = `e2e.${uid().toLowerCase()}@ewu.demo`;
  await page.goto("/admin/users");
  await page.getByTestId("add-button").click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Temporary password").fill("Temp@12345");
  await page.getByLabel("Full name").fill("E2E Test User");
  await page.getByRole("dialog").getByLabel("Role").selectOption("Student");
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "Account created for E2E Test User");

  await search(page, email);
  await page.getByRole("button", { name: "Edit E2E Test User" }).click();
  await page.getByRole("dialog").getByLabel("Role").selectOption("Organizer");
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "User updated");
  await expect((await rowActions(page, email)).locator("[data-status=Organizer]")).toBeVisible();

  await page.getByRole("button", { name: "Delete E2E Test User" }).click();
  await page.getByTestId("confirm-action").click();
  await expectToast(page, "User deleted");
});

test("club members (composite key): add, change position, remove", async ({ page }) => {
  await page.goto("/admin/club-members");
  await page.getByTestId("add-button").click();
  await page.getByRole("dialog").getByLabel("Club").selectOption({ label: "EWU Photography Club" });
  await page.getByRole("dialog").getByLabel("Member").selectOption({ label: "Omar Faruk \u00b7 omar.faruk@ewu.demo" });
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "Club member created");

  await search(page, "Omar Faruk");
  const row = page.locator("tbody tr").filter({ hasText: "EWU Photography Club" });
  await row.getByRole("button", { name: /^Edit/ }).click();
  await page.getByRole("dialog").getByLabel("Position").selectOption("Treasurer");
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "Club member updated");
  await expect(row.getByText("Treasurer")).toBeVisible();
  await row.getByRole("button", { name: /^Delete/ }).click();
  await page.getByTestId("confirm-action").click();
  await expectToast(page, "Club member deleted");
});

test("announcements: post, edit, delete campus-wide", async ({ page }) => {
  const title = `E2E notice ${uid()}`;
  await page.goto("/admin/announcements");
  await page.getByTestId("add-button").click();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Message").fill("Posted by an automated test.");
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "Announcement posted");
  await search(page, title);
  await page.getByRole("button", { name: `Edit ${title}` }).click();
  await page.getByLabel("Message").fill("Edited by an automated test.");
  await page.getByTestId("entity-submit").click();
  await expectToast(page, "Announcement updated");
  await page.getByRole("button", { name: `Delete ${title}` }).click();
  await page.getByTestId("confirm-action").click();
  await expectToast(page, "Announcement deleted");
});

test("dashboard KPIs, reports and approval queue render", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByTestId("kpi-total-users")).not.toHaveText("0");
  await page.goto("/admin/reports");
  await expect(page.getByTestId("report-get_popular_events").locator(".recharts-bar-rectangle").first()).toBeVisible();
  for (const fn of ["get_top_rated_per_category", "get_inactive_clubs", "get_top_organizers", "get_department_participation"]) {
    await expect(page.getByTestId(`report-${fn}`).locator("tbody tr").first()).toBeVisible();
  }
  await page.goto("/admin/approvals");
  await expect(page.getByTestId("approval-list")).toBeVisible();
});
