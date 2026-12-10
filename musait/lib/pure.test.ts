import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { crossSiteDecision } from "./http";
import {
  classifyVisitor,
  clientAddress,
  counterBucket,
  knownCounter,
  signVisitor,
  visitorLane,
} from "./lane";
import { takeSlot, type Sql } from "./rate-core";
import { uniqueField } from "./pg-error";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";
import { TOKEN_RE } from "./constants";
import { newToken } from "./session";
import { slugify } from "./slug";
import { slotsForDay } from "./slots";
import { firstOpening, openingPhrase, shareLine } from "./opening";
import { addDays, atMinute, isRealYmd, istanbulStamp, parseClock, weekdayOf } from "./time";

describe("slugify", () => {
  it("folds Turkish letters", () => {
    assert.equal(slugify("Kıyı Atölye"), "kiyi-atolye");
    assert.equal(slugify("Çağrı Bey"), "cagri-bey");
    assert.equal(slugify("İstanbul"), "istanbul");
    assert.equal(slugify("Işık"), "isik");
    assert.equal(slugify("ĞÜŞİÖÇ"), "gusioc");
    assert.equal(slugify("  ---  "), "");
    assert.equal(slugify("A  B"), "a-b");
  });
});

describe("cross site", () => {
  it("allows same-origin and none, refuses other site values", () => {
    assert.equal(crossSiteDecision("same-origin", null), "allow");
    assert.equal(crossSiteDecision("none", null), "allow");
    assert.equal(crossSiteDecision("cross-site", "https://evil.example"), "deny");
    assert.equal(crossSiteDecision("same-site", "https://evil.example"), "deny");
    assert.equal(crossSiteDecision(null, null), "deny");
    assert.equal(crossSiteDecision(null, "null"), "deny");
    assert.equal(crossSiteDecision(null, "https://musait.example"), "allow");
  });
});

describe("unique errors", () => {
  it("reads the conflicting column without treating other errors as conflicts", () => {
    assert.equal(uniqueField({ code: "23505", detail: "Key (email)=(a@b.c) already exists." }), "email");
    assert.equal(uniqueField({ code: "23505", detail: "Key (slug)=(kiyi) already exists." }), "slug");
    assert.equal(uniqueField({ code: "23505", detail: "Key (id)=(1) already exists." }), "other");
    assert.equal(uniqueField(new Error("nope")), null);
  });
});

describe("istanbul time", () => {
  it("keeps calendar dates on the Turkey offset", () => {
    assert.equal(isRealYmd("2026-12-10"), true);
    assert.equal(isRealYmd("2026-02-31"), false);
    assert.equal(weekdayOf("2026-12-10"), 4);
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
    assert.equal(atMinute("2026-12-10", 0).toISOString(), "2026-12-09T21:00:00.000Z");
    assert.deepEqual(istanbulStamp(new Date("2026-12-09T22:30:00Z")), { ymd: "2026-12-10", minute: 90 });
    assert.equal(parseClock("09:30"), 570);
    assert.equal(parseClock("24:00"), null);
  });
});

describe("slots", () => {
  const hours = [{ weekday: 4, start: 9 * 60, end: 12 * 60 }];
  const morning = new Date("2026-12-10T05:00:00Z");

  it("lists openings inside the working window", () => {
    const slots = slotsForDay({
      ymd: "2026-12-10",
      now: morning,
      duration: 30,
      step: 30,
      hours,
      dayOffs: [],
      busy: [],
    });
    assert.deepEqual(slots, [540, 570, 600, 630, 660, 690]);
  });

  it("lets a later slot start when the previous one ends", () => {
    const slots = slotsForDay({
      ymd: "2026-12-10",
      now: morning,
      duration: 30,
      step: 30,
      hours,
      dayOffs: [],
      busy: [{ start: atMinute("2026-12-10", 570), end: atMinute("2026-12-10", 600) }],
    });
    assert.equal(Array.isArray(slots) && slots.includes(540), true);
    assert.equal(Array.isArray(slots) && slots.includes(570), false);
  });

  it("blocks a longer service that would overlap", () => {
    const slots = slotsForDay({
      ymd: "2026-12-10",
      now: morning,
      duration: 60,
      step: 30,
      hours,
      dayOffs: [],
      busy: [{ start: atMinute("2026-12-10", 570), end: atMinute("2026-12-10", 600) }],
    });
    assert.equal(Array.isArray(slots) && slots.includes(540), false);
    assert.equal(Array.isArray(slots) && slots.includes(600), true);
  });

  it("hides slots inside the lead time and closed days", () => {
    const slots = slotsForDay({
      ymd: "2026-12-10",
      now: new Date("2026-12-10T07:00:00Z"),
      duration: 30,
      step: 30,
      hours,
      dayOffs: [],
      busy: [],
    });
    assert.equal(Array.isArray(slots) && slots[0], 630);
    assert.equal(
      slotsForDay({
        ymd: "2026-12-13",
        now: morning,
        duration: 30,
        step: 30,
        hours,
        dayOffs: [],
        busy: [],
      }),
      "closed",
    );
    assert.equal(
      slotsForDay({
        ymd: "2026-12-10",
        now: morning,
        duration: 30,
        step: 30,
        hours,
        dayOffs: ["2026-12-10"],
        busy: [],
      }),
      "closed",
    );
  });
});

describe("password", () => {
  it("rejects a locked hash and checks a real one", async () => {
    assert.equal(await verifyPassword("not-a-real-password", DUMMY_HASH), true);
    assert.equal(await verifyPassword("wrong-password", DUMMY_HASH), false);
    assert.equal(await verifyPassword("not-a-real-password", "locked"), false);
    const stored = await hashPassword("deniz-1234");
    assert.equal(await verifyPassword("deniz-1234", stored), true);
    assert.equal(await verifyPassword("deniz-1235", stored), false);
  });
});

describe("visitor lanes", () => {
  it("keeps a single client address and ignores a forwarded list", () => {
    assert.equal(clientAddress({ vercelForwarded: null, realIp: "203.0.113.8", forwardedFor: null }), "203.0.113.8");
    assert.equal(
      clientAddress({ vercelForwarded: null, realIp: "198.51.100.9", forwardedFor: "203.0.113.8" }),
      "203.0.113.8",
    );
    assert.equal(
      clientAddress({ vercelForwarded: null, realIp: null, forwardedFor: "198.51.100.4, 203.0.113.8" }),
      null,
    );
    assert.equal(clientAddress({ vercelForwarded: "2001:db8::8", realIp: "203.0.113.8", forwardedFor: null }), "2001:db8::8");
    assert.equal(clientAddress({ vercelForwarded: "not an ip", realIp: null, forwardedFor: null }), null);
  });

  it("puts addresses on fixed lanes and does not key by email or phone", () => {
    const home = classifyVisitor("203.0.113.8", null, null);
    const slots = new Set(
      Array.from({ length: 24 }, (_, index) => classifyVisitor(`203.0.113.${index + 1}`, null, null).slot),
    );
    assert.equal(home.issue, false);
    assert.equal(home.slot, classifyVisitor("203.0.113.8", null, null).slot);
    assert.equal(slots.size > 1, true);
    assert.equal(counterBucket("login", home.slot), `login:${home.slot}`);
    assert.equal(knownCounter("login:ada@example.com"), false);
    assert.equal(knownCounter("book:biz:5551234567"), false);
    assert.equal(counterBucket("book", "phone:5551234567"), null);
    assert.deepEqual(classifyVisitor(null, "forged.token", "secret"), { slot: "anon", issue: true });
  });

  it("accepts only a signed visitor cookie", () => {
    const secret = "test-secret";
    const token = signVisitor("abcdefghijABCDEFGHIJ12", secret);
    const lane = visitorLane(token, secret);
    assert.equal(typeof lane, "number");
    assert.equal(visitorLane(`${token}x`, secret), null);
    const classified = classifyVisitor(null, token, secret);
    assert.equal(classified.issue, false);
    assert.equal(classified.slot, `c:${lane}`);
    const addressed = classifyVisitor("203.0.113.8", token, secret);
    assert.equal(addressed.slot.startsWith("a:"), true);
  });
});

describe("rate counters", () => {
  it("stops after the limit and does not add a row for a new caller key", async () => {
    const db = new PGlite();
    const query: Sql = async <T = Record<string, unknown>>(text: string, params: unknown[] = []) =>
      (await db.query(text, params)).rows as T[];
    try {
      await db.exec(`
        create table rate_counters (
          bucket text primary key check (
            char_length(bucket) <= 80
            and bucket ~ '^(login|signup|book):(anon|[ac]:[0-9]{1,3})$'
          ),
          window_start timestamptz not null,
          hits integer not null check (hits >= 0 and hits <= 1000)
        )
      `);
      assert.equal(await takeSlot(query, "login:a@b.c", 2, 900, 2), false);
      assert.equal(await takeSlot(query, "login:a:1", 2, 900, 2), true);
      assert.equal(await takeSlot(query, "login:a:1", 2, 900, 2), true);
      assert.equal(await takeSlot(query, "login:a:1", 2, 900, 2), false);
      assert.equal(await takeSlot(query, "login:c:2", 2, 900, 2), true);
      assert.equal(await takeSlot(query, "signup:anon", 2, 900, 2), false);
      const rows = await query<{ n: number; hits: number }>(
        `select count(*)::int as n, coalesce(max(hits), 0)::int as hits from rate_counters`,
      );
      assert.equal(Number(rows[0]?.n), 2);
      assert.equal(Number(rows[0]?.hits), 2);
      await query(`update rate_counters set window_start = now() - interval '2 hours' where bucket = 'login:a:1'`);
      assert.equal(await takeSlot(query, "login:a:1", 3, 60, 4), true);
      const reset = await query<{ hits: number }>(`select hits::int as hits from rate_counters where bucket = 'login:a:1'`);
      assert.equal(Number(reset[0]?.hits), 1);
    } finally {
      await db.close();
    }
  });
});

describe("next opening", () => {
  it("skips a full day and names today or tomorrow", () => {
    const opening = firstOpening(["2026-12-10", "2026-12-11"], (day) =>
      day === "2026-12-10" ? [] : [660, 690],
    );
    assert.deepEqual(opening, { ymd: "2026-12-11", minute: 660 });
    assert.equal(firstOpening(["2026-12-10"], () => "closed"), null);
    assert.equal(openingPhrase("2026-12-10", 600, "2026-12-10"), "bugün 10:00");
    assert.equal(openingPhrase("2026-12-11", 600, "2026-12-10"), "yarın 10:00");
    assert.equal(shareLine("yarın 10:00", "Görüşme"), "En yakın boşluk yarın 10:00, Görüşme. Saati sen seç:");
  });
});

describe("session token", () => {
  it("is url-safe and matches the manage-link rule", () => {
    const token = newToken();
    assert.equal(TOKEN_RE.test(token), true);
  });
});
