//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'reject_complaint_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RejectComplaintDto {
  /// Returns a new [RejectComplaintDto] instance.
  RejectComplaintDto({

    required  this.replyToCustomer,

     this.note,
  });

      /// The answer the customer sees (and is notified of), 3 to 1000 characters; trimmed.
  @JsonKey(
    
    name: r'replyToCustomer',
    required: true,
    includeIfNull: false,
  )


  final String replyToCustomer;



      /// An internal note, 1 to 1000 characters; trimmed.
  @JsonKey(
    
    name: r'note',
    required: false,
    includeIfNull: false,
  )


  final String? note;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RejectComplaintDto &&
      other.replyToCustomer == replyToCustomer &&
      other.note == note;

    @override
    int get hashCode =>
        replyToCustomer.hashCode +
        note.hashCode;

  factory RejectComplaintDto.fromJson(Map<String, dynamic> json) => _$RejectComplaintDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RejectComplaintDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

