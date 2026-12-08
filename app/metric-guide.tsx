export function MetricGuide() {
  return (
    <details className="metric-guide">
      <summary>New to stocks? Understand these numbers</summary>
      <div className="metric-guide-content">
        <p>
          These numbers describe past market data. They can help explain what happened, but they cannot tell you what a stock will do next.
        </p>
        <dl>
          <div>
            <dt>Share price</dt>
            <dd>The quoted cost for one share. A share price by itself does not tell you whether a company is expensive or a good investment.</dd>
          </div>
          <div>
            <dt>Daily move</dt>
            <dd>How much the share price changed, as a percentage, compared with the previous close. It describes one day and can change quickly.</dd>
          </div>
          <div>
            <dt>Annualized return</dt>
            <dd>
              The historical growth rate expressed as an average compounded pace per year over the period shown. For example, 10% annualized means $100 would grow to about $110 over one year at that same pace. It does not mean the stock gained 10% every year or will do so in the future.
            </dd>
          </div>
          <div>
            <dt>Annualized volatility</dt>
            <dd>
              A measure of how much the stock&apos;s monthly returns varied, scaled to a year. Higher volatility means a bumpier history, not a higher chance of loss or a prediction of which direction the price will move.
            </dd>
          </div>
          <div>
            <dt>Maximum sampled drawdown</dt>
            <dd>
              The biggest fall from an earlier high to a later low in the historical data. A drawdown of −30% means the price fell about $30 for each $100 at that earlier high. This app samples monthly prices, so a larger drop between samples may be missed.
            </dd>
          </div>
          <div>
            <dt>Estimated value and scenarios</dt>
            <dd>
              An illustration of how an amount might change if a past return pattern continued. The conservative and upside scenarios adjust that past return using historical volatility. These are examples, not forecasts, guarantees, or trading prices.
            </dd>
          </div>
          <div>
            <dt>Historical risk profile</dt>
            <dd>
              A simple label based on past return, volatility, and drawdown. It is not a full assessment of the company, your finances, or the possibility of future loss.
            </dd>
          </div>
          <div>
            <dt>Quote source and history</dt>
            <dd>
              Yahoo Finance prices may be delayed or unavailable. A “SAMPLE” label means the displayed price is illustrative, not a live quote. Monthly observations are the historical data points used in the calculations.
            </dd>
          </div>
        </dl>
      </div>
    </details>
  );
}
