import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("a guest can keep their existing workspace when creating an email account", async ({
  page,
}) => {
  const act = (name) => page.getByRole("button", { name, exact: true }).click();
  const email = "upgrade-" + randomUUID() + "@example.com";
  const password = "OpenSeat!" + randomUUID();
  await page.goto("/");
  await act("Explore sample event");
  await act("My events");
  await act("Create a permanent account");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await act("Create account");
  await expect(
    page.getByRole("button", { name: "Create a permanent account" }),
  ).toHaveCount(0);
  await act("Sign out");
  await act("Sign in");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Email address").fill(email);
  await dialog.getByLabel("Password", { exact: true }).fill(password);
  await dialog.getByRole("button", { name: "Sign in", exact: true }).click();
  await act("Assembly Forum");
  await expect(
    page.getByRole("button", { name: "Venue & team" }),
  ).toBeVisible();
});

test("a first-time visitor can register from the landing invitation action", async ({
  page,
}) => {
  const act = (name) => page.getByRole("button", { name, exact: true }).click();
  await page.goto("/");
  await act("Join with a code");
  await page
    .getByLabel("Email address")
    .fill("invite-" + randomUUID() + "@example.com");
  await page
    .getByLabel("Password", { exact: true })
    .fill("OpenSeat!" + randomUUID());
  await act("Create account");
  await expect(
    page.getByRole("dialog", { name: "Join an event" }),
  ).toBeVisible();
  await page.getByLabel("Invitation code").fill("short");
  await page.getByLabel("Your display name").fill("OpenSeat QA");
  await act("Join event");
  await expect(page.getByRole("alert")).toHaveText(
    "Enter the full invitation code.",
  );
  await act("Close dialog");
  await expect(page.getByText("Your first event starts here")).toBeVisible();
});
