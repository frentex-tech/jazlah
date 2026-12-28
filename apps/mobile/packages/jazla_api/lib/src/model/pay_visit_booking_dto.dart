//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_payment_method.dart';
import 'package:json_annotation/json_annotation.dart';

part 'pay_visit_booking_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PayVisitBookingDto {
  /// Returns a new [PayVisitBookingDto] instance.
  PayVisitBookingDto({

    required  this.method,

     this.channel,

     this.locale,
  });

      /// With an online attempt open, the same method answers it again and another (`wallet` too) is PAYMENT_IN_PROGRESS. `wallet` with none open pays at once and books.
  @JsonKey(
    
    name: r'method',
    required: true,
    includeIfNull: false,
  unknownEnumValue: VisitPaymentMethod.unknownDefaultOpenApi,
  )


  final VisitPaymentMethod method;



      /// Hosted payment return channel. Omit for the app WebView.
  @JsonKey(
    
    name: r'channel',
    required: false,
    includeIfNull: false,
  unknownEnumValue: PayVisitBookingDtoChannelEnum.unknownDefaultOpenApi,
  )


  final PayVisitBookingDtoChannelEnum? channel;



      /// Payment page language. Defaults to Arabic.
  @JsonKey(
    
    name: r'locale',
    required: false,
    includeIfNull: false,
  unknownEnumValue: PayVisitBookingDtoLocaleEnum.unknownDefaultOpenApi,
  )


  final PayVisitBookingDtoLocaleEnum? locale;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PayVisitBookingDto &&
      other.method == method &&
      other.channel == channel &&
      other.locale == locale;

    @override
    int get hashCode =>
        method.hashCode +
        channel.hashCode +
        locale.hashCode;

  factory PayVisitBookingDto.fromJson(Map<String, dynamic> json) => _$PayVisitBookingDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PayVisitBookingDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Hosted payment return channel. Omit for the app WebView.
enum PayVisitBookingDtoChannelEnum {
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'app')
app(r'app'),
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'web')
web(r'web'),
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PayVisitBookingDtoChannelEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Payment page language. Defaults to Arabic.
enum PayVisitBookingDtoLocaleEnum {
    /// Payment page language. Defaults to Arabic.
@JsonValue(r'ar')
ar(r'ar'),
    /// Payment page language. Defaults to Arabic.
@JsonValue(r'en')
en(r'en'),
    /// Payment page language. Defaults to Arabic.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PayVisitBookingDtoLocaleEnum(this.value);

final String value;

@override
String toString() => value;
}


