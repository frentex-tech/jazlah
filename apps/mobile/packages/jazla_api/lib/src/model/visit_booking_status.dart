//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// «بانتظار الدفع» `pending_payment`, «مؤكدة» `booked`, «تم الحضور» `checked_in`, «تمت الزيارة» `completed`, «ملغاة» `cancelled`, «لم يحضر» `no_show`, «انتهت مهلة الدفع» `expired`.
enum VisitBookingStatus {
          /// «بانتظار الدفع» `pending_payment`, «مؤكدة» `booked`, «تم الحضور» `checked_in`, «تمت الزيارة» `completed`, «ملغاة» `cancelled`, «لم يحضر» `no_show`, «انتهت مهلة الدفع» `expired`.
      @JsonValue(r'pending_payment')
      pendingPayment(r'pending_payment'),
          /// «بانتظار الدفع» `pending_payment`, «مؤكدة» `booked`, «تم الحضور» `checked_in`, «تمت الزيارة» `completed`, «ملغاة» `cancelled`, «لم يحضر» `no_show`, «انتهت مهلة الدفع» `expired`.
      @JsonValue(r'booked')
      booked(r'booked'),
          /// «بانتظار الدفع» `pending_payment`, «مؤكدة» `booked`, «تم الحضور» `checked_in`, «تمت الزيارة» `completed`, «ملغاة» `cancelled`, «لم يحضر» `no_show`, «انتهت مهلة الدفع» `expired`.
      @JsonValue(r'checked_in')
      checkedIn(r'checked_in'),
          /// «بانتظار الدفع» `pending_payment`, «مؤكدة» `booked`, «تم الحضور» `checked_in`, «تمت الزيارة» `completed`, «ملغاة» `cancelled`, «لم يحضر» `no_show`, «انتهت مهلة الدفع» `expired`.
      @JsonValue(r'completed')
      completed(r'completed'),
          /// «بانتظار الدفع» `pending_payment`, «مؤكدة» `booked`, «تم الحضور» `checked_in`, «تمت الزيارة» `completed`, «ملغاة» `cancelled`, «لم يحضر» `no_show`, «انتهت مهلة الدفع» `expired`.
      @JsonValue(r'cancelled')
      cancelled(r'cancelled'),
          /// «بانتظار الدفع» `pending_payment`, «مؤكدة» `booked`, «تم الحضور» `checked_in`, «تمت الزيارة» `completed`, «ملغاة» `cancelled`, «لم يحضر» `no_show`, «انتهت مهلة الدفع» `expired`.
      @JsonValue(r'no_show')
      noShow(r'no_show'),
          /// «بانتظار الدفع» `pending_payment`, «مؤكدة» `booked`, «تم الحضور» `checked_in`, «تمت الزيارة» `completed`, «ملغاة» `cancelled`, «لم يحضر» `no_show`, «انتهت مهلة الدفع» `expired`.
      @JsonValue(r'expired')
      expired(r'expired'),
          /// «بانتظار الدفع» `pending_payment`, «مؤكدة» `booked`, «تم الحضور» `checked_in`, «تمت الزيارة» `completed`, «ملغاة» `cancelled`, «لم يحضر» `no_show`, «انتهت مهلة الدفع» `expired`.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const VisitBookingStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
