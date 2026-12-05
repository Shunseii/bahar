import { describe, expect, test } from "bun:test";
import { getDemoOtp, parseDemoAccounts } from "./demo-accounts";

const OTP_LENGTH = 6;

describe("parseDemoAccounts", () => {
  test("returns no accounts when the env var is unset or blank", () => {
    expect(
      parseDemoAccounts({ raw: undefined, otpLength: OTP_LENGTH }).size
    ).toBe(0);
    expect(parseDemoAccounts({ raw: "  ", otpLength: OTP_LENGTH }).size).toBe(
      0
    );
  });

  test("parses several email:code pairs, normalizing emails", () => {
    const accounts = parseDemoAccounts({
      raw: " Apple-Review@Example.com:123456 , play-review@example.com:654321,",
      otpLength: OTP_LENGTH,
    });

    expect([...accounts]).toEqual([
      ["apple-review@example.com", "123456"],
      ["play-review@example.com", "654321"],
    ]);
  });

  test.each([
    ["missing code", "review@example.com"],
    ["missing email", ":123456"],
    ["not an email", "review:123456"],
    ["code too short", "review@example.com:12345"],
    ["non-digit code", "review@example.com:12345a"],
  ])("rejects an entry with a %s", (_, raw) => {
    expect(() => parseDemoAccounts({ raw, otpLength: OTP_LENGTH })).toThrow(
      "DEMO_ACCOUNTS entry 1"
    );
  });

  test("does not leak the code in the error message", () => {
    expect(() =>
      parseDemoAccounts({
        raw: "review@example.com:98765",
        otpLength: OTP_LENGTH,
      })
    ).not.toThrow("98765");
  });
});

describe("getDemoOtp", () => {
  const accounts = parseDemoAccounts({
    raw: "review@example.com:123456",
    otpLength: OTP_LENGTH,
  });

  test("returns the fixed code for a demo email, ignoring case and spaces", () => {
    expect(getDemoOtp({ accounts, email: " Review@Example.com " })).toBe(
      "123456"
    );
  });

  test("returns undefined for any other email, so it gets a random code", () => {
    expect(
      getDemoOtp({ accounts, email: "someone@example.com" })
    ).toBeUndefined();
    expect(
      getDemoOtp({ accounts, email: "review@example.co" })
    ).toBeUndefined();
    expect(
      getDemoOtp({ accounts, email: "xreview@example.com" })
    ).toBeUndefined();
  });

  test("returns undefined for every email when no demo accounts are configured", () => {
    const none = parseDemoAccounts({ raw: undefined, otpLength: OTP_LENGTH });

    expect(
      getDemoOtp({ accounts: none, email: "review@example.com" })
    ).toBeUndefined();
  });
});
