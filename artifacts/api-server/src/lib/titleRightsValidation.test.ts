import assert from "node:assert/strict";
import test from "node:test";
import { normalizeTitleRights } from "./validation.ts";

const base = {
  contentSource: "third_party",
  tbnMediaId: null,
  notes: null,
  broadcastRightsDuration: null,
  broadcastRightsTerm: null,
  broadcastRightsCustomTerm: null,
  digitalRightsDuration: null,
  digitalRightsTerm: null,
  digitalRightsCustomTerm: null,
  internationalRightsDuration: null,
  internationalRightsTerm: null,
  internationalRightsCustomTerm: null,
  internationalBroadcastAirAmount: null,
  youtubeRightsDuration: null,
  youtubeRightsTerm: null,
  youtubeRightsCustomTerm: null,
};

test("TBN Media ID is optional and only kept for TBN content", () => {
  const missing = normalizeTitleRights({ ...base, contentSource: "tbn" });
  assert.equal(missing.error, undefined);
  assert.equal(missing.value?.tbnMediaId, null);
  const tbn = normalizeTitleRights({ ...base, contentSource: "tbn", tbnMediaId: "  MEDIA-9  " });
  assert.equal(tbn.value?.tbnMediaId, "MEDIA-9");
  const thirdParty = normalizeTitleRights({ ...base, tbnMediaId: "ignored" });
  assert.equal(thirdParty.value?.tbnMediaId, null);
});

test("normalizes valid duration terms and independent air amount", () => {
  const result = normalizeTitleRights({
    ...base,
    broadcastRightsDuration: 6,
    broadcastRightsTerm: "months",
    digitalRightsTerm: "in_perpetuity",
    internationalRightsDuration: 1,
    internationalRightsTerm: "years",
    internationalBroadcastAirAmount: 4,
    youtubeRightsDuration: 12,
    youtubeRightsCustomTerm: "Weeks",
  });
  assert.deepEqual(
    {
      broadcast: [result.value?.broadcastRightsDuration, result.value?.broadcastRightsTerm],
      digital: [result.value?.digitalRightsDuration, result.value?.digitalRightsTerm],
      international: [result.value?.internationalRightsDuration, result.value?.internationalRightsTerm],
      youtube: [result.value?.youtubeRightsDuration, result.value?.youtubeRightsTerm, result.value?.youtubeRightsCustomTerm],
      airAmount: result.value?.internationalBroadcastAirAmount,
    },
    {
      broadcast: [6, "months"],
      digital: [null, "in_perpetuity"],
      international: [1, "years"],
      youtube: [12, null, "Weeks"],
      airAmount: 4,
    },
  );
});

test("rejects incomplete, fractional, and incompatible duration combinations", () => {
  assert.match(normalizeTitleRights({ ...base, broadcastRightsTerm: "months" }).error ?? "", /positive whole number/);
  assert.match(normalizeTitleRights({ ...base, broadcastRightsDuration: 1.5 }).error ?? "", /positive whole number/);
  assert.match(normalizeTitleRights({ ...base, broadcastRightsDuration: 1.5, broadcastRightsTerm: "years" }).error ?? "", /positive whole number/);
  assert.match(normalizeTitleRights({ ...base, broadcastRightsDuration: 1, broadcastRightsTerm: "in_perpetuity" }).error ?? "", /must be blank/);
  assert.match(normalizeTitleRights({ ...base, broadcastRightsCustomTerm: "Weeks" }).error ?? "", /positive whole number/);
  assert.match(normalizeTitleRights({ ...base, broadcastRightsDuration: 1, broadcastRightsTerm: "months", broadcastRightsCustomTerm: "Weeks" }).error ?? "", /only allowed/);
  assert.match(normalizeTitleRights({ ...base, internationalBroadcastAirAmount: 0 }).error ?? "", /positive whole number/);
});
test("No Rights is a term with no number", () => {
  const ok = normalizeTitleRights({ ...base, youtubeRightsTerm: "no_rights" });
  assert.equal(ok.error, undefined);
  assert.equal(ok.value?.youtubeRightsTerm, "no_rights");
  assert.equal(ok.value?.youtubeRightsDuration, null);
  assert.match(normalizeTitleRights({ ...base, youtubeRightsDuration: 2, youtubeRightsTerm: "no_rights" }).error ?? "", /blank for No Rights/);
});

test("Broadcast and International air amounts are independent", () => {
  const both = normalizeTitleRights({ ...base, broadcastAirAmount: 6, internationalBroadcastAirAmount: 4 });
  assert.equal(both.value?.broadcastAirAmount, 6);
  assert.equal(both.value?.internationalBroadcastAirAmount, 4);
  assert.equal(normalizeTitleRights({ ...base }).value?.broadcastAirAmount, null);
  assert.match(normalizeTitleRights({ ...base, broadcastAirAmount: 0 }).error ?? "", /Broadcast Air Amount must be a positive whole number/);
  assert.match(normalizeTitleRights({ ...base, broadcastAirAmount: 2.5 }).error ?? "", /Broadcast Air Amount/);
});
