//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'support_contacts_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SupportContactsDto {
  /// Returns a new [SupportContactsDto] instance.
  SupportContactsDto({

    required  this.whatsapp,

    required  this.phone,
  });

      /// The WhatsApp number: a Saudi mobile in any usual form, saved as E.164 (`+9665XXXXXXXX`); null: not offered.
  @JsonKey(
    
    name: r'whatsapp',
    required: true,
    includeIfNull: true,
  )


  final String? whatsapp;



      /// The number to call: a Saudi mobile or landline in any usual form, saved as E.164 (`+9665XXXXXXXX`, `+9661XXXXXXXX`), or a unified or toll-free number saved as its digits (`920XXXXXX`, `800XXXXXXX`); null: not offered. VALIDATION_FAILED (`isSaudiPhoneNumber`) otherwise.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: true,
  )


  final String? phone;





    @override
    bool operator ==(Object other) => identical(this, other) || other is SupportContactsDto &&
      other.whatsapp == whatsapp &&
      other.phone == phone;

    @override
    int get hashCode =>
        (whatsapp == null ? 0 : whatsapp.hashCode) +
        (phone == null ? 0 : phone.hashCode);

  factory SupportContactsDto.fromJson(Map<String, dynamic> json) => _$SupportContactsDtoFromJson(json);

  Map<String, dynamic> toJson() => _$SupportContactsDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

