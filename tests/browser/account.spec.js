import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test("owner edits event details, signs out and reopens the event from a fresh login", async ({
  page,
  baseURL,
}) => {
  const email = "account-" + randomUUID() + "@example.com",
    password = "Seat!" + randomUUID(),
    click = (n) => page.getByRole("button", { name: n, exact: true }).click(),
    fill = (n, v) => page.getByLabel(n, { exact: true }).fill(v);
  await page.goto("/");
  await click("Get started");
  await fill("Email address", email);
  await fill("Password", password);
  await click("Create account");
  await click("Create an event");
  await fill("Organization", "Assembly QA");
  await fill("Event name", "Service window workshop");
  await fill("Event date", "2027-04-03");
  await fill("Venue and city", "Central Exchange");
  await click("Create workspace");
  await click("Venue & team");
  if (baseURL.startsWith("http://127.")) await click("List in event discovery");
  await click("Edit event details");
  await fill("Event name", "Service design workshop");
  await click("Save event details");
  await expect(
    page.getByRole("heading", { name: "Service design workshop" }),
  ).toBeVisible();
  if (baseURL.startsWith("http://127.")) await click("Remove public listing");
  await click("My events");
  await click("Sign out");
  await click("Sign in");
  const form = page.getByRole("dialog");
  await fill("Email address", email);
  await fill("Password", password);
  await form.getByRole("button", { name: "Sign in", exact: true }).click();
  await click("Service design workshop");
  await expect(
    page.getByRole("heading", { name: "Service design workshop" }),
  ).toBeVisible();
});
