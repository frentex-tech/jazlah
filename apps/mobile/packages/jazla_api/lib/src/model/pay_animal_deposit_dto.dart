//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/payment_channel.dart';
import 'package:jazla_api/src/model/animal_deposit_method.dart';
import 'package:jazla_api/src/model/payment_locale.dart';
import 'package:json_annotation/json_annotation.dart';

part 'pay_animal_deposit_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PayAnimalDepositDto {
  /// Returns a new [PayAnimalDepositDto] instance.
  PayAnimalDepositDto({

    required  this.method,

     this.channel,

     this.locale,
  });

      /// `mada` or `card` online, or `wallet` for the whole deposit (no split; WALLET_INSUFFICIENT below it, FEATURE_DISABLED while the `wallet` flag is off). Never cash.
  @JsonKey(
    
    name: r'method',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AnimalDepositMethod.unknownDefaultOpenApi,
  )


  final AnimalDepositMethod method;



      /// Hosted payment return channel. Omit for the app WebView.
  @JsonKey(
    
    name: r'channel',
    required: false,
    includeIfNull: false,
  unknownEnumValue: PaymentChannel.unknownDefaultOpenApi,
  )


  final PaymentChannel? channel;



      /// Payment page language. Defaults to Arabic.
  @JsonKey(
    
    name: r'locale',
    required: false,
    includeIfNull: false,
  unknownEnumValue: PaymentLocale.unknownDefaultOpenApi,
  )


  final PaymentLocale? locale;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PayAnimalDepositDto &&
      other.method == method &&
      other.channel == channel &&
      other.locale == locale;

    @override
    int get hashCode =>
        method.hashCode +
        channel.hashCode +
        locale.hashCode;

  factory PayAnimalDepositDto.fromJson(Map<String, dynamic> json) => _$PayAnimalDepositDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PayAnimalDepositDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

