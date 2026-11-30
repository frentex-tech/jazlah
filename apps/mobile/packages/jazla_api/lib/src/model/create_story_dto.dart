//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'create_story_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateStoryDto {
  /// Returns a new [CreateStoryDto] instance.
  CreateStoryDto({

    required  this.orderId,

    required  this.mediaId,

     this.caption,
  });

      /// The customer’s own order, delivered or collected (STORY_ORDER_NOT_DELIVERED before; NOT_FOUND for another’s). One story per order (STORY_ALREADY_EXISTS).
  @JsonKey(
    
    name: r'orderId',
    required: true,
    includeIfNull: false,
  )


  final String orderId;



      /// The confirmed `stories.media` upload of this customer (a photo or an MP4 video): `POST /v1/customer/media/uploads`, upload, then confirm. MEDIA_NOT_FOUND for another file, MEDIA_NOT_READY before it is confirmed.
  @JsonKey(
    
    name: r'mediaId',
    required: true,
    includeIfNull: false,
  )


  final String mediaId;



      /// What the customer says about it, 1 to 300 characters; trimmed, and blank or left out is no caption.
  @JsonKey(
    
    name: r'caption',
    required: false,
    includeIfNull: false,
  )


  final String? caption;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateStoryDto &&
      other.orderId == orderId &&
      other.mediaId == mediaId &&
      other.caption == caption;

    @override
    int get hashCode =>
        orderId.hashCode +
        mediaId.hashCode +
        (caption == null ? 0 : caption.hashCode);

  factory CreateStoryDto.fromJson(Map<String, dynamic> json) => _$CreateStoryDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateStoryDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

