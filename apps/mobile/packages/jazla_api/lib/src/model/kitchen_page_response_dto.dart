//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/kitchen_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenPageResponseDto {
  /// Returns a new [KitchenPageResponseDto] instance.
  KitchenPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The kitchens of this page, by Arabic name; empty when none.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<KitchenResponseDto> items;



      /// Send as `cursor` for the next page; null on the last page.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory KitchenPageResponseDto.fromJson(Map<String, dynamic> json) => _$KitchenPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

