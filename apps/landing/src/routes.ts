import type { paths } from "@jazlah/api-client";
type Contract = {
  [P in keyof paths]: Exclude<
    {
      [M in keyof paths[P]]: paths[P][M] extends { responses: unknown }
        ? M
        : never;
    }[keyof paths[P]],
    undefined
  >;
};
export const routes = {
  "/v1/customer/feed/listings": ["get"],
  "/v1/customer/feed/listings/{id}": ["get"],
  "/v1/customer/feed/buy-requests": ["get"],
  "/v1/customer/feed/buy-requests/{id}": ["get"],
  "/v1/public/settings/client": ["get"],
  "/v1/public/auth/otp/request": ["post"],
  "/v1/public/auth/otp/verify": ["post"],
  "/v1/public/auth/logout": ["post"],
  "/v1/public/coverage/check": ["get"],
  "/v1/public/coverage/cities": ["get"],
  "/v1/customer/me": ["get", "delete"],
  "/v1/customer/profile": ["patch"],
  "/v1/customer/profile/marketing-consent": ["put"],
  "/v1/customer/addresses": ["get", "post"],
  "/v1/customer/addresses/{id}": ["get", "patch", "delete"],
  "/v1/customer/addresses/{id}/default": ["post"],
  "/v1/customer/cart": ["get", "delete"],
  "/v1/customer/cart/items": ["post"],
  "/v1/customer/cart/items/{id}": ["patch", "delete"],
  "/v1/customer/cart/merge": ["post"],
  "/v1/customer/cart/coupon": ["post", "delete"],
  "/v1/customer/cart/fulfilment": ["patch"],
  "/v1/customer/checkout/days": ["get"],
  "/v1/customer/checkout/payment-methods": ["get"],
  "/v1/customer/orders": ["get", "post"],
  "/v1/customer/orders/{id}": ["get"],
  "/v1/customer/orders/{id}/cancel": ["post"],
  "/v1/customer/orders/{id}/cancellation-quote": ["get"],
  "/v1/customer/orders/{id}/complaints": ["post"],
  "/v1/customer/orders/{id}/payments": ["post"],
  "/v1/customer/orders/{id}/rating": ["get", "post"],
  "/v1/customer/complaints": ["get"],
  "/v1/customer/complaints/{id}": ["get"],
  "/v1/customer/wallet": ["get"],
  "/v1/customer/wallet/transactions": ["get"],
  "/v1/customer/points": ["get"],
  "/v1/customer/points/transactions": ["get"],
  "/v1/customer/charity/contributions": ["get", "post"],
  "/v1/customer/charity/contributions/{id}": ["get"],
  "/v1/customer/stories": ["get", "post"],
  "/v1/customer/media/uploads": ["post"],
  "/v1/customer/media/{id}/confirm": ["post"],
  "/v1/customer/cms/popups": ["get"],
  "/v1/customer/cms/popups/{id}/seen": ["post"],
  "/v1/public/stories/{id}/views": ["post"],
  "/v1/customer/notifications": ["get"],
  "/v1/customer/notifications/unread-count": ["get"],
  "/v1/customer/notifications/read-all": ["post"],
  "/v1/customer/notifications/{id}/read": ["post"],
  "/v1/customer/occasions/products": ["get"],
  "/v1/customer/occasions/availability": ["get"],
  "/v1/customer/occasions/estimate": ["post"],
  "/v1/customer/occasions": ["get", "post"],
  "/v1/customer/occasions/{id}": ["get"],
  "/v1/customer/occasions/{id}/accept-quote": ["post"],
  "/v1/customer/occasions/{id}/request-change": ["post"],
  "/v1/customer/occasions/{id}/cancel": ["post"],
  "/v1/customer/occasions/{id}/pay": ["post"],
  "/v1/customer/occasions/{id}/balance-cod": ["post"],
} as const satisfies { [P in keyof Contract]?: readonly Contract[P][] };
export const localPath = (path: keyof typeof routes) =>
  path.replace(/^\/v1\/(public|customer)/, "/bff");
