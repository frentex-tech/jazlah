//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'seller_applicant_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SellerApplicantResponseDto {
  /// Returns a new [SellerApplicantResponseDto] instance.
  SellerApplicantResponseDto({

    required  this.id,

    required  this.name,

    required  this.phone,

    required  this.isFeedSeller,

    required  this.feedBanned,
  });

      /// The customer (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Their name; null when they have none.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;



      /// Their mobile number, E.164. Null when the account has none (deleted).
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: true,
  )


  final String? phone;



      /// Whether they are an approved feed seller.
  @JsonKey(
    
    name: r'isFeedSeller',
    required: true,
    includeIfNull: false,
  )


  final bool isFeedSeller;



      /// Whether they are banned from the feed now.
  @JsonKey(
    
    name: r'feedBanned',
    required: true,
    includeIfNull: false,
  )


  final bool feedBanned;





    @override
    bool operator ==(Object other) => identical(this, other) || other is SellerApplicantResponseDto &&
      other.id == id &&
      other.name == name &&
      other.phone == phone &&
      other.isFeedSeller == isFeedSeller &&
      other.feedBanned == feedBanned;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode) +
        (phone == null ? 0 : phone.hashCode) +
        isFeedSeller.hashCode +
        feedBanned.hashCode;

  factory SellerApplicantResponseDto.fromJson(Map<String, dynamic> json) => _$SellerApplicantResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$SellerApplicantResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

