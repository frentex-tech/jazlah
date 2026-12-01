//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'reviewed_submission_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReviewedSubmissionDto {
  /// Returns a new [ReviewedSubmissionDto] instance.
  ReviewedSubmissionDto({

    required  this.submittedAt,
  });

      /// The `submittedAt` of the product as the admin reviewed it (ISO 8601, as returned). If the vendor has submitted the product again since, the decision is refused with PRODUCT_CHANGE_REQUEST_SUPERSEDED: reload and review the new submission.
  @JsonKey(
    
    name: r'submittedAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime submittedAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReviewedSubmissionDto &&
      other.submittedAt == submittedAt;

    @override
    int get hashCode =>
        submittedAt.hashCode;

  factory ReviewedSubmissionDto.fromJson(Map<String, dynamic> json) => _$ReviewedSubmissionDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReviewedSubmissionDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

