//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cooking_job_timestamps_response_dto.dart';
import 'package:jazla_api/src/model/cooking_courier_response_dto.dart';
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/cooking_assigned_by.dart';
import 'package:jazla_api/src/model/cooking_named_ref_response_dto.dart';
import 'package:jazla_api/src/model/order_type.dart';
import 'package:jazla_api/src/model/cooking_job_item_response_dto.dart';
import 'package:jazla_api/src/model/cooking_job_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_cooking_job_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminCookingJobResponseDto {
  /// Returns a new [AdminCookingJobResponseDto] instance.
  AdminCookingJobResponseDto({

    required  this.id,

    required  this.orderId,

    required  this.orderNumber,

    required  this.orderType,

    required  this.status,

    required  this.items,

    required  this.quantity,

    required  this.servings,

    required  this.kitchen,

    required  this.zone,

    required  this.dueAt,

    required  this.assignBy,

    required  this.assignedBy,

    required  this.customerNotes,

    required  this.occasionTypeName,

    required  this.vendorName,

    required  this.meatCourier,

    required  this.timestamps,

    required  this.lateMinutes,
  });

      /// The cooking job (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its order (UUID); one job per order.
  @JsonKey(
    
    name: r'orderId',
    required: true,
    includeIfNull: false,
  )


  final String orderId;



      /// The order number (`JZ-yymmdd-nnnn`), the one number on admin and kitchen screens.
  @JsonKey(
    
    name: r'orderNumber',
    required: true,
    includeIfNull: false,
  )


  final String orderNumber;



      /// The order’s kind, as the order answers it (`adha` for an Eid al-Adha order).
  @JsonKey(
    
    name: r'orderType',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OrderType.unknownDefaultOpenApi,
  )


  final OrderType orderType;



      /// Where the job is (§3). Labels: بانتظار الإسناد، مُسند للمطبخ، اللحم قيد التجهيز، اللحم في الطريق للمطبخ، استلم المطبخ اللحم، قيد الطبخ، جاهز · طلب المندوب، تم الاستلام، ملغاة.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CookingJobStatus.unknownDefaultOpenApi,
  )


  final CookingJobStatus status;



      /// The cooked lines, in the order’s line order.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<CookingJobItemResponseDto> items;



      /// The sum of the item quantities: what the job takes of a kitchen’s daily capacity.
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: false,
  )


  final int quantity;



      /// The sum of the item servings.
  @JsonKey(
    
    name: r'servings',
    required: true,
    includeIfNull: false,
  )


  final int servings;



      /// The kitchen that cooks it; null while unassigned.
  @JsonKey(
    
    name: r'kitchen',
    required: true,
    includeIfNull: true,
  )


  final CookingNamedRefResponseDto? kitchen;



      /// The coverage zone of the delivery address; null when it is outside every zone.
  @JsonKey(
    
    name: r'zone',
    required: true,
    includeIfNull: true,
  )


  final CookingNamedRefResponseDto? zone;



      /// When it is due (UTC): the order’s fulfilment day at its window start, Riyadh time.
  @JsonKey(
    
    name: r'dueAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime dueAt;



      /// Assign a kitchen before this (UTC): `dueAt` less the operations setting `cookingAssignLeadMinutes`.
  @JsonKey(
    
    name: r'assignBy',
    required: true,
    includeIfNull: false,
  )


  final DateTime assignBy;



      /// Who gave it its kitchen: `auto` (on confirmation) or `admin`; null while unassigned.
  @JsonKey(
    
    name: r'assignedBy',
    required: true,
    includeIfNull: true,
  unknownEnumValue: CookingAssignedBy.unknownDefaultOpenApi,
  )


  final CookingAssignedBy? assignedBy;



      /// The customer’s note on the order; null for none.
  @JsonKey(
    
    name: r'customerNotes',
    required: true,
    includeIfNull: true,
  )


  final String? customerNotes;



      /// The occasion type of an occasion order (عقيقة…); null for other orders.
  @JsonKey(
    
    name: r'occasionTypeName',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? occasionTypeName;



      /// The store that sold the order (Jazlah).
  @JsonKey(
    
    name: r'vendorName',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto vendorName;



      /// Jazlah’s driver who took the meat to the kitchen (meat-sent); null before.
  @JsonKey(
    
    name: r'meatCourier',
    required: true,
    includeIfNull: true,
  )


  final CookingCourierResponseDto? meatCourier;



      /// When each step happened.
  @JsonKey(
    
    name: r'timestamps',
    required: true,
    includeIfNull: false,
  )


  final CookingJobTimestampsResponseDto timestamps;



      /// How late the kitchen was: whole minutes from `dueAt` to `readyAt`, at least 0 (0: «في الموعد»); null until ready, and on cancelled jobs.
  @JsonKey(
    
    name: r'lateMinutes',
    required: true,
    includeIfNull: true,
  )


  final int? lateMinutes;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminCookingJobResponseDto &&
      other.id == id &&
      other.orderId == orderId &&
      other.orderNumber == orderNumber &&
      other.orderType == orderType &&
      other.status == status &&
      other.items == items &&
      other.quantity == quantity &&
      other.servings == servings &&
      other.kitchen == kitchen &&
      other.zone == zone &&
      other.dueAt == dueAt &&
      other.assignBy == assignBy &&
      other.assignedBy == assignedBy &&
      other.customerNotes == customerNotes &&
      other.occasionTypeName == occasionTypeName &&
      other.vendorName == vendorName &&
      other.meatCourier == meatCourier &&
      other.timestamps == timestamps &&
      other.lateMinutes == lateMinutes;

    @override
    int get hashCode =>
        id.hashCode +
        orderId.hashCode +
        orderNumber.hashCode +
        orderType.hashCode +
        status.hashCode +
        items.hashCode +
        quantity.hashCode +
        servings.hashCode +
        (kitchen == null ? 0 : kitchen.hashCode) +
        (zone == null ? 0 : zone.hashCode) +
        dueAt.hashCode +
        assignBy.hashCode +
        (assignedBy == null ? 0 : assignedBy.hashCode) +
        (customerNotes == null ? 0 : customerNotes.hashCode) +
        (occasionTypeName == null ? 0 : occasionTypeName.hashCode) +
        vendorName.hashCode +
        (meatCourier == null ? 0 : meatCourier.hashCode) +
        timestamps.hashCode +
        (lateMinutes == null ? 0 : lateMinutes.hashCode);

  factory AdminCookingJobResponseDto.fromJson(Map<String, dynamic> json) => _$AdminCookingJobResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminCookingJobResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

