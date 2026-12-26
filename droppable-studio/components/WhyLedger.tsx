/* The case for AI as three tall columns under hairlines: the figure anchors
   each one, the old way is struck through beneath it. */
const ROWS = [
  {
    tag: "Budget",
    metric: "−60%",
    unit: "typical production cost",
    struck: "Crew, studio, models, reshoots.",
    claim: "One AI campaign costs less than one day on a traditional set.",
  },
  {
    tag: "Speed",
    metric: "72h",
    unit: "concept to delivery",
    struck: "Months of pre-production.",
    claim:
      "From brief to final cut in days, so you launch while the trend is still alive.",
  },
  {
    tag: "Re-hook",
    metric: "∞",
    unit: "hook variations",
    struck: "One ad, one shot at attention.",
    claim:
      "We regenerate endless hook variations from a single master and re-capture the feed until it converts.",
  },
];

export default function WhyLedger() {
  return (
    <section className="why why--cols" id="why">
      <div className="wide">
        <h2 className="rv">Traditional production is obsolete.</h2>
        <div className="figs">
          {ROWS.map((row) => (
            <div className="fig rv" key={row.tag}>
              <p className="fig-tag">
                {row.tag}
                <span>{row.unit}</span>
              </p>
              <b className="fig-num">{row.metric}</b>
              <p className="fig-claim">
                <s>{row.struck}</s> {row.claim}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
