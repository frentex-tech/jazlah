//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'campaign_link_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CampaignLinkDto {
  /// Returns a new [CampaignLinkDto] instance.
  CampaignLinkDto({

    required  this.kind,

    required  this.id,
  });

      /// A product page or a category.
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CampaignLinkDtoKindEnum.unknownDefaultOpenApi,
  )


  final CampaignLinkDtoKindEnum kind;



      /// The product or category (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CampaignLinkDto &&
      other.kind == kind &&
      other.id == id;

    @override
    int get hashCode =>
        kind.hashCode +
        id.hashCode;

  factory CampaignLinkDto.fromJson(Map<String, dynamic> json) => _$CampaignLinkDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CampaignLinkDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// A product page or a category.
enum CampaignLinkDtoKindEnum {
    /// A product page or a category.
@JsonValue(r'product')
product(r'product'),
    /// A product page or a category.
@JsonValue(r'category')
category(r'category'),
    /// A product page or a category.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CampaignLinkDtoKindEnum(this.value);

final String value;

@override
String toString() => value;
}


