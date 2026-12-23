//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'assign_complaint_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AssignComplaintDto {
  /// Returns a new [AssignComplaintDto] instance.
  AssignComplaintDto({

    required  this.staffUserId,
  });

      /// An active staff user (UUID) who can open complaints: the owner or a role holding `complaints`, as listed by `GET /v1/admin/complaints/assignees`; or null to unassign. Not active staff: NOT_FOUND; staff without the area: COMPLAINT_ASSIGNEE_NOT_ALLOWED.
  @JsonKey(
    
    name: r'staffUserId',
    required: true,
    includeIfNull: true,
  )


  final String? staffUserId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AssignComplaintDto &&
      other.staffUserId == staffUserId;

    @override
    int get hashCode =>
        (staffUserId == null ? 0 : staffUserId.hashCode);

  factory AssignComplaintDto.fromJson(Map<String, dynamic> json) => _$AssignComplaintDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AssignComplaintDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

