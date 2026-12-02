import { expect, test, type Page } from "@playwright/test";

async function answerActiveRound(page: Page) {
  // Wait for lazy-loaded QuestionCard category badge to finish Suspense mount
  const categoryBadge = page
    .locator("span")
    .filter({
      hasText:
        /Numerical Reasoning|Cognitive Control|Visual Intelligence|Working Memory|Mental Arithmetic|Deductive Reasoning|Reaction Speed|Visual Observation/,
    })
    .first();
  await categoryBadge.waitFor({ state: "visible", timeout: 10_000 });
  const category = (await categoryBadge.innerText()).toUpperCase();

  if (category.includes("REACTION SPEED")) {
    const goBtn = page.getByRole("button", { name: /TAP NOW!/i });
    await goBtn.waitFor({ state: "visible", timeout: 8_000 });
    await page.waitForTimeout(140);
    await goBtn.click();
    return;
  }

  if (category.includes("MENTAL ARITHMETIC")) {
    await page.getByRole("button", { name: "4", exact: true }).click();
    await page.getByRole("button", { name: /Submit answer/i }).click();
    return;
  }

  if (category.includes("WORKING MEMORY")) {
    await page.getByText("YOUR TURN").waitFor({ state: "visible", timeout: 8_000 });
    for (let i = 1; i <= 6; i++) {
      const locked = await page.getByText(/Sequence submitted|Answer locked/i).isVisible();
      if (locked) break;
      await page.getByRole("button", { name: `Memory tile ${i}`, exact: true }).click();
      await page.waitForTimeout(40);
    }
    return;
  }

  if (category.includes("VISUAL OBSERVATION")) {
    await page.getByRole("button", { name: "Tile 1", exact: true }).click();
    return;
  }

  if (category.includes("VISUAL INTELLIGENCE")) {
    await page.getByRole("button", { name: /Pattern option A/i }).click();
    return;
  }

  // Numerical Reasoning (Number Detective), Cognitive Control (Mind Trap), or Deductive Reasoning (Logic Duel)
  const optionA = page.locator("button").filter({ hasText: /^A/ }).first();
  await optionA.click();
}

test("full 2-player match, mobile layout, invalid room handling, reload reconnection, and rematch", async ({
  browser,
}) => {
  const ctxA = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });

  const pageA = await ctxA.newPage();
  const pageB = await ctxB.newPage();

  const consoleErrors: string[] = [];
  pageA.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(`A: ${msg.text()}`);
  });
  pageB.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(`B: ${msg.text()}`);
  });

  // 1. Player A creates a room
  await pageA.goto("/");
  await pageA.getByRole("button", { name: /Create Room/i }).click();
  await pageA.getByLabel(/Your Nickname/i).fill("PlayerAlpha");
  await pageA.getByRole("button", { name: /Open Private Room/i }).click();

  await expect(pageA.getByText("Private Lobby")).toBeVisible();
  const codeBox = pageA.locator('[aria-label^="Room code "]');
  await expect(codeBox).toBeVisible();
  const ariaLabel = (await codeBox.getAttribute("aria-label")) || "";
  const roomCode = ariaLabel.replace("Room code ", "").trim();
  expect(roomCode).toHaveLength(6);

  // 2. Player B checks mobile layout & tests invalid room code
  await pageB.goto("/");
  const overflowLanding = await pageB.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1
  );
  expect(overflowLanding).toBe(false);

  await pageB.getByRole("button", { name: /Join with Code/i }).click();
  await pageB.getByLabel(/Room Code/i).fill("ZZZZZ9");
  await pageB.getByLabel(/Your Nickname/i).fill("PlayerBravo");
  await pageB.getByRole("button", { name: /Join Room/i }).click();
  await expect(pageB.getByRole("alert")).toContainText(/No active room|not found|expired/i);

  consoleErrors.length = 0;

  // 3. Player B joins via QR link URL /?join=ROOMCODE
  await pageB.goto(`/?join=${roomCode}`);
  await pageB.getByLabel(/Your Nickname/i).fill("PlayerBravo");
  await pageB.getByRole("button", { name: /Join Room/i }).click();

  await expect(pageB.getByText("Private Lobby")).toBeVisible();
  await expect(pageA.getByText("2/2 Players Connected")).toBeVisible();
  await expect(pageB.getByText("2/2 Players Connected")).toBeVisible();

  const overflowLobby = await pageB.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1
  );
  expect(overflowLobby).toBe(false);

  // 4. Test page reload reconnection in Lobby
  await pageB.reload({ waitUntil: "domcontentloaded" });
  await expect(pageB.getByText("Private Lobby")).toBeVisible({ timeout: 10_000 });
  await expect(pageB.getByText("2/2 Players Connected")).toBeVisible({ timeout: 10_000 });

  // 5. Host picks IQ Challenge or Custom Match & both ready up
  await pageA.getByRole("button", { name: /Custom Match/i }).click();
  const selects = pageA.locator("select");
  await expect(selects.nth(0)).toBeVisible();
  await pageA.waitForTimeout(150);
  await selects.nth(0).selectOption("number-detective");
  await selects.nth(1).selectOption("mind-trap");
  await selects.nth(2).selectOption("math-panic");
  await selects.nth(3).selectOption("logic-duel");
  await selects.nth(4).selectOption("reflex-royale");

  await pageA.getByRole("button", { name: /Ready Up/i }).click();
  await pageB.getByRole("button", { name: /Ready Up/i }).click();

  const startBtn = pageA.getByRole("button", { name: /Start Brawl/i });
  await expect(startBtn).toBeEnabled();
  await startBtn.click();

  // 6. Play through all 5 rounds
  for (let round = 1; round <= 5; round++) {
    await expect(pageA.getByText(`R${round}/5`)).toBeVisible({ timeout: 15_000 });
    await expect(pageB.getByText(`R${round}/5`)).toBeVisible({ timeout: 15_000 });

    await expect(pageA.getByText("Time remaining")).toBeVisible({ timeout: 10_000 });
    await expect(pageB.getByText("Time remaining")).toBeVisible({ timeout: 10_000 });

    await Promise.all([answerActiveRound(pageA), answerActiveRound(pageB)]);

    await expect(pageA.getByText("Correct Answer")).toBeVisible({ timeout: 12_000 });
    await expect(pageB.getByText("Correct Answer")).toBeVisible({ timeout: 12_000 });
  }

  // 7. Both reach Final Results
  await expect(pageA.getByText("Round Breakdown")).toBeVisible({ timeout: 15_000 });
  await expect(pageB.getByText("Round Breakdown")).toBeVisible({ timeout: 15_000 });

  // 8. Both request rematch -> new match countdown begins
  await pageA.getByRole("button", { name: /Request Rematch/i }).click();
  await pageB.getByRole("button", { name: /Accept Rematch/i }).click();

  await expect(pageA.getByText("Match Starting")).toBeVisible({ timeout: 10_000 });
  await expect(pageB.getByText("Match Starting")).toBeVisible({ timeout: 10_000 });

  expect(consoleErrors).toEqual([]);

  await ctxA.close();
  await ctxB.close();
});
