//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/story_link_kind.dart';
import 'package:json_annotation/json_annotation.dart';

part 'story_link_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StoryLinkDto {
  /// Returns a new [StoryLinkDto] instance.
  StoryLinkDto({

    required  this.kind,

    required  this.id,
  });

      /// `product` or `store`.
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: StoryLinkKind.unknownDefaultOpenApi,
  )


  final StoryLinkKind kind;



      /// A published product, or an active store. A vendor links only its own product or its own store. Otherwise VALIDATION_FAILED on `link.id` (`notFound`).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StoryLinkDto &&
      other.kind == kind &&
      other.id == id;

    @override
    int get hashCode =>
        kind.hashCode +
        id.hashCode;

  factory StoryLinkDto.fromJson(Map<String, dynamic> json) => _$StoryLinkDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StoryLinkDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

