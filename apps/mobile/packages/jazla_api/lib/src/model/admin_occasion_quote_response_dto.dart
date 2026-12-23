//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/admin_occasion_staff_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_occasion_quote_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminOccasionQuoteResponseDto {
  /// Returns a new [AdminOccasionQuoteResponseDto] instance.
  AdminOccasionQuoteResponseDto({

    required  this.carcassUnitHalalas,

    required  this.servicesHalalas,

    required  this.deliveryHalalas,

    required  this.note,

    required  this.quotedAt,

    required  this.expiresAt,

    required  this.quotedBy,
  });

      /// The admin’s price per carcass, halalas, VAT included; null on an automatic quote.
  @JsonKey(
    
    name: r'carcassUnitHalalas',
    required: true,
    includeIfNull: true,
  )


  final int? carcassUnitHalalas;



      /// Services (slaughter, cutting, packing), halalas; 0 on an automatic quote.
  @JsonKey(
    
    name: r'servicesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int servicesHalalas;



      /// Delivery, halalas; 0 for pickup.
  @JsonKey(
    
    name: r'deliveryHalalas',
    required: true,
    includeIfNull: false,
  )


  final int deliveryHalalas;



      /// The admin’s note to the customer; null when none.
  @JsonKey(
    
    name: r'note',
    required: true,
    includeIfNull: true,
  )


  final String? note;



      /// When it was quoted (UTC).
  @JsonKey(
    
    name: r'quotedAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime quotedAt;



      /// Until when it can be accepted and the first payment made (UTC); «العرض صالح حتى».
  @JsonKey(
    
    name: r'expiresAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime expiresAt;



      /// Who quoted it; null on an automatic quote.
  @JsonKey(
    
    name: r'quotedBy',
    required: true,
    includeIfNull: true,
  )


  final AdminOccasionStaffResponseDto? quotedBy;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminOccasionQuoteResponseDto &&
      other.carcassUnitHalalas == carcassUnitHalalas &&
      other.servicesHalalas == servicesHalalas &&
      other.deliveryHalalas == deliveryHalalas &&
      other.note == note &&
      other.quotedAt == quotedAt &&
      other.expiresAt == expiresAt &&
      other.quotedBy == quotedBy;

    @override
    int get hashCode =>
        (carcassUnitHalalas == null ? 0 : carcassUnitHalalas.hashCode) +
        servicesHalalas.hashCode +
        deliveryHalalas.hashCode +
        (note == null ? 0 : note.hashCode) +
        quotedAt.hashCode +
        expiresAt.hashCode +
        (quotedBy == null ? 0 : quotedBy.hashCode);

  factory AdminOccasionQuoteResponseDto.fromJson(Map<String, dynamic> json) => _$AdminOccasionQuoteResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminOccasionQuoteResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

