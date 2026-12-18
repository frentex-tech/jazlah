//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_customer_summary_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminCustomerSummaryResponseDto {
  /// Returns a new [AdminCustomerSummaryResponseDto] instance.
  AdminCustomerSummaryResponseDto({

    required  this.id,

    required  this.name,

    required  this.phone,

    required  this.status,

    required  this.ordersCount,

    required  this.totalSpentHalalas,

    required  this.lastOrderAt,

    required  this.createdAt,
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
  unknownEnumValue: AdminCustomerSummaryResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final AdminCustomerSummaryResponseDtoStatusEnum status;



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





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminCustomerSummaryResponseDto &&
      other.id == id &&
      other.name == name &&
      other.phone == phone &&
      other.status == status &&
      other.ordersCount == ordersCount &&
      other.totalSpentHalalas == totalSpentHalalas &&
      other.lastOrderAt == lastOrderAt &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode) +
        phone.hashCode +
        status.hashCode +
        ordersCount.hashCode +
        totalSpentHalalas.hashCode +
        (lastOrderAt == null ? 0 : lastOrderAt.hashCode) +
        createdAt.hashCode;

  factory AdminCustomerSummaryResponseDto.fromJson(Map<String, dynamic> json) => _$AdminCustomerSummaryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminCustomerSummaryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `blocked`: signing in and ordering are refused.
enum AdminCustomerSummaryResponseDtoStatusEnum {
    /// `blocked`: signing in and ordering are refused.
@JsonValue(r'active')
active(r'active'),
    /// `blocked`: signing in and ordering are refused.
@JsonValue(r'blocked')
blocked(r'blocked'),
    /// `blocked`: signing in and ordering are refused.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminCustomerSummaryResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


