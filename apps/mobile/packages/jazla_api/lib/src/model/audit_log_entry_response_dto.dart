//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/audit_entity_response_dto.dart';
import 'package:jazla_api/src/model/audit_actor_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'audit_log_entry_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AuditLogEntryResponseDto {
  /// Returns a new [AuditLogEntryResponseDto] instance.
  AuditLogEntryResponseDto({

    required  this.id,

    required  this.number,

    required  this.actor,

    required  this.action,

    required  this.entity,

    required  this.ip,

    required  this.at,
  });

      /// The entry (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its number, for reference.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// Who did it; null for the system (a job, a webhook).
  @JsonKey(
    
    name: r'actor',
    required: true,
    includeIfNull: true,
  )


  final AuditActorResponseDto? actor;



      /// What happened, `domain.entity.action`.
  @JsonKey(
    
    name: r'action',
    required: true,
    includeIfNull: false,
  )


  final String action;



      /// What it was done to.
  @JsonKey(
    
    name: r'entity',
    required: true,
    includeIfNull: false,
  )


  final AuditEntityResponseDto entity;



      /// The address the request came from; null for the system and for entries made before it was recorded.
  @JsonKey(
    
    name: r'ip',
    required: true,
    includeIfNull: true,
  )


  final String? ip;



      /// When (UTC).
  @JsonKey(
    
    name: r'at',
    required: true,
    includeIfNull: false,
  )


  final DateTime at;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AuditLogEntryResponseDto &&
      other.id == id &&
      other.number == number &&
      other.actor == actor &&
      other.action == action &&
      other.entity == entity &&
      other.ip == ip &&
      other.at == at;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        (actor == null ? 0 : actor.hashCode) +
        action.hashCode +
        entity.hashCode +
        (ip == null ? 0 : ip.hashCode) +
        at.hashCode;

  factory AuditLogEntryResponseDto.fromJson(Map<String, dynamic> json) => _$AuditLogEntryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AuditLogEntryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

