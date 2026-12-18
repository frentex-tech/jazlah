//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_customer_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminCustomerResponseDto {
  /// Returns a new [AdminCustomerResponseDto] instance.
  AdminCustomerResponseDto({

    required  this.id,

    required  this.name,

    required  this.phone,

    required  this.status,

    required  this.ordersCount,

    required  this.totalSpentHalalas,

    required  this.lastOrderAt,

    required  this.createdAt,

    required  this.email,

    required  this.walletBalanceHalalas,

    required  this.marketingConsent,

    required  this.blockedReason,

    required  this.blockedAt,
  });

      /// The customer (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Their name; null if not set.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;



      /// Their mobile, E.164.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: false,
  )


  final String phone;



      /// `blocked`: signing in and ordering are refused.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdminCustomerResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final AdminCustomerResponseDtoStatusEnum status;



      /// Orders placed (paid or cash on delivery).
  @JsonKey(
    
    name: r'ordersCount',
    required: true,
    includeIfNull: false,
  )


  final int ordersCount;



      /// What they paid, net of refunds, in halalas.
  @JsonKey(
    
    name: r'totalSpentHalalas',
    required: true,
    includeIfNull: false,
  )


  final int totalSpentHalalas;



      /// Their last order (UTC); null if none.
  @JsonKey(
    
    name: r'lastOrderAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? lastOrderAt;



      /// When they signed up (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// Their email; null if not set.
  @JsonKey(
    
    name: r'email',
    required: true,
    includeIfNull: true,
  )


  final String? email;



      /// Their wallet balance, in halalas.
  @JsonKey(
    
    name: r'walletBalanceHalalas',
    required: true,
    includeIfNull: false,
  )


  final int walletBalanceHalalas;



      /// Whether they accept marketing messages.
  @JsonKey(
    
    name: r'marketingConsent',
    required: true,
    includeIfNull: false,
  )


  final bool marketingConsent;



      /// Why they were blocked; null when active.
  @JsonKey(
    
    name: r'blockedReason',
    required: true,
    includeIfNull: true,
  )


  final String? blockedReason;



      /// When (UTC); null when active.
  @JsonKey(
    
    name: r'blockedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? blockedAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminCustomerResponseDto &&
      other.id == id &&
      other.name == name &&
      other.phone == phone &&
      other.status == status &&
      other.ordersCount == ordersCount &&
      other.totalSpentHalalas == totalSpentHalalas &&
      other.lastOrderAt == lastOrderAt &&
      other.createdAt == createdAt &&
      other.email == email &&
      other.walletBalanceHalalas == walletBalanceHalalas &&
      other.marketingConsent == marketingConsent &&
      other.blockedReason == blockedReason &&
      other.blockedAt == blockedAt;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode) +
        phone.hashCode +
        status.hashCode +
        ordersCount.hashCode +
        totalSpentHalalas.hashCode +
        (lastOrderAt == null ? 0 : lastOrderAt.hashCode) +
        createdAt.hashCode +
        (email == null ? 0 : email.hashCode) +
        walletBalanceHalalas.hashCode +
        marketingConsent.hashCode +
        (blockedReason == null ? 0 : blockedReason.hashCode) +
        (blockedAt == null ? 0 : blockedAt.hashCode);

  factory AdminCustomerResponseDto.fromJson(Map<String, dynamic> json) => _$AdminCustomerResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminCustomerResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `blocked`: signing in and ordering are refused.
enum AdminCustomerResponseDtoStatusEnum {
    /// `blocked`: signing in and ordering are refused.
@JsonValue(r'active')
active(r'active'),
    /// `blocked`: signing in and ordering are refused.
@JsonValue(r'blocked')
blocked(r'blocked'),
    /// `blocked`: signing in and ordering are refused.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminCustomerResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


