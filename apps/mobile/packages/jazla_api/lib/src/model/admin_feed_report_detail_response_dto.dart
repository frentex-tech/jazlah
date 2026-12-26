//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/report_action_entry_response_dto.dart';
import 'package:jazla_api/src/model/report_context_detail_response_dto.dart';
import 'package:jazla_api/src/model/feed_report_status.dart';
import 'package:jazla_api/src/model/reported_user_response_dto.dart';
import 'package:jazla_api/src/model/feed_report_action.dart';
import 'package:jazla_api/src/model/moderation_user_response_dto.dart';
import 'package:jazla_api/src/model/feed_report_reason.dart';
import 'package:jazla_api/src/model/feed_report_target_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_feed_report_detail_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminFeedReportDetailResponseDto {
  /// Returns a new [AdminFeedReportDetailResponseDto] instance.
  AdminFeedReportDetailResponseDto({

    required  this.id,

    required  this.number,

    required  this.status,

    required  this.targetType,

    required  this.reason,

    required  this.reporter,

    required  this.reportedUser,

    required  this.createdAt,

    required  this.targetId,

    required  this.note,

    required  this.context,

    required  this.previousReports,

    required  this.actions,

    required  this.allowedActions,

    required  this.closedAt,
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



      /// When it was made (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// The listing, buy request or conversation reported (UUID).
  @JsonKey(
    
    name: r'targetId',
    required: true,
    includeIfNull: false,
  )


  final String targetId;



      /// The reporter’s note; null when none.
  @JsonKey(
    
    name: r'note',
    required: true,
    includeIfNull: true,
  )


  final String? note;



      /// The post it is about, with its status now.
  @JsonKey(
    
    name: r'context',
    required: true,
    includeIfNull: false,
  )


  final ReportContextDetailResponseDto context;



      /// Reports against the same reported user made before this one, any status («بلاغات سابقة»).
  @JsonKey(
    
    name: r'previousReports',
    required: true,
    includeIfNull: false,
  )


  final int previousReports;



      /// The steps taken on it, oldest first.
  @JsonKey(
    
    name: r'actions',
    required: true,
    includeIfNull: false,
  )


  final List<ReportActionEntryResponseDto> actions;



      /// The actions valid now; an open report always has `dismiss` or `close`, a closed one none.
  @JsonKey(
    
    name: r'allowedActions',
    required: true,
    includeIfNull: false,
  )


  final List<FeedReportAction> allowedActions;



      /// When it was closed (UTC); null while open or in review.
  @JsonKey(
    
    name: r'closedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? closedAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminFeedReportDetailResponseDto &&
      other.id == id &&
      other.number == number &&
      other.status == status &&
      other.targetType == targetType &&
      other.reason == reason &&
      other.reporter == reporter &&
      other.reportedUser == reportedUser &&
      other.createdAt == createdAt &&
      other.targetId == targetId &&
      other.note == note &&
      other.context == context &&
      other.previousReports == previousReports &&
      other.actions == actions &&
      other.allowedActions == allowedActions &&
      other.closedAt == closedAt;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        status.hashCode +
        targetType.hashCode +
        reason.hashCode +
        reporter.hashCode +
        reportedUser.hashCode +
        createdAt.hashCode +
        targetId.hashCode +
        (note == null ? 0 : note.hashCode) +
        context.hashCode +
        previousReports.hashCode +
        actions.hashCode +
        allowedActions.hashCode +
        (closedAt == null ? 0 : closedAt.hashCode);

  factory AdminFeedReportDetailResponseDto.fromJson(Map<String, dynamic> json) => _$AdminFeedReportDetailResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminFeedReportDetailResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

