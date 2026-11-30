import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const url = process.env.OPENSEAT_URL || "https://openseat-forum-2026.web.app";
const profile =
  process.env.OPENSEAT_CHROME_PROFILE || join(tmpdir(), "openseat-native-qa");
const executable =
  process.env.OPENSEAT_CHROME ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
await mkdir(profile, { recursive: true });
await mkdir(".work", { recursive: true });
const child = spawn(
  executable,
  [
    "--user-data-dir=" + profile,
    "--remote-debugging-port=0",
    "--remote-debugging-address=127.0.0.1",
    "--no-first-run",
    "--no-default-browser-check",
    "--enable-features=PromptAPIForGeminiNanoMultimodalInput",
    "--window-size=1440,1000",
    "--start-minimized",
    "about:blank",
  ],
  { stdio: "ignore", windowsHide: true },
);
let browser;
const evidence = {
  origin: url,
  checkedAt: new Date().toISOString(),
  privateCases: [],
};
try {
  for (let i = 0; i < 80 && !browser; i++) {
    await new Promise((r) => setTimeout(r, 400));
    try {
      const port = (
        await readFile(join(profile, "DevToolsActivePort"), "utf8")
      ).split("\n")[0];
      browser = await chromium.connectOverCDP("http://127.0.0.1:" + port);
    } catch {}
  }
  assert.ok(browser, "Chrome profile could not be opened");
  const ctx = browser.contexts()[0],
    page = await ctx.newPage();
  await page.setViewportSize({ width: 1420, height: 960 });
  page.setDefaultTimeout(85000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  page.on("response", async (r) => {
    if (r.status() < 400) return;
    const u = new URL(r.url());
    if (!u.host.endsWith("googleapis.com")) return;
    const msg = await r
      .json()
      .then((j) => j.error?.message)
      .catch(() => null);
    console.log(
      "Service response",
      u.hostname,
      r.status(),
      msg?.replace(/AIza[\w-]+/g, "[redacted]").slice(0, 220),
    );
  });
  await page.goto(url);
  await click("Explore sample event");
  await page
    .getByRole("heading", { name: "Assembly Forum", exact: true })
    .waitFor();
  console.log("Opened hosted workspace");
  await click("Operations");
  await click("Use fictional venue message");
  await click("Send update");
  await click("Review with Gemini");
  await click("Analyze in cloud");
  await page
    .getByText(/Firebase AI Logic · IN_CLOUD/)
    .or(page.getByRole("dialog").getByRole("alert"))
    .first()
    .waitFor();
  if (await page.getByRole("dialog").getByRole("alert").count())
    throw Error(await page.getByRole("dialog").getByRole("alert").innerText());
  evidence.cloud = {
    source: "IN_CLOUD",
    summary: await page.getByRole("dialog").locator("h3+p").innerText(),
    proposals: await page
      .getByRole("group", { name: "Unavailable windows to apply" })
      .innerText(),
  };
  console.log("Cloud interpretation verified", evidence.cloud.proposals);
  await mkdir("docs/screenshots", { recursive: true });
  await page.screenshot({ path: "docs/screenshots/cloud-review.png" });
  await click("Close dialog");
  await click("Programme");
  await click("Private preferences");
  evidence.browserVersion = browser.version();
  evidence.availability = await page.evaluate(
    async () =>
      (await globalThis.LanguageModel?.availability({
        expectedInputs: [{ type: "text", languages: ["en"] }],
        expectedOutputs: [{ type: "text", languages: ["en"] }],
      })) || "unavailable",
  );
  console.log("Device availability", evidence.availability);
  if (evidence.availability === "unavailable")
    throw Error("Local model unavailable on the qualification profile.");
  for (const [index, note] of [
    "I need live captions and fifteen minutes between sessions. I am interested in robotics.",
    "I require step-free access. I prefer a quiet space. Give me twenty minutes between sessions and focus on design.",
  ].entries()) {
    const requests = [];
    const listener = (r) => {
      if (/generateContent/i.test(r.url()))
        requests.push(new URL(r.url()).hostname);
    };
    page.on("request", listener);
    try {
      if (index === 1) await ctx.setOffline(true);
      await page.getByLabel("Describe your day", { exact: true }).fill(note);
      await click("Interpret on device");
      await page
        .getByText(/Gemini Nano draft · ON_DEVICE/)
        .or(page.getByRole("dialog").getByRole("alert"))
        .first()
        .waitFor({ timeout: 320000 });
      if (await page.getByRole("dialog").getByRole("alert").count())
        throw Error(
          await page.getByRole("dialog").getByRole("alert").innerText(),
        );
      const checked = async (group) =>
        page
          .getByRole("group", { name: group, exact: true })
          .locator("label:has(input:checked)")
          .allTextContents();
      const found = {
        source: "ON_DEVICE",
        offline: index === 1,
        input: note,
        required: await checked("Required facilities"),
        preferred: await checked("Preferred facilities"),
        gap: await page.getByLabel("Transition time (minutes)").inputValue(),
        topics: await page.getByLabel("Topics of interest").inputValue(),
        cloudGenerationRequests: requests.length,
      };
      evidence.privateCases.push(found);
      console.log("Device case", JSON.stringify(found));
      assert.equal(requests.length, 0);
      assert.deepEqual(
        found.required.map((s) => s.trim()),
        [index === 0 ? "Live captions" : "Step-free access"],
      );
      assert.deepEqual(
        found.preferred.map((s) => s.trim()),
        index === 0 ? [] : ["Quiet space"],
      );
      assert.equal(found.gap, index === 0 ? "15" : "20");
      assert.match(found.topics, index === 0 ? /robotics/i : /design/i);
      if (!index) {
        await page.screenshot({ path: "docs/screenshots/private-review.png" });
        await click("Save preferences");
        await click("Private preferences");
      }
    } finally {
      page.off("request", listener);
      await ctx.setOffline(false);
    }
  }
} finally {
  await writeFile(".work/ai-evidence.json", JSON.stringify(evidence, null, 2));
  if (browser) await browser.close();
  child.kill();
}
