//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// `needs_quote` «بانتظار التسعير», `quoted` «أُرسل العرض», `accepted` «قُبل العرض», `deposit_paid` «دُفع العربون», `scheduled` «مؤكد», `fulfilled` «تم التسليم», `cancelled` «ملغي», `expired` «انتهى العرض».
enum OccasionRequestStatus {
          /// `needs_quote` «بانتظار التسعير», `quoted` «أُرسل العرض», `accepted` «قُبل العرض», `deposit_paid` «دُفع العربون», `scheduled` «مؤكد», `fulfilled` «تم التسليم», `cancelled` «ملغي», `expired` «انتهى العرض».
      @JsonValue(r'needs_quote')
      needsQuote(r'needs_quote'),
          /// `needs_quote` «بانتظار التسعير», `quoted` «أُرسل العرض», `accepted` «قُبل العرض», `deposit_paid` «دُفع العربون», `scheduled` «مؤكد», `fulfilled` «تم التسليم», `cancelled` «ملغي», `expired` «انتهى العرض».
      @JsonValue(r'quoted')
      quoted(r'quoted'),
          /// `needs_quote` «بانتظار التسعير», `quoted` «أُرسل العرض», `accepted` «قُبل العرض», `deposit_paid` «دُفع العربون», `scheduled` «مؤكد», `fulfilled` «تم التسليم», `cancelled` «ملغي», `expired` «انتهى العرض».
      @JsonValue(r'accepted')
      accepted(r'accepted'),
          /// `needs_quote` «بانتظار التسعير», `quoted` «أُرسل العرض», `accepted` «قُبل العرض», `deposit_paid` «دُفع العربون», `scheduled` «مؤكد», `fulfilled` «تم التسليم», `cancelled` «ملغي», `expired` «انتهى العرض».
      @JsonValue(r'deposit_paid')
      depositPaid(r'deposit_paid'),
          /// `needs_quote` «بانتظار التسعير», `quoted` «أُرسل العرض», `accepted` «قُبل العرض», `deposit_paid` «دُفع العربون», `scheduled` «مؤكد», `fulfilled` «تم التسليم», `cancelled` «ملغي», `expired` «انتهى العرض».
      @JsonValue(r'scheduled')
      scheduled(r'scheduled'),
          /// `needs_quote` «بانتظار التسعير», `quoted` «أُرسل العرض», `accepted` «قُبل العرض», `deposit_paid` «دُفع العربون», `scheduled` «مؤكد», `fulfilled` «تم التسليم», `cancelled` «ملغي», `expired` «انتهى العرض».
      @JsonValue(r'fulfilled')
      fulfilled(r'fulfilled'),
          /// `needs_quote` «بانتظار التسعير», `quoted` «أُرسل العرض», `accepted` «قُبل العرض», `deposit_paid` «دُفع العربون», `scheduled` «مؤكد», `fulfilled` «تم التسليم», `cancelled` «ملغي», `expired` «انتهى العرض».
      @JsonValue(r'cancelled')
      cancelled(r'cancelled'),
          /// `needs_quote` «بانتظار التسعير», `quoted` «أُرسل العرض», `accepted` «قُبل العرض», `deposit_paid` «دُفع العربون», `scheduled` «مؤكد», `fulfilled` «تم التسليم», `cancelled` «ملغي», `expired` «انتهى العرض».
      @JsonValue(r'expired')
      expired(r'expired'),
          /// `needs_quote` «بانتظار التسعير», `quoted` «أُرسل العرض», `accepted` «قُبل العرض», `deposit_paid` «دُفع العربون», `scheduled` «مؤكد», `fulfilled` «تم التسليم», `cancelled` «ملغي», `expired` «انتهى العرض».
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionRequestStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
