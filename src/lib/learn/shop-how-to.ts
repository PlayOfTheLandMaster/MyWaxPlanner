import type { GuideSection } from "./how-to";

// The shop's own "How to use My Wax Planner" (workflow review 2, item 9): the
// skiers' guide speaks of guided mode, rating and the Team tab, none of which a
// shop has. In the order of a shop's day, in the words on its buttons, and as
// short as the other one. how-to.test.ts holds the length.

export type ShopSection = GuideSection & {
  /** Only for a shop whose account has ski labels. */
  labels?: true;
};

const SHOP_GUIDE: ShopSection[] = [
  {
    id: "day",
    title: "Start the day",
    steps: [
      "On the Today page, tap **Choose tech** and pick who is waxing. Their name goes on each wax job finished on this device today.",
      "Using the same wax all day? Tap **Set Today's Wax**. Choose where most people will ski and the waxes. Every new wax job then starts with them.",
      "Forecast changed? Tap the arrow beside the temperature to read it again.",
    ],
  },
  {
    id: "job",
    title: "Record a wax job",
    steps: [
      "On the Today page, tap **Record a wax job**.",
      "Type the Customer ID, or part of the name, and tap the customer. Someone new? Tap **+ Add a new customer**.",
      "Choose the skis, and check the waxes. Want advice on a layer? Tap Edit, then **Suggest**.",
      "Under More are the date, the temperature they'll ski in, and Glide Finish. Tick Hot Box if you're using it.",
      "Tap **Finish** once the skis are waxed.",
    ],
  },
  {
    id: "later",
    title: "Skis in now, waxed later",
    steps: ["Start the wax job as usual, then tap **Save for later**.", "When you're ready, open it on the Sessions tab, fill in the waxes and tap Finish."],
  },
  {
    id: "label",
    title: "Print the label",
    labels: true,
    steps: [
      "The first time you wax a pair, tap **Print label** after Finish and stick it on the skis. Once is enough: a scan always shows their latest wax job.",
      "Anyone who scans it sees your shop, the waxes, the conditions they were chosen for and who waxed. They see the customer's initials, never the name or your numbers.",
      "Keeping the waxes to yourself? Open the wax job, tap **Change this label** and make them private.",
    ],
  },
  {
    id: "rating",
    title: "The customer's rating",
    labels: true,
    steps: ["After their first day, the customer scans the label and rates the wax. They don't need an account, and can do it once.", "No signal on the trail? They can scan again at home, any time before the skis are next waxed.", "The answer shows on the wax job, in History and in Insights. The Rated column says who has answered."],
  },
  {
    id: "past",
    title: "Find a past wax job",
    steps: [
      "On the History tab, type a Customer ID, a name or a Transaction number under **Find a past wax job**.",
      "Same wax for the next customer? Open the job and tap **Wax the same way again**.",
      "For your records, tap **Download past wax jobs as an Excel file**.",
    ],
  },
];

/** The guide a shop sees: nothing about labels when it has none. */
export const shopGuide = (labels: boolean): GuideSection[] => SHOP_GUIDE.filter((s) => labels || !s.labels);
