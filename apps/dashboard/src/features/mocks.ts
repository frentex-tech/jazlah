// Every feature's in-process mock, for lib/mock-backends.ts only (never import it elsewhere: it would ship the mocks).
export { mockAdminVendors as adminVendors } from './admin-vendors/backend.mock';
export { mockAdminCatalog as adminCatalog } from './catalog/backend.mock';
export { mockCoverage as coverage } from './coverage/backend.mock';
export { mockCoupons as coupons } from './coupons/backend.mock';
export { mockOperations as operations } from './operations/backend.mock';
export { mockVendorCatalog as vendorCatalog } from './catalog/vendor-backend.mock';
export { mockOnboarding as onboarding, mockStorage as storage } from './vendor-onboarding/backend.mock';
export { mockOrders as orders, mockPlaceOrder as placeOrder } from './orders/backend.mock';
export { mockHome as home } from './home/backend.mock';
export { mockStories as stories, mockVendorStories as vendorStories } from './stories/backend.mock';
export { mockFlags as flags } from './flags/backend.mock';
export { mockWallet as wallet } from './wallet/backend.mock';
export { mockComplaints as complaints } from './complaints/backend.mock';
export { mockStaff as staff } from './staff/backend.mock';
export { mockCharity as charity } from './charity/backend.mock';
export { mockLoyalty as loyalty } from './loyalty/backend.mock';
export { mockCustomers as customers } from './customers/backend.mock';
export { mockCampaigns as campaigns } from './campaigns/backend.mock';
