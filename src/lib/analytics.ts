// Google Analytics 4 Integration for Souk-HN
// Replace MEASUREMENT_ID with your real GA4 ID (format: G-XXXXXXXXXX)

export const GA_MEASUREMENT_ID = "G-JV1X7TP21Y";

declare global {
  interface Window {
    dataLayer: any[];
    gtag: (...args: any[]) => void;
  }
}

const isEnabled = () =>
  typeof window !== "undefined" &&
  typeof window.gtag === "function";

/** Track page view (called automatically on route change) */
export const trackPageView = (path: string, title?: string) => {
  if (!isEnabled()) return;
  window.gtag("event", "page_view", {
    page_path: path,
    page_title: title || document.title,
    page_location: window.location.href,
  });
};

/** Generic event tracker */
export const trackEvent = (
  eventName: string,
  params: Record<string, any> = {}
) => {
  if (!isEnabled()) {
    // Dev-mode log so you can see events even before GA is connected
    if (typeof window !== "undefined") {
      console.log("[GA4 dev]", eventName, params);
    }
    return;
  }
  window.gtag("event", eventName, params);
};

// ───────── E-commerce events (GA4 standard) ─────────

export const trackSignUp = (method = "email") =>
  trackEvent("sign_up", { method });

export const trackLogin = (method = "email") =>
  trackEvent("login", { method });

export const trackViewItem = (product: {
  id: string | number;
  name: string;
  price: number;
  category?: string;
}) =>
  trackEvent("view_item", {
    currency: "MAD",
    value: product.price,
    items: [
      {
        item_id: String(product.id),
        item_name: product.name,
        item_category: product.category,
        price: product.price,
        quantity: 1,
      },
    ],
  });

export const trackAddToCart = (product: {
  id: string | number;
  name: string;
  price: number;
  category?: string;
}, quantity = 1) =>
  trackEvent("add_to_cart", {
    currency: "MAD",
    value: product.price * quantity,
    items: [
      {
        item_id: String(product.id),
        item_name: product.name,
        item_category: product.category,
        price: product.price,
        quantity,
      },
    ],
  });

export const trackBeginCheckout = (
  items: Array<{ id: string | number; name: string; price: number; quantity: number }>,
  total: number
) =>
  trackEvent("begin_checkout", {
    currency: "MAD",
    value: total,
    items: items.map((i) => ({
      item_id: String(i.id),
      item_name: i.name,
      price: i.price,
      quantity: i.quantity,
    })),
  });

export const trackPurchase = (params: {
  transaction_id: string;
  value: number;
  shipping?: number;
  tax?: number;
  items: Array<{ id: string | number; name: string; price: number; quantity: number }>;
}) =>
  trackEvent("purchase", {
    transaction_id: params.transaction_id,
    currency: "MAD",
    value: params.value,
    shipping: params.shipping || 0,
    tax: params.tax || 0,
    items: params.items.map((i) => ({
      item_id: String(i.id),
      item_name: i.name,
      price: i.price,
      quantity: i.quantity,
    })),
  });

export const trackSearch = (search_term: string) =>
  trackEvent("search", { search_term });
