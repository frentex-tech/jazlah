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

    required  this.type,

    required  this.description,

     this.mediaIds,
  });

      /// What it is about.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CreateComplaintDtoTypeEnum.unknownDefaultOpenApi,
  )


  final CreateComplaintDtoTypeEnum type;



      /// What happened, 10 to 1000 characters; trimmed.
  @JsonKey(
    
    name: r'description',
    required: true,
    includeIfNull: false,
  )


  final String description;



      /// Up to 5 confirmed photos (upload purpose `complaint.photo`); left out, null or empty: none.
  @JsonKey(
    
    name: r'mediaIds',
    required: false,
    includeIfNull: false,
  )


  final List<String>? mediaIds;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateComplaintDto &&
      other.type == type &&
      other.description == description &&
      other.mediaIds == mediaIds;

    @override
    int get hashCode =>
        type.hashCode +
        description.hashCode +
        mediaIds.hashCode;

  factory CreateComplaintDto.fromJson(Map<String, dynamic> json) => _$CreateComplaintDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateComplaintDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// What it is about.
enum CreateComplaintDtoTypeEnum {
    /// What it is about.
@JsonValue(r'product_quality')
productQuality(r'product_quality'),
    /// What it is about.
@JsonValue(r'missing_items')
missingItems(r'missing_items'),
    /// What it is about.
@JsonValue(r'late_delivery')
lateDelivery(r'late_delivery'),
    /// What it is about.
@JsonValue(r'other')
other(r'other'),
    /// What it is about.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CreateComplaintDtoTypeEnum(this.value);

final String value;

@override
String toString() => value;
}


