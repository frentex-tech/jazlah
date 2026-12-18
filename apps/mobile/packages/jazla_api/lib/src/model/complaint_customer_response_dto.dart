//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'complaint_customer_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ComplaintCustomerResponseDto {
  /// Returns a new [ComplaintCustomerResponseDto] instance.
  ComplaintCustomerResponseDto({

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



      /// Their name; null if not set.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;



      /// Their mobile, E.164.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: false,
  )


  final String phone;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ComplaintCustomerResponseDto &&
      other.id == id &&
      other.name == name &&
      other.phone == phone;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode) +
        phone.hashCode;

  factory ComplaintCustomerResponseDto.fromJson(Map<String, dynamic> json) => _$ComplaintCustomerResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ComplaintCustomerResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

