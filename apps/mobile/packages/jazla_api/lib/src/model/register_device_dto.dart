//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'register_device_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RegisterDeviceDto {
  /// Returns a new [RegisterDeviceDto] instance.
  RegisterDeviceDto({

    required  this.fcmToken,

    required  this.platform,

    required  this.appVersion,
  });

      /// Opaque push registration token, at most 2048 UTF-8 bytes. Never include it in logs.
  @JsonKey(
    
    name: r'fcmToken',
    required: true,
    includeIfNull: false,
  )


  final String fcmToken;



      /// Mobile platform.
  @JsonKey(
    
    name: r'platform',
    required: true,
    includeIfNull: false,
  unknownEnumValue: RegisterDeviceDtoPlatformEnum.unknownDefaultOpenApi,
  )


  final RegisterDeviceDtoPlatformEnum platform;



      /// App version for support diagnostics.
  @JsonKey(
    
    name: r'appVersion',
    required: true,
    includeIfNull: false,
  )


  final String appVersion;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RegisterDeviceDto &&
      other.fcmToken == fcmToken &&
      other.platform == platform &&
      other.appVersion == appVersion;

    @override
    int get hashCode =>
        fcmToken.hashCode +
        platform.hashCode +
        appVersion.hashCode;

  factory RegisterDeviceDto.fromJson(Map<String, dynamic> json) => _$RegisterDeviceDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RegisterDeviceDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Mobile platform.
enum RegisterDeviceDtoPlatformEnum {
    /// Mobile platform.
@JsonValue(r'ios')
ios(r'ios'),
    /// Mobile platform.
@JsonValue(r'android')
android(r'android'),
    /// Mobile platform.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const RegisterDeviceDtoPlatformEnum(this.value);

final String value;

@override
String toString() => value;
}


