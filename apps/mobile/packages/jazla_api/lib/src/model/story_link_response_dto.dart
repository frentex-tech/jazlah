//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/story_link_kind.dart';
import 'package:json_annotation/json_annotation.dart';

part 'story_link_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StoryLinkResponseDto {
  /// Returns a new [StoryLinkResponseDto] instance.
  StoryLinkResponseDto({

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



      /// The product’s or the store’s id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StoryLinkResponseDto &&
      other.kind == kind &&
      other.id == id;

    @override
    int get hashCode =>
        kind.hashCode +
        id.hashCode;

  factory StoryLinkResponseDto.fromJson(Map<String, dynamic> json) => _$StoryLinkResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StoryLinkResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

