import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { crossSiteDecision } from "./http";
import { uniqueField } from "./pg-error";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";
import { TOKEN_RE } from "./constants";
import { newToken } from "./session";
import { slugify } from "./slug";
import { slotsForDay } from "./slots";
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

describe("session token", () => {
  it("is url-safe and matches the manage-link rule", () => {
    const token = newToken();
    assert.equal(TOKEN_RE.test(token), true);
  });
});
