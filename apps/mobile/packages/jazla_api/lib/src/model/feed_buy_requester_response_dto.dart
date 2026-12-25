//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'feed_buy_requester_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedBuyRequesterResponseDto {
  /// Returns a new [FeedBuyRequesterResponseDto] instance.
  FeedBuyRequesterResponseDto({

    required  this.firstName,
  });

      /// The first word of the requester’s profile name; null without one (the client shows «عميل جزلة» / \"Jazlah customer\").
  @JsonKey(
    
    name: r'firstName',
    required: true,
    includeIfNull: true,
  )


  final String? firstName;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedBuyRequesterResponseDto &&
      other.firstName == firstName;

    @override
    int get hashCode =>
        (firstName == null ? 0 : firstName.hashCode);

  factory FeedBuyRequesterResponseDto.fromJson(Map<String, dynamic> json) => _$FeedBuyRequesterResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedBuyRequesterResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

