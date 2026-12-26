//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'signed_file_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SignedFileResponseDto {
  /// Returns a new [SignedFileResponseDto] instance.
  SignedFileResponseDto({

    required  this.url,

    required  this.expiresAt,

    required  this.contentType,
  });

      /// The signed URL; fetch it before `expiresAt`.
  @JsonKey(
    
    name: r'url',
    required: true,
    includeIfNull: false,
  )


  final String url;



      /// When the URL stops working (UTC).
  @JsonKey(
    
    name: r'expiresAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime expiresAt;



      /// The file type.
  @JsonKey(
    
    name: r'contentType',
    required: true,
    includeIfNull: false,
  )


  final String contentType;





    @override
    bool operator ==(Object other) => identical(this, other) || other is SignedFileResponseDto &&
      other.url == url &&
      other.expiresAt == expiresAt &&
      other.contentType == contentType;

    @override
    int get hashCode =>
        url.hashCode +
        expiresAt.hashCode +
        contentType.hashCode;

  factory SignedFileResponseDto.fromJson(Map<String, dynamic> json) => _$SignedFileResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$SignedFileResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

