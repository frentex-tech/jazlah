//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'conversation_counterpart_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ConversationCounterpartResponseDto {
  /// Returns a new [ConversationCounterpartResponseDto] instance.
  ConversationCounterpartResponseDto({

    required  this.userId,

    required  this.name,
  });

      /// Their user id (block and unblock take it).
  @JsonKey(
    
    name: r'userId',
    required: true,
    includeIfNull: false,
  )


  final String userId;



      /// Their profile name; null: show «مستخدم جزلة» / \"Jazlah user\".
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ConversationCounterpartResponseDto &&
      other.userId == userId &&
      other.name == name;

    @override
    int get hashCode =>
        userId.hashCode +
        (name == null ? 0 : name.hashCode);

  factory ConversationCounterpartResponseDto.fromJson(Map<String, dynamic> json) => _$ConversationCounterpartResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ConversationCounterpartResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

