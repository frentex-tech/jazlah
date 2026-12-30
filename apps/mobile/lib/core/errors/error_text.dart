import 'package:flutter/widgets.dart';

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// The text to show for a failure: the API's translated message, else a local one.
String errorText(BuildContext context, Object error) {
  final l10n = AppLocalizations.of(context);
  final e = ApiError.from(error);
  if (e.code == ApiError.network) return l10n.errorNetwork;
  if (e.isNotImplemented) return l10n.comingSoonTitle;
  if (e.code == 'FEATURE_DISABLED') return l10n.featureUnavailable; // «قريبًا»: the one place a 501 reads
  // ORDERING_PAUSED carries the admin's message (`details.messageAr` / `messageEn`, errors.md).
  if (e.code == 'ORDERING_PAUSED' && e.details is Map) {
    final d = e.details! as Map;
    final m = d[Localizations.localeOf(context).languageCode == 'en' ? 'messageEn' : 'messageAr'];
    if (m is String && m.isNotEmpty) return m;
  }

  return e.message ??
      switch (e.code) {
        'COUPON_NOT_FOUND' => l10n.errCouponNotFound,
        'COUPON_EXPIRED' => l10n.errCouponExpired,
        'COUPON_MIN_ORDER' => l10n.errCouponMinOrder,
        'COUPON_NOT_APPLICABLE' => l10n.errCouponNotApplicable,
        'COUPON_LIMIT_REACHED' => l10n.errCouponLimitReached,
        'ORDERING_PAUSED' => l10n.errOrderingPaused,
        'FULFILMENT_NOT_SUPPORTED' => l10n.errFulfilmentNotSupported,
        'ADDRESS_NOT_COVERED' => l10n.errAddressNotCovered,
        'DAY_FULL' => l10n.errDayFull,
        'PRICE_CHANGED' => l10n.errPriceChanged,
        'ITEM_UNAVAILABLE' => l10n.errItemUnavailable,
        'MIN_ORDER_NOT_MET' => l10n.errMinOrderNotMet,
        'DAY_NOT_AVAILABLE' => l10n.errDayNotAvailable,
        'FULFILMENT_REQUIRED' => l10n.errFulfilmentRequired,
        'CART_EMPTY' => l10n.errCartEmpty,
        'WALLET_INSUFFICIENT' => l10n.errWalletInsufficient,
        'PAYMENT_METHOD_NOT_AVAILABLE' => l10n.errPaymentMethodNotAvailable,
        'PROFILE_INCOMPLETE' => l10n.errProfileIncomplete,
        'ORDER_NOT_PAYABLE' => l10n.errOrderNotPayable,
        'PAYMENT_IN_PROGRESS' => l10n.errPaymentInProgress,
        'OCCASION_QUOTE_EXPIRED' => l10n.occErrQuoteExpired,
        'OCCASION_ACTION_NOT_ALLOWED' => l10n.occErrActionNotAllowed,
        'ADHA_CART_ISOLATED' => l10n.cartIsolatedAdha,
        'ADHA_SLOT_REQUIRED' => l10n.adhaErrSlotRequired,
        'ADHA_CUT_NOT_ALLOWED' => l10n.adhaErrCutNotAllowed,
        'ADHA_COOKING_NOT_ALLOWED' => l10n.adhaErrCookingNotAllowed,
        'ADHA_CANCEL_WINDOW_CLOSED' => l10n.adhaErrCancelWindowClosed,
        'ANIMAL_STATUS_CONFLICT' => l10n.animalErrStatus,
        'ANIMAL_DEPOSIT_EXPIRED' => l10n.animalCancelledExpired,
        'ANIMAL_NOT_LINKABLE' => l10n.animalErrNotLinkable,
        'ANIMAL_OCCASION_COOKED' => l10n.animalErrLinkCooked,
        _ => l10n.errorGeneric,
      };
}
