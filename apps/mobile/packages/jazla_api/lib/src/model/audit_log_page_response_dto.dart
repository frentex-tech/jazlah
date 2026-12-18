//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/audit_log_entry_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'audit_log_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AuditLogPageResponseDto {
  /// Returns a new [AuditLogPageResponseDto] instance.
  AuditLogPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The items on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<AuditLogEntryResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AuditLogPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory AuditLogPageResponseDto.fromJson(Map<String, dynamic> json) => _$AuditLogPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AuditLogPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

