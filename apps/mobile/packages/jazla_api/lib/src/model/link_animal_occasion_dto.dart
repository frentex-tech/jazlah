//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'link_animal_occasion_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class LinkAnimalOccasionDto {
  /// Returns a new [LinkAnimalOccasionDto] instance.
  LinkAnimalOccasionDto({

    required  this.occasionRequestId,
  });

      /// The customer’s own occasion request (UUID), still `needs_quote` and with no other animal.
  @JsonKey(
    
    name: r'occasionRequestId',
    required: true,
    includeIfNull: false,
  )


  final String occasionRequestId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is LinkAnimalOccasionDto &&
      other.occasionRequestId == occasionRequestId;

    @override
    int get hashCode =>
        occasionRequestId.hashCode;

  factory LinkAnimalOccasionDto.fromJson(Map<String, dynamic> json) => _$LinkAnimalOccasionDtoFromJson(json);

  Map<String, dynamic> toJson() => _$LinkAnimalOccasionDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

