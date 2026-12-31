// What a shop's Grip shows (the owner's rule, 31 December 2026): on classic
// skis the customer's rating, or a dash with none, whether or not the shop put
// grip wax on; on skate skis, which have no grip, NA. Pure, so it is tested.

export const NO_GRIP = "NA";

export const takesGrip = (technique: string) => technique === "classic";
