import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
const button = (page, name) => page.getByRole("button", { name, exact: true });
const tab = (page, name) => button(page, name).click();
const field = (page, label, value) =>
  page.getByLabel(label, { exact: true }).fill(value);
const capture = async (page, name) => {
  if (process.env.OPENSEAT_CAPTURE) {
    await page.evaluate(async () => {
      await Promise.allSettled([...document.images].map((i) => i.decode()));
      await document.fonts.load('700 40px "Bricolage Grotesque Variable"');
      await document.fonts.ready;
    });
    await mkdir("docs/screenshots", { recursive: true });
    await page.screenshot({
      path: "docs/screenshots/" + name + ".png",
      animations: "disabled",
    });
  }
};
async function registered(page) {
  await page.goto("/");
  await tab(page, "Get started");
  await field(page, "Email address", "seat-" + randomUUID() + "@example.com");
  await field(page, "Password", "OpenSeat!" + randomUUID());
  await tab(page, "Create account");
  await expect(page.getByRole("heading", { name: "My events" })).toBeVisible();
}
async function createRecord(page, type, values) {
  await tab(page, type);
  const names = {
    Rooms: "room",
    Speakers: "speaker",
    Sessions: "session",
    Services: "service",
  };
  await tab(page, "Add " + names[type]);
  for (const [label, value] of Object.entries(values))
    await field(page, label, value);
  await tab(
    page,
    type === "Sessions" ? "Validate and publish" : "Save " + names[type],
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
}
test("isolated guest, privacy review, closure, publication and itinerary reassessment", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "An event that moves with you." }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await capture(page, "discovery");
  let violations = (
    await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze()
  ).violations;
  expect(violations.map((v) => v.id)).toEqual([]);
  await tab(page, "Explore sample event");
  await expect(
    page.getByRole("heading", { name: "Assembly Forum", exact: true }),
  ).toBeVisible();
  await capture(page, "programme");
  await tab(page, "Private preferences");
  await field(page, "Topics of interest", "robotics");
  await page
    .getByRole("group", { name: "Required facilities" })
    .getByLabel("Live captions")
    .check();
  await field(page, "Transition time (minutes)", "15");
  await tab(page, "Save preferences");
  await tab(page, "My itinerary");
  await tab(page, "Save recommended plan");
  await expect(
    page.getByRole("button", { name: "Robotics in public life", exact: true }),
  ).toBeVisible();
  await capture(page, "itinerary");
  await tab(page, "Operations");
  await tab(page, "Unavailable window");
  await page
    .getByLabel("Affected record", { exact: true })
    .selectOption("studio");
  await field(page, "Unavailable from", "11:15");
  await field(page, "Unavailable until", "12:45");
  await field(page, "Operational reason", "Ventilation service in progress");
  await tab(page, "Save unavailable window");
  await expect(
    page.getByText("Ventilation service in progress", { exact: true }),
  ).toBeVisible();
  await tab(page, "Compare changes");
  await expect(page.getByRole("radio").first()).toBeChecked();
  await capture(page, "resolution");
  await tab(page, "Publish selected change");
  await expect(page.getByText("Programme checks pass")).toBeVisible();
  await tab(page, "My itinerary");
  await expect(
    page.getByText("Your programme changed", { exact: true }),
  ).toBeVisible();
  const pass = page.getByRole("article", { name: "Featured session" });
  await expect(pass.getByText("Previously Tide Studio")).toBeVisible();
  await expect(pass.getByText("North Gallery", { exact: true })).toBeVisible();
  await expect(pass.getByText("Live captions confirmed")).toBeVisible();
  await capture(page, "itinerary");
  await tab(page, "Mark changes reviewed");
  await tab(page, "Updates");
  await expect(
    page.getByText(/Robotics in public life moved from/),
  ).toBeVisible();
  if (process.env.OPENSEAT_URL) {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Assembly Forum", exact: true }),
    ).toBeVisible();
    await tab(page, "My itinerary");
    await expect(button(page, "Robotics in public life")).toBeVisible();
    await context.setOffline(false);
  }
});
test("new organizer and attendee collaborate, provider reports a change, owner controls access", async ({
  page,
  browser,
  baseURL,
}) => {
  await registered(page);
  await tab(page, "Create an event");
  await field(page, "Organization", "Civic Assembly");
  await field(page, "Event name", "Neighbourhood Design Day");
  await field(page, "Event date", "2027-06-11");
  await field(page, "Venue and city", "West Exchange, York");
  await tab(page, "Create workspace");
  await expect(
    page.getByRole("heading", { name: "Neighbourhood Design Day" }),
  ).toBeVisible();
  await tab(page, "Venue & team");
  await createRecord(page, "Rooms", {
    Name: "Workshop Hall",
    Location: "Ground floor",
    Capacity: "60",
  });
  await createRecord(page, "Speakers", { Name: "Morgan Lane" });
  await createRecord(page, "Sessions", {
    "Session title": "Inclusive street design",
  });
  const code = await page.getByLabel("Invitation code").inputValue();
  const c = await browser.newContext({ baseURL });
  const participant = await c.newPage();
  try {
    await registered(participant);
    await tab(participant, "Join with a code");
    await field(participant, "Invitation code", code);
    await field(participant, "Your display name", "River");
    await tab(participant, "Join event");
    await expect(button(participant, "Inclusive street design")).toBeVisible();
    await expect(button(participant, "Venue & team")).toHaveCount(0);
    await tab(participant, "Requests");
    await tab(participant, "Request accommodation");
    await tab(participant, "Share request with organizers");
    await expect(
      participant.getByText(/Inclusive street design · Requested/),
    ).toBeVisible();
    await tab(page, "Operations");
    await tab(page, "Confirm");
    await expect(
      page.getByRole("alert").filter({ hasText: /cannot deliver/ }),
    ).toBeVisible();
    await tab(page, "Venue & team");
    await tab(page, "Rooms");
    await tab(page, "Edit Workshop Hall");
    await page.getByLabel("Live captions", { exact: true }).check();
    await tab(page, "Save room");
    await tab(page, "Operations");
    await tab(page, "Confirm");
    await expect(
      participant.getByText(/Inclusive street design · Confirmed/),
    ).toBeVisible();
    await tab(participant, "Edit");
    await participant
      .getByLabel("Requested facility")
      .selectOption("Quiet space");
    await tab(participant, "Share request with organizers");
    await expect(page.getByText("Quiet space", { exact: true })).toBeVisible();
    await tab(participant, "Withdraw");
    await expect(page.getByText("No shared requests")).toBeVisible();
    await tab(page, "Venue & team");
    await page.getByLabel("Role for River").selectOption("provider");
    await tab(participant, "Operations");
    await field(
      participant,
      "Venue or service update",
      "The projection service is available until noon.",
    );
    await tab(participant, "Send update");
    await tab(page, "Operations");
    await expect(
      page.getByText("The projection service is available until noon.", {
        exact: true,
      }),
    ).toBeVisible();
    await tab(page, "Venue & team");
    await page.getByLabel("Role for River").selectOption("removed");
    await expect(
      participant.getByRole("heading", { name: "Event access" }),
    ).toBeVisible();
  } finally {
    await c.close();
  }
});
test("narrow viewport and keyboard entry", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(button(page, "Get started")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await tab(page, "Get started");
  await expect(page.getByLabel("Email address")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
