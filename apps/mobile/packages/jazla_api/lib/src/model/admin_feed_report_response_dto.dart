//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_report_status.dart';
import 'package:jazla_api/src/model/report_context_response_dto.dart';
import 'package:jazla_api/src/model/reported_user_response_dto.dart';
import 'package:jazla_api/src/model/moderation_user_response_dto.dart';
import 'package:jazla_api/src/model/feed_report_reason.dart';
import 'package:jazla_api/src/model/feed_report_target_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_feed_report_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminFeedReportResponseDto {
  /// Returns a new [AdminFeedReportResponseDto] instance.
  AdminFeedReportResponseDto({

    required  this.id,

    required  this.number,

    required  this.status,

    required  this.targetType,

    required  this.reason,

    required  this.reporter,

    required  this.reportedUser,

    required  this.context,

    required  this.createdAt,
  });

      /// The report (UUID).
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



      /// Its status: `open` «جديد», `in_review` «قيد المعالجة», `actioned` and `dismissed` «مغلق».
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedReportStatus.unknownDefaultOpenApi,
  )


  final FeedReportStatus status;



      /// What was reported.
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



      /// Who reported.
  @JsonKey(
    
    name: r'reporter',
    required: true,
    includeIfNull: false,
  )


  final ModerationUserResponseDto reporter;



      /// Who is reported.
  @JsonKey(
    
    name: r'reportedUser',
    required: true,
    includeIfNull: false,
  )


  final ReportedUserResponseDto reportedUser;



      /// The post it is about.
  @JsonKey(
    
    name: r'context',
    required: true,
    includeIfNull: false,
  )


  final ReportContextResponseDto context;



      /// When it was made (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminFeedReportResponseDto &&
      other.id == id &&
      other.number == number &&
      other.status == status &&
      other.targetType == targetType &&
      other.reason == reason &&
      other.reporter == reporter &&
      other.reportedUser == reportedUser &&
      other.context == context &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        status.hashCode +
        targetType.hashCode +
        reason.hashCode +
        reporter.hashCode +
        reportedUser.hashCode +
        context.hashCode +
        createdAt.hashCode;

  factory AdminFeedReportResponseDto.fromJson(Map<String, dynamic> json) => _$AdminFeedReportResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminFeedReportResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

