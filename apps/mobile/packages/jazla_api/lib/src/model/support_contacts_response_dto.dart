//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'support_contacts_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SupportContactsResponseDto {
  /// Returns a new [SupportContactsResponseDto] instance.
  SupportContactsResponseDto({

    required  this.whatsapp,

    required  this.phone,
  });

      /// The WhatsApp number, E.164; null when not offered.
  @JsonKey(
    
    name: r'whatsapp',
    required: true,
    includeIfNull: true,
  )


  final String? whatsapp;



      /// The number to call: E.164 (a mobile or landline) or a unified or toll-free number as its digits (`920XXXXXX`, `800XXXXXXX`); call it as given. Null when not offered.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: true,
  )


  final String? phone;





    @override
    bool operator ==(Object other) => identical(this, other) || other is SupportContactsResponseDto &&
      other.whatsapp == whatsapp &&
      other.phone == phone;

    @override
    int get hashCode =>
        (whatsapp == null ? 0 : whatsapp.hashCode) +
        (phone == null ? 0 : phone.hashCode);

  factory SupportContactsResponseDto.fromJson(Map<String, dynamic> json) => _$SupportContactsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$SupportContactsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

