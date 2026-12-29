//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cancel_my_visit_booking_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CancelMyVisitBookingDto {
  /// Returns a new [CancelMyVisitBookingDto] instance.
  CancelMyVisitBookingDto({

     this.reason,
  });

      /// Why, up to 300 characters; trimmed.
  @JsonKey(
    
    name: r'reason',
    required: false,
    includeIfNull: false,
  )


  final String? reason;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CancelMyVisitBookingDto &&
      other.reason == reason;

    @override
    int get hashCode =>
        reason.hashCode;

  factory CancelMyVisitBookingDto.fromJson(Map<String, dynamic> json) => _$CancelMyVisitBookingDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CancelMyVisitBookingDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

