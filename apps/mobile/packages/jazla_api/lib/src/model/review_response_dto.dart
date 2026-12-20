//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'review_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReviewResponseDto {
  /// Returns a new [ReviewResponseDto] instance.
  ReviewResponseDto({

    required  this.id,

    required  this.authorName,

    required  this.stars,

    required  this.comment,

    required  this.createdAt,
  });

      /// The rating’s id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The customer’s first name as on the order.
  @JsonKey(
    
    name: r'authorName',
    required: true,
    includeIfNull: false,
  )


  final String authorName;



      /// Stars, 1 to 5: for the store’s stars on a store’s reviews, the order’s stars on a product’s.
  @JsonKey(
    
    name: r'stars',
    required: true,
    includeIfNull: false,
  )


  final int stars;



      /// The comment; null when none was written or an admin hid it.
  @JsonKey(
    
    name: r'comment',
    required: true,
    includeIfNull: true,
  )


  final String? comment;



      /// When it was rated.
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReviewResponseDto &&
      other.id == id &&
      other.authorName == authorName &&
      other.stars == stars &&
      other.comment == comment &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        authorName.hashCode +
        stars.hashCode +
        (comment == null ? 0 : comment.hashCode) +
        createdAt.hashCode;

  factory ReviewResponseDto.fromJson(Map<String, dynamic> json) => _$ReviewResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReviewResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

