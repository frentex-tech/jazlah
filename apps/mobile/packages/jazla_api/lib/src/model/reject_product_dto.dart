//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'reject_product_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RejectProductDto {
  /// Returns a new [RejectProductDto] instance.
  RejectProductDto({

    required  this.submittedAt,

    required  this.reason,
  });

      /// The `submittedAt` of the product as the admin reviewed it (ISO 8601, as returned). If the vendor has submitted the product again since, the decision is refused with PRODUCT_CHANGE_REQUEST_SUPERSEDED: reload and review the new submission.
  @JsonKey(
    
    name: r'submittedAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime submittedAt;



      /// Why, in the words of the admin, 1 to 500 characters; trimmed. Shown to the vendor on the product, so write it for them.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  )


  final String reason;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RejectProductDto &&
      other.submittedAt == submittedAt &&
      other.reason == reason;

    @override
    int get hashCode =>
        submittedAt.hashCode +
        reason.hashCode;

  factory RejectProductDto.fromJson(Map<String, dynamic> json) => _$RejectProductDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RejectProductDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

