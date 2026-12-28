//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/notification_link_dto.dart';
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

     this.link,

     this.conversationId,
  });

      /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.
  @JsonKey(
    
    name: r'route',
    required: true,
    includeIfNull: false,
  unknownEnumValue: NotificationDataDtoRouteEnum.unknownDefaultOpenApi,
  )


  final NotificationDataDtoRouteEnum route;



      /// Order id for `order`, charity sacrifice id for `charity`, campaign id for `campaign`, occasion request id for `occasion`, listing id for `feed_listing`, buy request id for `feed_buy_request`, application id for `feed_seller`, the recipient’s own user id for `feed`, visit booking id for `visit`; never empty. The target endpoint still enforces ownership.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Only with `campaign`, when it has a deep link; push sends it as `linkKind` and `linkId`.
  @JsonKey(
    
    name: r'link',
    required: false,
    includeIfNull: false,
  )


  final NotificationLinkDto? link;



      /// Only with `feed_buy_request`, when a seller responded: the conversation to open (#998); push sends it as `conversationId`. Absent on older notices or once the conversation is gone: open the request.
  @JsonKey(
    
    name: r'conversationId',
    required: false,
    includeIfNull: false,
  )


  final String? conversationId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is NotificationDataDto &&
      other.route == route &&
      other.id == id &&
      other.link == link &&
      other.conversationId == conversationId;

    @override
    int get hashCode =>
        route.hashCode +
        id.hashCode +
        link.hashCode +
        conversationId.hashCode;

  factory NotificationDataDto.fromJson(Map<String, dynamic> json) => _$NotificationDataDtoFromJson(json);

  Map<String, dynamic> toJson() => _$NotificationDataDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.
enum NotificationDataDtoRouteEnum {
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.
@JsonValue(r'order')
order(r'order'),
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.
@JsonValue(r'charity')
charity(r'charity'),
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.
@JsonValue(r'campaign')
campaign(r'campaign'),
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.
@JsonValue(r'occasion')
occasion(r'occasion'),
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.
@JsonValue(r'feed_listing')
feedListing(r'feed_listing'),
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.
@JsonValue(r'feed_buy_request')
feedBuyRequest(r'feed_buy_request'),
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.
@JsonValue(r'feed_seller')
feedSeller(r'feed_seller'),
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.
@JsonValue(r'feed')
feed(r'feed'),
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.
@JsonValue(r'animal')
animal(r'animal'),
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.
@JsonValue(r'visit')
visit(r'visit'),
    /// Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const NotificationDataDtoRouteEnum(this.value);

final String value;

@override
String toString() => value;
}


