// The old "buy 2, get 1 free mystery set" promotion has been retired and
// replaced by the 10%-off offer (see lib/offer.ts). Older orders in the
// database may still contain a free mystery line item with this sentinel
// product id — it is NOT a real product, so stock updates must skip it.
export const MYSTERY_PRODUCT_ID = "MYSTERY";
