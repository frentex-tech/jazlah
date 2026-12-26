//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'reported_user_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportedUserResponseDto {
  /// Returns a new [ReportedUserResponseDto] instance.
  ReportedUserResponseDto({

    required  this.id,

    required  this.name,

    required  this.feedBanned,
  });

      /// The reported user (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Their name; null when they have none.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;



      /// Whether they are banned from the feed now.
  @JsonKey(
    
    name: r'feedBanned',
    required: true,
    includeIfNull: false,
  )


  final bool feedBanned;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReportedUserResponseDto &&
      other.id == id &&
      other.name == name &&
      other.feedBanned == feedBanned;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode) +
        feedBanned.hashCode;

  factory ReportedUserResponseDto.fromJson(Map<String, dynamic> json) => _$ReportedUserResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReportedUserResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

