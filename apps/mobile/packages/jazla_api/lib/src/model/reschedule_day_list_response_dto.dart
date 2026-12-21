//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/checkout_day_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'reschedule_day_list_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RescheduleDayListResponseDto {
  /// Returns a new [RescheduleDayListResponseDto] instance.
  RescheduleDayListResponseDto({

    required  this.items,
  });

      /// The days in date order, the order’s current day left out; an unavailable day has `reason`.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<CheckoutDayResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RescheduleDayListResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory RescheduleDayListResponseDto.fromJson(Map<String, dynamic> json) => _$RescheduleDayListResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RescheduleDayListResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

