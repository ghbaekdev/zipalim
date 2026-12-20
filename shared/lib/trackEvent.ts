type Gtag = (command: 'event', name: string, params: Record<string, string | number>) => void;

/** GA4로 이벤트를 보낸다. `gtag`는 app/layout.tsx에서 만든다. 개인을 알아볼 수 있는 값은 넣지 않는다. */
export function trackEvent(event: string, params: Record<string, string | number> = {}) {
  (window as { gtag?: Gtag }).gtag?.('event', event, params);
}
