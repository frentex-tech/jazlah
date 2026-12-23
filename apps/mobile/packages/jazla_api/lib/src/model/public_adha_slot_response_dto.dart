//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'public_adha_slot_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicAdhaSlotResponseDto {
  /// Returns a new [PublicAdhaSlotResponseDto] instance.
  PublicAdhaSlotResponseDto({

    required  this.start,

    required  this.end,
  });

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
    bool operator ==(Object other) => identical(this, other) || other is PublicAdhaSlotResponseDto &&
      other.start == start &&
      other.end == end;

    @override
    int get hashCode =>
        start.hashCode +
        end.hashCode;

  factory PublicAdhaSlotResponseDto.fromJson(Map<String, dynamic> json) => _$PublicAdhaSlotResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicAdhaSlotResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

