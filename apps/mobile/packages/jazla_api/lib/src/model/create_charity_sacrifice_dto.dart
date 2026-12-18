//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/charity_animal.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_charity_sacrifice_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateCharitySacrificeDto {
  /// Returns a new [CreateCharitySacrificeDto] instance.
  CreateCharitySacrificeDto({

    required  this.animal,

    required  this.totalShares,

    required  this.priceHalalasPerShare,
  });

      /// The animal.
  @JsonKey(
    
    name: r'animal',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CharityAnimal.unknownDefaultOpenApi,
  )


  final CharityAnimal animal;



      /// How many shares, 1 to 100.
          // minimum: 1
          // maximum: 100
  @JsonKey(
    
    name: r'totalShares',
    required: true,
    includeIfNull: false,
  )


  final int totalShares;



      /// The price of one share in halalas, VAT included, 100 to 10000000.
          // minimum: 100
          // maximum: 10000000
  @JsonKey(
    
    name: r'priceHalalasPerShare',
    required: true,
    includeIfNull: false,
  )


  final int priceHalalasPerShare;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateCharitySacrificeDto &&
      other.animal == animal &&
      other.totalShares == totalShares &&
      other.priceHalalasPerShare == priceHalalasPerShare;

    @override
    int get hashCode =>
        animal.hashCode +
        totalShares.hashCode +
        priceHalalasPerShare.hashCode;

  factory CreateCharitySacrificeDto.fromJson(Map<String, dynamic> json) => _$CreateCharitySacrificeDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateCharitySacrificeDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

