//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'update_order_internal_note_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateOrderInternalNoteDto {
  /// Returns a new [UpdateOrderInternalNoteDto] instance.
  UpdateOrderInternalNoteDto({

    required  this.note,
  });

      /// Up to 1000 characters, trimmed; an empty one clears the note. Seen only in the admin dashboard, never by the customer or the store.
  @JsonKey(
    
    name: r'note',
    required: true,
    includeIfNull: false,
  )


  final String note;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateOrderInternalNoteDto &&
      other.note == note;

    @override
    int get hashCode =>
        note.hashCode;

  factory UpdateOrderInternalNoteDto.fromJson(Map<String, dynamic> json) => _$UpdateOrderInternalNoteDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateOrderInternalNoteDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

