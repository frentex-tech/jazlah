//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_timeline_actor_response_dto.dart';
import 'package:jazla_api/src/model/occasion_timeline_kind.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_timeline_entry_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionTimelineEntryResponseDto {
  /// Returns a new [OccasionTimelineEntryResponseDto] instance.
  OccasionTimelineEntryResponseDto({

    required  this.kind,

    required  this.at,

    required  this.actor,

    required  this.note,
  });

      /// What happened.
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionTimelineKind.unknownDefaultOpenApi,
  )


  final OccasionTimelineKind kind;



      /// When (UTC).
  @JsonKey(
    
    name: r'at',
    required: true,
    includeIfNull: false,
  )


  final DateTime at;



      /// Who did it.
  @JsonKey(
    
    name: r'actor',
    required: true,
    includeIfNull: false,
  )


  final OccasionTimelineActorResponseDto actor;



      /// The note given with it (a change request, a quote note, a reason); null when none.
  @JsonKey(
    
    name: r'note',
    required: true,
    includeIfNull: true,
  )


  final String? note;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionTimelineEntryResponseDto &&
      other.kind == kind &&
      other.at == at &&
      other.actor == actor &&
      other.note == note;

    @override
    int get hashCode =>
        kind.hashCode +
        at.hashCode +
        actor.hashCode +
        (note == null ? 0 : note.hashCode);

  factory OccasionTimelineEntryResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionTimelineEntryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionTimelineEntryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

