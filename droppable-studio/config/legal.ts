/**
 * Who the data controller is, used by /privacy-policy and /cookie-policy.
 * TODO before launch: fill in `address` and `vat` (Italian law requires the
 * VAT number / P.IVA on a business website). Empty values are not rendered.
 */
export const LEGAL = {
  controller: "Lorenzo Giuffrida, trading as Droppable Studio",
  email: "lorenzogiuffrida64@gmail.com",
  address: "",
  vat: "",
  /* bump together with POLICY_VERSION in public/ds.js: changing it asks
     every visitor for consent again */
  policyVersion: "2026-12-09",
  updated: "December 9, 2026",
} as const;
