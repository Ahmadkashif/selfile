/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Selfile",
  /** Short, lower case. Used for cookies and file names. */
  slug: "selfile",
  port: 5219,
  trialDays: 14,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 3, storageMb: 100, "open jobs": 10 } } as Plan,
  plans: [
    { id: "one", name: "One preparer", monthly: 49, currency: "USD", stripePriceEnv: "STRIPE_PRICE_ONE", limits: { members: 1, storageMb: 500, "open jobs": 40 } },
    { id: "office", name: "Office", monthly: 99, currency: "USD", stripePriceEnv: "STRIPE_PRICE_OFFICE", limits: { members: 5, storageMb: 2000, "open jobs": 200 } },
  ] as Plan[],
  uploads: {
    maxMb: 20,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "image/png", "image/jpeg"],
  },
};
