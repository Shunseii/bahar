/**
 * Demo accounts let app store reviewers sign in with a fixed email OTP,
 * since they can't receive the code by email. Configured through the
 * `DEMO_ACCOUNTS` env var as comma-separated `email:code` pairs.
 */
export type DemoAccounts = ReadonlyMap<string, string>;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const parseDemoAccounts = ({
  raw,
  otpLength,
}: {
  raw: string | undefined;
  otpLength: number;
}): DemoAccounts => {
  const accounts = new Map<string, string>();
  const codePattern = new RegExp(`^\\d{${otpLength}}$`);

  const entries = (raw ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  for (const [index, entry] of entries.entries()) {
    const separator = entry.lastIndexOf(":");
    const email = normalizeEmail(entry.slice(0, separator));
    const code = entry.slice(separator + 1).trim();

    // The message names the entry's position only, so the code never ends up in logs.
    if (separator <= 0 || !email.includes("@") || !codePattern.test(code)) {
      throw new Error(
        `DEMO_ACCOUNTS entry ${index + 1} must be "email:code" with a ${otpLength}-digit code`
      );
    }

    accounts.set(email, code);
  }

  return accounts;
};

export const getDemoOtp = ({
  accounts,
  email,
}: {
  accounts: DemoAccounts;
  email: string;
}): string | undefined => accounts.get(normalizeEmail(email));
