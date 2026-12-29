// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_farm_instructions_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitFarmInstructionsDto _$VisitFarmInstructionsDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitFarmInstructionsDto', json, ($checkedConvert) {
  final val = VisitFarmInstructionsDto(
    ar: $checkedConvert('ar', (v) => v as String?),
    en: $checkedConvert('en', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$VisitFarmInstructionsDtoToJson(
  VisitFarmInstructionsDto instance,
) => <String, dynamic>{'ar': ?instance.ar, 'en': ?instance.en};
