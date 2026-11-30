import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("the event sections and preference form remain usable on narrow screens", async ({
  page,
}) => {
  const act = (name) => page.getByRole("button", { name, exact: true }).click();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await act("Explore sample event");
  await expect(
    page.getByRole("heading", { name: "Assembly Forum", exact: true }),
  ).toBeVisible();
  for (const name of [
    "Programme",
    "My itinerary",
    "Requests",
    "Updates",
    "Operations",
    "Venue & team",
  ]) {
    await act(name);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
  await act("My itinerary");
  await act("Save recommended plan");
  await expect(
    page.getByRole("article", { name: "Featured session" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 320, height: 720 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const a11y = async () =>
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze()
      ).violations.map((v) => v.id),
    ).toEqual([]);
  await a11y();
  await act("Private preferences");
  await a11y();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.setViewportSize({ width: 834, height: 1024 });
  await act("Operations");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await a11y();
  expect(errors).toEqual([]);
});
