import { test as setup } from "@playwright/test";
import { ACCOUNTS, login, type Role } from "./helpers";

for (const role of Object.keys(ACCOUNTS) as Role[]) {
  setup(`authenticate as ${role}`, async ({ page }) => {
    await login(page, role);
    await page.context().storageState({ path: ACCOUNTS[role].state });
  });
}
