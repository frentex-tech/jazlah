//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'quote_occasion_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class QuoteOccasionDto {
  /// Returns a new [QuoteOccasionDto] instance.
  QuoteOccasionDto({

    required  this.carcassUnitHalalas,

    required  this.servicesHalalas,

    required  this.deliveryHalalas,

     this.note,
  });

      /// The price of one carcass in halalas, VAT included; replaces every line’s unit price. 1 to 100000000.
          // minimum: 1
          // maximum: 100000000
  @JsonKey(
    
    name: r'carcassUnitHalalas',
    required: true,
    includeIfNull: false,
  )


  final int carcassUnitHalalas;



      /// Slaughter, cutting and packing, in halalas. 0 to 100000000.
          // minimum: 0
          // maximum: 100000000
  @JsonKey(
    
    name: r'servicesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int servicesHalalas;



      /// Delivery, in halalas. 0 to 100000000.
          // minimum: 0
          // maximum: 100000000
  @JsonKey(
    
    name: r'deliveryHalalas',
    required: true,
    includeIfNull: false,
  )


  final int deliveryHalalas;



      /// A note the customer sees, up to 500 characters; trimmed.
  @JsonKey(
    
    name: r'note',
    required: false,
    includeIfNull: false,
  )


  final String? note;





    @override
    bool operator ==(Object other) => identical(this, other) || other is QuoteOccasionDto &&
      other.carcassUnitHalalas == carcassUnitHalalas &&
      other.servicesHalalas == servicesHalalas &&
      other.deliveryHalalas == deliveryHalalas &&
      other.note == note;

    @override
    int get hashCode =>
        carcassUnitHalalas.hashCode +
        servicesHalalas.hashCode +
        deliveryHalalas.hashCode +
        note.hashCode;

  factory QuoteOccasionDto.fromJson(Map<String, dynamic> json) => _$QuoteOccasionDtoFromJson(json);

  Map<String, dynamic> toJson() => _$QuoteOccasionDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

