//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/charity_sacrifice_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'charity_sacrifice_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CharitySacrificePageResponseDto {
  /// Returns a new [CharitySacrificePageResponseDto] instance.
  CharitySacrificePageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The sacrifices on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<CharitySacrificeResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CharitySacrificePageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory CharitySacrificePageResponseDto.fromJson(Map<String, dynamic> json) => _$CharitySacrificePageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CharitySacrificePageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

