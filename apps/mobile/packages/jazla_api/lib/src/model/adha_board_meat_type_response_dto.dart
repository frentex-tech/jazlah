//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'adha_board_meat_type_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaBoardMeatTypeResponseDto {
  /// Returns a new [AdhaBoardMeatTypeResponseDto] instance.
  AdhaBoardMeatTypeResponseDto({

    required  this.meatTypeId,

    required  this.name,

    required  this.count,
  });

      /// The catalog meat type (UUID); null for products that name none («غير محدد» / \"Unspecified\").
  @JsonKey(
    
    name: r'meatTypeId',
    required: true,
    includeIfNull: true,
  )


  final String? meatTypeId;



      /// Its name in both languages.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// Carcasses booked.
  @JsonKey(
    
    name: r'count',
    required: true,
    includeIfNull: false,
  )


  final int count;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaBoardMeatTypeResponseDto &&
      other.meatTypeId == meatTypeId &&
      other.name == name &&
      other.count == count;

    @override
    int get hashCode =>
        (meatTypeId == null ? 0 : meatTypeId.hashCode) +
        name.hashCode +
        count.hashCode;

  factory AdhaBoardMeatTypeResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaBoardMeatTypeResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaBoardMeatTypeResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

