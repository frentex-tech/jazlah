//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'apply_feed_seller_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ApplyFeedSellerDto {
  /// Returns a new [ApplyFeedSellerDto] instance.
  ApplyFeedSellerDto({

    required  this.businessName,

     this.crNumber,

    required  this.city,

    required  this.typeIds,

     this.documentMediaId,

     this.notes,
  });

      /// The business name, 2 to 100 characters; trimmed. Shown as the seller name on listings.
  @JsonKey(
    
    name: r'businessName',
    required: true,
    includeIfNull: false,
  )


  final String businessName;



      /// The commercial registration number, exactly 10 digits; optional (null or left out: none).
  @JsonKey(
    
    name: r'crNumber',
    required: false,
    includeIfNull: false,
  )


  final String? crNumber;



      /// The seller’s city, free text, 2 to 50 characters; trimmed.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: false,
  )


  final String city;



      /// The feed types sold, 1 to 10, no repeats. An unknown id is VALIDATION_FAILED `isFeedType`; a hidden one FEED_TYPE_HIDDEN.
  @JsonKey(
    
    name: r'typeIds',
    required: true,
    includeIfNull: false,
  )


  final List<String> typeIds;



      /// The CR document: a `feed.seller-document` image the caller uploaded and confirmed (MEDIA_NOT_FOUND, MEDIA_NOT_READY otherwise). Optional.
  @JsonKey(
    
    name: r'documentMediaId',
    required: false,
    includeIfNull: false,
  )


  final String? documentMediaId;



      /// A note for the reviewer, up to 500 characters; blank is none.
  @JsonKey(
    
    name: r'notes',
    required: false,
    includeIfNull: false,
  )


  final String? notes;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ApplyFeedSellerDto &&
      other.businessName == businessName &&
      other.crNumber == crNumber &&
      other.city == city &&
      other.typeIds == typeIds &&
      other.documentMediaId == documentMediaId &&
      other.notes == notes;

    @override
    int get hashCode =>
        businessName.hashCode +
        (crNumber == null ? 0 : crNumber.hashCode) +
        city.hashCode +
        typeIds.hashCode +
        (documentMediaId == null ? 0 : documentMediaId.hashCode) +
        (notes == null ? 0 : notes.hashCode);

  factory ApplyFeedSellerDto.fromJson(Map<String, dynamic> json) => _$ApplyFeedSellerDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ApplyFeedSellerDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

