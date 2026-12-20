//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cms_link_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CmsLinkResponseDto {
  /// Returns a new [CmsLinkResponseDto] instance.
  CmsLinkResponseDto({

    required  this.kind,

    required  this.id,

    required  this.url,
  });

      /// Open the product, category or store `id`, the web page `url`, or the app’s occasions, visits or feed screen.
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CmsLinkResponseDtoKindEnum.unknownDefaultOpenApi,
  )


  final CmsLinkResponseDtoKindEnum kind;



      /// The product, category or store; null for other kinds.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: true,
  )


  final String? id;



      /// The https web page; null for other kinds.
  @JsonKey(
    
    name: r'url',
    required: true,
    includeIfNull: true,
  )


  final String? url;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CmsLinkResponseDto &&
      other.kind == kind &&
      other.id == id &&
      other.url == url;

    @override
    int get hashCode =>
        kind.hashCode +
        (id == null ? 0 : id.hashCode) +
        (url == null ? 0 : url.hashCode);

  factory CmsLinkResponseDto.fromJson(Map<String, dynamic> json) => _$CmsLinkResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CmsLinkResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Open the product, category or store `id`, the web page `url`, or the app’s occasions, visits or feed screen.
enum CmsLinkResponseDtoKindEnum {
    /// Open the product, category or store `id`, the web page `url`, or the app’s occasions, visits or feed screen.
@JsonValue(r'product')
product(r'product'),
    /// Open the product, category or store `id`, the web page `url`, or the app’s occasions, visits or feed screen.
@JsonValue(r'category')
category(r'category'),
    /// Open the product, category or store `id`, the web page `url`, or the app’s occasions, visits or feed screen.
@JsonValue(r'store')
store(r'store'),
    /// Open the product, category or store `id`, the web page `url`, or the app’s occasions, visits or feed screen.
@JsonValue(r'url')
url(r'url'),
    /// Open the product, category or store `id`, the web page `url`, or the app’s occasions, visits or feed screen.
@JsonValue(r'occasions')
occasions(r'occasions'),
    /// Open the product, category or store `id`, the web page `url`, or the app’s occasions, visits or feed screen.
@JsonValue(r'visits')
visits(r'visits'),
    /// Open the product, category or store `id`, the web page `url`, or the app’s occasions, visits or feed screen.
@JsonValue(r'feed')
feed(r'feed'),
    /// Open the product, category or store `id`, the web page `url`, or the app’s occasions, visits or feed screen.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CmsLinkResponseDtoKindEnum(this.value);

final String value;

@override
String toString() => value;
}


