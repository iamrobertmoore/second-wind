// power/README.md does not exist yet. These steps follow the product steering
// (the hero case). Replace them with the power README's judge path when it lands.
export const JUDGE_STEPS: { title: string; body: string }[] = [
  {
    title: "Open the repository in Kiro",
    body: "Open the [Second Wind repository](https://github.com/iamrobertmoore/second-wind) in Kiro. Kiro reads the steering files and the specs in `.kiro`.",
  },
  {
    title: "Install the Second Wind power",
    body: "Add the folder named `power` in this repository as a power. It brings the Second Wind tools and skills.",
  },
  {
    title: "Give it the rating plate",
    body: "Use the sample plate photo for the Pioneer PL-225 in `examples/plates`. On a real device, photograph the plate on the back.",
  },
  {
    title: "Ask for the exact variant",
    body: "Ask Kiro which type of PL-225 it is. The plate prints a supply range and an approval mark, not the type letters, so the answer is labelled as inferred from the plate.",
  },
  {
    title: "Ask whether a belt fits",
    body: "Give Kiro the three belt listings. A generic belt that names no model and no part number is rejected by the identity rule, with the manual page. A listing that gives no voltage is shown as unknown, with the evidence missing.",
  },
  {
    title: "Read the repair spec",
    body: "Kiro writes the repair as a spec. It starts with: unplug the device from the mains, and keep it unplugged until reassembly says otherwise.",
  },
  {
    title: "Follow the steps",
    body: "Tick each step as you finish it. The repair ends with a check you can see: the platter turns at 33 1/3 rpm and at 45 rpm, and the matching ring of a 50 Hz strobe disc stands still under mains lighting.",
  },
];
