import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { crossSiteDecision } from "./http";
import { formatLira, parseLira } from "./money";
import { newPublicId, PUBLIC_ID_RE } from "./session";

describe("money", () => {
  it("reads Turkish amounts as kuruş", () => {
    assert.equal(parseLira("1500"), 150_000);
    assert.equal(parseLira("1.500"), 150_000);
    assert.equal(parseLira("1.500,50"), 150_050);
    assert.equal(parseLira("1500.50"), 150_050);
    assert.equal(parseLira("₺ 20"), 2_000);
    assert.equal(parseLira(""), null);
    assert.equal(parseLira("-5"), null);
    assert.equal(parseLira("abc"), null);
    assert.equal(formatLira(150_050), new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(1500.5));
  });
});

describe("public id", () => {
  it("is unguessable and url-safe", () => {
    const id = newPublicId();
    assert.equal(PUBLIC_ID_RE.test(id), true);
    assert.equal(id.includes("/"), false);
  });
});

describe("cross site", () => {
  it("allows same-origin and refuses another site", () => {
    assert.equal(crossSiteDecision("same-origin", null), "allow");
    assert.equal(crossSiteDecision("cross-site", "https://evil.example"), "deny");
    assert.equal(crossSiteDecision(null, null), "deny");
  });
});
