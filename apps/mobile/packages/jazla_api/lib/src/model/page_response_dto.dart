//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PageResponseDto {
  /// Returns a new [PageResponseDto] instance.
  PageResponseDto({

    required  this.slug,

    required  this.contentAr,

    required  this.contentEn,

    required  this.version,

    required  this.updatedAt,
  });

      /// Which page.
  @JsonKey(
    
    name: r'slug',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PageResponseDtoSlugEnum.unknownDefaultOpenApi,
  )


  final PageResponseDtoSlugEnum slug;



      /// Arabic markdown.
  @JsonKey(
    
    name: r'contentAr',
    required: true,
    includeIfNull: false,
  )


  final String contentAr;



      /// English markdown.
  @JsonKey(
    
    name: r'contentEn',
    required: true,
    includeIfNull: false,
  )


  final String contentEn;



      /// Counts the saves, from 1: a new version means the text changed.
  @JsonKey(
    
    name: r'version',
    required: true,
    includeIfNull: false,
  )


  final int version;



      /// When it was last saved.
  @JsonKey(
    
    name: r'updatedAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime updatedAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PageResponseDto &&
      other.slug == slug &&
      other.contentAr == contentAr &&
      other.contentEn == contentEn &&
      other.version == version &&
      other.updatedAt == updatedAt;

    @override
    int get hashCode =>
        slug.hashCode +
        contentAr.hashCode +
        contentEn.hashCode +
        version.hashCode +
        updatedAt.hashCode;

  factory PageResponseDto.fromJson(Map<String, dynamic> json) => _$PageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Which page.
enum PageResponseDtoSlugEnum {
    /// Which page.
@JsonValue(r'terms')
terms(r'terms'),
    /// Which page.
@JsonValue(r'privacy')
privacy(r'privacy'),
    /// Which page.
@JsonValue(r'faq')
faq(r'faq'),
    /// Which page.
@JsonValue(r'about')
about(r'about'),
    /// Which page.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PageResponseDtoSlugEnum(this.value);

final String value;

@override
String toString() => value;
}


