//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/charity_animal.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_charity_settings_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateCharitySettingsDto {
  /// Returns a new [UpdateCharitySettingsDto] instance.
  UpdateCharitySettingsDto({

    required  this.autoOpenNext,

    required  this.nextAnimal,

    required  this.nextTotalShares,

    required  this.nextPriceHalalasPerShare,

    required  this.maxSharesPerContribution,
  });

      /// Open the next batch by itself when the open one fills.
  @JsonKey(
    
    name: r'autoOpenNext',
    required: true,
    includeIfNull: false,
  )


  final bool autoOpenNext;



      /// The animal of the next batch.
  @JsonKey(
    
    name: r'nextAnimal',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CharityAnimal.unknownDefaultOpenApi,
  )


  final CharityAnimal nextAnimal;



      /// Shares of the next batch, 1 to 100.
          // minimum: 1
          // maximum: 100
  @JsonKey(
    
    name: r'nextTotalShares',
    required: true,
    includeIfNull: false,
  )


  final int nextTotalShares;



      /// Price per share of the next batch in halalas, 100 to 10000000.
          // minimum: 100
          // maximum: 10000000
  @JsonKey(
    
    name: r'nextPriceHalalasPerShare',
    required: true,
    includeIfNull: false,
  )


  final int nextPriceHalalasPerShare;



      /// The most shares per contribution, 1 to 50.
          // minimum: 1
          // maximum: 50
  @JsonKey(
    
    name: r'maxSharesPerContribution',
    required: true,
    includeIfNull: false,
  )


  final int maxSharesPerContribution;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateCharitySettingsDto &&
      other.autoOpenNext == autoOpenNext &&
      other.nextAnimal == nextAnimal &&
      other.nextTotalShares == nextTotalShares &&
      other.nextPriceHalalasPerShare == nextPriceHalalasPerShare &&
      other.maxSharesPerContribution == maxSharesPerContribution;

    @override
    int get hashCode =>
        autoOpenNext.hashCode +
        nextAnimal.hashCode +
        nextTotalShares.hashCode +
        nextPriceHalalasPerShare.hashCode +
        maxSharesPerContribution.hashCode;

  factory UpdateCharitySettingsDto.fromJson(Map<String, dynamic> json) => _$UpdateCharitySettingsDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateCharitySettingsDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

