import { expect, test } from "@playwright/test";
import { ACCOUNTS, expectToast, uid } from "./helpers";

/**
 * End-to-end flow across all three roles:
 * organizer creates → admin approves (and double booking is blocked) →
 * student registers / cancels → full event blocked → feedback only after attendance.
 */
test.describe.serial("event lifecycle and database rules", () => {
  const title = `E2E Workshop ${uid()}`;
  const clashTitle = `E2E Clash ${uid()}`;

  test("organizer creates an event via the form (goes to Pending)", async ({ browser }) => {
    const page = await (await browser.newContext({ storageState: ACCOUNTS.organizer.state })).newPage();
    await page.goto("/organizer/events/new");
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Category").selectOption({ label: "Workshop" });
    await page.getByLabel("Starts").fill("2027-02-10T10:00");
    await page.getByLabel("Ends").fill("2027-02-10T12:00");
    await page.getByLabel("Registration deadline").fill("2027-02-09T18:00");
    await page.getByLabel("Max participants").fill("40");
    await page.getByTestId("check-venues").click();
    await expect(page.getByTestId("free-venues")).toBeVisible();
    await page.getByTestId("free-venues").getByRole("button", { name: /Conference Room 1015/ }).click();
    await page.getByTestId("event-submit").click();
    await expectToast(page, "Event submitted for approval");
    await page.getByLabel("Search table").fill(title);
    await expect(page.locator("tbody tr").filter({ hasText: title }).locator("[data-status=Pending]")).toBeVisible();

    // second event in the SAME slot and venue → will clash after the first is approved
    await page.goto("/organizer/events/new");
    await page.getByLabel("Title").fill(clashTitle);
    await page.getByLabel("Category").selectOption({ label: "Seminar" });
    await page.getByLabel("Venue").selectOption({ label: "Conference Room 1015 (50)" });
    await page.getByLabel("Starts").fill("2027-02-10T11:00");
    await page.getByLabel("Ends").fill("2027-02-10T13:00");
    await page.getByLabel("Registration deadline").fill("2027-02-09T18:00");
    await page.getByLabel("Max participants").fill("30");
    await page.getByTestId("event-submit").click();
    await expectToast(page, "Event submitted for approval");
  });

  test("max participants above venue capacity is rejected with a friendly message", async ({ browser }) => {
    const page = await (await browser.newContext({ storageState: ACCOUNTS.organizer.state })).newPage();
    await page.goto("/organizer/events/new");
    await page.getByLabel("Title").fill(`Too big ${uid()}`);
    await page.getByLabel("Category").selectOption({ label: "Workshop" });
    await page.getByLabel("Venue").selectOption({ label: "Computer Lab 630 (45)" });
    await page.getByLabel("Starts").fill("2027-03-01T10:00");
    await page.getByLabel("Ends").fill("2027-03-01T12:00");
    await page.getByLabel("Registration deadline").fill("2027-02-28T10:00");
    await page.getByLabel("Max participants").fill("300");
    await page.getByTestId("event-submit").click();
    await expectToast(page, "Maximum participants (300) exceeds the venue capacity (45).");
  });

  test("admin approves the first event; approving the clashing one is blocked", async ({ browser }) => {
    const page = await (await browser.newContext({ storageState: ACCOUNTS.admin.state })).newPage();
    await page.goto("/admin/approvals");
    const card = page.locator("li").filter({ hasText: title }).first();
    await card.getByTestId("approve-button").click();
    await expectToast(page, `Approved “${title}”`);

    await page.reload();
    const clash = page.locator("li").filter({ hasText: clashTitle }).first();
    await expect(clash.getByText(/Venue clash with approved event/)).toBeVisible();
    await clash.getByTestId("approve-button").click();
    await expectToast(page, /This venue is already booked from .* for "E2E Workshop/);

    await clash.getByTestId("reject-button").click();
    await page.getByLabel("Reason").fill("Venue already booked for that slot.");
    await page.getByTestId("confirm-reject").click();
    await expectToast(page, `Rejected “${clashTitle}”`);
  });

  test("student registers, sees it, then cancels", async ({ browser }) => {
    const page = await (await browser.newContext({ storageState: ACCOUNTS.student.state })).newPage();
    await page.goto(`/student/events?q=${encodeURIComponent(title)}`);
    const card = page.locator("article").filter({ hasText: title });
    await card.getByTestId("register-button").click();
    await expectToast(page, "You're registered!");
    await expect(card.getByTestId("cancel-registration")).toBeVisible();

    await page.goto("/student/registrations");
    await page.getByLabel("Search table").fill(title);
    await expect(page.locator("tbody tr").filter({ hasText: title }).locator("[data-status=Registered]")).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.getByTestId("confirm-action").click();
    await expectToast(page, "Registration cancelled");
  });

  test("registering for a FULL event is blocked", async ({ browser }) => {
    const page = await (await browser.newContext({ storageState: ACCOUNTS.student.state })).newPage();
    await page.goto(`/student/events?q=${encodeURIComponent("Mentorship")}`);
    const card = page.locator("article").filter({ hasText: "Competitive Programming Mentorship" });
    await expect(card.getByText("0 of 5 seats left")).toBeVisible();
    await card.getByTestId("register-button").click();
    await expectToast(page, "Event is full: all 5 seats have been taken.");
  });

  test("feedback only for attended events; full CRUD on own feedback", async ({ browser }) => {
    const page = await (await browser.newContext({ storageState: ACCOUNTS.student.state })).newPage();
    await page.goto("/student/feedback");
    // the student was ABSENT/never attended some past events → pick a non-attended one if present
    await page.getByTestId("add-feedback").click();
    const select = page.getByLabel("Event");
    const notAttended = select.locator("option", { hasText: "(Absent)" });
    if (await notAttended.count()) {
      await select.selectOption({ label: (await notAttended.first().textContent())!.trim() });
      await page.getByTestId("star-4").click();
      await page.getByTestId("submit-feedback").click();
      await expectToast(page, "You can only give feedback for events you attended.");
      await page.keyboard.press("Escape");
    } else {
      await page.keyboard.press("Escape");
    }

    // pending (attended, no feedback) → create
    await page.goto("/student/feedback");
    const pending = page.getByTestId("pending-feedback").getByRole("button").first();
    const eventTitle = (await pending.textContent())!.split("·")[0].trim();
    await pending.click();
    await page.getByTestId("star-5").click();
    await page.getByLabel("Comment (optional)").fill("Great session — E2E");
    await page.getByTestId("submit-feedback").click();
    await expectToast(page, "Thanks for your feedback!");

    await page.getByLabel("Search table").fill(eventTitle);
    await page.getByRole("button", { name: `Edit feedback for ${eventTitle}` }).click();
    await page.getByTestId("star-3").click();
    await page.getByTestId("submit-feedback").click();
    await expectToast(page, "Feedback updated");

    await page.getByRole("button", { name: `Delete feedback for ${eventTitle}` }).click();
    await page.getByTestId("confirm-action").click();
    await expectToast(page, "Feedback deleted");
  });

  test("organizer edits own event (re-approval), marks attendance on a past event, exports CSV, then cleans up", async ({ browser }) => {
    const page = await (await browser.newContext({ storageState: ACCOUNTS.organizer.state })).newPage();
    await page.goto("/organizer/events");
    await page.getByLabel("Search table").fill(title);
    await page.getByRole("link", { name: title }).click();
    await page.getByRole("link", { name: "Edit event" }).click();
    await page.getByLabel("Description").fill("Edited description from Playwright");
    await page.getByTestId("event-submit").click();
    await expectToast(page, "Event updated and sent for re-approval");

    // attendance on a completed event
    await page.goto("/organizer/events");
    await page.getByLabel("Search table").fill("Data Structures Bootcamp");
    await page.getByRole("link", { name: "Data Structures Bootcamp" }).click();
    const firstRow = page.locator("#attendees tbody tr").first();
    const name = (await firstRow.locator("td").nth(1).locator("p").first().textContent())!;
    await firstRow.getByRole("button", { name: `Mark ${name} absent` }).click();
    await expectToast(page, "1 attendee marked Absent");
    await firstRow.getByRole("button", { name: `Mark ${name} attended` }).click();
    await expectToast(page, "1 attendee marked Attended");

    const download = page.waitForEvent("download");
    await page.getByTestId("export-csv").click();
    expect((await download).suggestedFilename()).toMatch(/attendees\.csv$/);

    // cleanup: delete the rejected clash event and the (now Pending) workshop
    await page.goto("/organizer/events");
    for (const t of [clashTitle, title]) {
      await page.getByLabel("Search table").fill(t);
      await page.getByRole("button", { name: `Actions for ${t}` }).click();
      await page.getByRole("menuitem", { name: "Delete" }).click();
      await page.getByTestId("confirm-action").click();
      await expectToast(page, "Event deleted");
    }
  });
});
