//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_booking_vendor_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitBookingVendorResponseDto {
  /// Returns a new [VisitBookingVendorResponseDto] instance.
  VisitBookingVendorResponseDto({

    required  this.id,

    required  this.name,

    required  this.logoUrl,

    required  this.isPlatform,
  });

      /// The vendor.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The store name.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// The store logo; null without one.
  @JsonKey(
    
    name: r'logoUrl',
    required: true,
    includeIfNull: true,
  )


  final String? logoUrl;



      /// Whether it is the platform’s own store (Jazlah).
  @JsonKey(
    
    name: r'isPlatform',
    required: true,
    includeIfNull: false,
  )


  final bool isPlatform;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitBookingVendorResponseDto &&
      other.id == id &&
      other.name == name &&
      other.logoUrl == logoUrl &&
      other.isPlatform == isPlatform;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        (logoUrl == null ? 0 : logoUrl.hashCode) +
        isPlatform.hashCode;

  factory VisitBookingVendorResponseDto.fromJson(Map<String, dynamic> json) => _$VisitBookingVendorResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitBookingVendorResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

