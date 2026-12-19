//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/public_banner_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_banner_list_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicBannerListResponseDto {
  /// Returns a new [PublicBannerListResponseDto] instance.
  PublicBannerListResponseDto({

    required  this.items,
  });

      /// In display order; empty: hide the banner row.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<PublicBannerResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicBannerListResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory PublicBannerListResponseDto.fromJson(Map<String, dynamic> json) => _$PublicBannerListResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicBannerListResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

