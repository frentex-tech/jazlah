//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'reserved_animal_photo_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReservedAnimalPhotoResponseDto {
  /// Returns a new [ReservedAnimalPhotoResponseDto] instance.
  ReservedAnimalPhotoResponseDto({

    required  this.id,

    required  this.url,
  });

      /// The media file (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// A presigned GET that lives 15 minutes; read the animal again for a new one.
  @JsonKey(
    
    name: r'url',
    required: true,
    includeIfNull: false,
  )


  final String url;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReservedAnimalPhotoResponseDto &&
      other.id == id &&
      other.url == url;

    @override
    int get hashCode =>
        id.hashCode +
        url.hashCode;

  factory ReservedAnimalPhotoResponseDto.fromJson(Map<String, dynamic> json) => _$ReservedAnimalPhotoResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReservedAnimalPhotoResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

