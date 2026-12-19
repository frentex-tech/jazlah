//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/banner_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'banner_list_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class BannerListResponseDto {
  /// Returns a new [BannerListResponseDto] instance.
  BannerListResponseDto({

    required  this.items,
  });

      /// The banners, lowest `sortOrder` first.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<BannerResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is BannerListResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory BannerListResponseDto.fromJson(Map<String, dynamic> json) => _$BannerListResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$BannerListResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

