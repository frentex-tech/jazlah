//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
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

    required  this.actorId,

    required  this.actorName,

    required  this.action,

    required  this.entity,

    required  this.entityId,

    required  this.metadata,

    required  this.createdAt,
  });

      /// The entry (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Who acted (UUID); null for the system.
  @JsonKey(
    
    name: r'actorId',
    required: true,
    includeIfNull: true,
  )


  final Object? actorId;



      /// Their name; null for the system or a user without one.
  @JsonKey(
    
    name: r'actorName',
    required: true,
    includeIfNull: true,
  )


  final String? actorName;



      /// What happened, `domain.entity.action`.
  @JsonKey(
    
    name: r'action',
    required: true,
    includeIfNull: false,
  )


  final String action;



      /// The kind of thing acted on.
  @JsonKey(
    
    name: r'entity',
    required: true,
    includeIfNull: false,
  )


  final String entity;



      /// Which one (UUID).
  @JsonKey(
    
    name: r'entityId',
    required: true,
    includeIfNull: false,
  )


  final String entityId;



      /// Extra facts about the action, each value as text (`\"true\"`, `\"5000\"`).
  @JsonKey(
    
    name: r'metadata',
    required: true,
    includeIfNull: false,
  )


  final Map<String, String> metadata;



      /// When (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AuditLogEntryResponseDto &&
      other.id == id &&
      other.actorId == actorId &&
      other.actorName == actorName &&
      other.action == action &&
      other.entity == entity &&
      other.entityId == entityId &&
      other.metadata == metadata &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        (actorId == null ? 0 : actorId.hashCode) +
        (actorName == null ? 0 : actorName.hashCode) +
        action.hashCode +
        entity.hashCode +
        entityId.hashCode +
        metadata.hashCode +
        createdAt.hashCode;

  factory AuditLogEntryResponseDto.fromJson(Map<String, dynamic> json) => _$AuditLogEntryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AuditLogEntryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

