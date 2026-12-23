//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'order_adha_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderAdhaResponseDto {
  /// Returns a new [OrderAdhaResponseDto] instance.
  OrderAdhaResponseDto({

    required  this.slotId,

    required  this.slotStart,

    required  this.slotEnd,

    required  this.cancelUntil,
  });

      /// The season slot the order holds (UUID).
  @JsonKey(
    
    name: r'slotId',
    required: true,
    includeIfNull: false,
  )


  final String slotId;



      /// The slot’s start, `HH:mm`, Riyadh time.
  @JsonKey(
    
    name: r'slotStart',
    required: true,
    includeIfNull: false,
  )


  final String slotStart;



      /// The slot’s end, `HH:mm`, Riyadh time.
  @JsonKey(
    
    name: r'slotEnd',
    required: true,
    includeIfNull: false,
  )


  final String slotEnd;



      /// Until when the customer may cancel (UTC): the slot’s start on the order’s day, Riyadh, minus the season’s `cancelUntilHoursBefore`. Customer app: show «يمكنك الإلغاء حتى {cancelUntil formatted}». After it, cancelling is ADHA_CANCEL_WINDOW_CLOSED and `canCancel` is false.
  @JsonKey(
    
    name: r'cancelUntil',
    required: true,
    includeIfNull: false,
  )


  final DateTime cancelUntil;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OrderAdhaResponseDto &&
      other.slotId == slotId &&
      other.slotStart == slotStart &&
      other.slotEnd == slotEnd &&
      other.cancelUntil == cancelUntil;

    @override
    int get hashCode =>
        slotId.hashCode +
        slotStart.hashCode +
        slotEnd.hashCode +
        cancelUntil.hashCode;

  factory OrderAdhaResponseDto.fromJson(Map<String, dynamic> json) => _$OrderAdhaResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OrderAdhaResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

