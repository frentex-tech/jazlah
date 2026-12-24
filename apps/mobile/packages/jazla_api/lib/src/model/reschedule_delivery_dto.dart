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

     this.slotId,
  });

      /// New available Riyadh fulfilment day. Only ready or delivery_failed delivery orders. An Eid al-Adha order: a season day.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final DateTime date;



      /// An Eid al-Adha order’s new slot, one of `date`’s (`slots` of GET /v1/admin/orders/{id}/reschedule-days): required for it (ADHA_SLOT_REQUIRED `missing`, `notOnDate`), refused for any other order (`notAdhaCart`). Its own slot again is RESCHEDULE_SAME_DAY.
  @JsonKey(
    
    name: r'slotId',
    required: false,
    includeIfNull: false,
  )


  final String? slotId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RescheduleDeliveryDto &&
      other.date == date &&
      other.slotId == slotId;

    @override
    int get hashCode =>
        date.hashCode +
        slotId.hashCode;

  factory RescheduleDeliveryDto.fromJson(Map<String, dynamic> json) => _$RescheduleDeliveryDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RescheduleDeliveryDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

