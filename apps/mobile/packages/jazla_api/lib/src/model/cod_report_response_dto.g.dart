// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cod_report_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CodReportResponseDto _$CodReportResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CodReportResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'shipments',
      'collectedHalalas',
      'settledHalalas',
      'pendingHalalas',
    ],
  );
  final val = CodReportResponseDto(
    shipments: $checkedConvert('shipments', (v) => (v as num).toInt()),
    collectedHalalas: $checkedConvert(
      'collectedHalalas',
      (v) => (v as num).toInt(),
    ),
    settledHalalas: $checkedConvert(
      'settledHalalas',
      (v) => (v as num).toInt(),
    ),
    pendingHalalas: $checkedConvert(
      'pendingHalalas',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$CodReportResponseDtoToJson(
  CodReportResponseDto instance,
) => <String, dynamic>{
  'shipments': instance.shipments,
  'collectedHalalas': instance.collectedHalalas,
  'settledHalalas': instance.settledHalalas,
  'pendingHalalas': instance.pendingHalalas,
};
