import { test, expect } from "@playwright/test";

test("concurrent insertions survive and stale edits cannot overwrite a newer record", async ({
  page,
  context,
}) => {
  const act = (p, name) => p.getByRole("button", { name, exact: true }).click();
  await page.goto("/");
  await act(page, "Explore sample event");
  await act(page, "Venue & team");
  const second = await context.newPage();
  try {
    await second.goto(page.url());
    await act(second, "Venue & team");
    await act(page, "Rooms");
    await act(page, "Add room");
    await page.getByLabel("Name", { exact: true }).fill("Audio theatre");
    await page.getByLabel("Location", { exact: true }).fill("Upper floor");
    await act(second, "Speakers");
    await act(second, "Add speaker");
    await second
      .getByLabel("Name", { exact: true })
      .fill("OpenSeat test speaker");
    await act(page, "Save room");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await act(second, "Save speaker");
    await expect(second.getByRole("dialog")).toHaveCount(0);
    await act(second, "Rooms");
    await act(second, "Edit Audio theatre");
    await act(page, "Edit Audio theatre");
    await page.getByLabel("Name", { exact: true }).fill("Audio theatre A");
    await second.getByLabel("Name", { exact: true }).fill("Audio theatre B");
    await act(page, "Save room");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await act(second, "Save room");
    await expect(second.getByRole("alert")).toContainText(
      "The programme changed",
    );
    await act(second, "Close dialog");
    await expect(
      second.getByRole("button", { name: "Edit Audio theatre A" }),
    ).toBeVisible();
  } finally {
    await second.close();
  }
});
