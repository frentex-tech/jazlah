//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cms_link_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_popup_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreatePopupDto {
  /// Returns a new [CreatePopupDto] instance.
  CreatePopupDto({

    required  this.titleAr,

    required  this.titleEn,

    required  this.bodyAr,

    required  this.bodyEn,

     this.imageId,

     this.link,

     this.frequency,

     this.audience,

     this.startsAt,

     this.endsAt,

     this.isActive = true,
  });

      /// Arabic title, 1 to 80 characters after trimming.
  @JsonKey(
    
    name: r'titleAr',
    required: true,
    includeIfNull: false,
  )


  final String titleAr;



      /// English title, 1 to 80 characters after trimming.
  @JsonKey(
    
    name: r'titleEn',
    required: true,
    includeIfNull: false,
  )


  final String titleEn;



      /// Arabic text, 1 to 500 characters after trimming.
  @JsonKey(
    
    name: r'bodyAr',
    required: true,
    includeIfNull: false,
  )


  final String bodyAr;



      /// English text, 1 to 500 characters after trimming.
  @JsonKey(
    
    name: r'bodyEn',
    required: true,
    includeIfNull: false,
  )


  final String bodyEn;



      /// An image: a confirmed `cms.image` upload. Null or left out: text only.
  @JsonKey(
    
    name: r'imageId',
    required: false,
    includeIfNull: false,
  )


  final String? imageId;



      /// What its button opens; left out or null: it only closes.
  @JsonKey(
    
    name: r'link',
    required: false,
    includeIfNull: false,
  )


  final CmsLinkDto? link;



      /// Left out: once. once: one time per customer; daily: once a Riyadh day; every_open: each time the app opens.
  @JsonKey(
    
    name: r'frequency',
    required: false,
    includeIfNull: false,
  unknownEnumValue: CreatePopupDtoFrequencyEnum.unknownDefaultOpenApi,
  )


  final CreatePopupDtoFrequencyEnum? frequency;



      /// Left out: all. all, or new: customers who have not placed an order yet (and guests).
  @JsonKey(
    
    name: r'audience',
    required: false,
    includeIfNull: false,
  unknownEnumValue: CreatePopupDtoAudienceEnum.unknownDefaultOpenApi,
  )


  final CreatePopupDtoAudienceEnum? audience;



      /// When it starts showing (UTC). Null or left out: now.
  @JsonKey(
    
    name: r'startsAt',
    required: false,
    includeIfNull: false,
  )


  final DateTime? startsAt;



      /// When it stops showing (UTC), after `startsAt`. Null or left out: until switched off.
  @JsonKey(
    
    name: r'endsAt',
    required: false,
    includeIfNull: false,
  )


  final DateTime? endsAt;



      /// Switched on; off hides it whatever the dates.
  @JsonKey(
    defaultValue: true,
    name: r'isActive',
    required: false,
    includeIfNull: false,
  )


  final bool? isActive;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreatePopupDto &&
      other.titleAr == titleAr &&
      other.titleEn == titleEn &&
      other.bodyAr == bodyAr &&
      other.bodyEn == bodyEn &&
      other.imageId == imageId &&
      other.link == link &&
      other.frequency == frequency &&
      other.audience == audience &&
      other.startsAt == startsAt &&
      other.endsAt == endsAt &&
      other.isActive == isActive;

    @override
    int get hashCode =>
        titleAr.hashCode +
        titleEn.hashCode +
        bodyAr.hashCode +
        bodyEn.hashCode +
        (imageId == null ? 0 : imageId.hashCode) +
        (link == null ? 0 : link.hashCode) +
        frequency.hashCode +
        audience.hashCode +
        (startsAt == null ? 0 : startsAt.hashCode) +
        (endsAt == null ? 0 : endsAt.hashCode) +
        isActive.hashCode;

  factory CreatePopupDto.fromJson(Map<String, dynamic> json) => _$CreatePopupDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreatePopupDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Left out: once. once: one time per customer; daily: once a Riyadh day; every_open: each time the app opens.
enum CreatePopupDtoFrequencyEnum {
    /// Left out: once. once: one time per customer; daily: once a Riyadh day; every_open: each time the app opens.
@JsonValue(r'once')
once(r'once'),
    /// Left out: once. once: one time per customer; daily: once a Riyadh day; every_open: each time the app opens.
@JsonValue(r'daily')
daily(r'daily'),
    /// Left out: once. once: one time per customer; daily: once a Riyadh day; every_open: each time the app opens.
@JsonValue(r'every_open')
everyOpen(r'every_open'),
    /// Left out: once. once: one time per customer; daily: once a Riyadh day; every_open: each time the app opens.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CreatePopupDtoFrequencyEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Left out: all. all, or new: customers who have not placed an order yet (and guests).
enum CreatePopupDtoAudienceEnum {
    /// Left out: all. all, or new: customers who have not placed an order yet (and guests).
@JsonValue(r'all')
all(r'all'),
    /// Left out: all. all, or new: customers who have not placed an order yet (and guests).
@JsonValue(r'new')
new_(r'new'),
    /// Left out: all. all, or new: customers who have not placed an order yet (and guests).
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CreatePopupDtoAudienceEnum(this.value);

final String value;

@override
String toString() => value;
}


