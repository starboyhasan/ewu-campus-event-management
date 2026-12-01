import { expect, test } from "@playwright/test";
import { ACCOUNTS, type Role } from "./helpers";
import { queriesFor } from "../src/lib/query-catalog";

const ROLE_NAME = { admin: "Admin", organizer: "Organizer", student: "Student" } as const;

for (const role of ["admin", "organizer", "student"] as Role[]) {
  test.describe(`${role} SQL Query Lab`, () => {
    test.use({ storageState: ACCOUNTS[role].state });

    test("every nested query shows its SQL source and returns rows when run", async ({ page }) => {
      test.setTimeout(180_000);
      await page.goto(`/${role}/queries`);
      for (const q of queriesFor(ROLE_NAME[role])) {
        const card = page.getByTestId(`query-${q.fn}`);
        await expect(card.getByLabel("SQL source")).toContainText("CREATE OR REPLACE FUNCTION");
        await card.getByTestId(`run-${q.fn}`).click();
        const result = card.getByTestId(`result-${q.fn}`);
        await expect(result, `${q.id} ${q.fn} should return rows`).toBeVisible();
        expect(await result.locator("tbody tr").count(), `${q.fn} rows`).toBeGreaterThan(0);
      }
    });
  });
}
