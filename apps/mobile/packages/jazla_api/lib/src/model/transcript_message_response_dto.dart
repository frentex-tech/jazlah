//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/transcript_message_type.dart';
import 'package:jazla_api/src/model/signed_file_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'transcript_message_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class TranscriptMessageResponseDto {
  /// Returns a new [TranscriptMessageResponseDto] instance.
  TranscriptMessageResponseDto({

    required  this.id,

    required  this.senderId,

    required  this.type,

    required  this.body,

    required  this.image,

    required  this.readAt,

    required  this.createdAt,
  });

      /// The message (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Who sent it: one of `participants` (UUID).
  @JsonKey(
    
    name: r'senderId',
    required: true,
    includeIfNull: false,
  )


  final String senderId;



      /// A text or an image message.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: TranscriptMessageType.unknownDefaultOpenApi,
  )


  final TranscriptMessageType type;



      /// Its text; null for an image without one.
  @JsonKey(
    
    name: r'body',
    required: true,
    includeIfNull: true,
  )


  final String? body;



      /// The image as a short-lived signed URL; null for text.
  @JsonKey(
    
    name: r'image',
    required: true,
    includeIfNull: true,
  )


  final SignedFileResponseDto? image;



      /// When the other side read it (UTC); null while unread.
  @JsonKey(
    
    name: r'readAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? readAt;



      /// When it was sent (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is TranscriptMessageResponseDto &&
      other.id == id &&
      other.senderId == senderId &&
      other.type == type &&
      other.body == body &&
      other.image == image &&
      other.readAt == readAt &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        senderId.hashCode +
        type.hashCode +
        (body == null ? 0 : body.hashCode) +
        (image == null ? 0 : image.hashCode) +
        (readAt == null ? 0 : readAt.hashCode) +
        createdAt.hashCode;

  factory TranscriptMessageResponseDto.fromJson(Map<String, dynamic> json) => _$TranscriptMessageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$TranscriptMessageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

