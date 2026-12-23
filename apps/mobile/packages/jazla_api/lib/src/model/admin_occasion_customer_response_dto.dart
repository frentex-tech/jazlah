//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_occasion_customer_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminOccasionCustomerResponseDto {
  /// Returns a new [AdminOccasionCustomerResponseDto] instance.
  AdminOccasionCustomerResponseDto({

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



      /// Their name; null if they gave none.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;



      /// Their mobile (E.164); null once the account is deleted.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: true,
  )


  final String? phone;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminOccasionCustomerResponseDto &&
      other.id == id &&
      other.name == name &&
      other.phone == phone;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode) +
        (phone == null ? 0 : phone.hashCode);

  factory AdminOccasionCustomerResponseDto.fromJson(Map<String, dynamic> json) => _$AdminOccasionCustomerResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminOccasionCustomerResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

