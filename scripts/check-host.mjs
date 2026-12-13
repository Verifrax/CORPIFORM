/* corpiform.verifrax.net: what only this host can check about itself. */
export async function check({ page, ok, at, base }) {
  const titles = await page.evaluate(() => [...document.querySelectorAll(".register-item b")].map((b) => b.textContent));
  ok(`${at}: the receipt, its command and the recorded execution are listed`, ["execution-receipt-0001", "artifact-0005-cmd-mail-dispatch-001", "artifact-0005"].every((t) => titles.includes(t)), titles.join(", "));
  await page.fill("#lookup", "8F88E46F");
  await page.evaluate(() => document.querySelector(".register-item").click());
  await page.waitForFunction(() => window.verifrax.result() !== null, null, { timeout: 15000 });
  /* The journey is played stage by stage in the world. It is waited for by asking the world, however slowly this machine draws. */
  const receipt = await page.evaluate(async () => {
    const end = performance.now() + 80000;
    let pads = window.verifrax.appearance().pads;
    while (pads.includes("idle") && performance.now() < end) {
      await new Promise((done) => setTimeout(done, 200));
      pads = window.verifrax.appearance().pads;
    }
    return { report: window.verifrax.result(), word: document.querySelector("#result .verdict-word").textContent, related: [...document.querySelectorAll('#result [data-part="related"] a')].map((a) => a.href), pads };
  });
  ok(`${at}: searching by receipt id finds the receipt, and it says what ran and how it ended`, receipt.word === "EXECUTED" && receipt.report.command_id === "artifact-0005-cmd-mail-dispatch-001");
  ok(`${at}: the receipt points to the seal that permitted it, on the authority host`, receipt.related.includes("https://auctoriseal.verifrax.net/#id=seal_9c1568bb9ef7423283ca56ecdb7dc278"), JSON.stringify(receipt.related));
  ok(`${at}: the world shows the stages the receipt speaks for as stated, never as proven`, receipt.pads.filter((s) => s === "self").length === 6 && receipt.pads.filter((s) => s === "none").length === 3, JSON.stringify(receipt.pads));
  await page.goto(`${base}/#id=artifact-0005`, { waitUntil: "domcontentloaded" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.dataset.ready === "true" && window.verifrax.result() !== null, null, { timeout: 90000 });
  const record = await page.evaluate(() => window.verifrax.result());
  ok(`${at}: the published output of the run has the digest the record states`, record.id === "artifact-0005" && record.exit_code === "0" && record.stdout_digest_matches === true);
}
