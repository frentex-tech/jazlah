//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'mark_meat_sent_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MarkMeatSentDto {
  /// Returns a new [MarkMeatSentDto] instance.
  MarkMeatSentDto({

    required  this.courierName,

    required  this.courierPhone,
  });

      /// The driver’s name, 2 to 80 characters; trimmed.
  @JsonKey(
    
    name: r'courierName',
    required: true,
    includeIfNull: false,
  )


  final String courierName;



      /// The driver’s Saudi mobile, any common form; stored E.164 (`+9665XXXXXXXX`).
  @JsonKey(
    
    name: r'courierPhone',
    required: true,
    includeIfNull: false,
  )


  final String courierPhone;





    @override
    bool operator ==(Object other) => identical(this, other) || other is MarkMeatSentDto &&
      other.courierName == courierName &&
      other.courierPhone == courierPhone;

    @override
    int get hashCode =>
        courierName.hashCode +
        courierPhone.hashCode;

  factory MarkMeatSentDto.fromJson(Map<String, dynamic> json) => _$MarkMeatSentDtoFromJson(json);

  Map<String, dynamic> toJson() => _$MarkMeatSentDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

