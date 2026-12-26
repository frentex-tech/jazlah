//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'feed_type_name_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedTypeNameDto {
  /// Returns a new [FeedTypeNameDto] instance.
  FeedTypeNameDto({

    required  this.ar,

    required  this.en,
  });

      /// The name in Arabic, 2 to 40 characters; trimmed.
  @JsonKey(
    
    name: r'ar',
    required: true,
    includeIfNull: false,
  )


  final String ar;



      /// The name in English, 2 to 40 characters; trimmed.
  @JsonKey(
    
    name: r'en',
    required: true,
    includeIfNull: false,
  )


  final String en;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedTypeNameDto &&
      other.ar == ar &&
      other.en == en;

    @override
    int get hashCode =>
        ar.hashCode +
        en.hashCode;

  factory FeedTypeNameDto.fromJson(Map<String, dynamic> json) => _$FeedTypeNameDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedTypeNameDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

