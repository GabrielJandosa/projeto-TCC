import { chromium } from "playwright";
import { spawn } from "child_process";

const srv = spawn("npx", ["vite", "preview", "--port", "4173", "--host"], { cwd: process.cwd(), stdio: "ignore" });
await new Promise((r) => setTimeout(r, 3500));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1300, height: 900 } });

const base = "http://localhost:4173";
async function shot(path, file, prep) {
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  if (prep) await prep();
  await page.screenshot({ path: file });
  console.log("shot:", file);
}

await shot("/kanban", "/tmp/s_kanban.png");
await shot("/kanban", "/tmp/s_card.png", async () => {
  await page.locator(".kanban-card").first().click();
  await page.waitForTimeout(600);
});
await shot("/dashboard", "/tmp/s_dash.png");
await shot("/mapa", "/tmp/s_mapa.png");

await browser.close();
srv.kill();
console.log("DONE");
