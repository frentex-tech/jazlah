//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_report_reason.dart';
import 'package:jazla_api/src/model/feed_report_target_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_feed_report_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateFeedReportDto {
  /// Returns a new [CreateFeedReportDto] instance.
  CreateFeedReportDto({

    required  this.targetType,

    required  this.targetId,

    required  this.reason,

     this.note,
  });

      /// What is reported; a `conversation` report needs the `chat` flag, the others `feed`.
  @JsonKey(
    
    name: r'targetType',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedReportTargetType.unknownDefaultOpenApi,
  )


  final FeedReportTargetType targetType;



      /// The listing, buy request or conversation (UUID).
  @JsonKey(
    
    name: r'targetId',
    required: true,
    includeIfNull: false,
  )


  final String targetId;



      /// Why, one of the sheet’s four rows (§3.3).
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedReportReason.unknownDefaultOpenApi,
  )


  final FeedReportReason reason;



      /// A note, 0 to 500 characters; trimmed, empty becomes null.
  @JsonKey(
    
    name: r'note',
    required: false,
    includeIfNull: false,
  )


  final String? note;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateFeedReportDto &&
      other.targetType == targetType &&
      other.targetId == targetId &&
      other.reason == reason &&
      other.note == note;

    @override
    int get hashCode =>
        targetType.hashCode +
        targetId.hashCode +
        reason.hashCode +
        (note == null ? 0 : note.hashCode);

  factory CreateFeedReportDto.fromJson(Map<String, dynamic> json) => _$CreateFeedReportDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateFeedReportDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

