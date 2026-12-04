//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'reschedule_delivery_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RescheduleDeliveryDto {
  /// Returns a new [RescheduleDeliveryDto] instance.
  RescheduleDeliveryDto({

    required  this.date,
  });

      /// New available Riyadh fulfilment day. Only ready or delivery_failed delivery orders.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final DateTime date;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RescheduleDeliveryDto &&
      other.date == date;

    @override
    int get hashCode =>
        date.hashCode;

  factory RescheduleDeliveryDto.fromJson(Map<String, dynamic> json) => _$RescheduleDeliveryDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RescheduleDeliveryDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

