//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'execute_charity_sacrifice_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ExecuteCharitySacrificeDto {
  /// Returns a new [ExecuteCharitySacrificeDto] instance.
  ExecuteCharitySacrificeDto({

    required  this.proofMediaIds,
  });

      /// The proof photos and videos, 1 to 10: confirmed uploads with purpose `charity.proof` (POST /v1/admin/media/uploads). Another file: VALIDATION_FAILED on `proofMediaIds`.
  @JsonKey(
    
    name: r'proofMediaIds',
    required: true,
    includeIfNull: false,
  )


  final List<String> proofMediaIds;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ExecuteCharitySacrificeDto &&
      other.proofMediaIds == proofMediaIds;

    @override
    int get hashCode =>
        proofMediaIds.hashCode;

  factory ExecuteCharitySacrificeDto.fromJson(Map<String, dynamic> json) => _$ExecuteCharitySacrificeDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ExecuteCharitySacrificeDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

