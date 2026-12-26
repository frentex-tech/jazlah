//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_report_action_entry.dart';
import 'package:jazla_api/src/model/moderation_user_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_action_entry_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportActionEntryResponseDto {
  /// Returns a new [ReportActionEntryResponseDto] instance.
  ReportActionEntryResponseDto({

    required  this.action,

    required  this.note,

    required  this.at,

    required  this.by,
  });

      /// What was done; `closed_by_cascade` when a ban or removal elsewhere closed it.
  @JsonKey(
    
    name: r'action',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedReportActionEntry.unknownDefaultOpenApi,
  )


  final FeedReportActionEntry action;



      /// The note; for `closed_by_cascade`, the action that caused it (`ban #2050`, `remove`).
  @JsonKey(
    
    name: r'note',
    required: true,
    includeIfNull: true,
  )


  final String? note;



      /// When (UTC).
  @JsonKey(
    
    name: r'at',
    required: true,
    includeIfNull: false,
  )


  final DateTime at;



      /// The staff member; null for `closed_by_cascade`.
  @JsonKey(
    
    name: r'by',
    required: true,
    includeIfNull: true,
  )


  final ModerationUserResponseDto? by;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReportActionEntryResponseDto &&
      other.action == action &&
      other.note == note &&
      other.at == at &&
      other.by == by;

    @override
    int get hashCode =>
        action.hashCode +
        (note == null ? 0 : note.hashCode) +
        at.hashCode +
        (by == null ? 0 : by.hashCode);

  factory ReportActionEntryResponseDto.fromJson(Map<String, dynamic> json) => _$ReportActionEntryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReportActionEntryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

