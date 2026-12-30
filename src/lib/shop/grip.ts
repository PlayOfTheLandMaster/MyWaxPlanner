// What a shop's Grip shows (the owner's rule, 30 December 2026): the customer's
// rating when there is one, NA when the shop put no grip wax on, and a dash when
// it did but nobody has rated it. Pure, so it is tested.

export const NO_GRIP = "NA";

/** Whether the shop waxed the grip zone. Skin care is not a wax; feedback_has_grip() asks a customer about grip by the same rule. */
export const gripWaxed = (technique: string, layers: { zone: string; layer_role: string | null }[]) =>
  technique === "classic" && layers.some((l) => l.zone === "grip" && l.layer_role !== "skin_care");
