//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/admin_area.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_me_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminMeResponseDto {
  /// Returns a new [AdminMeResponseDto] instance.
  AdminMeResponseDto({

    required  this.userId,

    required  this.phone,

    required  this.audience,

    required  this.organisationId,

    required  this.sessionId,

    required  this.isOwner,

    required  this.permissions,

    required  this.platformVendorId,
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
  unknownEnumValue: AdminMeResponseDtoAudienceEnum.unknownDefaultOpenApi,
  )


  final AdminMeResponseDtoAudienceEnum audience;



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



      /// An owner: every area, and staff management.
  @JsonKey(
    
    name: r'isOwner',
    required: true,
    includeIfNull: false,
  )


  final bool isOwner;



      /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
  @JsonKey(
    
    name: r'permissions',
    required: true,
    includeIfNull: false,
  )


  final List<AdminArea> permissions;



      /// Jazlah’s own store (the platform vendor), whatever the areas: open its products and stories with it. Null before it is created.
  @JsonKey(
    
    name: r'platformVendorId',
    required: true,
    includeIfNull: true,
  )


  final String? platformVendorId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminMeResponseDto &&
      other.userId == userId &&
      other.phone == phone &&
      other.audience == audience &&
      other.organisationId == organisationId &&
      other.sessionId == sessionId &&
      other.isOwner == isOwner &&
      other.permissions == permissions &&
      other.platformVendorId == platformVendorId;

    @override
    int get hashCode =>
        userId.hashCode +
        phone.hashCode +
        audience.hashCode +
        (organisationId == null ? 0 : organisationId.hashCode) +
        sessionId.hashCode +
        isOwner.hashCode +
        permissions.hashCode +
        (platformVendorId == null ? 0 : platformVendorId.hashCode);

  factory AdminMeResponseDto.fromJson(Map<String, dynamic> json) => _$AdminMeResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminMeResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The one audience this sign-in is for: its tokens work only on the routes of that audience (`/v1/<audience>/...`).
enum AdminMeResponseDtoAudienceEnum {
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

const AdminMeResponseDtoAudienceEnum(this.value);

final String value;

@override
String toString() => value;
}


