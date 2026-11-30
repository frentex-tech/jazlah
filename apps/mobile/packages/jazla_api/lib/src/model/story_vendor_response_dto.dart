//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'story_vendor_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StoryVendorResponseDto {
  /// Returns a new [StoryVendorResponseDto] instance.
  StoryVendorResponseDto({

    required  this.id,

    required  this.name,

    required  this.logoUrl,
  });

      /// The store’s id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The store’s name.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// The store’s logo; null when it has none.
  @JsonKey(
    
    name: r'logoUrl',
    required: true,
    includeIfNull: true,
  )


  final String? logoUrl;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StoryVendorResponseDto &&
      other.id == id &&
      other.name == name &&
      other.logoUrl == logoUrl;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        (logoUrl == null ? 0 : logoUrl.hashCode);

  factory StoryVendorResponseDto.fromJson(Map<String, dynamic> json) => _$StoryVendorResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StoryVendorResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

