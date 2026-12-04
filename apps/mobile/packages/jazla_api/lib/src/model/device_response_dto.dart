//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'device_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DeviceResponseDto {
  /// Returns a new [DeviceResponseDto] instance.
  DeviceResponseDto({

    required  this.id,

    required  this.platform,

    required  this.appVersion,
  });

      /// Opaque device id for owner-scoped unregister.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Registered device platform.
  @JsonKey(
    
    name: r'platform',
    required: true,
    includeIfNull: false,
  unknownEnumValue: DeviceResponseDtoPlatformEnum.unknownDefaultOpenApi,
  )


  final DeviceResponseDtoPlatformEnum platform;



      /// Last registered app version.
  @JsonKey(
    
    name: r'appVersion',
    required: true,
    includeIfNull: false,
  )


  final String appVersion;





    @override
    bool operator ==(Object other) => identical(this, other) || other is DeviceResponseDto &&
      other.id == id &&
      other.platform == platform &&
      other.appVersion == appVersion;

    @override
    int get hashCode =>
        id.hashCode +
        platform.hashCode +
        appVersion.hashCode;

  factory DeviceResponseDto.fromJson(Map<String, dynamic> json) => _$DeviceResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$DeviceResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Registered device platform.
enum DeviceResponseDtoPlatformEnum {
    /// Registered device platform.
@JsonValue(r'ios')
ios(r'ios'),
    /// Registered device platform.
@JsonValue(r'android')
android(r'android'),
    /// Registered device platform.
@JsonValue(r'web')
web(r'web'),
    /// Registered device platform.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const DeviceResponseDtoPlatformEnum(this.value);

final String value;

@override
String toString() => value;
}


