//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/animal_fulfilment_input_dto.dart';
import 'package:jazla_api/src/model/payment_channel.dart';
import 'package:jazla_api/src/model/payment_method.dart';
import 'package:jazla_api/src/model/product_packaging.dart';
import 'package:jazla_api/src/model/payment_locale.dart';
import 'package:json_annotation/json_annotation.dart';

part 'schedule_animal_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ScheduleAnimalDto {
  /// Returns a new [ScheduleAnimalDto] instance.
  ScheduleAnimalDto({

    required  this.fulfilment,

     this.cuttingStyleId,

     this.packaging,

     this.exclusionItemIds,

     this.notes,

    required  this.paymentMethod,

     this.walletAmountHalalas,

     this.channel,

     this.locale,
  });

      /// How and on which day it is received.
  @JsonKey(
    
    name: r'fulfilment',
    required: true,
    includeIfNull: false,
  )


  final AnimalFulfilmentInputDto fulfilment;



      /// The cutting style (`cuttingStyles[].id` of the options); null or left out: none.
  @JsonKey(
    
    name: r'cuttingStyleId',
    required: false,
    includeIfNull: false,
  )


  final String? cuttingStyleId;



      /// The packaging (`packagings[].packaging` of the options); null or left out: none.
  @JsonKey(
    
    name: r'packaging',
    required: false,
    includeIfNull: false,
  unknownEnumValue: ProductPackaging.unknownDefaultOpenApi,
  )


  final ProductPackaging? packaging;



      /// The \"without\" items (`exclusionItems[].id` of the options), each once, at most 20; left out: none.
  @JsonKey(
    
    name: r'exclusionItemIds',
    required: false,
    includeIfNull: false,
  )


  final List<String>? exclusionItemIds;



      /// A note for the store, up to 500 characters; null or left out: none.
  @JsonKey(
    
    name: r'notes',
    required: false,
    includeIfNull: false,
  )


  final String? notes;



      /// The method, from the quote’s `paymentMethods`, by checkout’s rules. Still required and kept when the total is 0.
  @JsonKey(
    
    name: r'paymentMethod',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PaymentMethod.unknownDefaultOpenApi,
  )


  final PaymentMethod paymentMethod;



      /// Part of the total to take from the wallet with another method, in halalas; left out: 0. With `wallet` leave it out: the whole total is taken. More than the balance: WALLET_INSUFFICIENT.
          // minimum: 0
  @JsonKey(
    
    name: r'walletAmountHalalas',
    required: false,
    includeIfNull: false,
  )


  final int? walletAmountHalalas;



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
    bool operator ==(Object other) => identical(this, other) || other is ScheduleAnimalDto &&
      other.fulfilment == fulfilment &&
      other.cuttingStyleId == cuttingStyleId &&
      other.packaging == packaging &&
      other.exclusionItemIds == exclusionItemIds &&
      other.notes == notes &&
      other.paymentMethod == paymentMethod &&
      other.walletAmountHalalas == walletAmountHalalas &&
      other.channel == channel &&
      other.locale == locale;

    @override
    int get hashCode =>
        fulfilment.hashCode +
        (cuttingStyleId == null ? 0 : cuttingStyleId.hashCode) +
        (packaging == null ? 0 : packaging.hashCode) +
        exclusionItemIds.hashCode +
        (notes == null ? 0 : notes.hashCode) +
        paymentMethod.hashCode +
        walletAmountHalalas.hashCode +
        channel.hashCode +
        locale.hashCode;

  factory ScheduleAnimalDto.fromJson(Map<String, dynamic> json) => _$ScheduleAnimalDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ScheduleAnimalDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

