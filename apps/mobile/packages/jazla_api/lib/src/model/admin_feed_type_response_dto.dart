//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_feed_type_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminFeedTypeResponseDto {
  /// Returns a new [AdminFeedTypeResponseDto] instance.
  AdminFeedTypeResponseDto({

    required  this.id,

    required  this.code,

    required  this.name,

    required  this.sortOrder,

    required  this.isHidden,

    required  this.activeListingsCount,

    required  this.createdAt,

    required  this.updatedAt,
  });

      /// The type (UUID): a `typeId` filter or field.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// A stable code, `[a-z0-9-]`; never changes.
  @JsonKey(
    
    name: r'code',
    required: true,
    includeIfNull: false,
  )


  final String code;



      /// The name, e.g. «برسيم».
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// The display order, lowest first.
  @JsonKey(
    
    name: r'sortOrder',
    required: true,
    includeIfNull: false,
  )


  final int sortOrder;



      /// Hidden: no new listing, request or application may use it; its old ones stay readable.
  @JsonKey(
    
    name: r'isHidden',
    required: true,
    includeIfNull: false,
  )


  final bool isHidden;



      /// Its listings that are live now (`active` and not expired).
  @JsonKey(
    
    name: r'activeListingsCount',
    required: true,
    includeIfNull: false,
  )


  final int activeListingsCount;



      /// When it was added (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// When it last changed (UTC).
  @JsonKey(
    
    name: r'updatedAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime updatedAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminFeedTypeResponseDto &&
      other.id == id &&
      other.code == code &&
      other.name == name &&
      other.sortOrder == sortOrder &&
      other.isHidden == isHidden &&
      other.activeListingsCount == activeListingsCount &&
      other.createdAt == createdAt &&
      other.updatedAt == updatedAt;

    @override
    int get hashCode =>
        id.hashCode +
        code.hashCode +
        name.hashCode +
        sortOrder.hashCode +
        isHidden.hashCode +
        activeListingsCount.hashCode +
        createdAt.hashCode +
        updatedAt.hashCode;

  factory AdminFeedTypeResponseDto.fromJson(Map<String, dynamic> json) => _$AdminFeedTypeResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminFeedTypeResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

