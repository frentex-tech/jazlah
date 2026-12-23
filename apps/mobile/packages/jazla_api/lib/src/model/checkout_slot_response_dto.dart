//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'checkout_slot_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CheckoutSlotResponseDto {
  /// Returns a new [CheckoutSlotResponseDto] instance.
  CheckoutSlotResponseDto({

    required  this.id,

    required  this.start,

    required  this.end,

    required  this.capacity,

    required  this.remaining,

    required  this.isAvailable,
  });

      /// The slot; send it as `slotId` to PATCH /v1/customer/cart/fulfilment.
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



      /// Carcasses the store takes in the slot.
  @JsonKey(
    
    name: r'capacity',
    required: true,
    includeIfNull: false,
  )


  final int capacity;



      /// Carcasses still free for the store: capacity − booked, never below 0.
  @JsonKey(
    
    name: r'remaining',
    required: true,
    includeIfNull: false,
  )


  final int remaining;



      /// Whether `remaining` covers the cart’s carcasses (the sum of its Adha quantities); false: shown full.
  @JsonKey(
    
    name: r'isAvailable',
    required: true,
    includeIfNull: false,
  )


  final bool isAvailable;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CheckoutSlotResponseDto &&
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

  factory CheckoutSlotResponseDto.fromJson(Map<String, dynamic> json) => _$CheckoutSlotResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CheckoutSlotResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

