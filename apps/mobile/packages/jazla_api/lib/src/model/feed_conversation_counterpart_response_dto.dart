//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'feed_conversation_counterpart_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedConversationCounterpartResponseDto {
  /// Returns a new [FeedConversationCounterpartResponseDto] instance.
  FeedConversationCounterpartResponseDto({

    required  this.userId,

    required  this.name,
  });

      /// The other user.
  @JsonKey(
    
    name: r'userId',
    required: true,
    includeIfNull: false,
  )


  final String userId;



      /// Their profile name; null shows «مستخدم جزلة» / \"Jazlah user\".
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedConversationCounterpartResponseDto &&
      other.userId == userId &&
      other.name == name;

    @override
    int get hashCode =>
        userId.hashCode +
        (name == null ? 0 : name.hashCode);

  factory FeedConversationCounterpartResponseDto.fromJson(Map<String, dynamic> json) => _$FeedConversationCounterpartResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedConversationCounterpartResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

