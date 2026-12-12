/**
 * Hand-off between the inline loading screen (index.html) and React.
 * The inline loader owns the visuals and its own failsafe timer; React
 * only signals when the hero is actually ready to be revealed.
 */
type CCXLoaderApi = { finish: () => void };

export function finishPortfolioLoading(): void {
  const w = window as unknown as { CCXLoader?: CCXLoaderApi };
  w.CCXLoader?.finish();
}
