"use client";

import {
  Badge,
  Button,
  RadioCard,
  RadioGroup,
  Skeleton,
} from "@jazlah/ui";
import { MapPinIcon, StorefrontIcon, TruckIcon } from "@jazlah/icons";
import { text } from "@/catalog";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { checkoutCopy } from "@/content/checkout";
import type { Locale } from "@/site";
import { CheckoutPart } from "./Steps";
import {
  addressLine,
  addressPlace,
  formatWindow,
  type Address,
  type Cart,
} from "./helpers";
import type { Fulfilment } from "./useCheckout";

type PickupPoint = NonNullable<Cart["fulfilment"]>["pickupPoint"];

export function FulfilmentSection({
  lang,
  offered,
  method,
  onMethodChange,
  addresses,
  coveredCount,
  addressesPending,
  addressesError,
  onRetryAddresses,
  selectedAddress,
  onSelectAddress,
  onAddAddress,
  pickupPoint,
  disabled,
}: {
  lang: Locale;
  offered: Fulfilment[];
  method: Fulfilment | null;
  onMethodChange: (method: Fulfilment) => void;
  addresses: Address[];
  coveredCount: number;
  addressesPending: boolean;
  addressesError: boolean;
  onRetryAddresses: () => void;
  selectedAddress: string | null;
  onSelectAddress: (id: string) => void;
  onAddAddress: () => void;
  pickupPoint: PickupPoint | null;
  disabled: boolean;
}) {
  const t = checkoutCopy[lang];

  return (
    <CheckoutPart number={1} title={t.fulfilment.title} done={method === "pickup" || (method === "delivery" && !!selectedAddress)}>
      {offered.length === 0 ? (
        <p role="alert" className="mt-s12 text-web-sm text-danger">
          {t.fulfilment.addressUnavailable}
        </p>
      ) : (
        <div className="mt-s12">
          <RadioGroup
            label={t.fulfilment.legend}
            labelHidden
            hiddenReason="The section heading names the fulfilment group"
            disabled={disabled}
          >
            <div
              className={
                offered.length > 1
                  ? "grid gap-s8 sm:grid-cols-2"
                  : "grid gap-s8"
              }
            >
              {offered.map((m) => (
                <RadioCard
                  key={m}
                  name="checkout-method"
                  value={m}
                  label={
                    m === "delivery"
                      ? t.fulfilment.delivery
                      : t.fulfilment.pickup
                  }
                  detail={
                    m === "delivery"
                      ? t.fulfilment.deliveryDetail
                      : t.fulfilment.pickupDetail
                  }
                  checked={method === m}
                  disabled={disabled}
                  onChange={() => onMethodChange(m)}
                  trailing={
                    m === "delivery" ? (
                      <TruckIcon aria-hidden size={20} />
                    ) : (
                      <StorefrontIcon aria-hidden size={20} />
                    )
                  }
                />
              ))}
            </div>
          </RadioGroup>
        </div>
      )}

      {method === "delivery" && offered.length > 0 && (
        <div className="mt-s20 border-t border-border pt-s16">
          <div className="flex flex-wrap items-center justify-between gap-s8">
            <h3 className="font-bold text-ink">{t.fulfilment.addressTitle}</h3>
            <Button
              type="button"
              className={`${BUTTON_QUIET} px-s16 py-s8 text-web-sm`}
              onClick={onAddAddress}
            >
              {t.fulfilment.add}
            </Button>
          </div>
          {addressesPending ? (
            <div className="mt-s12 grid gap-s8" aria-busy="true">
              <Skeleton />
              <Skeleton />
            </div>
          ) : addressesError ? (
            <div
              role="alert"
              className="mt-s12 rounded-card border border-danger bg-danger-bg p-s12 text-danger"
            >
              <p className="font-medium">{t.fulfilment.addressErrorTitle}</p>
              <p className="mt-s4 text-web-sm">
                {t.fulfilment.addressErrorBody}
              </p>
              <Button
                type="button"
                className={`${BUTTON_QUIET} mt-s8 px-s16 py-s8 text-web-sm`}
                onClick={onRetryAddresses}
              >
                {t.retry}
              </Button>
            </div>
          ) : addresses.length === 0 ? (
            <div
              role="status"
              className="mt-s12 rounded-control border border-dashed border-border-strong p-s24 text-center"
            >
              <MapPinIcon
                aria-hidden
                size={32}
                className="mx-auto text-primary"
              />
              <p className="mt-s8 font-medium text-ink">
                {t.fulfilment.emptyTitle}
              </p>
              <p className="mt-s4 text-web-sm text-ink-2">
                {t.fulfilment.emptyBody}
              </p>
            </div>
          ) : (
            <>
              {coveredCount === 0 && (
                <p
                  role="alert"
                  className="mt-s12 rounded-card border border-danger bg-danger-bg p-s12 text-web-sm text-danger"
                >
                  {t.fulfilment.noCoveredTitle}. {t.fulfilment.noCoveredBody}
                </p>
              )}
              <div className="mt-s12">
                <RadioGroup
                  label={t.fulfilment.addressLegend}
                  labelHidden
                  hiddenReason="The address heading names the group"
                  disabled={disabled}
                >
                  <div className="grid gap-s8">
                    {addresses.map((a) => (
                      <AddressOption
                        key={a.id}
                        address={a}
                        lang={lang}
                        checked={selectedAddress === a.id}
                        disabled={disabled || !a.isCovered}
                        onChoose={() => onSelectAddress(a.id)}
                      />
                    ))}
                  </div>
                </RadioGroup>
              </div>
            </>
          )}
        </div>
      )}

      {method === "pickup" && offered.length > 0 && (
        <div className="mt-s20 border-t border-border pt-s16">
          <h3 className="font-bold text-ink">{t.fulfilment.pickupTitle}</h3>
          {pickupPoint ? (
            <div className="mt-s8 grid gap-s4 text-web-sm">
              <p className="font-medium text-ink">
                {text(pickupPoint.name, lang)}
              </p>
              {pickupPoint.address && (
                <p className="text-ink-2">{text(pickupPoint.address, lang)}</p>
              )}
              {pickupPoint.phone && (
                <p className="text-ink-2" dir="ltr">
                  {pickupPoint.phone}
                </p>
              )}
              {pickupPoint.hours && (
                <p className="text-ink-2">
                  {formatWindow(lang, pickupPoint.hours)}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-s8 text-web-sm text-ink-2">
              {t.fulfilment.pickupHint}
            </p>
          )}
        </div>
      )}
    </CheckoutPart>
  );
}

function AddressOption({
  address,
  lang,
  checked,
  disabled,
  onChoose,
}: {
  address: Address;
  lang: Locale;
  checked: boolean;
  disabled: boolean;
  onChoose: () => void;
}) {
  const t = checkoutCopy[lang];
  const line = addressLine(address, lang);
  return (
    <RadioCard
      name="checkout-address"
      value={address.id}
      label={address.label}
      detail={line || addressPlace(address, lang)}
      error={!address.isCovered ? t.fulfilment.outsideReason : undefined}
      checked={checked}
      disabled={disabled}
      onChange={onChoose}
      trailing={
        !address.isCovered ? (
          <Badge>{t.fulfilment.outside}</Badge>
        ) : address.isDefault ? (
          <Badge>{t.fulfilment.default}</Badge>
        ) : undefined
      }
    />
  );
}
