//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cancel_reserved_animal_by_vendor_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CancelReservedAnimalByVendorDto {
  /// Returns a new [CancelReservedAnimalByVendorDto] instance.
  CancelReservedAnimalByVendorDto({

    required  this.note,
  });

      /// The reason, 3 to 300 characters after trimming; the customer sees it as `cancelNote`.
  @JsonKey(
    
    name: r'note',
    required: true,
    includeIfNull: false,
  )


  final String note;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CancelReservedAnimalByVendorDto &&
      other.note == note;

    @override
    int get hashCode =>
        note.hashCode;

  factory CancelReservedAnimalByVendorDto.fromJson(Map<String, dynamic> json) => _$CancelReservedAnimalByVendorDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CancelReservedAnimalByVendorDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

