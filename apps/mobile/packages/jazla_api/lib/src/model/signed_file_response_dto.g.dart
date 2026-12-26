// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'signed_file_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SignedFileResponseDto _$SignedFileResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('SignedFileResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['url', 'expiresAt', 'contentType']);
  final val = SignedFileResponseDto(
    url: $checkedConvert('url', (v) => v as String),
    expiresAt: $checkedConvert('expiresAt', (v) => DateTime.parse(v as String)),
    contentType: $checkedConvert('contentType', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$SignedFileResponseDtoToJson(
  SignedFileResponseDto instance,
) => <String, dynamic>{
  'url': instance.url,
  'expiresAt': instance.expiresAt.toIso8601String(),
  'contentType': instance.contentType,
};
