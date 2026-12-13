/*
 * corpiform.verifrax.net: what this host does.
 *
 * It answers one question: what ran under authority? It lists the execution receipts this repository
 * publishes, opens any of them, and links each to the authority seal that permitted it.
 * It is a reference. Nothing is executed from this page, no authority is issued and no proof is verified.
 */
import { start } from "../system/system.js";

const R = "assets/instrument/records/";
const SOURCE = "https://github.com/Verifrax/CORPIFORM/blob/main/";
const AUTHORITY = "https://auctoriseal.verifrax.net/";
/* Which stage of the journey a reference of the receipt speaks for. A stage is lit as stated by the record, never as verified here. */
const STAGE_OF = { authority_seal_id: "authority", outcome: "execution", receipt_id: "receipt", verification_result_ref: "verification", recognition_object_ref: "recognition", recourse_object_ref: "recourse" };

start({
  name: "corpiform.verifrax.net",
  role: "runtime",
  async instrument({ ui, controls, world }) {
    const { h } = ui;
    const [receipt, status, command, stdout] = await Promise.all([
      ui.readJson(`${R}receipts/execution-receipt-0001.json`), ui.readOwn(`${R}artifact-0005/EXECUTION_STATUS.txt`),
      ui.readJson(`${R}artifact-0005/EXECUTION_COMMAND_CANDIDATE.json`), ui.readOwn(`${R}artifact-0005/stdout.txt`)
    ]);
    const r = receipt.json;
    const c = command.json.command || {};
    const fields = Object.fromEntries(status.text.split("\n").map((line) => /^([A-Z0-9_]+):\s*(.+)$/.exec(line)).filter(Boolean).map((m) => [m[1], m[2]]));
    const ref = (url) => (typeof url === "string" ? h("a", { href: url, rel: "noopener" }, url.split("/").slice(-1)[0]) : null);
    const light = () => {
      const stages = Object.entries(STAGE_OF).filter(([key]) => r[key]).map(([, id]) => ({ id, state: "self" }));
      world().focus("journey");
      world().playJourney(stages);
    };

    const entries = [
      {
        id: r.execution_receipt_object_id, kind: "execution receipt", title: r.execution_receipt_object_id,
        summary: `Receipt · ${r.outcome} · ${r.action} via ${r.adapter} · seal ${String(r.authority_seal_id).slice(0, 13)}…`, search: JSON.stringify(r),
        view: () => {
          light();
          return {
            verdict: { kicker: "Execution receipt", word: String(r.outcome).toUpperCase(), tone: r.outcome === "EXECUTED" ? "proven" : "self", line: `${r.action} ran once through ${r.adapter}, under one authority seal, and left this receipt.` },
            facts: [["Receipt", h("span", { class: "mono" }, r.receipt_id)], ["Command", h("span", { class: "mono" }, r.command_id)], ["Action", `${r.action} (${r.body}, ${r.adapter})`],
              ["Authority seal", h("a", { href: `${AUTHORITY}#id=${encodeURIComponent(r.authority_seal_id)}`, class: "mono" }, r.authority_seal_id)],
              ["When", ui.fmtTime(r.timestamp)], ["Runtime", `${r.system} ${r.version}`], ["Authority object", ref(r.authority_object_ref)], ["Verification result", ref(r.verification_result_ref)],
              ["Recognition", ref(r.recognition_object_ref)], ["Recourse", ref(r.recourse_object_ref)]],
            related: [{ label: "The seal that permitted it", href: `${AUTHORITY}#id=${encodeURIComponent(r.authority_seal_id)}` }, { label: "The command", href: `#id=${encodeURIComponent(c.command_id)}` }],
            raw: r, source: `${SOURCE}receipts/current/execution-receipt-0001.json`,
            report: { outcome: r.outcome, receipt_id: r.receipt_id, command_id: r.command_id, authority_seal_id: r.authority_seal_id }
          };
        }
      },
      {
        id: c.command_id, kind: "command", title: c.command_id, summary: `Command · ${c.action} via ${c.adapter} · bound to seal ${String(c.authority_seal_id).slice(0, 13)}…`, search: JSON.stringify(command.json),
        view: () => ({
          verdict: { kicker: "Governed command", word: String(c.action || "").replace(/_/g, " "), tone: "self", line: command.json.purpose },
          facts: [["Command", h("span", { class: "mono" }, c.command_id)], ["Body", c.body], ["Adapter", c.adapter],
            ["Authority seal", h("a", { href: `${AUTHORITY}#id=${encodeURIComponent(c.authority_seal_id)}`, class: "mono" }, c.authority_seal_id)],
            ["Rules", (command.json.admissibility_rules || []).join(" ")]],
          related: [{ label: "Its receipt", href: `#id=${encodeURIComponent(r.execution_receipt_object_id)}` }],
          raw: command.json, source: `${SOURCE}evidence/artifact-0005/input/EXECUTION_COMMAND_CANDIDATE.json`, report: { command_id: c.command_id, authority_seal_id: c.authority_seal_id }
        })
      },
      {
        id: "artifact-0005", kind: "execution record", title: "artifact-0005", summary: `Execution record · ${fields.STATUS || ""} · exit code ${fields.EXIT_CODE || "?"}`, search: status.text,
        view: () => ({
          verdict: { kicker: "Recorded execution", word: fields.EXIT_CODE === "0" ? "EXIT 0" : `EXIT ${fields.EXIT_CODE}`, tone: fields.EXIT_CODE === "0" ? "proven" : "failed", line: `${fields.STATUS || "Recorded"}. The digests below are the ones recorded for the output of this run.` },
          facts: [["Command", h("span", { class: "mono" }, fields.COMMAND_ID)], ["Receipt", h("span", { class: "mono" }, fields.RECEIPT_ID)], ["Receipt digest", h("span", { class: "mono" }, fields.RECEIPT_DIGEST_SHA256)],
            ["Output digest", h("span", { class: "mono" }, fields.STDOUT_DIGEST_SHA256)], ["Output as published here", h("span", { class: "mono" }, stdout.sha256)],
            ["Match", stdout.sha256 === fields.STDOUT_DIGEST_SHA256 ? "the published output has the recorded digest" : "the published output does not have the recorded digest"]],
          body: [ui.code(stdout.text.trim())],
          related: [{ label: "Its receipt", href: `#id=${encodeURIComponent(r.execution_receipt_object_id)}` }],
          raw: status.text, source: `${SOURCE}evidence/artifact-0005/EXECUTION_STATUS.txt`,
          report: { exit_code: fields.EXIT_CODE, stdout_digest_matches: stdout.sha256 === fields.STDOUT_DIGEST_SHA256 }
        })
      }
    ];
    ui.catalog({ controls, entries, label: "Search the execution records", placeholder: "Search by receipt, command or seal" });
    controls.append(ui.note(String(entries.length), " records are published here. A receipt names its seal; the seal is at ", h("a", { href: AUTHORITY }, "auctoriseal.verifrax.net"), "."));
  }
});
