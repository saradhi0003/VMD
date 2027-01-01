/** Live demo owner shown on https://vmd-nu.vercel.app when the public env vars are unset. */
export const LIVE_DEMO_OWNER_EMAIL = "admin@vayumukhi.in";
export const LIVE_DEMO_OWNER_PASSWORD = "farm123";

export type DemoOwnerHint = {
  email: string;
  password: string;
  showHint: boolean;
  placeholder: string;
};

/**
 * Owner-login demo hint.
 *
 * Unset env → live demo values, so a production deploy without the new vars
 * keeps showing the account that actually exists. Both vars empty → hide the
 * hint. Local seed sets the vars to the synthetic `@example.test` owner.
 */
export function demoOwnerHint(
  emailEnv: string | undefined = process.env.NEXT_PUBLIC_DEMO_OWNER_EMAIL,
  passwordEnv: string | undefined = process.env.NEXT_PUBLIC_DEMO_OWNER_PASSWORD,
): DemoOwnerHint {
  const email = emailEnv === undefined ? LIVE_DEMO_OWNER_EMAIL : emailEnv;
  const password = passwordEnv === undefined ? LIVE_DEMO_OWNER_PASSWORD : passwordEnv;
  return {
    email,
    password,
    showHint: email !== "" || password !== "",
    placeholder: email || LIVE_DEMO_OWNER_EMAIL,
  };
}
