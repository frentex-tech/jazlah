//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'adha_slot_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaSlotResponseDto {
  /// Returns a new [AdhaSlotResponseDto] instance.
  AdhaSlotResponseDto({

    required  this.id,

    required  this.start,

    required  this.end,

    required  this.capacity,
  });

      /// The slot’s id, kept while its day and start stay.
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



      /// Carcasses each vendor can take in this slot.
  @JsonKey(
    
    name: r'capacity',
    required: true,
    includeIfNull: false,
  )


  final int capacity;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaSlotResponseDto &&
      other.id == id &&
      other.start == start &&
      other.end == end &&
      other.capacity == capacity;

    @override
    int get hashCode =>
        id.hashCode +
        start.hashCode +
        end.hashCode +
        capacity.hashCode;

  factory AdhaSlotResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaSlotResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaSlotResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

