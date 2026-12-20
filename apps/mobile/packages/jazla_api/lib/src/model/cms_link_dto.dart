//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cms_link_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CmsLinkDto {
  /// Returns a new [CmsLinkDto] instance.
  CmsLinkDto({

    required  this.kind,

     this.id,

     this.url,
  });

      /// product, category or store (send `id`); url (send `url`); occasions, visits or feed (the app’s own screens, nothing else).
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CmsLinkDtoKindEnum.unknownDefaultOpenApi,
  )


  final CmsLinkDtoKindEnum kind;



      /// The product, category or store (UUID). Only with those kinds.
  @JsonKey(
    
    name: r'id',
    required: false,
    includeIfNull: false,
  )


  final String? id;



      /// An https web page. Only with kind `url`.
  @JsonKey(
    
    name: r'url',
    required: false,
    includeIfNull: false,
  )


  final String? url;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CmsLinkDto &&
      other.kind == kind &&
      other.id == id &&
      other.url == url;

    @override
    int get hashCode =>
        kind.hashCode +
        id.hashCode +
        url.hashCode;

  factory CmsLinkDto.fromJson(Map<String, dynamic> json) => _$CmsLinkDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CmsLinkDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// product, category or store (send `id`); url (send `url`); occasions, visits or feed (the app’s own screens, nothing else).
enum CmsLinkDtoKindEnum {
    /// product, category or store (send `id`); url (send `url`); occasions, visits or feed (the app’s own screens, nothing else).
@JsonValue(r'product')
product(r'product'),
    /// product, category or store (send `id`); url (send `url`); occasions, visits or feed (the app’s own screens, nothing else).
@JsonValue(r'category')
category(r'category'),
    /// product, category or store (send `id`); url (send `url`); occasions, visits or feed (the app’s own screens, nothing else).
@JsonValue(r'store')
store(r'store'),
    /// product, category or store (send `id`); url (send `url`); occasions, visits or feed (the app’s own screens, nothing else).
@JsonValue(r'url')
url(r'url'),
    /// product, category or store (send `id`); url (send `url`); occasions, visits or feed (the app’s own screens, nothing else).
@JsonValue(r'occasions')
occasions(r'occasions'),
    /// product, category or store (send `id`); url (send `url`); occasions, visits or feed (the app’s own screens, nothing else).
@JsonValue(r'visits')
visits(r'visits'),
    /// product, category or store (send `id`); url (send `url`); occasions, visits or feed (the app’s own screens, nothing else).
@JsonValue(r'feed')
feed(r'feed'),
    /// product, category or store (send `id`); url (send `url`); occasions, visits or feed (the app’s own screens, nothing else).
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CmsLinkDtoKindEnum(this.value);

final String value;

@override
String toString() => value;
}


