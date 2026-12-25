//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'chat_message_image_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ChatMessageImageResponseDto {
  /// Returns a new [ChatMessageImageResponseDto] instance.
  ChatMessageImageResponseDto({

    required  this.url,

    required  this.expiresAt,

    required  this.contentType,
  });

      /// Signed GET URL; past `expiresAt` (or on a 403) re-read `GET …/messages/:messageId`. Cache the image by message id, not by URL.
  @JsonKey(
    
    name: r'url',
    required: true,
    includeIfNull: false,
  )


  final String url;



      /// When the URL stops working.
  @JsonKey(
    
    name: r'expiresAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? expiresAt;



      /// The file’s type.
  @JsonKey(
    
    name: r'contentType',
    required: true,
    includeIfNull: false,
  )


  final String contentType;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ChatMessageImageResponseDto &&
      other.url == url &&
      other.expiresAt == expiresAt &&
      other.contentType == contentType;

    @override
    int get hashCode =>
        url.hashCode +
        (expiresAt == null ? 0 : expiresAt.hashCode) +
        contentType.hashCode;

  factory ChatMessageImageResponseDto.fromJson(Map<String, dynamic> json) => _$ChatMessageImageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ChatMessageImageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

