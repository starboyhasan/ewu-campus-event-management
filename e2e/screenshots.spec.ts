import { test } from "@playwright/test";
import { ACCOUNTS, type Role } from "./helpers";

/** Captures report screenshots into docs/screenshots/. Run: npx playwright test --project=screenshots */
const SHOTS: Record<Role | "public", { path: string; name: string; scroll?: string }[]> = {
  public: [
    { path: "/", name: "01-landing" },
    { path: "/login", name: "02-login" },
    { path: "/signup", name: "03-signup" },
  ],
  admin: [
    { path: "/admin", name: "10-admin-dashboard" },
    { path: "/admin/approvals", name: "11-admin-approval-queue" },
    { path: "/admin/events", name: "12-admin-events" },
    { path: "/admin/users", name: "13-admin-users" },
    { path: "/admin/venues", name: "14-admin-venues" },
    { path: "/admin/clubs", name: "15-admin-clubs" },
    { path: "/admin/club-members", name: "16-admin-club-members" },
    { path: "/admin/reports", name: "17-admin-reports" },
    { path: "/admin/queries", name: "18-admin-query-lab" },
  ],
  organizer: [
    { path: "/organizer", name: "20-organizer-dashboard" },
    { path: "/organizer/events", name: "21-organizer-events" },
    { path: "/organizer/events/new", name: "22-organizer-event-form" },
    { path: "/organizer/venues", name: "23-organizer-venue-finder" },
    { path: "/organizer/feedback", name: "24-organizer-feedback" },
    { path: "/organizer/reports", name: "25-organizer-reports" },
    { path: "/organizer/queries", name: "26-organizer-query-lab" },
  ],
  student: [
    { path: "/student", name: "30-student-dashboard" },
    { path: "/student/events", name: "31-student-browse" },
    { path: "/student/registrations", name: "32-student-registrations" },
    { path: "/student/feedback", name: "33-student-feedback" },
    { path: "/student/clubs", name: "34-student-clubs" },
    { path: "/student/profile", name: "35-student-profile" },
    { path: "/student/queries", name: "36-student-query-lab" },
  ],
};

test.describe.configure({ mode: "serial" });

for (const group of Object.keys(SHOTS) as (Role | "public")[]) {
  test.describe(group, () => {
    if (group !== "public") test.use({ storageState: ACCOUNTS[group].state });
    test.use({ viewport: { width: 1440, height: 900 } });
    test(`capture ${group}`, async ({ page }) => {
      test.setTimeout(240_000);
      for (const s of SHOTS[group]) {
        await page.goto(s.path);
        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(600); // let charts animate in
        await page.screenshot({ path: `docs/screenshots/${s.name}.png`, fullPage: true });
      }
      if (group === "organizer") {
        // event form with free-venue results
        await page.goto("/organizer/events/new");
        await page.getByTestId("check-venues").click();
        await page.getByTestId("free-venues").waitFor();
        await page.screenshot({ path: "docs/screenshots/27-organizer-free-venues.png", fullPage: true });
      }
      if (group === "admin") {
        await page.goto("/admin/queries");
        await page.getByTestId("run-get_loyal_club_members").click();
        await page.getByTestId("result-get_loyal_club_members").waitFor();
        await page.getByTestId("query-get_loyal_club_members").screenshot({ path: "docs/screenshots/19-query-lab-relational-division.png" });
        await page.goto("/admin/departments");
        await page.getByTestId("add-button").click();
        await page.getByLabel("Code").fill("cse");
        await page.getByTestId("entity-submit").click();
        await page.waitForTimeout(300);
        await page.screenshot({ path: "docs/screenshots/40-validation-errors.png" });
      }
      if (group === "student") {
        await page.goto("/student/events?q=Mentorship");
        await page.getByTestId("register-button").first().click();
        await page.locator("[data-sonner-toast]").first().waitFor();
        await page.screenshot({ path: "docs/screenshots/41-event-full-error.png" });
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto("/student");
        await page.screenshot({ path: "docs/screenshots/42-mobile-student-dashboard.png", fullPage: true });
        await page.getByRole("button", { name: "Open navigation" }).click();
        await page.waitForTimeout(400);
        await page.screenshot({ path: "docs/screenshots/43-mobile-drawer.png" });
        await page.emulateMedia({ colorScheme: "dark" });
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto("/student/events");
        await page.evaluate(() => { localStorage.setItem("theme", "dark"); document.documentElement.classList.add("dark"); });
        await page.waitForTimeout(300);
        await page.screenshot({ path: "docs/screenshots/44-dark-mode.png" });
      }
    });
  });
}
