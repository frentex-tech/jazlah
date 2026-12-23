//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'adha_cut_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaCutResponseDto {
  /// Returns a new [AdhaCutResponseDto] instance.
  AdhaCutResponseDto({

    required  this.id,

    required  this.name,
  });

      /// The cutting style’s id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its name in both languages.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaCutResponseDto &&
      other.id == id &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode;

  factory AdhaCutResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaCutResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaCutResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

