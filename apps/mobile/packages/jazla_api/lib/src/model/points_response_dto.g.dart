// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'points_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PointsResponseDto _$PointsResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PointsResponseDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'balancePoints',
          'balanceValueHalalas',
          'expiringPoints',
          'expiringAt',
          'tier',
          'pointsPerRiyal',
          'halalasPerPoint',
          'minimumRedeemPoints',
          'maxRedeemPercent',
          'bonusActions',
        ],
      );
      final val = PointsResponseDto(
        balancePoints: $checkedConvert(
          'balancePoints',
          (v) => (v as num).toInt(),
        ),
        balanceValueHalalas: $checkedConvert(
          'balanceValueHalalas',
          (v) => (v as num).toInt(),
        ),
        expiringPoints: $checkedConvert(
          'expiringPoints',
          (v) => (v as num).toInt(),
        ),
        expiringAt: $checkedConvert(
          'expiringAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        tier: $checkedConvert(
          'tier',
          (v) => LoyaltyTierResponseDto.fromJson(v as Map<String, dynamic>),
        ),
        pointsPerRiyal: $checkedConvert(
          'pointsPerRiyal',
          (v) => (v as num).toInt(),
        ),
        halalasPerPoint: $checkedConvert(
          'halalasPerPoint',
          (v) => (v as num).toInt(),
        ),
        minimumRedeemPoints: $checkedConvert(
          'minimumRedeemPoints',
          (v) => (v as num).toInt(),
        ),
        maxRedeemPercent: $checkedConvert(
          'maxRedeemPercent',
          (v) => (v as num).toInt(),
        ),
        bonusActions: $checkedConvert(
          'bonusActions',
          (v) => (v as List<dynamic>)
              .map(
                (e) => PointsBonusActionResponseDto.fromJson(
                  e as Map<String, dynamic>,
                ),
              )
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$PointsResponseDtoToJson(PointsResponseDto instance) =>
    <String, dynamic>{
      'balancePoints': instance.balancePoints,
      'balanceValueHalalas': instance.balanceValueHalalas,
      'expiringPoints': instance.expiringPoints,
      'expiringAt': instance.expiringAt?.toIso8601String(),
      'tier': instance.tier.toJson(),
      'pointsPerRiyal': instance.pointsPerRiyal,
      'halalasPerPoint': instance.halalasPerPoint,
      'minimumRedeemPoints': instance.minimumRedeemPoints,
      'maxRedeemPercent': instance.maxRedeemPercent,
      'bonusActions': instance.bonusActions.map((e) => e.toJson()).toList(),
    };
