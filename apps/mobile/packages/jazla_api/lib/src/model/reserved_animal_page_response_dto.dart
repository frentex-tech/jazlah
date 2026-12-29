//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/reserved_animal_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'reserved_animal_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReservedAnimalPageResponseDto {
  /// Returns a new [ReservedAnimalPageResponseDto] instance.
  ReservedAnimalPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The animals on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<ReservedAnimalResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReservedAnimalPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory ReservedAnimalPageResponseDto.fromJson(Map<String, dynamic> json) => _$ReservedAnimalPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReservedAnimalPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

