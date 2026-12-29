//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'reserved_animal_customer_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReservedAnimalCustomerResponseDto {
  /// Returns a new [ReservedAnimalCustomerResponseDto] instance.
  ReservedAnimalCustomerResponseDto({

    required  this.id,

    required  this.name,

    required  this.phone,
  });

      /// The customer (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The profile’s full name; null when not set.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;



      /// The customer’s mobile, in full for the booking’s vendor.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: false,
  )


  final String phone;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReservedAnimalCustomerResponseDto &&
      other.id == id &&
      other.name == name &&
      other.phone == phone;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode) +
        phone.hashCode;

  factory ReservedAnimalCustomerResponseDto.fromJson(Map<String, dynamic> json) => _$ReservedAnimalCustomerResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReservedAnimalCustomerResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

