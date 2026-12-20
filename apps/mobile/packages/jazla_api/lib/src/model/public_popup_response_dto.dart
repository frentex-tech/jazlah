//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cms_link_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_popup_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicPopupResponseDto {
  /// Returns a new [PublicPopupResponseDto] instance.
  PublicPopupResponseDto({

    required  this.id,

    required  this.titleAr,

    required  this.titleEn,

    required  this.bodyAr,

    required  this.bodyEn,

    required  this.imageUrl,

    required  this.link,

    required  this.frequency,
  });

      /// The pop-up’s id: report it seen with it.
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



      /// The image’s public URL; null: text only.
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



      /// For a guest, the app keeps what was seen on the device: once, once a Riyadh day, or every open.
  @JsonKey(
    
    name: r'frequency',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PublicPopupResponseDtoFrequencyEnum.unknownDefaultOpenApi,
  )


  final PublicPopupResponseDtoFrequencyEnum frequency;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicPopupResponseDto &&
      other.id == id &&
      other.titleAr == titleAr &&
      other.titleEn == titleEn &&
      other.bodyAr == bodyAr &&
      other.bodyEn == bodyEn &&
      other.imageUrl == imageUrl &&
      other.link == link &&
      other.frequency == frequency;

    @override
    int get hashCode =>
        id.hashCode +
        titleAr.hashCode +
        titleEn.hashCode +
        bodyAr.hashCode +
        bodyEn.hashCode +
        (imageUrl == null ? 0 : imageUrl.hashCode) +
        (link == null ? 0 : link.hashCode) +
        frequency.hashCode;

  factory PublicPopupResponseDto.fromJson(Map<String, dynamic> json) => _$PublicPopupResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicPopupResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// For a guest, the app keeps what was seen on the device: once, once a Riyadh day, or every open.
enum PublicPopupResponseDtoFrequencyEnum {
    /// For a guest, the app keeps what was seen on the device: once, once a Riyadh day, or every open.
@JsonValue(r'once')
once(r'once'),
    /// For a guest, the app keeps what was seen on the device: once, once a Riyadh day, or every open.
@JsonValue(r'daily')
daily(r'daily'),
    /// For a guest, the app keeps what was seen on the device: once, once a Riyadh day, or every open.
@JsonValue(r'every_open')
everyOpen(r'every_open'),
    /// For a guest, the app keeps what was seen on the device: once, once a Riyadh day, or every open.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PublicPopupResponseDtoFrequencyEnum(this.value);

final String value;

@override
String toString() => value;
}


