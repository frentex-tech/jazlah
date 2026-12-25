"use client";

import { Button, Card, Sheet, Skeleton } from "@jazlah/ui";
import { WarningCircleIcon } from "@jazlah/icons";
import { text } from "@/catalog";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { checkoutCopy } from "@/content/checkout";
import { customer } from "@/content/customer";
import { AddressForm } from "@/features/customer/Addresses";
import { Guard } from "@/features/customer/session";
import type { Locale } from "@/site";
import { CheckoutHeading } from "./CheckoutHeading";
import { CheckoutStickyBar } from "./CheckoutStickyBar";
import { DaySection } from "./DaySection";
import { FulfilmentSection } from "./FulfilmentSection";
import { errorText } from "./helpers";
import { OrderSummary } from "./OrderSummary";
import { PaymentSection } from "./PaymentSection";
import { useCheckout } from "./useCheckout";

export function CheckoutView({ lang }: { lang: Locale }) {
  return (
    <div className="wrap py-s24 pb-s112 md:py-s40 md:pb-s40">
      <Guard lang={lang}>{() => <CheckoutFlow lang={lang} />}</Guard>
    </div>
  );
}

function CheckoutFlow({ lang }: { lang: Locale }) {
  const t = checkoutCopy[lang];
  const ct = customer[lang];
  const c = useCheckout(lang);

  if (c.cartError || c.settingsQuery.error) {
    return (
      <>
        <CheckoutHeading lang={lang} />
        <Card>
          <div role="alert" className="text-center">
            <WarningCircleIcon
              aria-hidden
              size={40}
              className="mx-auto text-danger"
            />
            <h2 className="display mt-s12 text-web-2xl text-ink">
              {errorText(lang, c.cartError || c.settingsQuery.error)}
            </h2>

            <Button
              type="button"
              className={`${BUTTON_QUIET} mt-s16`}
              onClick={() =>
                void (c.cartError ? c.refreshCart() : c.settingsQuery.refetch())
              }
            >
              {t.retry}
            </Button>
          </div>
        </Card>
      </>
    );
  }

  if (c.cartLoading || !c.cart) {
    return (
      <>
        <CheckoutHeading lang={lang} />
        <div className="grid gap-s16" aria-busy="true">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      </>
    );
  }

  if (c.cart.lines.length === 0) {
    return (
      <>
        <CheckoutHeading lang={lang} />
        <Skeleton />
      </>
    );
  }

  const vendorName = text(c.cart.vendor?.name, lang);
  const pickupPoint =
    c.cart.fulfilment?.method === "pickup"
      ? c.cart.fulfilment.pickupPoint
      : null;

  return (
    <>
      <CheckoutHeading lang={lang} vendorName={vendorName} />
      <div className="grid items-start gap-s20 lg:grid-cols-cart lg:gap-s32">
        <div className="grid gap-s16">
          {c.paused && (
            <div
              role="alert"
              className="flex items-start gap-s12 rounded-card border border-primary bg-primary-soft p-s16 text-ink"
            >
              <WarningCircleIcon
                aria-hidden
                size={24}
                className="mt-s4 shrink-0"
              />
              <div>
                <h2 className="display text-web-xl">{t.paused.title}</h2>
                <p className="mt-s4 text-web-sm">{c.pausedMessage}</p>
              </div>
            </div>
          )}

          <FulfilmentSection
            lang={lang}
            offered={c.offered}
            method={c.method}
            onMethodChange={c.setPickedMethod}
            addresses={c.addresses}
            coveredCount={c.covered.length}
            addressesPending={c.addressesQuery.isPending}
            addressesError={!!c.addressesQuery.error}
            onRetryAddresses={() => void c.addressesQuery.refetch()}
            selectedAddress={c.selectedAddress}
            onSelectAddress={c.chooseAddress}
            onAddAddress={() => c.setAddingAddress(true)}
            pickupPoint={pickupPoint}
            disabled={c.placing || c.patchBusy}
          />

          <DaySection
            lang={lang}
            method={c.method}
            selectedAddress={c.selectedAddress}
            days={c.days}
            activeDate={c.activeDate}
            activeSlotId={c.activeSlotId}
            isAdhaCart={c.isAdhaCart}
            adhaCarcasses={c.adhaCarcasses}
            canPickDays={c.canPickDays}
            isPending={c.activeDaysQuery.isPending}
            error={c.activeDaysQuery.error}
            onRetry={() => void c.activeDaysQuery.refetch()}
            patchBusy={c.patchBusy}
            patchError={c.patchError}
            placing={c.placing}
            onChooseDay={(date, slotId) => void c.chooseDay(date, slotId)}
          />

          <PaymentSection
            lang={lang}
            isAdhaCart={c.isAdhaCart}
            isPending={c.paymentMethodsQuery.isPending}
            error={c.paymentMethodsQuery.error}
            onRetry={() => void c.paymentMethodsQuery.refetch()}
            rows={c.rows}
            chosen={c.chosen}
            onSelectPayment={c.selectPayment}
            walletEnabled={c.walletEnabled}
            tender={c.tender}
            useWallet={c.useWallet}
            onToggleWallet={c.updateWalletContribution}
            loyaltyEnabled={c.loyaltyEnabled}
            pointsPending={c.pointsQuery.isPending}
            pointsError={c.pointsQuery.error}
            onRetryPoints={() => void c.pointsQuery.refetch()}
            pointsData={c.pointsData}
            totals={c.totals}
            usePoints={c.usePointsFlag}
            pointsInput={c.pointsInput}
            pointsInputError={c.pointsInputError}
            onTogglePoints={c.togglePoints}
            onChangePoints={c.changePointsInput}
            onBlurPoints={c.blurPointsInput}
            disabled={c.placing || c.redirecting}
          />
        </div>

        <OrderSummary
          lang={lang}
          cart={c.cart}
          totals={c.totals}
          minShortfall={c.minShortfall}
          hasUnavailable={c.hasUnavailable}
          placeError={c.placeError}
          missing={c.missing}
          placing={c.placing}
          redirecting={c.redirecting}
          ready={c.ready}
          onPlaceOrder={() => void c.placeOrder()}
        />
      </div>

      <CheckoutStickyBar
        lang={lang}
        totalHalalas={c.totals.totalAfterPointsHalalas}
        missing={c.missing}
        placing={c.placing}
        redirecting={c.redirecting}
        ready={c.ready}
        onPlaceOrder={() => void c.placeOrder()}
      />

      {c.addingAddress && (
        <Sheet
          label={t.fulfilment.add}
          close={ct.cancel}
          onDismiss={() => c.setAddingAddress(false)}
        >
          <AddressForm
            address={null}
            t={ct}
            inSheet
            close={(saved) => {
              c.setAddingAddress(false);
              if (saved) void c.handleAddressSaved();
            }}
          />
        </Sheet>
      )}
    </>
  );
}
