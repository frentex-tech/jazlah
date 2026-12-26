//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/conversation_context_type.dart';
import 'package:jazla_api/src/model/localized_type_name_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'conversation_context_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ConversationContextResponseDto {
  /// Returns a new [ConversationContextResponseDto] instance.
  ConversationContextResponseDto({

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

      /// A listing or a buy request.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ConversationContextType.unknownDefaultOpenApi,
  )


  final ConversationContextType type;



      /// The listing’s or request’s id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The listing title as the seller wrote it (not translated); null for a buy request (the client builds «مطلوب 5 طن برسيم» from quantity, unit and typeName) and for a removed context.
  @JsonKey(
    
    name: r'title',
    required: true,
    includeIfNull: true,
  )


  final String? title;



      /// The feed type’s name; null when removed.
  @JsonKey(
    
    name: r'typeName',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTypeNameResponseDto? typeName;



      /// The quantity in `unit`; null when removed.
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: true,
  )


  final num? quantity;



      /// The first listing photo; null for a buy request and when removed.
  @JsonKey(
    
    name: r'imageUrl',
    required: true,
    includeIfNull: true,
  )


  final String? imageUrl;



      /// Feed’s raw status (feed.md), or `removed`.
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



      /// Integer halalas per unit; null without a price.
  @JsonKey(
    
    name: r'priceHalalasPerUnit',
    required: true,
    includeIfNull: true,
  )


  final num? priceHalalasPerUnit;



      /// Feed’s unit (feed.md D-2), or null.
  @JsonKey(
    
    name: r'unit',
    required: true,
    includeIfNull: true,
  unknownEnumValue: ConversationContextResponseDtoUnitEnum.unknownDefaultOpenApi,
  )


  final ConversationContextResponseDtoUnitEnum? unit;



      /// One bale or bag in kg, or null.
  @JsonKey(
    
    name: r'unitWeightKg',
    required: true,
    includeIfNull: true,
  )


  final num? unitWeightKg;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ConversationContextResponseDto &&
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

  factory ConversationContextResponseDto.fromJson(Map<String, dynamic> json) => _$ConversationContextResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ConversationContextResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Feed’s unit (feed.md D-2), or null.
enum ConversationContextResponseDtoUnitEnum {
    /// Feed’s unit (feed.md D-2), or null.
@JsonValue(r'bale')
bale(r'bale'),
    /// Feed’s unit (feed.md D-2), or null.
@JsonValue(r'ton')
ton(r'ton'),
    /// Feed’s unit (feed.md D-2), or null.
@JsonValue(r'kg')
kg(r'kg'),
    /// Feed’s unit (feed.md D-2), or null.
@JsonValue(r'bag')
bag(r'bag'),
    /// Feed’s unit (feed.md D-2), or null.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const ConversationContextResponseDtoUnitEnum(this.value);

final String value;

@override
String toString() => value;
}


