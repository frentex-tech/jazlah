//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_type_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'feed_types_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedTypesResponseDto {
  /// Returns a new [FeedTypesResponseDto] instance.
  FeedTypesResponseDto({

    required  this.items,
  });

      /// By `sortOrder`, then the Arabic name.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<FeedTypeResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedTypesResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory FeedTypesResponseDto.fromJson(Map<String, dynamic> json) => _$FeedTypesResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedTypesResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

