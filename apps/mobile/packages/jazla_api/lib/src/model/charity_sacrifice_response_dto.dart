//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/charity_sacrifice_status.dart';
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/charity_animal.dart';
import 'package:jazla_api/src/model/charity_proof_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'charity_sacrifice_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CharitySacrificeResponseDto {
  /// Returns a new [CharitySacrificeResponseDto] instance.
  CharitySacrificeResponseDto({

    required  this.id,

    required  this.number,

    required  this.animal,

    required  this.status,

    required  this.totalShares,

    required  this.remainingShares,

    required  this.maxSharesPerContribution,

    required  this.priceHalalasPerShare,

    required  this.executedAt,

    required  this.slaughteredAt,

    required  this.distributionArea,

    required  this.familiesServed,

    required  this.proof,

    required  this.createdAt,
  });

      /// The sacrifice (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its batch number, counting up from 1; shown as «الدفعة ١٢».
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final int number;



      /// The animal.
  @JsonKey(
    
    name: r'animal',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CharityAnimal.unknownDefaultOpenApi,
  )


  final CharityAnimal animal;



      /// Where it is.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CharitySacrificeStatus.unknownDefaultOpenApi,
  )


  final CharitySacrificeStatus status;



      /// How many shares it is split into.
  @JsonKey(
    
    name: r'totalShares',
    required: true,
    includeIfNull: false,
  )


  final int totalShares;



      /// Shares still available to buy (FR-CHR-01). Shares held by a payment in progress are not available.
  @JsonKey(
    
    name: r'remainingShares',
    required: true,
    includeIfNull: false,
  )


  final int remainingShares;



      /// The most shares one contribution may buy now (an admin setting); the app caps its picker at the smaller of this and `remainingShares`.
  @JsonKey(
    
    name: r'maxSharesPerContribution',
    required: true,
    includeIfNull: false,
  )


  final int maxSharesPerContribution;



      /// The price of one share, in halalas, VAT included.
  @JsonKey(
    
    name: r'priceHalalasPerShare',
    required: true,
    includeIfNull: false,
  )


  final int priceHalalasPerShare;



      /// When it was executed (UTC); null before.
  @JsonKey(
    
    name: r'executedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? executedAt;



      /// The day of the slaughter, Riyadh calendar `yyyy-MM-dd`; null before execution or when the admin left it out.
  @JsonKey(
    
    name: r'slaughteredAt',
    required: true,
    includeIfNull: true,
  )


  final String? slaughteredAt;



      /// Where the meat was distributed; null before execution or when the admin left it out.
  @JsonKey(
    
    name: r'distributionArea',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? distributionArea;



      /// How many families received the meat; null before execution or when the admin left it out.
  @JsonKey(
    
    name: r'familiesServed',
    required: true,
    includeIfNull: true,
  )


  final int? familiesServed;



      /// The photos and videos of the execution (FR-CHR-02); empty before.
  @JsonKey(
    
    name: r'proof',
    required: true,
    includeIfNull: false,
  )


  final List<CharityProofResponseDto> proof;



      /// When it was opened (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CharitySacrificeResponseDto &&
      other.id == id &&
      other.number == number &&
      other.animal == animal &&
      other.status == status &&
      other.totalShares == totalShares &&
      other.remainingShares == remainingShares &&
      other.maxSharesPerContribution == maxSharesPerContribution &&
      other.priceHalalasPerShare == priceHalalasPerShare &&
      other.executedAt == executedAt &&
      other.slaughteredAt == slaughteredAt &&
      other.distributionArea == distributionArea &&
      other.familiesServed == familiesServed &&
      other.proof == proof &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        animal.hashCode +
        status.hashCode +
        totalShares.hashCode +
        remainingShares.hashCode +
        maxSharesPerContribution.hashCode +
        priceHalalasPerShare.hashCode +
        (executedAt == null ? 0 : executedAt.hashCode) +
        (slaughteredAt == null ? 0 : slaughteredAt.hashCode) +
        (distributionArea == null ? 0 : distributionArea.hashCode) +
        (familiesServed == null ? 0 : familiesServed.hashCode) +
        proof.hashCode +
        createdAt.hashCode;

  factory CharitySacrificeResponseDto.fromJson(Map<String, dynamic> json) => _$CharitySacrificeResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CharitySacrificeResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

