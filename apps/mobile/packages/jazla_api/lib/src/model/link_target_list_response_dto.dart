//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/link_target_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'link_target_list_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class LinkTargetListResponseDto {
  /// Returns a new [LinkTargetListResponseDto] instance.
  LinkTargetListResponseDto({

    required  this.items,
  });

      /// Newest first for products and stores, display order for categories.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<LinkTargetResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is LinkTargetListResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory LinkTargetListResponseDto.fromJson(Map<String, dynamic> json) => _$LinkTargetListResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$LinkTargetListResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

