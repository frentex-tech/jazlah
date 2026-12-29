//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/reserved_animal_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_booking_animal_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitBookingAnimalResponseDto {
  /// Returns a new [VisitBookingAnimalResponseDto] instance.
  VisitBookingAnimalResponseDto({

    required  this.id,

    required  this.number,

    required  this.status,

    required  this.tagNumber,

    required  this.agreedPriceHalalas,
  });

      /// The animal (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// A readable reference: `AN-` and 6 digits, sequential.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// `reserved` (deposit due), `deposit_paid`, `scheduled` (an order exists), `linked_occasion`, `slaughtered` or `cancelled`; the last two are final.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ReservedAnimalStatus.unknownDefaultOpenApi,
  )


  final ReservedAnimalStatus status;



      /// The ear tag number.
  @JsonKey(
    
    name: r'tagNumber',
    required: true,
    includeIfNull: false,
  )


  final String tagNumber;



      /// The agreed price in halalas, VAT included; it includes slaughter and cutting.
  @JsonKey(
    
    name: r'agreedPriceHalalas',
    required: true,
    includeIfNull: false,
  )


  final int agreedPriceHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitBookingAnimalResponseDto &&
      other.id == id &&
      other.number == number &&
      other.status == status &&
      other.tagNumber == tagNumber &&
      other.agreedPriceHalalas == agreedPriceHalalas;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        status.hashCode +
        tagNumber.hashCode +
        agreedPriceHalalas.hashCode;

  factory VisitBookingAnimalResponseDto.fromJson(Map<String, dynamic> json) => _$VisitBookingAnimalResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitBookingAnimalResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

