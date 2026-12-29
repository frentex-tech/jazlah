//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/order_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'reserved_animal_order_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReservedAnimalOrderResponseDto {
  /// Returns a new [ReservedAnimalOrderResponseDto] instance.
  ReservedAnimalOrderResponseDto({

    required  this.id,

    required  this.number,

    required  this.status,

    required  this.fulfilmentDate,

    required  this.expiresAt,
  });

      /// The order (UUID); open it in the order screens.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The order number customers and staff quote.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// The order’s status.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OrderStatus.unknownDefaultOpenApi,
  )


  final OrderStatus status;



      /// The delivery or pickup day, Riyadh calendar `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'fulfilmentDate',
    required: true,
    includeIfNull: false,
  )


  final String fulfilmentDate;



      /// The end of the payment window while `pending_payment`; else null.
  @JsonKey(
    
    name: r'expiresAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? expiresAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReservedAnimalOrderResponseDto &&
      other.id == id &&
      other.number == number &&
      other.status == status &&
      other.fulfilmentDate == fulfilmentDate &&
      other.expiresAt == expiresAt;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        status.hashCode +
        fulfilmentDate.hashCode +
        (expiresAt == null ? 0 : expiresAt.hashCode);

  factory ReservedAnimalOrderResponseDto.fromJson(Map<String, dynamic> json) => _$ReservedAnimalOrderResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReservedAnimalOrderResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

