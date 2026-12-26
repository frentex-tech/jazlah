//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_seller_rejection_reason.dart';
import 'package:json_annotation/json_annotation.dart';

part 'reject_seller_application_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RejectSellerApplicationDto {
  /// Returns a new [RejectSellerApplicationDto] instance.
  RejectSellerApplicationDto({

    required  this.reasonCode,

     this.note,
  });

      /// Why (§3.5); the app shows its label to the applicant.
  @JsonKey(
    
    name: r'reasonCode',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedSellerRejectionReason.unknownDefaultOpenApi,
  )


  final FeedSellerRejectionReason reasonCode;



      /// Shown after the label, 0 to 500 characters; trimmed, empty becomes null. Required with `other` (VALIDATION_FAILED `isNotEmpty`).
  @JsonKey(
    
    name: r'note',
    required: false,
    includeIfNull: false,
  )


  final String? note;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RejectSellerApplicationDto &&
      other.reasonCode == reasonCode &&
      other.note == note;

    @override
    int get hashCode =>
        reasonCode.hashCode +
        (note == null ? 0 : note.hashCode);

  factory RejectSellerApplicationDto.fromJson(Map<String, dynamic> json) => _$RejectSellerApplicationDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RejectSellerApplicationDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

