// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_earnings_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorEarningsResponseDto _$VendorEarningsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorEarningsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'balanceHalalas',
      'commissionBasisPoints',
      'current',
      'previous',
      'nextPayout',
      'payoutAccount',
      'payoutDay',
    ],
  );
  final val = VendorEarningsResponseDto(
    balanceHalalas: $checkedConvert(
      'balanceHalalas',
      (v) => (v as num).toInt(),
    ),
    commissionBasisPoints: $checkedConvert(
      'commissionBasisPoints',
      (v) => (v as num).toInt(),
    ),
    current: $checkedConvert(
      'current',
      (v) => EarningsTotalsResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    previous: $checkedConvert(
      'previous',
      (v) => EarningsTotalsResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    nextPayout: $checkedConvert(
      'nextPayout',
      (v) => v == null
          ? null
          : NextPayoutResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    payoutAccount: $checkedConvert(
      'payoutAccount',
      (v) => v == null
          ? null
          : PayoutAccountResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    payoutDay: $checkedConvert(
      'payoutDay',
      (v) => $enumDecode(
        _$VendorEarningsResponseDtoPayoutDayEnumEnumMap,
        v,
        unknownValue:
            VendorEarningsResponseDtoPayoutDayEnum.unknownDefaultOpenApi,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$VendorEarningsResponseDtoToJson(
  VendorEarningsResponseDto instance,
) => <String, dynamic>{
  'balanceHalalas': instance.balanceHalalas,
  'commissionBasisPoints': instance.commissionBasisPoints,
  'current': instance.current.toJson(),
  'previous': instance.previous.toJson(),
  'nextPayout': instance.nextPayout?.toJson(),
  'payoutAccount': instance.payoutAccount?.toJson(),
  'payoutDay':
      _$VendorEarningsResponseDtoPayoutDayEnumEnumMap[instance.payoutDay]!,
};

const _$VendorEarningsResponseDtoPayoutDayEnumEnumMap = {
  VendorEarningsResponseDtoPayoutDayEnum.sunday: 'sunday',
  VendorEarningsResponseDtoPayoutDayEnum.monday: 'monday',
  VendorEarningsResponseDtoPayoutDayEnum.tuesday: 'tuesday',
  VendorEarningsResponseDtoPayoutDayEnum.wednesday: 'wednesday',
  VendorEarningsResponseDtoPayoutDayEnum.thursday: 'thursday',
  VendorEarningsResponseDtoPayoutDayEnum.friday: 'friday',
  VendorEarningsResponseDtoPayoutDayEnum.saturday: 'saturday',
  VendorEarningsResponseDtoPayoutDayEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
