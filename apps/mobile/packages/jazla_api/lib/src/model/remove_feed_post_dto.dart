//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_post_removal_reason.dart';
import 'package:json_annotation/json_annotation.dart';

part 'remove_feed_post_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RemoveFeedPostDto {
  /// Returns a new [RemoveFeedPostDto] instance.
  RemoveFeedPostDto({

    required  this.reasonCode,

     this.note,
  });

      /// Why (§3.5); the app shows its label to the owner.
  @JsonKey(
    
    name: r'reasonCode',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedPostRemovalReason.unknownDefaultOpenApi,
  )


  final FeedPostRemovalReason reasonCode;



      /// Shown after the label, 0 to 500 characters; trimmed, empty becomes null. Required with `other` (VALIDATION_FAILED `isNotEmpty`).
  @JsonKey(
    
    name: r'note',
    required: false,
    includeIfNull: false,
  )


  final String? note;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RemoveFeedPostDto &&
      other.reasonCode == reasonCode &&
      other.note == note;

    @override
    int get hashCode =>
        reasonCode.hashCode +
        (note == null ? 0 : note.hashCode);

  factory RemoveFeedPostDto.fromJson(Map<String, dynamic> json) => _$RemoveFeedPostDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RemoveFeedPostDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

