//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/fulfilment_method.dart';
import 'package:json_annotation/json_annotation.dart';

part 'animal_fulfilment_input_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AnimalFulfilmentInputDto {
  /// Returns a new [AnimalFulfilmentInputDto] instance.
  AnimalFulfilmentInputDto({

    required  this.method,

     this.addressId,

    required  this.date,
  });

      /// `delivery` or `pickup`, one of the options’ `fulfilmentMethods`.
  @JsonKey(
    
    name: r'method',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FulfilmentMethod.unknownDefaultOpenApi,
  )


  final FulfilmentMethod method;



      /// Delivery only, and required for it: the customer’s address (UUID).
  @JsonKey(
    
    name: r'addressId',
    required: false,
    includeIfNull: false,
  )


  final String? addressId;



      /// The day, Riyadh calendar `yyyy-MM-dd`, from GET /v1/customer/animals/{id}/days.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final String date;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AnimalFulfilmentInputDto &&
      other.method == method &&
      other.addressId == addressId &&
      other.date == date;

    @override
    int get hashCode =>
        method.hashCode +
        addressId.hashCode +
        date.hashCode;

  factory AnimalFulfilmentInputDto.fromJson(Map<String, dynamic> json) => _$AnimalFulfilmentInputDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AnimalFulfilmentInputDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

