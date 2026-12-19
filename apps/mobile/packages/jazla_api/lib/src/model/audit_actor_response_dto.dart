//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'audit_actor_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AuditActorResponseDto {
  /// Returns a new [AuditActorResponseDto] instance.
  AuditActorResponseDto({

    required  this.id,

    required  this.name,
  });

      /// The user (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Their staff name, else their phone (an admin added outside the staff page); null for a deleted account.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AuditActorResponseDto &&
      other.id == id &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode);

  factory AuditActorResponseDto.fromJson(Map<String, dynamic> json) => _$AuditActorResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AuditActorResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

