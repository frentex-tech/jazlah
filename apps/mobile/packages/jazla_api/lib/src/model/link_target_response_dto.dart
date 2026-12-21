//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'link_target_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class LinkTargetResponseDto {
  /// Returns a new [LinkTargetResponseDto] instance.
  LinkTargetResponseDto({

    required  this.id,

    required  this.name,

    required  this.vendorName,
  });

      /// Send it as `link.id`.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The product’s, category’s or store’s name.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// A product’s store; null for a category or a store.
  @JsonKey(
    
    name: r'vendorName',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? vendorName;





    @override
    bool operator ==(Object other) => identical(this, other) || other is LinkTargetResponseDto &&
      other.id == id &&
      other.name == name &&
      other.vendorName == vendorName;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        (vendorName == null ? 0 : vendorName.hashCode);

  factory LinkTargetResponseDto.fromJson(Map<String, dynamic> json) => _$LinkTargetResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$LinkTargetResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

