//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'audit_change_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AuditChangeResponseDto {
  /// Returns a new [AuditChangeResponseDto] instance.
  AuditChangeResponseDto({

    required  this.key,

    required  this.label,

    required  this.value,
  });

      /// The field.
  @JsonKey(
    
    name: r'key',
    required: true,
    includeIfNull: false,
  )


  final String key;



      /// Its name to show, in the request’s language.
  @JsonKey(
    
    name: r'label',
    required: true,
    includeIfNull: false,
  )


  final String label;



      /// Its value as text; null when empty.
  @JsonKey(
    
    name: r'value',
    required: true,
    includeIfNull: true,
  )


  final String? value;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AuditChangeResponseDto &&
      other.key == key &&
      other.label == label &&
      other.value == value;

    @override
    int get hashCode =>
        key.hashCode +
        label.hashCode +
        (value == null ? 0 : value.hashCode);

  factory AuditChangeResponseDto.fromJson(Map<String, dynamic> json) => _$AuditChangeResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AuditChangeResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

