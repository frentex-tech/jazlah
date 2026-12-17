//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/payment_method.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_payment_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreatePaymentDto {
  /// Returns a new [CreatePaymentDto] instance.
  CreatePaymentDto({

     this.channel,

     this.locale,

    required  this.paymentMethod,

     this.walletAmountHalalas,
  });

      /// Hosted payment return channel. Omit for the app WebView.
  @JsonKey(
    
    name: r'channel',
    required: false,
    includeIfNull: false,
  unknownEnumValue: CreatePaymentDtoChannelEnum.unknownDefaultOpenApi,
  )


  final CreatePaymentDtoChannelEnum? channel;



      /// Web result language. Defaults to Arabic.
  @JsonKey(
    
    name: r'locale',
    required: false,
    includeIfNull: false,
  unknownEnumValue: CreatePaymentDtoLocaleEnum.unknownDefaultOpenApi,
  )


  final CreatePaymentDtoLocaleEnum? locale;



      /// The method, from GET /v1/customer/checkout/payment-methods?orderId=.
  @JsonKey(
    
    name: r'paymentMethod',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PaymentMethod.unknownDefaultOpenApi,
  )


  final PaymentMethod paymentMethod;



      /// Part of the total to take from the wallet with another method, in halalas, 0 to less than the total; left out: 0. With `wallet` leave it out: the whole total is taken. More than the balance: WALLET_INSUFFICIENT.
          // minimum: 0
  @JsonKey(
    
    name: r'walletAmountHalalas',
    required: false,
    includeIfNull: false,
  )


  final int? walletAmountHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreatePaymentDto &&
      other.channel == channel &&
      other.locale == locale &&
      other.paymentMethod == paymentMethod &&
      other.walletAmountHalalas == walletAmountHalalas;

    @override
    int get hashCode =>
        channel.hashCode +
        locale.hashCode +
        paymentMethod.hashCode +
        walletAmountHalalas.hashCode;

  factory CreatePaymentDto.fromJson(Map<String, dynamic> json) => _$CreatePaymentDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreatePaymentDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Hosted payment return channel. Omit for the app WebView.
enum CreatePaymentDtoChannelEnum {
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'app')
app(r'app'),
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'web')
web(r'web'),
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CreatePaymentDtoChannelEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Web result language. Defaults to Arabic.
enum CreatePaymentDtoLocaleEnum {
    /// Web result language. Defaults to Arabic.
@JsonValue(r'ar')
ar(r'ar'),
    /// Web result language. Defaults to Arabic.
@JsonValue(r'en')
en(r'en'),
    /// Web result language. Defaults to Arabic.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CreatePaymentDtoLocaleEnum(this.value);

final String value;

@override
String toString() => value;
}


