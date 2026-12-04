//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/notification_data_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'notification_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class NotificationResponseDto {
  /// Returns a new [NotificationResponseDto] instance.
  NotificationResponseDto({

    required  this.id,

    required  this.type,

    required  this.titleAr,

    required  this.titleEn,

    required  this.bodyAr,

    required  this.bodyEn,

    required  this.data,

    required  this.readAt,

    required  this.createdAt,
  });

      /// Inbox entry id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Stable transactional event type.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  )


  final String type;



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



      /// Arabic message.
  @JsonKey(
    
    name: r'bodyAr',
    required: true,
    includeIfNull: false,
  )


  final String bodyAr;



      /// English message.
  @JsonKey(
    
    name: r'bodyEn',
    required: true,
    includeIfNull: false,
  )


  final String bodyEn;



      /// Allowlisted navigation data without PII.
  @JsonKey(
    
    name: r'data',
    required: true,
    includeIfNull: false,
  )


  final NotificationDataDto data;



      /// UTC read timestamp, null until read.
  @JsonKey(
    
    name: r'readAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? readAt;



      /// UTC creation timestamp.
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is NotificationResponseDto &&
      other.id == id &&
      other.type == type &&
      other.titleAr == titleAr &&
      other.titleEn == titleEn &&
      other.bodyAr == bodyAr &&
      other.bodyEn == bodyEn &&
      other.data == data &&
      other.readAt == readAt &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        type.hashCode +
        titleAr.hashCode +
        titleEn.hashCode +
        bodyAr.hashCode +
        bodyEn.hashCode +
        data.hashCode +
        (readAt == null ? 0 : readAt.hashCode) +
        createdAt.hashCode;

  factory NotificationResponseDto.fromJson(Map<String, dynamic> json) => _$NotificationResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$NotificationResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

