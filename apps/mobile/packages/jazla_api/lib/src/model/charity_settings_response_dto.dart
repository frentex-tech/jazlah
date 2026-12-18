//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/charity_animal.dart';
import 'package:json_annotation/json_annotation.dart';

part 'charity_settings_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CharitySettingsResponseDto {
  /// Returns a new [CharitySettingsResponseDto] instance.
  CharitySettingsResponseDto({

    required  this.autoOpenNext,

    required  this.nextAnimal,

    required  this.nextTotalShares,

    required  this.nextPriceHalalasPerShare,

    required  this.maxSharesPerContribution,
  });

      /// Whether a new sacrifice opens by itself when the open one fills.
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



      /// Shares of the next batch.
  @JsonKey(
    
    name: r'nextTotalShares',
    required: true,
    includeIfNull: false,
  )


  final int nextTotalShares;



      /// Price per share of the next batch, in halalas.
  @JsonKey(
    
    name: r'nextPriceHalalasPerShare',
    required: true,
    includeIfNull: false,
  )


  final int nextPriceHalalasPerShare;



      /// The most shares one contribution may buy.
  @JsonKey(
    
    name: r'maxSharesPerContribution',
    required: true,
    includeIfNull: false,
  )


  final int maxSharesPerContribution;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CharitySettingsResponseDto &&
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

  factory CharitySettingsResponseDto.fromJson(Map<String, dynamic> json) => _$CharitySettingsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CharitySettingsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

