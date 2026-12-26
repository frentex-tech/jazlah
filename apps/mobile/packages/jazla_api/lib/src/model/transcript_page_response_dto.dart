//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/transcript_message_response_dto.dart';
import 'package:jazla_api/src/model/moderation_user_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'transcript_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class TranscriptPageResponseDto {
  /// Returns a new [TranscriptPageResponseDto] instance.
  TranscriptPageResponseDto({

    required  this.conversationId,

    required  this.participants,

    required  this.items,

    required  this.nextCursor,
  });

      /// The conversation (UUID).
  @JsonKey(
    
    name: r'conversationId',
    required: true,
    includeIfNull: false,
  )


  final String conversationId;



      /// Its two participants, buyer first.
  @JsonKey(
    
    name: r'participants',
    required: true,
    includeIfNull: false,
  )


  final List<ModerationUserResponseDto> participants;



      /// The messages on this page, oldest first.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<TranscriptMessageResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is TranscriptPageResponseDto &&
      other.conversationId == conversationId &&
      other.participants == participants &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        conversationId.hashCode +
        participants.hashCode +
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory TranscriptPageResponseDto.fromJson(Map<String, dynamic> json) => _$TranscriptPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$TranscriptPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

