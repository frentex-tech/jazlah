//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cancel_vendor_visit_booking_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CancelVendorVisitBookingDto {
  /// Returns a new [CancelVendorVisitBookingDto] instance.
  CancelVendorVisitBookingDto({

    required  this.reason,
  });

      /// Why, 2 to 300 characters; trimmed. The customer sees it.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  )


  final String reason;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CancelVendorVisitBookingDto &&
      other.reason == reason;

    @override
    int get hashCode =>
        reason.hashCode;

  factory CancelVendorVisitBookingDto.fromJson(Map<String, dynamic> json) => _$CancelVendorVisitBookingDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CancelVendorVisitBookingDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

