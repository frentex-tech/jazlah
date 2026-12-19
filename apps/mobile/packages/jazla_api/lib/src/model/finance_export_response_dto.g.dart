// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'finance_export_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FinanceExportResponseDto _$FinanceExportResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FinanceExportResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['fileName', 'content']);
  final val = FinanceExportResponseDto(
    fileName: $checkedConvert('fileName', (v) => v as String),
    content: $checkedConvert('content', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$FinanceExportResponseDtoToJson(
  FinanceExportResponseDto instance,
) => <String, dynamic>{
  'fileName': instance.fileName,
  'content': instance.content,
};
