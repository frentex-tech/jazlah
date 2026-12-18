//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'audit_entity_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AuditEntityResponseDto {
  /// Returns a new [AuditEntityResponseDto] instance.
  AuditEntityResponseDto({

    required  this.type,

    required  this.id,

    required  this.label,
  });

      /// The kind of thing.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  )


  final String type;



      /// Which one (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// A readable name for it (an order number, a store name); null when it no longer exists.
  @JsonKey(
    
    name: r'label',
    required: true,
    includeIfNull: true,
  )


  final String? label;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AuditEntityResponseDto &&
      other.type == type &&
      other.id == id &&
      other.label == label;

    @override
    int get hashCode =>
        type.hashCode +
        id.hashCode +
        (label == null ? 0 : label.hashCode);

  factory AuditEntityResponseDto.fromJson(Map<String, dynamic> json) => _$AuditEntityResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AuditEntityResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

