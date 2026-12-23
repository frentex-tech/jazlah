//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'request_occasion_change_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RequestOccasionChangeDto {
  /// Returns a new [RequestOccasionChangeDto] instance.
  RequestOccasionChangeDto({

    required  this.note,
  });

      /// The change, in the customer’s words, 1 to 500 characters; trimmed. The admin reads it to quote again.
  @JsonKey(
    
    name: r'note',
    required: true,
    includeIfNull: false,
  )


  final String note;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RequestOccasionChangeDto &&
      other.note == note;

    @override
    int get hashCode =>
        note.hashCode;

  factory RequestOccasionChangeDto.fromJson(Map<String, dynamic> json) => _$RequestOccasionChangeDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RequestOccasionChangeDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

