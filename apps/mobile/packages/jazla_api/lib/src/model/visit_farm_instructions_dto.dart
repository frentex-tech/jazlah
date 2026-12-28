//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'visit_farm_instructions_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitFarmInstructionsDto {
  /// Returns a new [VisitFarmInstructionsDto] instance.
  VisitFarmInstructionsDto({

     this.ar,

     this.en,
  });

      /// In Arabic, 1 to 500 characters, or null.
  @JsonKey(
    
    name: r'ar',
    required: false,
    includeIfNull: false,
  )


  final String? ar;



      /// In English, 1 to 500 characters, or null.
  @JsonKey(
    
    name: r'en',
    required: false,
    includeIfNull: false,
  )


  final String? en;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitFarmInstructionsDto &&
      other.ar == ar &&
      other.en == en;

    @override
    int get hashCode =>
        (ar == null ? 0 : ar.hashCode) +
        (en == null ? 0 : en.hashCode);

  factory VisitFarmInstructionsDto.fromJson(Map<String, dynamic> json) => _$VisitFarmInstructionsDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitFarmInstructionsDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

