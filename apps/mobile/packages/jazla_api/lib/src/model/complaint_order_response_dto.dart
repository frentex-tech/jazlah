//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'complaint_order_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ComplaintOrderResponseDto {
  /// Returns a new [ComplaintOrderResponseDto] instance.
  ComplaintOrderResponseDto({

    required  this.id,

    required  this.number,

    required  this.vendorId,

    required  this.vendorName,

    required  this.totalHalalas,

    required  this.refundableHalalas,
  });

      /// The order (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The order number.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// The store that fulfilled it (UUID).
  @JsonKey(
    
    name: r'vendorId',
    required: true,
    includeIfNull: false,
  )


  final String vendorId;



      /// Its name.
  @JsonKey(
    
    name: r'vendorName',
    required: true,
    includeIfNull: false,
  )


  final String vendorName;



      /// The order total, in halalas.
  @JsonKey(
    
    name: r'totalHalalas',
    required: true,
    includeIfNull: false,
  )


  final int totalHalalas;



      /// What can still be refunded, in halalas: paid minus earlier refunds.
  @JsonKey(
    
    name: r'refundableHalalas',
    required: true,
    includeIfNull: false,
  )


  final int refundableHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ComplaintOrderResponseDto &&
      other.id == id &&
      other.number == number &&
      other.vendorId == vendorId &&
      other.vendorName == vendorName &&
      other.totalHalalas == totalHalalas &&
      other.refundableHalalas == refundableHalalas;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        vendorId.hashCode +
        vendorName.hashCode +
        totalHalalas.hashCode +
        refundableHalalas.hashCode;

  factory ComplaintOrderResponseDto.fromJson(Map<String, dynamic> json) => _$ComplaintOrderResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ComplaintOrderResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

