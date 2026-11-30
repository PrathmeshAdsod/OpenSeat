import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
const base = process.env.OPENSEAT_URL || "https://openseat-forum-2026.web.app";
const profile =
  process.env.OPENSEAT_CHROME_PROFILE || join(tmpdir(), "openseat-native-qa");
const child = spawn(
  process.env.OPENSEAT_CHROME ||
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  [
    "--user-data-dir=" + profile,
    "--remote-debugging-port=0",
    "--remote-debugging-address=127.0.0.1",
    "--no-first-run",
    "--no-default-browser-check",
    "--enable-features=PromptAPIForGeminiNanoMultimodalInput",
    "--start-minimized",
    "about:blank",
  ],
  { stdio: "ignore", windowsHide: true },
);
const out = ".work/film/takes";
await mkdir(out, { recursive: true });
const manifest = [];
let native, other;
try {
  for (let i = 0; i < 80 && !native; i++) {
    await new Promise((r) => setTimeout(r, 400));
    try {
      const port = (
        await readFile(join(profile, "DevToolsActivePort"), "utf8")
      ).split("\n")[0];
      native = await chromium.connectOverCDP("http://127.0.0.1:" + port);
    } catch {}
  }
  const att = await native.contexts()[0].newPage();
  other = await chromium.launch({ channel: "chrome" });
  const org = await other.newPage();
  for (const p of [att, org]) {
    await p.setViewportSize({ width: 1320, height: 875 });
    p.setDefaultTimeout(95000);
  }
  const button = (p, n) => p.getByRole("button", { name: n, exact: true });
  const click = (p, n) => button(p, n).click();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function shot(p, key, action) {
    const folder = out + "/" + key;
    await mkdir(folder, { recursive: true });
    let active = true,
      frames = 0;
    const capture = (async () => {
      while (active) {
        await p.screenshot({
          path: folder + "/" + String(frames++).padStart(4, "0") + ".jpg",
          type: "jpeg",
          quality: 91,
        });
        await sleep(125);
      }
    })();
    try {
      await sleep(350);
      await action();
      await sleep(780);
    } finally {
      active = false;
      await capture;
    }
    manifest.push({ key, frames });
    console.log(key, frames);
    await writeFile(out + "/manifest.json", JSON.stringify(manifest, null, 2));
  }
  async function fonts(p) {
    await p.evaluate(async () => {
      await Promise.allSettled([...document.images].map((i) => i.decode()));
      await document.fonts.load("40px Instrument Serif");
      await document.fonts.ready;
    });
  }
  await org.goto(base);
  await button(org, "Explore sample event").waitFor();
  await fonts(org);
  await org.screenshot({
    path: out + "/discovery.jpg",
    type: "jpeg",
    quality: 95,
  });
  await click(org, "Explore sample event");
  await click(org, "Venue & team");
  const code = await org.getByLabel("Invitation code").inputValue();
  await click(org, "Operations");
  await att.goto(base + "/#view=events");
  if (
    await button(att, "Get started")
      .isVisible()
      .catch(() => false)
  ) {
    await click(att, "Get started");
    await att
      .getByLabel("Email address")
      .fill("river-" + randomUUID() + "@example.com");
    await att
      .getByLabel("Password", { exact: true })
      .fill("Sample!" + randomUUID());
    await click(att, "Create account");
  }
  await click(att, "Join with a code");
  await att.getByLabel("Invitation code").fill(code);
  await att.getByLabel("Your display name").fill("River");
  await click(att, "Join event");
  await button(att, "Private preferences").waitFor();
  await fonts(att);
  await shot(att, "private-entry", async () => {
    await click(att, "Private preferences");
    await att
      .getByLabel("Describe your day")
      .pressSequentially(
        "I need live captions and fifteen minutes between sessions. I am interested in robotics.",
        { delay: 26 },
      );
  });
  await click(att, "Interpret on device");
  await att
    .getByText(/Gemini Nano draft · ON_DEVICE/)
    .waitFor({ timeout: 320000 });
  await shot(att, "private-review", async () => {
    await att
      .getByRole("group", { name: "Required facilities", exact: true })
      .scrollIntoViewIfNeeded();
    await sleep(700);
  });
  await click(att, "Save preferences");
  await click(att, "My itinerary");
  await shot(att, "plan", async () => {
    await click(att, "Save recommended plan");
    await button(att, "Robotics in public life").scrollIntoViewIfNeeded();
  });
  await click(att, "Robotics in public life");
  await click(att, "Request accommodation");
  await shot(att, "request", async () => {
    await click(att, "Share request with organizers");
    await click(att, "Requests");
    await att.getByText(/Robotics in public life · Requested/).waitFor();
  });
  await click(org, "Confirm");
  await att.getByText(/Robotics in public life · Confirmed/).waitFor();
  await click(att, "My itinerary");
  await org.getByLabel("Venue or service update").scrollIntoViewIfNeeded();
  await shot(org, "inbox", async () => {
    await click(org, "Use fictional venue message");
    await click(org, "Send update");
    await click(org, "Review with Gemini");
  });
  await click(org, "Analyze in cloud");
  await org
    .getByText("Firebase AI Logic · IN_CLOUD", { exact: true })
    .waitFor();
  const box = org
    .getByRole("group", { name: "Unavailable windows to apply" })
    .getByRole("checkbox")
    .first();
  await shot(org, "cloud", async () => {
    await box.check();
    await sleep(600);
  });
  await click(org, "Apply reviewed windows");
  await button(org, "Compare changes").waitFor();
  await shot(org, "conflict", async () => {
    await button(org, "Compare changes").scrollIntoViewIfNeeded();
    await click(org, "Compare changes");
  });
  const radio = org.getByRole("radio").first();
  await radio.waitFor();
  await shot(org, "resolve", async () => {
    await org.getByText("Why other options failed", { exact: true }).click();
    await org
      .getByText("Why other options failed", { exact: true })
      .scrollIntoViewIfNeeded();
    await sleep(800);
    await org.getByText("Why other options failed", { exact: true }).click();
  });
  await shot(org, "publish", async () => {
    await click(org, "Publish selected change");
    await org.getByText("Programme checks pass", { exact: true }).waitFor();
  });
  await att.getByText("Your programme changed", { exact: true }).waitFor();
  await shot(att, "replan", async () => {
    await button(att, "Robotics in public life").scrollIntoViewIfNeeded();
    await click(att, "Robotics in public life");
    await sleep(550);
  });
  await click(att, "Close dialog");
  await click(att, "Updates");
  await att.getByText(/Robotics in public life moved from/).waitFor();
  await shot(att, "updated", async () => {
    await sleep(900);
  });
  console.log("Verified in both identities.");
} finally {
  await other?.close();
  await native?.close();
  child.kill();
}
