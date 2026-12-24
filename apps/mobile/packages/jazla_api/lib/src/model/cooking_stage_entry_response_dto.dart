//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cooking_stage.dart';
import 'package:json_annotation/json_annotation.dart';

part 'cooking_stage_entry_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CookingStageEntryResponseDto {
  /// Returns a new [CookingStageEntryResponseDto] instance.
  CookingStageEntryResponseDto({

    required  this.stage,

    required  this.at,
  });

      /// The step.
  @JsonKey(
    
    name: r'stage',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CookingStage.unknownDefaultOpenApi,
  )


  final CookingStage stage;



      /// When it was reached (UTC); null until then.
  @JsonKey(
    
    name: r'at',
    required: true,
    includeIfNull: true,
  )


  final DateTime? at;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CookingStageEntryResponseDto &&
      other.stage == stage &&
      other.at == at;

    @override
    int get hashCode =>
        stage.hashCode +
        (at == null ? 0 : at.hashCode);

  factory CookingStageEntryResponseDto.fromJson(Map<String, dynamic> json) => _$CookingStageEntryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CookingStageEntryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

