//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'create_complaint_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateComplaintDto {
  /// Returns a new [CreateComplaintDto] instance.
  CreateComplaintDto({

    required  this.reason,

    required  this.text,

    required  this.mediaIds,
  });

      /// What it is about.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CreateComplaintDtoReasonEnum.unknownDefaultOpenApi,
  )


  final CreateComplaintDtoReasonEnum reason;



      /// What happened, 10 to 1000 characters; trimmed.
  @JsonKey(
    
    name: r'text',
    required: true,
    includeIfNull: false,
  )


  final String text;



      /// Up to 5 confirmed photos (upload purpose `complaints.photo`); may be empty.
  @JsonKey(
    
    name: r'mediaIds',
    required: true,
    includeIfNull: false,
  )


  final List<String> mediaIds;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateComplaintDto &&
      other.reason == reason &&
      other.text == text &&
      other.mediaIds == mediaIds;

    @override
    int get hashCode =>
        reason.hashCode +
        text.hashCode +
        mediaIds.hashCode;

  factory CreateComplaintDto.fromJson(Map<String, dynamic> json) => _$CreateComplaintDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateComplaintDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// What it is about.
enum CreateComplaintDtoReasonEnum {
    /// What it is about.
@JsonValue(r'quality')
quality(r'quality'),
    /// What it is about.
@JsonValue(r'missing')
missing(r'missing'),
    /// What it is about.
@JsonValue(r'wrong')
wrong(r'wrong'),
    /// What it is about.
@JsonValue(r'late')
late_(r'late'),
    /// What it is about.
@JsonValue(r'other')
other(r'other'),
    /// What it is about.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CreateComplaintDtoReasonEnum(this.value);

final String value;

@override
String toString() => value;
}


