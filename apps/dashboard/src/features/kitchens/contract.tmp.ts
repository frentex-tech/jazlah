// TEMP (KIT-DSH-1 #128): the kitchens contract's shapes (docs/contracts/v11-part3/kitchens.md, #830), copied 1:1 from its
// JSON examples because #126/#127 have no openapi.json yet. Delete this file before the PR is ready: every import moves
// to the generated `Schemas['…']` once the client is generated from the API branch, and the typecheck shows any drift.
// Type-only: the unit tests run under plain node.

export type Bilingual = { ar: string; en: string };
export type Ref = { id: string; name: Bilingual };

// §5.1
export type Dish = { id: string; name: Bilingual; servesPeople: number; costHalalas: number; isActive: boolean; kitchensCount: number; createdAt: string };
export type DishPage = { items: Dish[]; nextCursor: string | null };
export type DishBody = { name: Bilingual; servesPeople: number; costHalalas: number; isActive?: boolean };

// §5.2
export const KITCHEN_STATUSES = ['active', 'paused'] as const;
export type KitchenStatus = (typeof KITCHEN_STATUSES)[number];
export type Kitchen = {
  id: string; name: Bilingual; city: string; address: string; location: { lat: number; lng: number }; phone: string | null;
  zones: Ref[]; dishes: { id: string; name: Bilingual; servesPeople: number; isActive: boolean }[];
  dailyCapacity: number; todayLoad: number; isFullToday: boolean; status: KitchenStatus;
  supervisor: { name: string } | null; usersCount: number; createdAt: string; updatedAt: string;
};
export type KitchenPage = { items: Kitchen[]; nextCursor: string | null };
export type KitchenBody = {
  name: Bilingual; city: string; address: string; location: { lat: number; lng: number }; phone?: string | null;
  zoneIds: string[]; dishIds: string[]; dailyCapacity: number; status?: KitchenStatus;
};

// §5.3
export type KitchenUser = { id: string; name: string; phone: string; isActive: boolean; lastSignInAt: string | null; invitedAt: string };
export type KitchenUserList = { items: KitchenUser[] };

// §3, §5.7
export const JOB_STATUSES = ['unassigned', 'assigned', 'meat_preparing', 'meat_sent', 'received', 'cooking', 'ready', 'picked_up', 'cancelled'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];
export const BOARD_COLUMNS = ['new', 'cooking', 'ready', 'handed_over'] as const;
export type BoardColumn = (typeof BOARD_COLUMNS)[number];
export type JobItem = { dish: Ref; quantity: number; servings: number; notes: string | null };
export type JobTimestamps = {
  assignedAt: string | null; meatPreparingAt: string | null; meatSentAt: string | null; meatReceivedAt: string | null;
  cookingAt: string | null; readyAt: string | null; pickedUpAt: string | null; deliveredAt: string | null; cancelledAt: string | null;
};
export type AdminCookingJob = {
  id: string; orderId: string; orderNumber: string; status: JobStatus; items: JobItem[]; quantity: number; servings: number;
  kitchen: Ref | null; zone: Ref | null; dueAt: string; assignBy: string; assignedBy: 'auto' | 'admin' | null;
  customerNotes: string | null; occasionTypeName: Bilingual | null; vendorName: Bilingual;
  meatCourier: { name: string; phone: string } | null; timestamps: JobTimestamps; lateMinutes: number | null;
};
export type AdminCookingJobPage = { items: AdminCookingJob[]; nextCursor: string | null };
export type CookingSummary = {
  days: { date: string; count: number }[]; date: string;
  kpis: { unassigned: number; meatPreparing: number; atKitchen: number; readyForPickup: number };
  noKitchen: { count: number; assignBy: string | null };
};
export type Candidate = {
  kitchenId: string; name: Bilingual; status: KitchenStatus; remaining: number; servesZone: boolean; cooksDishes: boolean; distanceKm: number | null; available: boolean;
};
export type CandidateList = { items: Candidate[] };
export type MeatSentBody = { courierName: string; courierPhone: string };

// §5.8
export type KitchenMe = { kitchen: { id: string; name: Bilingual; status: KitchenStatus } | null };
export type KitchenJob = {
  id: string; orderNumber: string; status: JobStatus; boardColumn: BoardColumn | null; items: JobItem[]; quantity: number; servings: number;
  dueAt: string; customerNotes: string | null; vendorName: Bilingual; occasionTypeName: Bilingual | null;
  meatCourier: { name: string; phone: string } | null; courier: { name: string; phone: string } | null;
  timestamps: JobTimestamps; lateMinutes: number | null;
};
export type KitchenJobList = { items: KitchenJob[]; counts: { new: number; cooking: number; ready: number; handedOver: number } };
export type KitchenJobPage = { items: KitchenJob[]; nextCursor: string | null };
export const KITCHEN_ACTIONS = ['received', 'cooking', 'start', 'ready', 'request-courier'] as const;
export type KitchenAction = (typeof KITCHEN_ACTIONS)[number];

// §8: the new codes the screens branch on.
export const KITCHEN_CODES = [
  'COOKING_JOB_TRANSITION_NOT_ALLOWED', 'KITCHEN_FULL', 'KITCHEN_PAUSED', 'KITCHEN_ZONE_NOT_SERVED', 'KITCHEN_DISH_NOT_COOKED',
  'KITCHEN_NAME_TAKEN', 'DISH_NAME_TAKEN', 'KITCHEN_ACCESS_ALREADY_HELD', 'STAFF_ALREADY_EXISTS', 'FEATURE_DISABLED',
] as const;
