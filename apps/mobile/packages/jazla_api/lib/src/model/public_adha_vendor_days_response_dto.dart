//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/public_adha_vendor_day_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_adha_vendor_days_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicAdhaVendorDaysResponseDto {
  /// Returns a new [PublicAdhaVendorDaysResponseDto] instance.
  PublicAdhaVendorDaysResponseDto({

    required  this.vendorId,

    required  this.phase,

    required  this.days,
  });

      /// The vendor (UUID).
  @JsonKey(
    
    name: r'vendorId',
    required: true,
    includeIfNull: false,
  )


  final String vendorId;



      /// Where booking stands now: `closed` (every day unavailable), `early` or `direct`.
  @JsonKey(
    
    name: r'phase',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PublicAdhaVendorDaysResponseDtoPhaseEnum.unknownDefaultOpenApi,
  )


  final PublicAdhaVendorDaysResponseDtoPhaseEnum phase;



      /// The season days, by date.
  @JsonKey(
    
    name: r'days',
    required: true,
    includeIfNull: false,
  )


  final List<PublicAdhaVendorDayResponseDto> days;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicAdhaVendorDaysResponseDto &&
      other.vendorId == vendorId &&
      other.phase == phase &&
      other.days == days;

    @override
    int get hashCode =>
        vendorId.hashCode +
        phase.hashCode +
        days.hashCode;

  factory PublicAdhaVendorDaysResponseDto.fromJson(Map<String, dynamic> json) => _$PublicAdhaVendorDaysResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicAdhaVendorDaysResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Where booking stands now: `closed` (every day unavailable), `early` or `direct`.
enum PublicAdhaVendorDaysResponseDtoPhaseEnum {
    /// Where booking stands now: `closed` (every day unavailable), `early` or `direct`.
@JsonValue(r'closed')
closed(r'closed'),
    /// Where booking stands now: `closed` (every day unavailable), `early` or `direct`.
@JsonValue(r'early')
early(r'early'),
    /// Where booking stands now: `closed` (every day unavailable), `early` or `direct`.
@JsonValue(r'direct')
direct(r'direct'),
    /// Where booking stands now: `closed` (every day unavailable), `early` or `direct`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PublicAdhaVendorDaysResponseDtoPhaseEnum(this.value);

final String value;

@override
String toString() => value;
}


