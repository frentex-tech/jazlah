//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/admin_feed_type_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_feed_types_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminFeedTypesResponseDto {
  /// Returns a new [AdminFeedTypesResponseDto] instance.
  AdminFeedTypesResponseDto({

    required  this.items,
  });

      /// By `sortOrder`, then the Arabic name.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<AdminFeedTypeResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminFeedTypesResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory AdminFeedTypesResponseDto.fromJson(Map<String, dynamic> json) => _$AdminFeedTypesResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminFeedTypesResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

