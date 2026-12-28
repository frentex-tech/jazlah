//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'reserved_animal_size_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReservedAnimalSizeResponseDto {
  /// Returns a new [ReservedAnimalSizeResponseDto] instance.
  ReservedAnimalSizeResponseDto({

    required  this.id,

    required  this.nameAr,

    required  this.nameEn,
  });

      /// The id (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The Arabic name.
  @JsonKey(
    
    name: r'nameAr',
    required: true,
    includeIfNull: false,
  )


  final String nameAr;



      /// The English name.
  @JsonKey(
    
    name: r'nameEn',
    required: true,
    includeIfNull: false,
  )


  final String nameEn;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReservedAnimalSizeResponseDto &&
      other.id == id &&
      other.nameAr == nameAr &&
      other.nameEn == nameEn;

    @override
    int get hashCode =>
        id.hashCode +
        nameAr.hashCode +
        nameEn.hashCode;

  factory ReservedAnimalSizeResponseDto.fromJson(Map<String, dynamic> json) => _$ReservedAnimalSizeResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReservedAnimalSizeResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

