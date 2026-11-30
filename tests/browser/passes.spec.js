import { test, expect } from "@playwright/test";
test("a sample participant has a separate identity and can propose assigned service coverage", async ({
  page,
  context,
}) => {
  const act = (p, n) => p.getByRole("button", { name: n, exact: true }).click();
  await page.goto("/");
  await act(page, "Explore sample event");
  await act(page, "Venue & team");
  const pending = context.waitForEvent("page");
  await page.getByRole("link", { name: "Open participant pass" }).click();
  const visitor = await pending;
  await expect(
    visitor.getByRole("heading", { name: "Assembly Forum", exact: true }),
  ).toBeVisible();
  await expect(
    visitor.getByRole("button", { name: "Venue & team", exact: true }),
  ).toHaveCount(0);
  await page.getByLabel("Role for Sample participant").selectOption("provider");
  await act(page, "Operations");
  await page
    .getByLabel("Provider for Mobile captioning desk")
    .selectOption({ label: "Sample participant" });
  await act(visitor, "Operations");
  await visitor.getByLabel("Service available until").fill("14:00");
  await act(visitor, "Propose service hours");
  await act(page, "Publish coverage 09:00 – 14:00");
  await expect(visitor.getByText("Commitment status · Accepted")).toBeVisible();
  await expect(visitor.getByText(/Published 09:00 – 14:00/)).toBeVisible();
  await visitor.close();
});
