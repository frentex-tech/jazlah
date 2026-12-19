//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'hide_rating_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class HideRatingDto {
  /// Returns a new [HideRatingDto] instance.
  HideRatingDto({

    required  this.reason,
  });

      /// Why, 1 to 200 characters after trimming; kept on the rating and in the audit log.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  )


  final String reason;





    @override
    bool operator ==(Object other) => identical(this, other) || other is HideRatingDto &&
      other.reason == reason;

    @override
    int get hashCode =>
        reason.hashCode;

  factory HideRatingDto.fromJson(Map<String, dynamic> json) => _$HideRatingDtoFromJson(json);

  Map<String, dynamic> toJson() => _$HideRatingDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

