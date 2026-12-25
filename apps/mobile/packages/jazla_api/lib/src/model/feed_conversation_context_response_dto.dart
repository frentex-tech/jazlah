//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'feed_conversation_context_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedConversationContextResponseDto {
  /// Returns a new [FeedConversationContextResponseDto] instance.
  FeedConversationContextResponseDto({

    required  this.type,

    required  this.id,

    required  this.title,

    required  this.typeName,

    required  this.quantity,

    required  this.imageUrl,

    required  this.status,

    required  this.available,

    required  this.priceHalalasPerUnit,

    required  this.unit,

    required  this.unitWeightKg,
  });

      /// What the conversation is about.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedConversationContextResponseDtoTypeEnum.unknownDefaultOpenApi,
  )


  final FeedConversationContextResponseDtoTypeEnum type;



      /// The listing or buy request id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The listing title; null for a buy request (the client builds its line).
  @JsonKey(
    
    name: r'title',
    required: true,
    includeIfNull: true,
  )


  final String? title;



      /// The feed type’s name; null when the context no longer exists.
  @JsonKey(
    
    name: r'typeName',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? typeName;



      /// The quantity in `unit`; null when the context no longer exists.
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: true,
  )


  final num? quantity;



      /// The listing cover; null for a buy request.
  @JsonKey(
    
    name: r'imageUrl',
    required: true,
    includeIfNull: true,
  )


  final String? imageUrl;



      /// Feed’s raw status of the listing or request.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  )


  final String status;



      /// True only for an active listing or an open request.
  @JsonKey(
    
    name: r'available',
    required: true,
    includeIfNull: false,
  )


  final bool available;



      /// The listing price or the request budget per unit, in halalas.
  @JsonKey(
    
    name: r'priceHalalasPerUnit',
    required: true,
    includeIfNull: true,
  )


  final num? priceHalalasPerUnit;



      /// The unit code.
  @JsonKey(
    
    name: r'unit',
    required: true,
    includeIfNull: true,
  unknownEnumValue: FeedConversationContextResponseDtoUnitEnum.unknownDefaultOpenApi,
  )


  final FeedConversationContextResponseDtoUnitEnum? unit;



      /// One bale or bag in kg; null otherwise.
  @JsonKey(
    
    name: r'unitWeightKg',
    required: true,
    includeIfNull: true,
  )


  final num? unitWeightKg;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedConversationContextResponseDto &&
      other.type == type &&
      other.id == id &&
      other.title == title &&
      other.typeName == typeName &&
      other.quantity == quantity &&
      other.imageUrl == imageUrl &&
      other.status == status &&
      other.available == available &&
      other.priceHalalasPerUnit == priceHalalasPerUnit &&
      other.unit == unit &&
      other.unitWeightKg == unitWeightKg;

    @override
    int get hashCode =>
        type.hashCode +
        id.hashCode +
        (title == null ? 0 : title.hashCode) +
        (typeName == null ? 0 : typeName.hashCode) +
        (quantity == null ? 0 : quantity.hashCode) +
        (imageUrl == null ? 0 : imageUrl.hashCode) +
        status.hashCode +
        available.hashCode +
        (priceHalalasPerUnit == null ? 0 : priceHalalasPerUnit.hashCode) +
        (unit == null ? 0 : unit.hashCode) +
        (unitWeightKg == null ? 0 : unitWeightKg.hashCode);

  factory FeedConversationContextResponseDto.fromJson(Map<String, dynamic> json) => _$FeedConversationContextResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedConversationContextResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// What the conversation is about.
enum FeedConversationContextResponseDtoTypeEnum {
    /// What the conversation is about.
@JsonValue(r'feed_listing')
listing(r'feed_listing'),
    /// What the conversation is about.
@JsonValue(r'feed_buy_request')
buyRequest(r'feed_buy_request'),
    /// What the conversation is about.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const FeedConversationContextResponseDtoTypeEnum(this.value);

final String value;

@override
String toString() => value;
}


/// The unit code.
enum FeedConversationContextResponseDtoUnitEnum {
    /// The unit code.
@JsonValue(r'bale')
bale(r'bale'),
    /// The unit code.
@JsonValue(r'ton')
ton(r'ton'),
    /// The unit code.
@JsonValue(r'kg')
kg(r'kg'),
    /// The unit code.
@JsonValue(r'bag')
bag(r'bag'),
    /// The unit code.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const FeedConversationContextResponseDtoUnitEnum(this.value);

final String value;

@override
String toString() => value;
}


