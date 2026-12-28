/**
 * The tags of the OpenAPI document: one per module and audience, so the Swagger page
 * reads as a menu and each generated client has one class per tag (`Customer
 * addresses` becomes `CustomerAddressesApi`). Every operation has exactly one, given
 * with `@ApiTags(API_TAGS.<key>.name)` on its controller or method; the document lists
 * them in this order with their descriptions (buildOpenApiDocument).
 *
 * A new controller uses the tag of its module and audience, or adds one here. Renaming
 * a tag renames a class in every generated client.
 */
export const API_TAGS = {
  customerNotifications: {
    name: 'Customer notifications',
    description:
      'Customer devices and durable transactional notification inbox.',
  },
  publicAuth: {
    name: 'Public auth',
    description:
      'Sign-in with a phone number and a code sent by SMS, token refresh and sign-out. Public: called before the app has a token. Every app (customer, vendor, kitchen, admin) signs in here, naming its audience.',
  },
  publicCatalog: {
    name: 'Public catalog',
    description:
      'Categories and published products, for browsing before or after sign-in. Public.',
  },
  publicVendors: {
    name: 'Public vendors',
    description: 'Active vendors (stores) as customers see them. Public.',
  },
  publicCoverage: {
    name: 'Public coverage',
    description:
      'Whether we deliver to a point on the map (the active coverage zones). Public.',
  },
  publicStories: {
    name: 'Public stories',
    description:
      'The approved pickup stories, newest first, for the home row and the stories screen. Public.',
  },
  publicCharity: {
    name: 'Public charity',
    description:
      'Sahm Al-Khair charity sacrifices and the shares left in each. Public.',
  },
  publicOccasions: {
    name: 'Public occasions',
    description:
      'The occasion types (wedding, aqiqah…) an occasion request can be for. Public.',
  },
  publicFeed: {
    name: 'Public feed',
    description:
      'The feed marketplace: feed types, cities, listings (filters and the nearest sort) and the buy-request board. Public.',
  },
  customerAccount: {
    name: 'Customer account',
    description:
      'The signed-in customer: who they are, signing out everywhere, and deleting the account. Customer app.',
  },
  customerFeed: {
    name: 'Customer feed',
    description:
      'The feed marketplace for a signed-in customer: seller status and application, my listings, my buy requests, responding, listing and request details. Customer app.',
  },
  customerProfile: {
    name: 'Customer profile',
    description:
      'The customer profile (name, email, language) and marketing consent. Customer app.',
  },
  customerAddresses: {
    name: 'Customer addresses',
    description:
      'The customer saved delivery addresses: at most ten, exactly one default. Customer app.',
  },
  customerVendorApplications: {
    name: 'Customer vendor applications',
    description:
      'A customer applying to sell on the platform, and following the application. Customer app.',
  },
  customerMedia: {
    name: 'Customer media',
    description:
      'File uploads by a customer (vendor application documents). Customer app.',
  },
  vendorAccount: {
    name: 'Vendor account',
    description:
      'The signed-in vendor user and signing out everywhere. Vendor dashboard.',
  },
  vendorProfile: {
    name: 'Vendor profile',
    description: 'The vendor own store profile. Vendor dashboard.',
  },
  vendorProducts: {
    name: 'Vendor products',
    description:
      'The vendor own products: drafts, review, edits, prices, availability and fulfilment. Vendor dashboard.',
  },
  vendorStories: {
    name: 'Vendor stories',
    description:
      'A store’s stories about its offers, and its own stories with their review. Vendor dashboard. Behind `features.vendorStories`.',
  },
  vendorCatalogLists: {
    name: 'Vendor catalog lists',
    description:
      'The active meat types, cutting styles and "without" items a product can choose, and the cutting and packaging pairs it cannot combine, for the product form. Vendor dashboard.',
  },
  vendorMedia: {
    name: 'Vendor media',
    description: 'File uploads by a vendor (product images). Vendor dashboard.',
  },
  kitchenAccount: {
    name: 'Kitchen account',
    description:
      'The signed-in kitchen user and signing out everywhere. Kitchen dashboard.',
  },
  kitchenJobs: {
    name: 'Kitchen jobs',
    description:
      'The kitchen board (KIT-API-2): the kitchen’s cooking jobs, the finished ones, and its steps (meat received, cooking, ready, request a courier). Behind the kitchens feature. Kitchen dashboard.',
  },
  adminAccount: {
    name: 'Admin account',
    description:
      'The signed-in admin and signing out everywhere. Admin dashboard.',
  },
  adminVendorApplications: {
    name: 'Admin vendor applications',
    description:
      'Reviewing vendor applications: list, read, approve, reject. Admin dashboard.',
  },
  adminVendors: {
    name: 'Admin vendors',
    description:
      'Managing vendors: list, read, suspend, reinstate, edit the profile and the commission. Admin dashboard.',
  },
  adminCatalogLists: {
    name: 'Admin catalog lists',
    description:
      'The reference lists products are built from (categories, meat types, cutting styles, exclusion items) and the cutting and packaging pairs that cannot be combined. Admin dashboard.',
  },
  adminProducts: {
    name: 'Admin products',
    description:
      'Every vendor product: review (approve, reject), direct edits, the platform vendor own products, prices, availability and fulfilment. Admin dashboard.',
  },
  adminDishes: {
    name: 'Admin dishes',
    description:
      'The dishes kitchens cook (KIT-API-1): list, read, add, edit, switch off. Cooked products and cook options name them. Admin dashboard, kitchens area.',
  },
  adminProductChangeRequests: {
    name: 'Admin product change requests',
    description:
      'Edits of published products waiting for review: list, approve, reject. Admin dashboard.',
  },
  adminMedia: {
    name: 'Admin media',
    description:
      'File uploads by an admin (images of the platform vendor products). Admin dashboard.',
  },
  adminCoverageZones: {
    name: 'Admin coverage zones',
    description:
      'The delivery areas, drawn as polygons on the map: list, read, create, edit, switch on or off, delete. Admin dashboard.',
  },
  adminKitchens: {
    name: 'Admin kitchens',
    description:
      'The contracted kitchens (zones served, dishes cooked, daily capacity, pause) and the users of their panel. Behind the kitchens feature. Admin dashboard.',
  },
  adminCookingJobs: {
    name: 'Admin cooking jobs',
    description:
      'The cooking jobs of cooking orders (KIT-API-2): the day’s jobs and KPIs, the kitchens that can take one, assigning a kitchen and sending the meat. Behind the kitchens feature. Admin dashboard, kitchens area.',
  },
  publicSettings: {
    name: 'Public settings',
    description:
      'What the apps need of the operations settings: delivery window, minimum order, delivery fee, cash on delivery, the pause. Public.',
  },
  customerCart: {
    name: 'Customer cart',
    description:
      'The cart, kept on the server: one store, lines, coupon, fulfilment and totals. Customer app.',
  },
  customerScheduling: {
    name: 'Customer scheduling',
    description:
      'The days the cart can be delivered or picked up. Customer app.',
  },
  customerCheckout: {
    name: 'Customer checkout',
    description:
      'Payment methods, placing the cart as an order, and paying an unpaid order again. Customer app.',
  },
  customerOrders: {
    name: 'Customer orders',
    description: 'The customer’s orders and their detail. Customer app.',
  },
  customerWallet: {
    name: 'Customer wallet',
    description: 'The wallet balance and its history. Customer app.',
  },
  customerStories: {
    name: 'Customer stories',
    description:
      'Posting a pickup story for a received order, and the customer’s own stories. Customer app.',
  },
  customerCharity: {
    name: 'Customer charity',
    description:
      'Buying Sahm Al-Khair shares with an intention, and the customer’s contributions with their proof. Customer app.',
  },
  customerOccasions: {
    name: 'Customer occasions',
    description:
      'Occasion requests (ذبائح المناسبات): the products, days and windows, the estimate, sending a request, the customer’s requests, accepting a quote, asking for a change and cancelling. Customer app.',
  },
  customerAnimals: {
    name: 'Customer animals',
    description:
      'Reserved animals (مواشيّ) chosen during a farm visit: the list and detail, paying the deposit, cancelling, the days, options and price of the slaughter, scheduling it as an order, and linking it to an occasion request. Behind the visits feature. Customer app.',
  },
  customerChat: {
    name: 'Customer chat',
    description:
      'Chat between a feed buyer and seller (المحادثات): opening a conversation, the list and unread badge, messages (sent over REST), reading, and blocking users. Customer app.',
  },
  customerLoyalty: {
    name: 'Customer loyalty',
    description:
      'The loyalty points balance, its rules and its history. Customer app.',
  },
  vendorOrders: {
    name: 'Vendor orders',
    description:
      'The vendor’s orders: list, detail, status moves. Vendor dashboard.',
  },
  adminOrders: {
    name: 'Admin orders',
    description:
      'Every order: list, detail, status moves, the cash-on-delivery review. Admin dashboard.',
  },
  vendorAnimals: {
    name: 'Vendor animals',
    description:
      'Reserved animals registered from a farm visit: the carcass products for the form, registering, the list and detail, cancelling. Behind the visits feature. Vendor dashboard.',
  },
  vendorDashboard: {
    name: 'Vendor dashboard',
    description:
      'The vendor dashboard home: the store’s own orders, sales and deliveries today against yesterday, and over the last days. Vendor dashboard.',
  },
  adminDashboard: {
    name: 'Admin dashboard',
    description:
      'The admin dashboard home: orders, sales and deliveries of every store today against yesterday and over the last days, the best-selling stores, what needs attention. Admin dashboard.',
  },
  adminOperationsSettings: {
    name: 'Admin operations settings',
    description:
      'Delivery window, cut-offs, closed days, capacity, minimum order, fees, cash on delivery and the pause. Admin dashboard.',
  },
  vendorSchedule: {
    name: 'Vendor schedule',
    description:
      'The store’s own working days and orders a day, and one day closed or opened. Vendor dashboard.',
  },
  adminVendorCapacity: {
    name: 'Admin vendor capacity',
    description:
      'Each vendor’s daily capacity and one day’s limits. Admin dashboard.',
  },
  adminCoupons: {
    name: 'Admin coupons',
    description:
      'Coupons: list, create, change, switch off, usage. Admin dashboard.',
  },
  adminStories: {
    name: 'Admin stories',
    description:
      'Pickup stories: the review queue, approve and reject. Admin dashboard.',
  },
  adminCharity: {
    name: 'Admin charity',
    description:
      'Sahm Al-Khair batches, executing them with proof, contributions, the report and the settings. Admin dashboard.',
  },
  adminOccasions: {
    name: 'Admin occasions',
    description:
      'Occasion requests: the queue and counts, the detail, quoting and rejecting, and the occasion settings. Admin dashboard.',
  },
  adminFeed: {
    name: 'Admin feed',
    description: 'Feed types and the feed settings. Admin dashboard.',
  },
  adminLoyalty: {
    name: 'Admin loyalty',
    description:
      'Loyalty rules, the programme summary, customers’ points and audited adjustments. Admin dashboard.',
  },
  adminWallets: {
    name: 'Admin wallets',
    description:
      'Customers’ wallet balances and audited credits or debits. Admin dashboard.',
  },
  adminFinance: {
    name: 'Admin finance',
    description:
      'Vendor balances, the vendor ledger, weekly payouts (mark paid) and the finance reports: sales, VAT, cash on delivery. Admin dashboard.',
  },
  vendorEarnings: {
    name: 'Vendor earnings',
    description:
      'The vendor’s earnings: sales, Jazlah’s commission, the balance, ledger entries and payouts. Vendor dashboard.',
  },
  webhooksPayments: {
    name: 'Webhooks payments',
    description:
      'Events from payment providers. Called by the providers, never by the apps.',
  },
  health: {
    name: 'Health',
    description:
      'Liveness and readiness probes for the load balancer and monitoring. Not for the apps.',
  },
  adminDelivery: {
    name: 'Admin delivery',
    description:
      'Shipments, manual couriers, rescheduling and COD reconciliation.',
  },
  vendorDelivery: {
    name: 'Vendor delivery',
    description: 'Own shipments and manual courier operations.',
  },
  customerComplaints: {
    name: 'Customer complaints',
    description:
      'Complaints about received orders and their answers. Customer app.',
  },
  adminComplaints: {
    name: 'Admin complaints',
    description:
      'The complaints queue: assign, escalate, resolve with a refund, reject. Admin dashboard.',
  },
  customerRatings: {
    name: 'Customer ratings',
    description:
      'Rating a received order: the order, the store and the delivery. Customer app.',
  },
  publicReviews: {
    name: 'Public reviews',
    description:
      'A store’s and a product’s reviews and average stars. Customer app.',
  },
  adminRatings: {
    name: 'Admin ratings',
    description:
      'Ratings moderation: hide or show an offensive comment. Admin dashboard.',
  },
  adminStaff: {
    name: 'Admin staff',
    description: 'Staff accounts and roles with permissions. Admin dashboard.',
  },
  adminAuditLog: {
    name: 'Admin audit log',
    description: 'Every audited action, filtered. Admin dashboard.',
  },
  adminCustomers: {
    name: 'Admin customers',
    description:
      'Customers, their detail, blocking and unblocking. Admin dashboard.',
  },
  adminCampaigns: {
    name: 'Admin campaigns',
    description:
      'Marketing push campaigns to customer segments. Admin dashboard.',
  },
  adminCms: {
    name: 'Admin content',
    description:
      'Home banners, pop-ups and the static pages, scheduled in Riyadh time. Admin dashboard.',
  },
  customerCms: {
    name: 'Customer content',
    description:
      'The pop-ups due for the signed-in customer and reporting one seen. Customer app.',
  },
  publicCms: {
    name: 'Public content',
    description:
      'The banners and pop-ups showing now, and the static pages. Customer app.',
  },
  adminAdha: {
    name: 'Admin adha',
    description:
      'The Eid al-Adha season: its days, slots and capacities, activating it, and the cutting styles its days offer. Admin dashboard.',
  },
  publicAdha: {
    name: 'Public adha',
    description:
      'The active Eid al-Adha season and its booking phase, for the seasonal banner and theme. Customer app.',
  },
  customerReports: {
    name: 'Customer reports',
    description:
      'Reporting a feed listing, a buy request or a conversation (الإبلاغ). Customer app.',
  },
  adminFeedModeration: {
    name: 'Admin feed moderation',
    description:
      'The feed moderation desk: seller applications, listings and buy requests, reports with the audited chat transcript, and feed bans. Admin dashboard.',
  },
  publicVisits: {
    name: 'Public visits',
    description:
      'Farm visits (زيارات المزارع): the vendors offering visits and their bookable slots. Public.',
  },
  customerVisits: {
    name: 'Customer visits',
    description:
      'Farm visits: booking a slot, paying the visit fee, the customer’s bookings and cancelling. Customer app.',
  },
  vendorVisits: {
    name: 'Vendor visits',
    description:
      'Farm visits: the store’s visit settings, slot overrides, calendar and bookings (check-in, no-show, cancel). Vendor dashboard.',
  },
  adminVisits: {
    name: 'Admin visits',
    description:
      'Farm visits: the visit settings, each vendor’s visit switch and every booking. Admin dashboard.',
  },
} as const satisfies Record<
  string,
  Readonly<{ name: string; description: string }>
>;
