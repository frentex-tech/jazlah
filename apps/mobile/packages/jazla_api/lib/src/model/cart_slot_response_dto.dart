//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cart_slot_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CartSlotResponseDto {
  /// Returns a new [CartSlotResponseDto] instance.
  CartSlotResponseDto({

    required  this.id,

    required  this.start,

    required  this.end,
  });

      /// The slot.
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





    @override
    bool operator ==(Object other) => identical(this, other) || other is CartSlotResponseDto &&
      other.id == id &&
      other.start == start &&
      other.end == end;

    @override
    int get hashCode =>
        id.hashCode +
        start.hashCode +
        end.hashCode;

  factory CartSlotResponseDto.fromJson(Map<String, dynamic> json) => _$CartSlotResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CartSlotResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

