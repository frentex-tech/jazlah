//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/page_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'page_list_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PageListResponseDto {
  /// Returns a new [PageListResponseDto] instance.
  PageListResponseDto({

    required  this.items,
  });

      /// The pages that exist; a slug missing here has not been written.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<PageResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PageListResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory PageListResponseDto.fromJson(Map<String, dynamic> json) => _$PageListResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PageListResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

