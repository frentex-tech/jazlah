// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_export_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaExportResponseDto _$AdhaExportResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdhaExportResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['fileName', 'content']);
  final val = AdhaExportResponseDto(
    fileName: $checkedConvert('fileName', (v) => v as String),
    content: $checkedConvert('content', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$AdhaExportResponseDtoToJson(
  AdhaExportResponseDto instance,
) => <String, dynamic>{
  'fileName': instance.fileName,
  'content': instance.content,
};
