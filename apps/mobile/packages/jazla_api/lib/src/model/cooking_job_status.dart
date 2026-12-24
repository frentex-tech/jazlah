//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Where the job is (§3). Labels: بانتظار الإسناد، مُسند للمطبخ، اللحم قيد التجهيز، اللحم في الطريق للمطبخ، استلم المطبخ اللحم، قيد الطبخ، جاهز · طلب المندوب، تم الاستلام، ملغاة.
enum CookingJobStatus {
          /// Where the job is (§3). Labels: بانتظار الإسناد، مُسند للمطبخ، اللحم قيد التجهيز، اللحم في الطريق للمطبخ، استلم المطبخ اللحم، قيد الطبخ، جاهز · طلب المندوب، تم الاستلام، ملغاة.
      @JsonValue(r'unassigned')
      unassigned(r'unassigned'),
          /// Where the job is (§3). Labels: بانتظار الإسناد، مُسند للمطبخ، اللحم قيد التجهيز، اللحم في الطريق للمطبخ، استلم المطبخ اللحم، قيد الطبخ، جاهز · طلب المندوب، تم الاستلام، ملغاة.
      @JsonValue(r'assigned')
      assigned(r'assigned'),
          /// Where the job is (§3). Labels: بانتظار الإسناد، مُسند للمطبخ، اللحم قيد التجهيز، اللحم في الطريق للمطبخ، استلم المطبخ اللحم، قيد الطبخ، جاهز · طلب المندوب، تم الاستلام، ملغاة.
      @JsonValue(r'meat_preparing')
      meatPreparing(r'meat_preparing'),
          /// Where the job is (§3). Labels: بانتظار الإسناد، مُسند للمطبخ، اللحم قيد التجهيز، اللحم في الطريق للمطبخ، استلم المطبخ اللحم، قيد الطبخ، جاهز · طلب المندوب، تم الاستلام، ملغاة.
      @JsonValue(r'meat_sent')
      meatSent(r'meat_sent'),
          /// Where the job is (§3). Labels: بانتظار الإسناد، مُسند للمطبخ، اللحم قيد التجهيز، اللحم في الطريق للمطبخ، استلم المطبخ اللحم، قيد الطبخ، جاهز · طلب المندوب، تم الاستلام، ملغاة.
      @JsonValue(r'received')
      received(r'received'),
          /// Where the job is (§3). Labels: بانتظار الإسناد، مُسند للمطبخ، اللحم قيد التجهيز، اللحم في الطريق للمطبخ، استلم المطبخ اللحم، قيد الطبخ، جاهز · طلب المندوب، تم الاستلام، ملغاة.
      @JsonValue(r'cooking')
      cooking(r'cooking'),
          /// Where the job is (§3). Labels: بانتظار الإسناد، مُسند للمطبخ، اللحم قيد التجهيز، اللحم في الطريق للمطبخ، استلم المطبخ اللحم، قيد الطبخ، جاهز · طلب المندوب، تم الاستلام، ملغاة.
      @JsonValue(r'ready')
      ready(r'ready'),
          /// Where the job is (§3). Labels: بانتظار الإسناد، مُسند للمطبخ، اللحم قيد التجهيز، اللحم في الطريق للمطبخ، استلم المطبخ اللحم، قيد الطبخ، جاهز · طلب المندوب، تم الاستلام، ملغاة.
      @JsonValue(r'picked_up')
      pickedUp(r'picked_up'),
          /// Where the job is (§3). Labels: بانتظار الإسناد، مُسند للمطبخ، اللحم قيد التجهيز، اللحم في الطريق للمطبخ، استلم المطبخ اللحم، قيد الطبخ، جاهز · طلب المندوب، تم الاستلام، ملغاة.
      @JsonValue(r'cancelled')
      cancelled(r'cancelled'),
          /// Where the job is (§3). Labels: بانتظار الإسناد، مُسند للمطبخ، اللحم قيد التجهيز، اللحم في الطريق للمطبخ، استلم المطبخ اللحم، قيد الطبخ، جاهز · طلب المندوب، تم الاستلام، ملغاة.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const CookingJobStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
