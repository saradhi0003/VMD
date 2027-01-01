import { describe, expect, it } from "vitest";
import { demoOwnerHint, LIVE_DEMO_OWNER_EMAIL, LIVE_DEMO_OWNER_PASSWORD } from "./demo-owner";

describe("demoOwnerHint", () => {
  it("falls back to the live demo owner when both vars are unset", () => {
    expect(demoOwnerHint(undefined, undefined)).toEqual({
      email: LIVE_DEMO_OWNER_EMAIL,
      password: LIVE_DEMO_OWNER_PASSWORD,
      showHint: true,
      placeholder: LIVE_DEMO_OWNER_EMAIL,
    });
  });

  it("uses explicit local seed values", () => {
    expect(demoOwnerHint("owner@example.test", "farm-demo-1")).toMatchObject({
      email: "owner@example.test",
      password: "farm-demo-1",
      showHint: true,
      placeholder: "owner@example.test",
    });
  });

  it("hides the hint when both vars are empty", () => {
    expect(demoOwnerHint("", "")).toMatchObject({
      email: "",
      password: "",
      showHint: false,
      placeholder: LIVE_DEMO_OWNER_EMAIL,
    });
  });
});
