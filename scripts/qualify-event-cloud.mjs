// Run explicitly against your hosted Firebase deployment. Creates an ordinary private event
// and makes one real cloud model call. The evidence file contains only the QA input and result.
import { chromium } from "playwright";
import { expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { writeFile, mkdir } from "node:fs/promises";

const origin =
  process.env.OPENSEAT_URL || "https://openseat-forum-2026.web.app";
const room = "Audio Annex " + randomUUID().slice(0, 6);
const message =
  room + " will be closed from 14:10 to 14:55 for an equipment inspection.";
const window = room + " · 14:10 – 14:55";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(60000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const fill = (label, value) =>
    page.getByLabel(label, { exact: true }).fill(value);
  await page.goto(origin);
  await click("Get started");
  await fill("Email address", "cloud-qa-" + randomUUID() + "@example.com");
  await fill("Password", "OpenSeat!" + randomUUID());
  await click("Create account");
  await click("Create an event");
  await fill("Organization", "OpenSeat release verification");
  await fill("Event name", "Audio programme qualification");
  await fill("Event date", "2027-04-21");
  await fill("Venue and city", "QA venue");
  await click("Create workspace");
  await click("Venue & team");
  await click("Rooms");
  await click("Add room");
  await fill("Name", room);
  await fill("Location", "Ground floor");
  await click("Save room");
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 30000 });
  await click("Operations");
  await expect(
    page.getByRole("button", { name: "Use fictional venue message" }),
  ).toHaveCount(0);
  await fill("Venue or service update", message);
  await click("Send update");
  await click("Review with Gemini");
  await click("Analyze in cloud");
  await expect(
    page.getByText("Firebase AI Logic · IN_CLOUD", { exact: true }),
  ).toBeVisible({ timeout: 120000 });
  const proposal = page
    .getByRole("group", { name: "Unavailable windows to apply" })
    .locator("label")
    .filter({ hasText: window });
  const quote = await proposal.locator("small").innerText();
  if (!quote || !message.includes(quote))
    throw Error("The returned quote does not match the provided message.");
  await proposal.getByRole("checkbox").check();
  await click("Apply reviewed windows");
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 30000 });
  await click("Venue & team");
  await click("Unavailable windows");
  await expect(page.getByText(window, { exact: true })).toBeVisible({
    timeout: 30000,
  });
  await page.reload();
  await click("Venue & team");
  await click("Unavailable windows");
  await expect(page.getByText(window, { exact: true })).toBeVisible({
    timeout: 30000,
  });
  const evidence = {
    checkedAt: new Date().toISOString(),
    origin,
    workspace: "New email account, empty private event",
    input: message,
    source: "IN_CLOUD",
    proposal: window,
    quote,
    persistedAfterReload: true,
  };
  await mkdir(".work", { recursive: true });
  await writeFile(
    ".work/ordinary-cloud-evidence.json",
    JSON.stringify(evidence, null, 2) + "\n",
  );
  console.log("Verified cloud proposal and persisted reviewed window:", window);
} finally {
  await browser.close();
}
