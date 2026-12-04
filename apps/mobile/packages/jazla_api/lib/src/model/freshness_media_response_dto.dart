//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'freshness_media_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FreshnessMediaResponseDto {
  /// Returns a new [FreshnessMediaResponseDto] instance.
  FreshnessMediaResponseDto({

    required  this.id,

    required  this.url,

    required  this.contentType,
  });

      /// Confirmed private proof file.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Short-lived private download URL, issued only after order authorization.
  @JsonKey(
    
    name: r'url',
    required: true,
    includeIfNull: false,
  )


  final String url;



      /// Verified media type.
  @JsonKey(
    
    name: r'contentType',
    required: true,
    includeIfNull: true,
  )


  final String? contentType;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FreshnessMediaResponseDto &&
      other.id == id &&
      other.url == url &&
      other.contentType == contentType;

    @override
    int get hashCode =>
        id.hashCode +
        url.hashCode +
        (contentType == null ? 0 : contentType.hashCode);

  factory FreshnessMediaResponseDto.fromJson(Map<String, dynamic> json) => _$FreshnessMediaResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FreshnessMediaResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

