//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'update_complaint_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateComplaintDto {
  /// Returns a new [UpdateComplaintDto] instance.
  UpdateComplaintDto({

    required  this.priority,
  });

      /// `urgent` escalates.
  @JsonKey(
    
    name: r'priority',
    required: true,
    includeIfNull: false,
  unknownEnumValue: UpdateComplaintDtoPriorityEnum.unknownDefaultOpenApi,
  )


  final UpdateComplaintDtoPriorityEnum priority;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateComplaintDto &&
      other.priority == priority;

    @override
    int get hashCode =>
        priority.hashCode;

  factory UpdateComplaintDto.fromJson(Map<String, dynamic> json) => _$UpdateComplaintDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateComplaintDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `urgent` escalates.
enum UpdateComplaintDtoPriorityEnum {
    /// `urgent` escalates.
@JsonValue(r'normal')
normal(r'normal'),
    /// `urgent` escalates.
@JsonValue(r'urgent')
urgent(r'urgent'),
    /// `urgent` escalates.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const UpdateComplaintDtoPriorityEnum(this.value);

final String value;

@override
String toString() => value;
}


