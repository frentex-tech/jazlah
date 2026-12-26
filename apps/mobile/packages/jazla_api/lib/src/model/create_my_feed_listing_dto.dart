//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_location_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_my_feed_listing_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateMyFeedListingDto {
  /// Returns a new [CreateMyFeedListingDto] instance.
  CreateMyFeedListingDto({

    required  this.typeId,

    required  this.title,

     this.description,

    required  this.quantity,

     this.minOrderQuantity,

    required  this.unit,

     this.unitWeightKg,

    required  this.priceHalalasPerUnit,

    required  this.city,

    required  this.location,

    required  this.imageMediaIds,

    required  this.deliveryAvailable,

     this.deliveryNotes,
  });

      /// A visible feed type (GET /v1/public/feed/types).
  @JsonKey(
    
    name: r'typeId',
    required: true,
    includeIfNull: false,
  )


  final String typeId;



      /// The title, 3 to 80 characters.
  @JsonKey(
    
    name: r'title',
    required: true,
    includeIfNull: false,
  )


  final String title;



      /// Up to 1000 characters.
  @JsonKey(
    
    name: r'description',
    required: false,
    includeIfNull: false,
  )


  final String? description;



      /// How many units are for sale.
          // minimum: 1
          // maximum: 1000000
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: false,
  )


  final int quantity;



      /// The smallest order, 1 to `quantity`.
          // minimum: 1
  @JsonKey(
    
    name: r'minOrderQuantity',
    required: false,
    includeIfNull: false,
  )


  final int? minOrderQuantity;



      /// The unit (D-2).
  @JsonKey(
    
    name: r'unit',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CreateMyFeedListingDtoUnitEnum.unknownDefaultOpenApi,
  )


  final CreateMyFeedListingDtoUnitEnum unit;



      /// The weight of one bale or bag in kg (D-2), 1 to 2000; null (or left out) for ton and kg.
          // minimum: 1
          // maximum: 2000
  @JsonKey(
    
    name: r'unitWeightKg',
    required: false,
    includeIfNull: false,
  )


  final int? unitWeightKg;



      /// The price of one unit in halalas, as the seller sets it (no VAT math).
          // minimum: 1
          // maximum: 100000000
  @JsonKey(
    
    name: r'priceHalalasPerUnit',
    required: true,
    includeIfNull: false,
  )


  final int priceHalalasPerUnit;



      /// The city, free text (D-3), 2 to 50 characters.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: false,
  )


  final String city;



      /// Where the feed is, inside Saudi Arabia. Only the owner sees it exactly (D-5).
  @JsonKey(
    
    name: r'location',
    required: true,
    includeIfNull: false,
  )


  final FeedLocationDto location;



      /// 1 to 5 different ready `feed.listing-image` uploads of the caller, in display order; the first is the cover.
  @JsonKey(
    
    name: r'imageMediaIds',
    required: true,
    includeIfNull: false,
  )


  final List<String> imageMediaIds;



      /// Whether the seller delivers.
  @JsonKey(
    
    name: r'deliveryAvailable',
    required: true,
    includeIfNull: false,
  )


  final bool deliveryAvailable;



      /// Up to 200 characters, only with `deliveryAvailable`.
  @JsonKey(
    
    name: r'deliveryNotes',
    required: false,
    includeIfNull: false,
  )


  final String? deliveryNotes;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateMyFeedListingDto &&
      other.typeId == typeId &&
      other.title == title &&
      other.description == description &&
      other.quantity == quantity &&
      other.minOrderQuantity == minOrderQuantity &&
      other.unit == unit &&
      other.unitWeightKg == unitWeightKg &&
      other.priceHalalasPerUnit == priceHalalasPerUnit &&
      other.city == city &&
      other.location == location &&
      other.imageMediaIds == imageMediaIds &&
      other.deliveryAvailable == deliveryAvailable &&
      other.deliveryNotes == deliveryNotes;

    @override
    int get hashCode =>
        typeId.hashCode +
        title.hashCode +
        (description == null ? 0 : description.hashCode) +
        quantity.hashCode +
        (minOrderQuantity == null ? 0 : minOrderQuantity.hashCode) +
        unit.hashCode +
        (unitWeightKg == null ? 0 : unitWeightKg.hashCode) +
        priceHalalasPerUnit.hashCode +
        city.hashCode +
        location.hashCode +
        imageMediaIds.hashCode +
        deliveryAvailable.hashCode +
        (deliveryNotes == null ? 0 : deliveryNotes.hashCode);

  factory CreateMyFeedListingDto.fromJson(Map<String, dynamic> json) => _$CreateMyFeedListingDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateMyFeedListingDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The unit (D-2).
enum CreateMyFeedListingDtoUnitEnum {
    /// The unit (D-2).
@JsonValue(r'bale')
bale(r'bale'),
    /// The unit (D-2).
@JsonValue(r'ton')
ton(r'ton'),
    /// The unit (D-2).
@JsonValue(r'kg')
kg(r'kg'),
    /// The unit (D-2).
@JsonValue(r'bag')
bag(r'bag'),
    /// The unit (D-2).
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CreateMyFeedListingDtoUnitEnum(this.value);

final String value;

@override
String toString() => value;
}


