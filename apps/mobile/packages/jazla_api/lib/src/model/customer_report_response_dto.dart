//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_report_status.dart';
import 'package:jazla_api/src/model/feed_report_reason.dart';
import 'package:jazla_api/src/model/feed_report_target_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'customer_report_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CustomerReportResponseDto {
  /// Returns a new [CustomerReportResponseDto] instance.
  CustomerReportResponseDto({

    required  this.id,

    required  this.number,

    required  this.targetType,

    required  this.targetId,

    required  this.reason,

    required  this.status,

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



      /// What was reported.
  @JsonKey(
    
    name: r'targetType',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedReportTargetType.unknownDefaultOpenApi,
  )


  final FeedReportTargetType targetType;



      /// The listing, buy request or conversation reported (UUID).
  @JsonKey(
    
    name: r'targetId',
    required: true,
    includeIfNull: false,
  )


  final String targetId;



      /// Why.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedReportReason.unknownDefaultOpenApi,
  )


  final FeedReportReason reason;



      /// Its status; the app does not show it.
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
    bool operator ==(Object other) => identical(this, other) || other is CustomerReportResponseDto &&
      other.id == id &&
      other.number == number &&
      other.targetType == targetType &&
      other.targetId == targetId &&
      other.reason == reason &&
      other.status == status &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        targetType.hashCode +
        targetId.hashCode +
        reason.hashCode +
        status.hashCode +
        createdAt.hashCode;

  factory CustomerReportResponseDto.fromJson(Map<String, dynamic> json) => _$CustomerReportResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CustomerReportResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

