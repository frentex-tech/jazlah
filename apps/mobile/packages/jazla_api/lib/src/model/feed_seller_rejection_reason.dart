//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Why (§3.5); the app shows its label to the applicant.
enum FeedSellerRejectionReason {
          /// Why (§3.5); the app shows its label to the applicant.
      @JsonValue(r'incomplete_info')
      incompleteInfo(r'incomplete_info'),
          /// Why (§3.5); the app shows its label to the applicant.
      @JsonValue(r'invalid_registration')
      invalidRegistration(r'invalid_registration'),
          /// Why (§3.5); the app shows its label to the applicant.
      @JsonValue(r'not_feed_business')
      notFeedBusiness(r'not_feed_business'),
          /// Why (§3.5); the app shows its label to the applicant.
      @JsonValue(r'other')
      other(r'other'),
          /// Why (§3.5); the app shows its label to the applicant.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedSellerRejectionReason(this.value);

  final String value;

  @override
  String toString() => value;
}
