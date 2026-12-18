//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_name_dto.dart';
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

     this.slaughteredAt,

     this.distributionArea,

     this.familiesServed,
  });

      /// The proof photos and videos, 1 to 10, shown in this order: confirmed uploads with purpose `charity.proof` (POST /v1/admin/media/uploads). Another file: VALIDATION_FAILED on `proofMediaIds` (`charityProof`).
  @JsonKey(
    
    name: r'proofMediaIds',
    required: true,
    includeIfNull: false,
  )


  final List<String> proofMediaIds;



      /// The day of the slaughter, Riyadh calendar `yyyy-MM-dd`; after today: VALIDATION_FAILED `notInFuture`. Left out or null: not shown.
  @JsonKey(
    
    name: r'slaughteredAt',
    required: false,
    includeIfNull: false,
  )


  final String? slaughteredAt;



      /// Where the meat was distributed, in Arabic and English (both, 2 to 100 characters each). Left out or null: not shown.
  @JsonKey(
    
    name: r'distributionArea',
    required: false,
    includeIfNull: false,
  )


  final LocalizedNameDto? distributionArea;



      /// How many families received the meat. Left out or null: not shown.
          // minimum: 1
          // maximum: 100000
  @JsonKey(
    
    name: r'familiesServed',
    required: false,
    includeIfNull: false,
  )


  final int? familiesServed;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ExecuteCharitySacrificeDto &&
      other.proofMediaIds == proofMediaIds &&
      other.slaughteredAt == slaughteredAt &&
      other.distributionArea == distributionArea &&
      other.familiesServed == familiesServed;

    @override
    int get hashCode =>
        proofMediaIds.hashCode +
        (slaughteredAt == null ? 0 : slaughteredAt.hashCode) +
        (distributionArea == null ? 0 : distributionArea.hashCode) +
        (familiesServed == null ? 0 : familiesServed.hashCode);

  factory ExecuteCharitySacrificeDto.fromJson(Map<String, dynamic> json) => _$ExecuteCharitySacrificeDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ExecuteCharitySacrificeDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

