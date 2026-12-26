//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_report_action.dart';
import 'package:json_annotation/json_annotation.dart';

part 'act_on_feed_report_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ActOnFeedReportDto {
  /// Returns a new [ActOnFeedReportDto] instance.
  ActOnFeedReportDto({

    required  this.action,

     this.reasonCode,

     this.note,
  });

      /// One of the detail’s `allowedActions` (REPORT_ACTION_NOT_ALLOWED otherwise).
  @JsonKey(
    
    name: r'action',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedReportAction.unknownDefaultOpenApi,
  )


  final FeedReportAction action;



      /// The removal reason (§3.5): required for `remove_content` (`isDefined`), refused with any other action (`isEmpty`).
  @JsonKey(
    
    name: r'reasonCode',
    required: false,
    includeIfNull: false,
  unknownEnumValue: ActOnFeedReportDtoReasonCodeEnum.unknownDefaultOpenApi,
  )


  final ActOnFeedReportDtoReasonCodeEnum? reasonCode;



      /// Up to 500 characters; trimmed, empty becomes null. Required (`isNotEmpty`) for `ban`, where it is the reason the user is told, and for `remove_content` with `other`.
  @JsonKey(
    
    name: r'note',
    required: false,
    includeIfNull: false,
  )


  final String? note;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ActOnFeedReportDto &&
      other.action == action &&
      other.reasonCode == reasonCode &&
      other.note == note;

    @override
    int get hashCode =>
        action.hashCode +
        (reasonCode == null ? 0 : reasonCode.hashCode) +
        (note == null ? 0 : note.hashCode);

  factory ActOnFeedReportDto.fromJson(Map<String, dynamic> json) => _$ActOnFeedReportDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ActOnFeedReportDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The removal reason (§3.5): required for `remove_content` (`isDefined`), refused with any other action (`isEmpty`).
enum ActOnFeedReportDtoReasonCodeEnum {
    /// The removal reason (§3.5): required for `remove_content` (`isDefined`), refused with any other action (`isEmpty`).
@JsonValue(r'prohibited_item')
prohibitedItem(r'prohibited_item'),
    /// The removal reason (§3.5): required for `remove_content` (`isDefined`), refused with any other action (`isEmpty`).
@JsonValue(r'misleading')
misleading(r'misleading'),
    /// The removal reason (§3.5): required for `remove_content` (`isDefined`), refused with any other action (`isEmpty`).
@JsonValue(r'offensive_content')
offensiveContent(r'offensive_content'),
    /// The removal reason (§3.5): required for `remove_content` (`isDefined`), refused with any other action (`isEmpty`).
@JsonValue(r'fraud')
fraud(r'fraud'),
    /// The removal reason (§3.5): required for `remove_content` (`isDefined`), refused with any other action (`isEmpty`).
@JsonValue(r'duplicate')
duplicate(r'duplicate'),
    /// The removal reason (§3.5): required for `remove_content` (`isDefined`), refused with any other action (`isEmpty`).
@JsonValue(r'other')
other(r'other'),
    /// The removal reason (§3.5): required for `remove_content` (`isDefined`), refused with any other action (`isEmpty`).
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const ActOnFeedReportDtoReasonCodeEnum(this.value);

final String value;

@override
String toString() => value;
}


