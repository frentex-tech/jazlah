// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'animal_options_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AnimalOptionsResponseDto _$AnimalOptionsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AnimalOptionsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'cuttingStyles',
      'packagings',
      'exclusionItems',
      'fulfilmentMethods',
      'pickupPoint',
    ],
  );
  final val = AnimalOptionsResponseDto(
    cuttingStyles: $checkedConvert(
      'cuttingStyles',
      (v) => (v as List<dynamic>)
          .map(
            (e) => AnimalCuttingStyleResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    packagings: $checkedConvert(
      'packagings',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                AnimalPackagingResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    exclusionItems: $checkedConvert(
      'exclusionItems',
      (v) => (v as List<dynamic>)
          .map(
            (e) => AnimalExclusionItemResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    fulfilmentMethods: $checkedConvert(
      'fulfilmentMethods',
      (v) => (v as List<dynamic>)
          .map((e) => $enumDecode(_$FulfilmentMethodEnumMap, e))
          .toList(),
    ),
    pickupPoint: $checkedConvert(
      'pickupPoint',
      (v) => v == null
          ? null
          : PickupPointResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$AnimalOptionsResponseDtoToJson(
  AnimalOptionsResponseDto instance,
) => <String, dynamic>{
  'cuttingStyles': instance.cuttingStyles.map((e) => e.toJson()).toList(),
  'packagings': instance.packagings.map((e) => e.toJson()).toList(),
  'exclusionItems': instance.exclusionItems.map((e) => e.toJson()).toList(),
  'fulfilmentMethods': instance.fulfilmentMethods
      .map((e) => _$FulfilmentMethodEnumMap[e]!)
      .toList(),
  'pickupPoint': instance.pickupPoint?.toJson(),
};

const _$FulfilmentMethodEnumMap = {
  FulfilmentMethod.delivery: 'delivery',
  FulfilmentMethod.pickup: 'pickup',
  FulfilmentMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};
