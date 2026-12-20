//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cms_link_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'popup_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PopupResponseDto {
  /// Returns a new [PopupResponseDto] instance.
  PopupResponseDto({

    required  this.id,

    required  this.titleAr,

    required  this.titleEn,

    required  this.bodyAr,

    required  this.bodyEn,

    required  this.imageId,

    required  this.imageUrl,

    required  this.link,

    required  this.frequency,

    required  this.audience,

    required  this.startsAt,

    required  this.endsAt,

    required  this.isActive,

    required  this.isLive,

    required  this.createdAt,
  });

      /// The pop-up’s id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Arabic title.
  @JsonKey(
    
    name: r'titleAr',
    required: true,
    includeIfNull: false,
  )


  final String titleAr;



      /// English title.
  @JsonKey(
    
    name: r'titleEn',
    required: true,
    includeIfNull: false,
  )


  final String titleEn;



      /// Arabic text.
  @JsonKey(
    
    name: r'bodyAr',
    required: true,
    includeIfNull: false,
  )


  final String bodyAr;



      /// English text.
  @JsonKey(
    
    name: r'bodyEn',
    required: true,
    includeIfNull: false,
  )


  final String bodyEn;



      /// The image upload; null: text only.
  @JsonKey(
    
    name: r'imageId',
    required: true,
    includeIfNull: true,
  )


  final String? imageId;



      /// The image’s public URL; null without one.
  @JsonKey(
    
    name: r'imageUrl',
    required: true,
    includeIfNull: true,
  )


  final String? imageUrl;



      /// What its button opens; null: it only closes.
  @JsonKey(
    
    name: r'link',
    required: true,
    includeIfNull: true,
  )


  final CmsLinkResponseDto? link;



      /// How often one customer sees it.
  @JsonKey(
    
    name: r'frequency',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PopupResponseDtoFrequencyEnum.unknownDefaultOpenApi,
  )


  final PopupResponseDtoFrequencyEnum frequency;



      /// Who sees it.
  @JsonKey(
    
    name: r'audience',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PopupResponseDtoAudienceEnum.unknownDefaultOpenApi,
  )


  final PopupResponseDtoAudienceEnum audience;



      /// When it starts showing; null: at once.
  @JsonKey(
    
    name: r'startsAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? startsAt;



      /// When it stops showing; null: never.
  @JsonKey(
    
    name: r'endsAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? endsAt;



      /// Switched on.
  @JsonKey(
    
    name: r'isActive',
    required: true,
    includeIfNull: false,
  )


  final bool isActive;



      /// Showing in the app now: switched on and within its dates.
  @JsonKey(
    
    name: r'isLive',
    required: true,
    includeIfNull: false,
  )


  final bool isLive;



      /// When it was created.
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PopupResponseDto &&
      other.id == id &&
      other.titleAr == titleAr &&
      other.titleEn == titleEn &&
      other.bodyAr == bodyAr &&
      other.bodyEn == bodyEn &&
      other.imageId == imageId &&
      other.imageUrl == imageUrl &&
      other.link == link &&
      other.frequency == frequency &&
      other.audience == audience &&
      other.startsAt == startsAt &&
      other.endsAt == endsAt &&
      other.isActive == isActive &&
      other.isLive == isLive &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        titleAr.hashCode +
        titleEn.hashCode +
        bodyAr.hashCode +
        bodyEn.hashCode +
        (imageId == null ? 0 : imageId.hashCode) +
        (imageUrl == null ? 0 : imageUrl.hashCode) +
        (link == null ? 0 : link.hashCode) +
        frequency.hashCode +
        audience.hashCode +
        (startsAt == null ? 0 : startsAt.hashCode) +
        (endsAt == null ? 0 : endsAt.hashCode) +
        isActive.hashCode +
        isLive.hashCode +
        createdAt.hashCode;

  factory PopupResponseDto.fromJson(Map<String, dynamic> json) => _$PopupResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PopupResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// How often one customer sees it.
enum PopupResponseDtoFrequencyEnum {
    /// How often one customer sees it.
@JsonValue(r'once')
once(r'once'),
    /// How often one customer sees it.
@JsonValue(r'daily')
daily(r'daily'),
    /// How often one customer sees it.
@JsonValue(r'every_open')
everyOpen(r'every_open'),
    /// How often one customer sees it.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PopupResponseDtoFrequencyEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Who sees it.
enum PopupResponseDtoAudienceEnum {
    /// Who sees it.
@JsonValue(r'all')
all(r'all'),
    /// Who sees it.
@JsonValue(r'new')
new_(r'new'),
    /// Who sees it.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PopupResponseDtoAudienceEnum(this.value);

final String value;

@override
String toString() => value;
}


