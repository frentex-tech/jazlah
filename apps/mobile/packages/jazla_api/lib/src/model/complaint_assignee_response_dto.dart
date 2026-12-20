//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'complaint_assignee_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ComplaintAssigneeResponseDto {
  /// Returns a new [ComplaintAssigneeResponseDto] instance.
  ComplaintAssigneeResponseDto({

    required  this.id,

    required  this.name,
  });

      /// The staff user (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Their staff name, else their phone (an admin added outside the staff page); empty for a deleted account.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final String name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ComplaintAssigneeResponseDto &&
      other.id == id &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode;

  factory ComplaintAssigneeResponseDto.fromJson(Map<String, dynamic> json) => _$ComplaintAssigneeResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ComplaintAssigneeResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

