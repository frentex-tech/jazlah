//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_payment_method.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_visit_booking_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateVisitBookingDto {
  /// Returns a new [CreateVisitBookingDto] instance.
  CreateVisitBookingDto({

    required  this.vendorId,

    required  this.date,

    required  this.start,

    required  this.visitors,

     this.method,

     this.channel,

     this.locale,
  });

      /// The vendor visited.
  @JsonKey(
    
    name: r'vendorId',
    required: true,
    includeIfNull: false,
  )


  final String vendorId;



      /// The visit day (Riyadh), `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final String date;



      /// The slot’s start, `HH:mm` Riyadh, as the slots list gives it.
  @JsonKey(
    
    name: r'start',
    required: true,
    includeIfNull: false,
  )


  final String start;



      /// How many visitors, from 1; above `maxVisitorsPerBooking` it is VISIT_VISITORS_LIMIT (`details.max`).
          // minimum: 1
  @JsonKey(
    
    name: r'visitors',
    required: true,
    includeIfNull: false,
  )


  final num visitors;



      /// Required when the vendor’s fee is above 0 (VALIDATION_FAILED on `method`), ignored when free. `wallet` takes the whole fee (while the `wallet` flag is on); `applepay` is PAYMENT_METHOD_NOT_AVAILABLE until it ships.
  @JsonKey(
    
    name: r'method',
    required: false,
    includeIfNull: false,
  unknownEnumValue: VisitPaymentMethod.unknownDefaultOpenApi,
  )


  final VisitPaymentMethod? method;



      /// Hosted payment return channel. Omit for the app WebView.
  @JsonKey(
    
    name: r'channel',
    required: false,
    includeIfNull: false,
  unknownEnumValue: CreateVisitBookingDtoChannelEnum.unknownDefaultOpenApi,
  )


  final CreateVisitBookingDtoChannelEnum? channel;



      /// Payment page language. Defaults to Arabic.
  @JsonKey(
    
    name: r'locale',
    required: false,
    includeIfNull: false,
  unknownEnumValue: CreateVisitBookingDtoLocaleEnum.unknownDefaultOpenApi,
  )


  final CreateVisitBookingDtoLocaleEnum? locale;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateVisitBookingDto &&
      other.vendorId == vendorId &&
      other.date == date &&
      other.start == start &&
      other.visitors == visitors &&
      other.method == method &&
      other.channel == channel &&
      other.locale == locale;

    @override
    int get hashCode =>
        vendorId.hashCode +
        date.hashCode +
        start.hashCode +
        visitors.hashCode +
        method.hashCode +
        channel.hashCode +
        locale.hashCode;

  factory CreateVisitBookingDto.fromJson(Map<String, dynamic> json) => _$CreateVisitBookingDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateVisitBookingDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Hosted payment return channel. Omit for the app WebView.
enum CreateVisitBookingDtoChannelEnum {
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'app')
app(r'app'),
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'web')
web(r'web'),
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CreateVisitBookingDtoChannelEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Payment page language. Defaults to Arabic.
enum CreateVisitBookingDtoLocaleEnum {
    /// Payment page language. Defaults to Arabic.
@JsonValue(r'ar')
ar(r'ar'),
    /// Payment page language. Defaults to Arabic.
@JsonValue(r'en')
en(r'en'),
    /// Payment page language. Defaults to Arabic.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CreateVisitBookingDtoLocaleEnum(this.value);

final String value;

@override
String toString() => value;
}


