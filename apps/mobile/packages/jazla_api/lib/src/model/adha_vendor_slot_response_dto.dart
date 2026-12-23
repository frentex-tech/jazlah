//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'adha_vendor_slot_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaVendorSlotResponseDto {
  /// Returns a new [AdhaVendorSlotResponseDto] instance.
  AdhaVendorSlotResponseDto({

    required  this.id,

    required  this.start,

    required  this.end,

    required  this.capacity,

    required  this.remaining,

    required  this.isAvailable,
  });

      /// The slot (UUID): send it as `slotId` when choosing the day.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Start, Riyadh `HH:mm`.
  @JsonKey(
    
    name: r'start',
    required: true,
    includeIfNull: false,
  )


  final String start;



      /// End, Riyadh `HH:mm`.
  @JsonKey(
    
    name: r'end',
    required: true,
    includeIfNull: false,
  )


  final String end;



      /// Carcasses the vendor takes in this slot.
  @JsonKey(
    
    name: r'capacity',
    required: true,
    includeIfNull: false,
  )


  final int capacity;



      /// Carcasses left for the vendor: capacity − booked (orders not cancelled; an unpaid order past its expiry released), never below 0.
  @JsonKey(
    
    name: r'remaining',
    required: true,
    includeIfNull: false,
  )


  final int remaining;



      /// False when `remaining` is 0.
  @JsonKey(
    
    name: r'isAvailable',
    required: true,
    includeIfNull: false,
  )


  final bool isAvailable;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaVendorSlotResponseDto &&
      other.id == id &&
      other.start == start &&
      other.end == end &&
      other.capacity == capacity &&
      other.remaining == remaining &&
      other.isAvailable == isAvailable;

    @override
    int get hashCode =>
        id.hashCode +
        start.hashCode +
        end.hashCode +
        capacity.hashCode +
        remaining.hashCode +
        isAvailable.hashCode;

  factory AdhaVendorSlotResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaVendorSlotResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaVendorSlotResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

