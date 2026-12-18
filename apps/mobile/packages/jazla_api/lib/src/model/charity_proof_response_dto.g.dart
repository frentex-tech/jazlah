// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'charity_proof_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CharityProofResponseDto _$CharityProofResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CharityProofResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['kind', 'url']);
  final val = CharityProofResponseDto(
    kind: $checkedConvert(
      'kind',
      (v) => $enumDecode(
        _$CharityProofResponseDtoKindEnumEnumMap,
        v,
        unknownValue: CharityProofResponseDtoKindEnum.unknownDefaultOpenApi,
      ),
    ),
    url: $checkedConvert('url', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$CharityProofResponseDtoToJson(
  CharityProofResponseDto instance,
) => <String, dynamic>{
  'kind': _$CharityProofResponseDtoKindEnumEnumMap[instance.kind]!,
  'url': instance.url,
};

const _$CharityProofResponseDtoKindEnumEnumMap = {
  CharityProofResponseDtoKindEnum.photo: 'photo',
  CharityProofResponseDtoKindEnum.video: 'video',
  CharityProofResponseDtoKindEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
