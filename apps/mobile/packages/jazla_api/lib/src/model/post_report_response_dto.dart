//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_report_status.dart';
import 'package:jazla_api/src/model/feed_report_reason.dart';
import 'package:jazla_api/src/model/feed_report_target_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'post_report_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PostReportResponseDto {
  /// Returns a new [PostReportResponseDto] instance.
  PostReportResponseDto({

    required  this.id,

    required  this.number,

    required  this.targetType,

    required  this.reason,

    required  this.status,

    required  this.createdAt,
  });

      /// The report (UUID); open it with the report detail.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The report number, shown as `#2041`.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final int number;



      /// What was reported: the post itself, or a conversation about it.
  @JsonKey(
    
    name: r'targetType',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedReportTargetType.unknownDefaultOpenApi,
  )


  final FeedReportTargetType targetType;



      /// Why.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedReportReason.unknownDefaultOpenApi,
  )


  final FeedReportReason reason;



      /// Its status now.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedReportStatus.unknownDefaultOpenApi,
  )


  final FeedReportStatus status;



      /// When it was made (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PostReportResponseDto &&
      other.id == id &&
      other.number == number &&
      other.targetType == targetType &&
      other.reason == reason &&
      other.status == status &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        targetType.hashCode +
        reason.hashCode +
        status.hashCode +
        createdAt.hashCode;

  factory PostReportResponseDto.fromJson(Map<String, dynamic> json) => _$PostReportResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PostReportResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

