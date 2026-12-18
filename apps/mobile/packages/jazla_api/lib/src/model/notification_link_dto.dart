//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'notification_link_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class NotificationLinkDto {
  /// Returns a new [NotificationLinkDto] instance.
  NotificationLinkDto({

    required  this.kind,

    required  this.id,
  });

      /// A product page or a category; ignore an unknown kind.
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: NotificationLinkDtoKindEnum.unknownDefaultOpenApi,
  )


  final NotificationLinkDtoKindEnum kind;



      /// The product or category id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;





    @override
    bool operator ==(Object other) => identical(this, other) || other is NotificationLinkDto &&
      other.kind == kind &&
      other.id == id;

    @override
    int get hashCode =>
        kind.hashCode +
        id.hashCode;

  factory NotificationLinkDto.fromJson(Map<String, dynamic> json) => _$NotificationLinkDtoFromJson(json);

  Map<String, dynamic> toJson() => _$NotificationLinkDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// A product page or a category; ignore an unknown kind.
enum NotificationLinkDtoKindEnum {
    /// A product page or a category; ignore an unknown kind.
@JsonValue(r'product')
product(r'product'),
    /// A product page or a category; ignore an unknown kind.
@JsonValue(r'category')
category(r'category'),
    /// A product page or a category; ignore an unknown kind.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const NotificationLinkDtoKindEnum(this.value);

final String value;

@override
String toString() => value;
}


