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

      /// Allowlisted route key; open the authenticated order detail.
  @JsonKey(
    
    name: r'route',
    required: true,
    includeIfNull: false,
  unknownEnumValue: NotificationDataDtoRouteEnum.unknownDefaultOpenApi,
  )


  final NotificationDataDtoRouteEnum route;



      /// Order id; the order endpoint still enforces ownership.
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

/// Allowlisted route key; open the authenticated order detail.
enum NotificationDataDtoRouteEnum {
    /// Allowlisted route key; open the authenticated order detail.
@JsonValue(r'order')
order(r'order'),
    /// Allowlisted route key; open the authenticated order detail.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const NotificationDataDtoRouteEnum(this.value);

final String value;

@override
String toString() => value;
}


