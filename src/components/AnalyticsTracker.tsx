import { usePageTracking } from "@/hooks/usePageTracking";

/** Mount inside <BrowserRouter> to auto-track GA4 page views */
const AnalyticsTracker = () => {
  usePageTracking();
  return null;
};

export default AnalyticsTracker;
