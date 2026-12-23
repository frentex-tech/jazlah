//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/kitchen_summary_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_me_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenMeResponseDto {
  /// Returns a new [KitchenMeResponseDto] instance.
  KitchenMeResponseDto({

    required  this.userId,

    required  this.phone,

    required  this.audience,

    required  this.organisationId,

    required  this.sessionId,

    required  this.kitchen,
  });

      /// The user (UUID). The same person has one user id in every app.
  @JsonKey(
    
    name: r'userId',
    required: true,
    includeIfNull: false,
  )


  final String userId;



      /// The phone number, masked: the country code and the last two digits only.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: false,
  )


  final String phone;



      /// The one audience this sign-in is for: its tokens work only on the routes of that audience (`/v1/<audience>/...`).
  @JsonKey(
    
    name: r'audience',
    required: true,
    includeIfNull: false,
  unknownEnumValue: KitchenMeResponseDtoAudienceEnum.unknownDefaultOpenApi,
  )


  final KitchenMeResponseDtoAudienceEnum audience;



      /// The vendor or kitchen the user acts for (UUID); null for customers and admins.
  @JsonKey(
    
    name: r'organisationId',
    required: true,
    includeIfNull: true,
  )


  final String? organisationId;



      /// The session (UUID): one sign-in on one device, ended by signing out.
  @JsonKey(
    
    name: r'sessionId',
    required: true,
    includeIfNull: false,
  )


  final String sessionId;



      /// The kitchen the user works for; null while the kitchens feature is off (hide the kitchen panel) or when the access names no kitchen.
  @JsonKey(
    
    name: r'kitchen',
    required: true,
    includeIfNull: true,
  )


  final KitchenSummaryResponseDto? kitchen;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenMeResponseDto &&
      other.userId == userId &&
      other.phone == phone &&
      other.audience == audience &&
      other.organisationId == organisationId &&
      other.sessionId == sessionId &&
      other.kitchen == kitchen;

    @override
    int get hashCode =>
        userId.hashCode +
        phone.hashCode +
        audience.hashCode +
        (organisationId == null ? 0 : organisationId.hashCode) +
        sessionId.hashCode +
        (kitchen == null ? 0 : kitchen.hashCode);

  factory KitchenMeResponseDto.fromJson(Map<String, dynamic> json) => _$KitchenMeResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenMeResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The one audience this sign-in is for: its tokens work only on the routes of that audience (`/v1/<audience>/...`).
enum KitchenMeResponseDtoAudienceEnum {
    /// The one audience this sign-in is for: its tokens work only on the routes of that audience (`/v1/<audience>/...`).
@JsonValue(r'customer')
customer(r'customer'),
    /// The one audience this sign-in is for: its tokens work only on the routes of that audience (`/v1/<audience>/...`).
@JsonValue(r'vendor')
vendor(r'vendor'),
    /// The one audience this sign-in is for: its tokens work only on the routes of that audience (`/v1/<audience>/...`).
@JsonValue(r'kitchen')
kitchen(r'kitchen'),
    /// The one audience this sign-in is for: its tokens work only on the routes of that audience (`/v1/<audience>/...`).
@JsonValue(r'admin')
admin(r'admin'),
    /// The one audience this sign-in is for: its tokens work only on the routes of that audience (`/v1/<audience>/...`).
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const KitchenMeResponseDtoAudienceEnum(this.value);

final String value;

@override
String toString() => value;
}


