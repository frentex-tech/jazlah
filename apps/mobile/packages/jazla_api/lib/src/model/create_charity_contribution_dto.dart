//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/payment_method.dart';
import 'package:jazla_api/src/model/charity_intention.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_charity_contribution_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateCharityContributionDto {
  /// Returns a new [CreateCharityContributionDto] instance.
  CreateCharityContributionDto({

    required  this.sacrificeId,

    required  this.shares,

    required  this.intention,

     this.onBehalfOf,

    required  this.paymentMethod,

     this.channel,

     this.locale,
  });

      /// The sacrifice, from GET /v1/public/charity/sacrifices?status=open.
  @JsonKey(
    
    name: r'sacrificeId',
    required: true,
    includeIfNull: false,
  )


  final String sacrificeId;



      /// How many shares, 1 to the admin’s per-contribution maximum (at most 50). More than `remainingShares`: CHARITY_SHARES_UNAVAILABLE.
          // minimum: 1
          // maximum: 50
  @JsonKey(
    
    name: r'shares',
    required: true,
    includeIfNull: false,
  )


  final int shares;



      /// `self`, or `on_behalf` of the person in `onBehalfOf`.
  @JsonKey(
    
    name: r'intention',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CharityIntention.unknownDefaultOpenApi,
  )


  final CharityIntention intention;



      /// Whom it is for, 2 to 100 characters: required with `on_behalf`, refused with `self`.
  @JsonKey(
    
    name: r'onBehalfOf',
    required: false,
    includeIfNull: false,
  )


  final String? onBehalfOf;



      /// How to pay: `mada` or `card` online, or `wallet` (while the `wallet` flag is on) for the whole amount at once: no split with a card and no overdraft (WALLET_INSUFFICIENT, `details.balanceHalalas`, keeping nothing). `cod`, and `wallet` while its flag is off, are refused (PAYMENT_METHOD_NOT_AVAILABLE).
  @JsonKey(
    
    name: r'paymentMethod',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PaymentMethod.unknownDefaultOpenApi,
  )


  final PaymentMethod paymentMethod;



      /// Hosted payment return channel. Omit for the app WebView.
  @JsonKey(
    
    name: r'channel',
    required: false,
    includeIfNull: false,
  unknownEnumValue: CreateCharityContributionDtoChannelEnum.unknownDefaultOpenApi,
  )


  final CreateCharityContributionDtoChannelEnum? channel;



      /// Payment page language. Defaults to Arabic.
  @JsonKey(
    
    name: r'locale',
    required: false,
    includeIfNull: false,
  unknownEnumValue: CreateCharityContributionDtoLocaleEnum.unknownDefaultOpenApi,
  )


  final CreateCharityContributionDtoLocaleEnum? locale;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateCharityContributionDto &&
      other.sacrificeId == sacrificeId &&
      other.shares == shares &&
      other.intention == intention &&
      other.onBehalfOf == onBehalfOf &&
      other.paymentMethod == paymentMethod &&
      other.channel == channel &&
      other.locale == locale;

    @override
    int get hashCode =>
        sacrificeId.hashCode +
        shares.hashCode +
        intention.hashCode +
        onBehalfOf.hashCode +
        paymentMethod.hashCode +
        channel.hashCode +
        locale.hashCode;

  factory CreateCharityContributionDto.fromJson(Map<String, dynamic> json) => _$CreateCharityContributionDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateCharityContributionDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Hosted payment return channel. Omit for the app WebView.
enum CreateCharityContributionDtoChannelEnum {
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'app')
app(r'app'),
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'web')
web(r'web'),
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CreateCharityContributionDtoChannelEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Payment page language. Defaults to Arabic.
enum CreateCharityContributionDtoLocaleEnum {
    /// Payment page language. Defaults to Arabic.
@JsonValue(r'ar')
ar(r'ar'),
    /// Payment page language. Defaults to Arabic.
@JsonValue(r'en')
en(r'en'),
    /// Payment page language. Defaults to Arabic.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CreateCharityContributionDtoLocaleEnum(this.value);

final String value;

@override
String toString() => value;
}


