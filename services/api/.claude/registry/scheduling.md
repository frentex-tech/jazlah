# Registry: Scheduling

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **SchedulingModule** — `src/modules/scheduling/index.ts` — the scheduling engine and vendor capacity; exports `SchedulingService`, `CapacityService`, `AdhaSlotBookingsService`, the type `AdhaSlotBooked`, `DAY_UNAVAILABLE_REASONS` and the types `AvailableDaysRequest`, `CapacityRequest`, `CheckoutDay`, `PickupTerms`, `SchedulingOrderType`.
- **SchedulingService** — `src/modules/scheduling/scheduling.service.ts` — the frozen interface: `availableDays(request)`, `assertDayAvailable(request, date)` (DAY_FULL, DAY_NOT_AVAILABLE), `pickupTerms(vendorId)`; for the cart, checkout and orders.
- **CapacityService** — `src/modules/scheduling/capacity.service.ts` — `reserve` and `release` a place on a vendor's day inside the order's transaction (atomic conditional update, DAY_FULL; limit: the day's, else the vendor's daily, else the default), `bookingsOf`, `dailyLimitsOf`.
- **VendorCapacityService** — `src/modules/scheduling/vendor-capacity.service.ts` — the admin capacity routes: a vendor's daily limits (`vendor_capacities`) and one day's limits, locked and audited (`src/modules/scheduling/scheduling-audit-actions.constants.ts`); not exported.
- **AdhaSlotBookingsService** — `src/modules/scheduling/adha-slot-bookings.service.ts` — the vendors' Eid al-Adha slot bookings (`adha_slot_bookings`): `bookedOf(slotIds)` (live bookings: total and the largest vendor's, `src/modules/scheduling/adha-slot-booked.type.ts`), `removeEmpty(slotIds)`; for the adha season's save. Reserving comes with checkout.
