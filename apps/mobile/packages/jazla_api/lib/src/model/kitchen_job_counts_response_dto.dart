//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_job_counts_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenJobCountsResponseDto {
  /// Returns a new [KitchenJobCountsResponseDto] instance.
  KitchenJobCountsResponseDto({

    required  this.new_,

    required  this.cooking,

    required  this.ready,

    required  this.handedOver,
  });

      /// Column «جديد».
  @JsonKey(
    
    name: r'new',
    required: true,
    includeIfNull: false,
  )


  final int new_;



      /// Column «قيد الطبخ».
  @JsonKey(
    
    name: r'cooking',
    required: true,
    includeIfNull: false,
  )


  final int cooking;



      /// Column «جاهز».
  @JsonKey(
    
    name: r'ready',
    required: true,
    includeIfNull: false,
  )


  final int ready;



      /// Column «تم التسليم».
  @JsonKey(
    
    name: r'handedOver',
    required: true,
    includeIfNull: false,
  )


  final int handedOver;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenJobCountsResponseDto &&
      other.new_ == new_ &&
      other.cooking == cooking &&
      other.ready == ready &&
      other.handedOver == handedOver;

    @override
    int get hashCode =>
        new_.hashCode +
        cooking.hashCode +
        ready.hashCode +
        handedOver.hashCode;

  factory KitchenJobCountsResponseDto.fromJson(Map<String, dynamic> json) => _$KitchenJobCountsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenJobCountsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

