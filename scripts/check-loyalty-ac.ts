/**
 * Throwaway AC check for loyalty-engine. Run: npx tsx scripts/check-loyalty-ac.ts
 */
import {
  addMonths,
  adjustmentNeedsApproval,
  earnPoints,
  evaluateTriggers,
  expectedReturn,
  expiryCall,
  lifecycleOf,
  priceDrop,
  quoteRecovery,
  redeemQuote,
  reversePoints,
  retroCredit,
  returnRedeemedPoints,
  tierClose,
  tierEvaluation,
  expireLots,
  valueBand,
  winbackOffer,
  type GuestProfile,
} from "../src/data/loyalty-engine";
import { LR_GUESTS } from "../src/data/loyalty-desk";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg);
  console.log("OK", msg);
}

// AC-LR-001
{
  const repeat = lifecycleOf({ stays: [{ end: "2026-01-15", nights: 2 }, { end: "2027-11-15", nights: 2 }], consents: { whatsappMarketing: true, callMarketing: false, birthday: false }, contacts: [] }, "2027-11-15");
  const not = lifecycleOf({ stays: [{ end: "2026-01-15", nights: 2 }, { end: "2028-02-15", nights: 2 }], consents: { whatsappMarketing: true, callMarketing: false, birthday: false }, contacts: [] }, "2028-02-15");
  assert(repeat.stage === "Repeat", `AC-LR-001 Repeat got ${repeat.stage}`);
  assert(not.stage === "First-time" || not.stage === "At risk", `AC-LR-001 not Repeat got ${not.stage}`);
}

// AC-LR-003
{
  const profile: GuestProfile = {
    id: "t",
    name: "t",
    stays: [
      { end: "2024-12-23", nights: 5 },
      { end: "2025-12-23", nights: 5 },
    ],
    consents: { whatsappMarketing: true, callMarketing: false, birthday: false },
    contacts: [],
  };
  const win = expectedReturn(profile);
  assert(win.opens === "2027-06-23", `AC-LR-003 window ${win.opens}`);
  assert(lifecycleOf(profile, "2027-06-22").stage !== "At risk", `AC-LR-003 22 Jun not at risk: ${lifecycleOf(profile, "2027-06-22").stage}`);
  assert(lifecycleOf(profile, "2027-06-23").stage === "At risk", `AC-LR-003 23 Jun at risk: ${lifecycleOf(profile, "2027-06-23").stage}`);
}

// AC-LR-004
{
  const p: GuestProfile = { id: "t", name: "t", stays: [{ end: "2025-01-01", nights: 3 }], consents: { whatsappMarketing: true, callMarketing: false, birthday: false }, contacts: [] };
  const a = lifecycleOf(p, "2026-06-30");
  const b = lifecycleOf(p, "2026-07-01");
  assert(a.stage === "At risk", `AC-LR-004 30 Jun at risk: ${a.stage}`);
  assert(b.stage === "Lapsed", `AC-LR-004 1 Jul lapsed: ${b.stage}`);
}

// AC-LR-006
{
  assert(valueBand(5, 4, 4).band === "Top", "AC-LR-006 Top");
  assert(valueBand(4, 4, 4).band === "High", "AC-LR-006 High");
}

// AC-LR-007
{
  const low = quoteRecovery({ valueInr: 99 * 83, expiredAt: "2026-10-07" }, "2026-10-08T11:00");
  const ok = quoteRecovery({ valueInr: 100 * 83, expiredAt: "2026-10-07" }, "2026-10-08T11:00");
  assert(!low.sendWhatsApp, "AC-LR-007 99 not sent");
  assert(ok.sendWhatsApp, "AC-LR-007 100 sent");
}

// AC-LR-008
{
  const sent = tierClose({ tier: "Silver", nightsThisYear: 17 }, "2026-10-08", "2027-01-08");
  const nosend = tierClose({ tier: "Silver", nightsThisYear: 16 }, "2026-10-08", "2027-01-08");
  assert(sent.send && sent.nightsShort === 3, `AC-LR-008 3 nights: ${sent.why}`);
  assert(!nosend.send && nosend.nightsShort === 4, `AC-LR-008 4 nights: ${nosend.why}`);
}

// AC-LR-009
{
  assert(!expiryCall(4999).call, "AC-LR-009 4999 WhatsApp only");
  assert(expiryCall(5000).call, "AC-LR-009 5000 call");
}

// AC-LR-010
{
  assert(!priceDrop(10000, 9010).send, "AC-LR-010 9.9%");
  assert(priceDrop(10000, 9000).send, "AC-LR-010 10%");
}

// AC-LR-011 via Sneha
{
  const sneha = LR_GUESTS.find((g) => g.name === "Sneha Iyer")!;
  const r = evaluateTriggers(sneha, "2026-10-08T10:00", sneha.contacts, { lots: sneha.lots });
  assert(r.sent.some((s) => s.trigger === "ET-06"), `AC-LR-011 ET-06 sent: ${JSON.stringify(r.sent)}`);
  assert(!r.sent.some((s) => s.trigger === "ET-08"), "AC-LR-011 ET-08 not sent");
  assert(r.suppressed.some((s) => s.trigger === "ET-08"), "AC-LR-011 ET-08 suppressed");
}

// AC-LR-013
{
  assert(retroCredit("2026-09-08", "2026-10-08").credited, "AC-LR-013 30 credited");
  assert(!retroCredit("2026-09-07", "2026-10-08").credited, "AC-LR-013 31 not credited");
}

// AC-LR-014
{
  const e = earnPoints(
    [
      { category: "ROOM", amount: 33500 },
      { category: "EXTRAS", amount: 6000 },
    ],
    "Gold",
  );
  assert(e.total === 2962 && e.base === 1975 && e.bonus === 987, `AC-LR-014 ${e.total} (${e.why})`);
}

// AC-LR-016
{
  const rev = reversePoints(10000, "Gold", 5000);
  assert(rev.reverse === 750, `AC-LR-016 reverse ${rev.reverse} (500 base + 250 bonus)`);
}

// AC-LR-017 / 018
{
  assert(!redeemQuote(999, 18000).offered, "AC-LR-017 999");
  assert(redeemQuote(1000, 18000).offered, "AC-LR-017 1000");
  const r = redeemQuote(12000, 18000);
  assert(r.pointsUsed === 9000 && r.cashByLink === 9000, `AC-LR-018 ${r.pointsUsed}`);
}

// AC-LR-020
{
  const lots = returnRedeemedPoints([{ points: 4200, earnedAt: "2025-01-01", expiresAt: "2027-01-01" }]);
  assert(lots.lots[0].expiresAt === "2027-01-01", "AC-LR-020 original expiry");
}

// AC-LR-021
{
  const x = expireLots(
    [
      { points: 1000, earnedAt: "2025-01-15" },
      { points: 500, earnedAt: "2025-03-10" },
    ],
    "2027-02-01",
  );
  assert(x.expired.reduce((s, l) => s + l.points, 0) === 1000, "AC-LR-021 expire 1000");
  assert(x.remaining.reduce((s, l) => s + l.points, 0) === 500, "AC-LR-021 remain 500");
}

// AC-LR-022
{
  const t = tierEvaluation({ tier: "Platinum", nightsThisYear: 3, staysThisYear: 1 }, "2027-01-01", { annual: true });
  assert(t.tier === "Gold", `AC-LR-022 ${t.tier}`);
}

// AC-LR-025
{
  assert(!adjustmentNeedsApproval(2500).needsApproval, "AC-LR-025 2500 applied");
  assert(adjustmentNeedsApproval(2501).needsApproval, "AC-LR-025 2501 needs supervisor");
}

// AC-LR-026
{
  const base: GuestProfile = {
    id: "b",
    name: "b",
    birthdayInDays: 14,
    consents: { whatsappMarketing: true, callMarketing: true, birthday: true },
    contacts: [],
    stays: [{ end: "2026-09-01", nights: 2 }],
  };
  const ledger4 = [1, 2, 3].map((i) => ({
    at: `2026-09-${10 + i}T11:00`,
    channel: "whatsapp" as const,
    type: "marketing" as const,
    module: "Upsell" as const,
  }));
  const fourth = evaluateTriggers(base, "2026-10-08T10:00", ledger4);
  assert(fourth.sent.some((s) => s.trigger === "ET-07"), `AC-LR-026 4th sent: ${JSON.stringify(fourth.sent)}`);
  const ledger5 = [
    ...ledger4,
    { at: "2026-09-20T11:00", channel: "whatsapp" as const, type: "marketing" as const, module: "Loyalty" as const },
  ];
  const fifth = evaluateTriggers(base, "2026-10-08T10:00", ledger5);
  assert(!fifth.sent.some((s) => s.trigger === "ET-07"), "AC-LR-026 5th not sent");
  assert(fifth.suppressed.some((s) => s.code === "budget_msgs"), "AC-LR-026 budget suppress");
}

// AC-LR-027
{
  const p: GuestProfile = {
    id: "c",
    name: "c",
    stays: [
      { end: "2024-12-23", nights: 5 },
      { end: "2025-12-23", nights: 5 },
    ],
    consents: { whatsappMarketing: true, callMarketing: true, birthday: false },
    contacts: [{ at: "2026-08-29T11:00", channel: "call", type: "marketing", module: "Loyalty" }],
  };
  // force at risk on window open
  const at = "2027-06-23T11:00";
  const r = evaluateTriggers(p, at, p.contacts);
  const et09 = r.sent.find((s) => s.trigger === "ET-09");
  assert(et09 && !et09.call, `AC-LR-027 call not placed: ${JSON.stringify(r)}`);
}

// AC-LR-028
{
  const p: GuestProfile = {
    id: "s",
    name: "s",
    member: { number: "x", tier: "Silver", joinedAt: "2024-01-01", nightsThisYear: 6, staysThisYear: 2 },
    pointsPostedToday: 100,
    stays: [{ end: "2026-09-01", nights: 2 }],
    consents: { whatsappMarketing: true, callMarketing: false, birthday: false },
    contacts: [
      { at: "2026-10-07T09:00", channel: "whatsapp", type: "service", module: "Loyalty" },
      { at: "2026-10-06T09:00", channel: "whatsapp", type: "service", module: "Loyalty" },
      { at: "2026-10-05T09:00", channel: "whatsapp", type: "service", module: "Loyalty" },
    ],
  };
  const r = evaluateTriggers(p, "2026-10-08T10:00", p.contacts, { lots: [] });
  assert(r.suppressed.some((s) => s.code === "service_cap"), `AC-LR-028 deferred: ${JSON.stringify(r.suppressed)}`);
}

// AC-LR-029
{
  const p: GuestProfile = {
    id: "stop",
    name: "stop",
    member: { number: "x", tier: "Member", joinedAt: "2024-01-01", nightsThisYear: 2, staysThisYear: 1 },
    stays: [{ end: "2026-08-01", nights: 2 }],
    consents: { whatsappMarketing: false, callMarketing: false, birthday: false, stopMarketing: true },
    contacts: [],
  };
  const r = evaluateTriggers(p, "2026-10-08T10:00", p.contacts, {
    lots: [{ points: 5000, earnedAt: "2024-10-15", expiresAt: "2026-10-15" }],
  });
  assert(r.sent.some((s) => s.trigger === "ET-06"), `AC-LR-029 ET-06 still sent: ${JSON.stringify(r)}`);
}

// AC-LR-031 / 032
{
  const top: GuestProfile = {
    id: "w",
    name: "w",
    r: 5,
    f: 4,
    m: 4,
    winbackCycles: 1,
    stays: [{ end: "2025-02-12", nights: 4 }],
    consents: { whatsappMarketing: true, callMarketing: true, birthday: false },
    contacts: [],
  };
  const offer = winbackOffer(top, 40000);
  assert(offer.amount === 6000, `AC-LR-031 ${offer.amount}`);
  const churn = winbackOffer({ ...top, winbackCycles: 2 }, 40000);
  assert(churn.churned, "AC-LR-032 churned");
}

// AC-LR-033
{
  const p: GuestProfile = {
    id: "in",
    name: "in",
    inCurrentStay: true,
    stays: [
      { end: "2024-12-23", nights: 5 },
      { end: "2025-12-23", nights: 5 },
    ],
    consents: { whatsappMarketing: true, callMarketing: true, birthday: false },
    contacts: [],
  };
  const r = evaluateTriggers(p, "2027-06-23T11:00", p.contacts);
  assert(!r.sent.some((s) => s.trigger === "ET-09"), "AC-LR-033 not sent");
  assert(r.suppressed.some((s) => s.code === "in_stay"), "AC-LR-033 in_stay");
}

// AC-LR-034
{
  const p: GuestProfile = {
    id: "mod",
    name: "mod",
    member: { number: "x", tier: "Gold", joinedAt: "2024-01-01", nightsThisYear: 22, staysThisYear: 3 },
    pointsPostedToday: 100,
    quote: { valueInr: 52000, expiredAt: "2026-10-07" },
    stays: [{ end: "2026-09-01", nights: 3 }],
    consents: { whatsappMarketing: true, callMarketing: true, birthday: false },
    contacts: [],
  };
  const r = evaluateTriggers(p, "2026-10-08T11:00", p.contacts, { loyaltyEnabled: false, reengageEnabled: true, lots: [] });
  assert(r.sent.some((s) => s.trigger === "ET-01"), "AC-LR-034 re-engage runs");
  assert(!r.sent.some((s) => s.trigger === "ET-03"), "AC-LR-034 no points message");
}

console.log("\nAll checked ACs passed.");
console.log("addMonths smoke", addMonths("2025-12-23", 18).slice(0, 10));

for (const g of LR_GUESTS) {
  const life = lifecycleOf(g, "2026-10-08T10:00");
  const trig = evaluateTriggers(g, "2026-10-08T10:00", g.contacts, { lots: g.lots });
  console.log(g.name, life.stage, "sent", trig.sent.map((s) => s.trigger).join(",") || "-", "sup", trig.suppressed.map((s) => s.trigger).join(",") || "-");
}
