//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'moderation_user_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ModerationUserResponseDto {
  /// Returns a new [ModerationUserResponseDto] instance.
  ModerationUserResponseDto({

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



      /// Their name; null when they have none.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ModerationUserResponseDto &&
      other.id == id &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode);

  factory ModerationUserResponseDto.fromJson(Map<String, dynamic> json) => _$ModerationUserResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ModerationUserResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

