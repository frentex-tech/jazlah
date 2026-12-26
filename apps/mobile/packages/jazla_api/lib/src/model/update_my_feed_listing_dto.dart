//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_location_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_my_feed_listing_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateMyFeedListingDto {
  /// Returns a new [UpdateMyFeedListingDto] instance.
  UpdateMyFeedListingDto({

     this.typeId,

     this.title,

     this.description,

     this.quantity,

     this.minOrderQuantity,

     this.unit,

     this.unitWeightKg,

     this.priceHalalasPerUnit,

     this.city,

     this.location,

     this.imageMediaIds,

     this.deliveryAvailable,

     this.deliveryNotes,
  });

      /// A visible feed type; keeping a now hidden type is allowed.
  @JsonKey(
    
    name: r'typeId',
    required: false,
    includeIfNull: false,
  )


  final String? typeId;



      /// 3 to 80 characters.
  @JsonKey(
    
    name: r'title',
    required: false,
    includeIfNull: false,
  )


  final String? title;



      /// Up to 1000 characters; null clears it.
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
    required: false,
    includeIfNull: false,
  )


  final int? quantity;



      /// The smallest order, 1 to `quantity`; null clears it.
          // minimum: 1
  @JsonKey(
    
    name: r'minOrderQuantity',
    required: false,
    includeIfNull: false,
  )


  final int? minOrderQuantity;



      /// The unit (D-2); moving to ton or kg drops the weight unless it is sent.
  @JsonKey(
    
    name: r'unit',
    required: false,
    includeIfNull: false,
  unknownEnumValue: UpdateMyFeedListingDtoUnitEnum.unknownDefaultOpenApi,
  )


  final UpdateMyFeedListingDtoUnitEnum? unit;



      /// The weight of one bale or bag in kg (D-2); null clears it.
          // minimum: 1
          // maximum: 2000
  @JsonKey(
    
    name: r'unitWeightKg',
    required: false,
    includeIfNull: false,
  )


  final int? unitWeightKg;



      /// The price of one unit in halalas.
          // minimum: 1
          // maximum: 100000000
  @JsonKey(
    
    name: r'priceHalalasPerUnit',
    required: false,
    includeIfNull: false,
  )


  final int? priceHalalasPerUnit;



      /// The city, 2 to 50 characters.
  @JsonKey(
    
    name: r'city',
    required: false,
    includeIfNull: false,
  )


  final String? city;



      /// Where the feed is, inside Saudi Arabia.
  @JsonKey(
    
    name: r'location',
    required: false,
    includeIfNull: false,
  )


  final FeedLocationDto? location;



      /// The new gallery, 1 to 5 ready `feed.listing-image` uploads of the caller, in order.
  @JsonKey(
    
    name: r'imageMediaIds',
    required: false,
    includeIfNull: false,
  )


  final List<String>? imageMediaIds;



      /// Whether the seller delivers; turning it off drops the notes unless they are sent.
  @JsonKey(
    
    name: r'deliveryAvailable',
    required: false,
    includeIfNull: false,
  )


  final bool? deliveryAvailable;



      /// Up to 200 characters, only with delivery; null clears them.
  @JsonKey(
    
    name: r'deliveryNotes',
    required: false,
    includeIfNull: false,
  )


  final String? deliveryNotes;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateMyFeedListingDto &&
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

  factory UpdateMyFeedListingDto.fromJson(Map<String, dynamic> json) => _$UpdateMyFeedListingDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateMyFeedListingDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The unit (D-2); moving to ton or kg drops the weight unless it is sent.
enum UpdateMyFeedListingDtoUnitEnum {
    /// The unit (D-2); moving to ton or kg drops the weight unless it is sent.
@JsonValue(r'bale')
bale(r'bale'),
    /// The unit (D-2); moving to ton or kg drops the weight unless it is sent.
@JsonValue(r'ton')
ton(r'ton'),
    /// The unit (D-2); moving to ton or kg drops the weight unless it is sent.
@JsonValue(r'kg')
kg(r'kg'),
    /// The unit (D-2); moving to ton or kg drops the weight unless it is sent.
@JsonValue(r'bag')
bag(r'bag'),
    /// The unit (D-2); moving to ton or kg drops the weight unless it is sent.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const UpdateMyFeedListingDtoUnitEnum(this.value);

final String value;

@override
String toString() => value;
}


