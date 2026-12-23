//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_online_method.dart';
import 'package:jazla_api/src/model/occasion_pay_part.dart';
import 'package:json_annotation/json_annotation.dart';

part 'pay_occasion_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PayOccasionDto {
  /// Returns a new [PayOccasionDto] instance.
  PayOccasionDto({

    required  this.part_,

    required  this.method,

     this.channel,

     this.locale,
  });

      /// `deposit` or `full` for the first payment (from `accepted`, before `quoteExpiresAt`); `balance` after the deposit.
  @JsonKey(
    
    name: r'part',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionPayPart.unknownDefaultOpenApi,
  )


  final OccasionPayPart part_;



      /// How it is paid online.
  @JsonKey(
    
    name: r'method',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionOnlineMethod.unknownDefaultOpenApi,
  )


  final OccasionOnlineMethod method;



      /// Hosted payment return channel. Omit for the app WebView.
  @JsonKey(
    
    name: r'channel',
    required: false,
    includeIfNull: false,
  unknownEnumValue: PayOccasionDtoChannelEnum.unknownDefaultOpenApi,
  )


  final PayOccasionDtoChannelEnum? channel;



      /// Payment page language. Defaults to Arabic.
  @JsonKey(
    
    name: r'locale',
    required: false,
    includeIfNull: false,
  unknownEnumValue: PayOccasionDtoLocaleEnum.unknownDefaultOpenApi,
  )


  final PayOccasionDtoLocaleEnum? locale;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PayOccasionDto &&
      other.part_ == part_ &&
      other.method == method &&
      other.channel == channel &&
      other.locale == locale;

    @override
    int get hashCode =>
        part_.hashCode +
        method.hashCode +
        channel.hashCode +
        locale.hashCode;

  factory PayOccasionDto.fromJson(Map<String, dynamic> json) => _$PayOccasionDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PayOccasionDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Hosted payment return channel. Omit for the app WebView.
enum PayOccasionDtoChannelEnum {
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'app')
app(r'app'),
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'web')
web(r'web'),
    /// Hosted payment return channel. Omit for the app WebView.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PayOccasionDtoChannelEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Payment page language. Defaults to Arabic.
enum PayOccasionDtoLocaleEnum {
    /// Payment page language. Defaults to Arabic.
@JsonValue(r'ar')
ar(r'ar'),
    /// Payment page language. Defaults to Arabic.
@JsonValue(r'en')
en(r'en'),
    /// Payment page language. Defaults to Arabic.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PayOccasionDtoLocaleEnum(this.value);

final String value;

@override
String toString() => value;
}


