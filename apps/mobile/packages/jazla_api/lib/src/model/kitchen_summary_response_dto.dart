//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/kitchen_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_summary_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenSummaryResponseDto {
  /// Returns a new [KitchenSummaryResponseDto] instance.
  KitchenSummaryResponseDto({

    required  this.id,

    required  this.name,

    required  this.status,
  });

      /// The kitchen (UUID); the same as `organisationId`.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The kitchen name in Arabic and English.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// `paused`: the kitchen takes no new jobs, and keeps working on those it has.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: KitchenStatus.unknownDefaultOpenApi,
  )


  final KitchenStatus status;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenSummaryResponseDto &&
      other.id == id &&
      other.name == name &&
      other.status == status;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        status.hashCode;

  factory KitchenSummaryResponseDto.fromJson(Map<String, dynamic> json) => _$KitchenSummaryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenSummaryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

