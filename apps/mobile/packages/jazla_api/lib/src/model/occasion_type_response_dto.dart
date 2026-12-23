//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_type_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionTypeResponseDto {
  /// Returns a new [OccasionTypeResponseDto] instance.
  OccasionTypeResponseDto({

    required  this.id,

    required  this.code,

    required  this.name,

    required  this.description,

    required  this.imageUrl,
  });

      /// The type (UUID): `typeId` of a request.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// A stable code: `wedding`, `aqiqah`, `funeral`, `eid` or `other` (seeded; more may come).
  @JsonKey(
    
    name: r'code',
    required: true,
    includeIfNull: false,
  )


  final String code;



      /// The name the chip shows, e.g. «عقيقة».
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// A short line under the name, e.g. «ذبيحة المولود».
  @JsonKey(
    
    name: r'description',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto description;



      /// Its picture; null when it has none (the app shows its own icon).
  @JsonKey(
    
    name: r'imageUrl',
    required: true,
    includeIfNull: true,
  )


  final String? imageUrl;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionTypeResponseDto &&
      other.id == id &&
      other.code == code &&
      other.name == name &&
      other.description == description &&
      other.imageUrl == imageUrl;

    @override
    int get hashCode =>
        id.hashCode +
        code.hashCode +
        name.hashCode +
        description.hashCode +
        (imageUrl == null ? 0 : imageUrl.hashCode);

  factory OccasionTypeResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionTypeResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionTypeResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

