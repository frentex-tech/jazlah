//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/animal_fulfilment_input_dto.dart';
import 'package:jazla_api/src/model/product_packaging.dart';
import 'package:json_annotation/json_annotation.dart';

part 'animal_quote_request_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AnimalQuoteRequestDto {
  /// Returns a new [AnimalQuoteRequestDto] instance.
  AnimalQuoteRequestDto({

    required  this.fulfilment,

     this.cuttingStyleId,

     this.packaging,

     this.exclusionItemIds,

     this.notes,
  });

      /// How and on which day it is received.
  @JsonKey(
    
    name: r'fulfilment',
    required: true,
    includeIfNull: false,
  )


  final AnimalFulfilmentInputDto fulfilment;



      /// The cutting style (`cuttingStyles[].id` of the options); null or left out: none.
  @JsonKey(
    
    name: r'cuttingStyleId',
    required: false,
    includeIfNull: false,
  )


  final String? cuttingStyleId;



      /// The packaging (`packagings[].packaging` of the options); null or left out: none.
  @JsonKey(
    
    name: r'packaging',
    required: false,
    includeIfNull: false,
  unknownEnumValue: ProductPackaging.unknownDefaultOpenApi,
  )


  final ProductPackaging? packaging;



      /// The \"without\" items (`exclusionItems[].id` of the options), each once, at most 20; left out: none.
  @JsonKey(
    
    name: r'exclusionItemIds',
    required: false,
    includeIfNull: false,
  )


  final List<String>? exclusionItemIds;



      /// A note for the store, up to 500 characters; null or left out: none.
  @JsonKey(
    
    name: r'notes',
    required: false,
    includeIfNull: false,
  )


  final String? notes;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AnimalQuoteRequestDto &&
      other.fulfilment == fulfilment &&
      other.cuttingStyleId == cuttingStyleId &&
      other.packaging == packaging &&
      other.exclusionItemIds == exclusionItemIds &&
      other.notes == notes;

    @override
    int get hashCode =>
        fulfilment.hashCode +
        (cuttingStyleId == null ? 0 : cuttingStyleId.hashCode) +
        (packaging == null ? 0 : packaging.hashCode) +
        exclusionItemIds.hashCode +
        (notes == null ? 0 : notes.hashCode);

  factory AnimalQuoteRequestDto.fromJson(Map<String, dynamic> json) => _$AnimalQuoteRequestDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AnimalQuoteRequestDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

