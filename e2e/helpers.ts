import { expect, type Page } from "@playwright/test";

export const DEMO_PASSWORD = "Demo@12345";
export const ACCOUNTS = {
  admin: { email: "admin@ewu.demo", home: "/admin", state: "e2e/.auth/admin.json" },
  organizer: { email: "organizer@ewu.demo", home: "/organizer", state: "e2e/.auth/organizer.json" },
  student: { email: "student@ewu.demo", home: "/student", state: "e2e/.auth/student.json" },
} as const;
export type Role = keyof typeof ACCOUNTS;

export async function login(page: Page, role: Role) {
  const acc = ACCOUNTS[role];
  await page.goto("/login");
  await page.getByLabel("Email").fill(acc.email);
  await page.getByLabel("Password").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(`**${acc.home}`);
}

/** Wait for a sonner toast containing text. */
export async function expectToast(page: Page, text: string | RegExp) {
  await expect(page.locator("[data-sonner-toast]").filter({ hasText: text }).first()).toBeVisible();
}

export const uid = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`.toUpperCase();
