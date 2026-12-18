//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'charity_proof_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CharityProofResponseDto {
  /// Returns a new [CharityProofResponseDto] instance.
  CharityProofResponseDto({

    required  this.kind,

    required  this.url,
  });

      /// `photo` or `video` (MP4): how to show `url`.
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CharityProofResponseDtoKindEnum.unknownDefaultOpenApi,
  )


  final CharityProofResponseDtoKindEnum kind;



      /// The file, at a stable URL.
  @JsonKey(
    
    name: r'url',
    required: true,
    includeIfNull: false,
  )


  final String url;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CharityProofResponseDto &&
      other.kind == kind &&
      other.url == url;

    @override
    int get hashCode =>
        kind.hashCode +
        url.hashCode;

  factory CharityProofResponseDto.fromJson(Map<String, dynamic> json) => _$CharityProofResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CharityProofResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `photo` or `video` (MP4): how to show `url`.
enum CharityProofResponseDtoKindEnum {
    /// `photo` or `video` (MP4): how to show `url`.
@JsonValue(r'photo')
photo(r'photo'),
    /// `photo` or `video` (MP4): how to show `url`.
@JsonValue(r'video')
video(r'video'),
    /// `photo` or `video` (MP4): how to show `url`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CharityProofResponseDtoKindEnum(this.value);

final String value;

@override
String toString() => value;
}


