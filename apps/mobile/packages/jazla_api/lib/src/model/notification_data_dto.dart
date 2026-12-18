//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'notification_data_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class NotificationDataDto {
  /// Returns a new [NotificationDataDto] instance.
  NotificationDataDto({

    required  this.route,

    required  this.id,
  });

      /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch. Show an unknown route as a plain message.
  @JsonKey(
    
    name: r'route',
    required: true,
    includeIfNull: false,
  unknownEnumValue: NotificationDataDtoRouteEnum.unknownDefaultOpenApi,
  )


  final NotificationDataDtoRouteEnum route;



      /// Order id for `order`, charity sacrifice id for `charity`; never empty. The target endpoint still enforces ownership.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;





    @override
    bool operator ==(Object other) => identical(this, other) || other is NotificationDataDto &&
      other.route == route &&
      other.id == id;

    @override
    int get hashCode =>
        route.hashCode +
        id.hashCode;

  factory NotificationDataDto.fromJson(Map<String, dynamic> json) => _$NotificationDataDtoFromJson(json);

  Map<String, dynamic> toJson() => _$NotificationDataDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch. Show an unknown route as a plain message.
enum NotificationDataDtoRouteEnum {
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch. Show an unknown route as a plain message.
@JsonValue(r'order')
order(r'order'),
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch. Show an unknown route as a plain message.
@JsonValue(r'charity')
charity(r'charity'),
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch. Show an unknown route as a plain message.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const NotificationDataDtoRouteEnum(this.value);

final String value;

@override
String toString() => value;
}


