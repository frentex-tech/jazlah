//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cooking_stage_entry_response_dto.dart';
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/admin_cooking_job_response_dto.dart';
import 'package:jazla_api/src/model/cooking_stage.dart';
import 'package:json_annotation/json_annotation.dart';

part 'order_cooking_job_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderCookingJobResponseDto {
  /// Returns a new [OrderCookingJobResponseDto] instance.
  OrderCookingJobResponseDto({

    required  this.stage,

    required  this.kitchenName,

    required  this.dueAt,

    required  this.stages,

    required  this.job,
  });

      /// The current step: يتجهّز اللحم في جزلة، في المطبخ، يُطبخ الآن، جاهز، في الطريق إليك; `cancelled` shows the order’s cancelled state instead.
  @JsonKey(
    
    name: r'stage',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CookingStage.unknownDefaultOpenApi,
  )


  final CookingStage stage;



      /// The kitchen cooking it; null while unassigned. All the customer learns of the kitchen.
  @JsonKey(
    
    name: r'kitchenName',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? kitchenName;



      /// When it is due (UTC).
  @JsonKey(
    
    name: r'dueAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime dueAt;



      /// The five steps in order (`preparing`, `at_kitchen`, `cooking`, `ready`, `on_the_way`), each with when it was reached.
  @JsonKey(
    
    name: r'stages',
    required: true,
    includeIfNull: false,
  )


  final List<CookingStageEntryResponseDto> stages;



      /// Admin and store responses: the whole job, as GET /v1/admin/cooking-jobs/{id} answers it; always null in the customer app.
  @JsonKey(
    
    name: r'job',
    required: true,
    includeIfNull: true,
  )


  final AdminCookingJobResponseDto? job;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OrderCookingJobResponseDto &&
      other.stage == stage &&
      other.kitchenName == kitchenName &&
      other.dueAt == dueAt &&
      other.stages == stages &&
      other.job == job;

    @override
    int get hashCode =>
        stage.hashCode +
        (kitchenName == null ? 0 : kitchenName.hashCode) +
        dueAt.hashCode +
        stages.hashCode +
        (job == null ? 0 : job.hashCode);

  factory OrderCookingJobResponseDto.fromJson(Map<String, dynamic> json) => _$OrderCookingJobResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OrderCookingJobResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

