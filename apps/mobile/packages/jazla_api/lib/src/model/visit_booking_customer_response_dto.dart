//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'visit_booking_customer_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitBookingCustomerResponseDto {
  /// Returns a new [VisitBookingCustomerResponseDto] instance.
  VisitBookingCustomerResponseDto({

    required  this.id,

    required  this.name,

    required  this.phone,
  });

      /// The customer.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The account’s name; null if the customer never set one.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;



      /// The account’s mobile (E.164); null once the account is deleted.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: true,
  )


  final String? phone;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitBookingCustomerResponseDto &&
      other.id == id &&
      other.name == name &&
      other.phone == phone;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode) +
        (phone == null ? 0 : phone.hashCode);

  factory VisitBookingCustomerResponseDto.fromJson(Map<String, dynamic> json) => _$VisitBookingCustomerResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitBookingCustomerResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

