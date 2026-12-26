import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/chat/data/api_chat_repository.dart';
import 'package:jazlah/features/chat/domain/chat.dart';

import '../../helpers/fake_api.dart';

const _conversations = '/v1/customer/conversations';

ApiChatRepository _repo(FakeHttp http) => ApiChatRepository(apiFor(http), null);

OutboxMessage _outbox(String id, {String? body, String? photo}) => OutboxMessage(
  id: id,
  conversationId: 'c1',
  createdAt: DateTime.utc(2026, 12, 27),
  body: body,
  photoPath: photo,
);

void main() {
  test('a conversation: every field the screens show', () async {
    final http = FakeHttp(
      (r) => switch (r.path) {
        '$_conversations/c1' => conversationJson(
          'c1',
          unread: 2,
          readUpTo: 'm1',
          lastMessage: {
            'id': 'm2',
            'type': 'image',
            'body': null,
            'sentByMe': false,
            'createdAt': '2026-12-27T07:42:00.000Z',
          },
        ),
        _ => null,
      },
    );
    final c = await _repo(http).conversation('c1');
    expect((c.counterpartId, c.counterpartName, c.unreadCount), ('u2', 'مؤسسة وادي الخير للأعلاف', 2));
    expect((c.counterpartReadUpTo, c.canSend, c.readOnly), ('m1', true, null));
    expect(c.lastMessage!.type, ChatMessageType.image);
    expect(c.lastMessageAt, DateTime.utc(2026, 12, 27, 7, 42));
    final card = c.context;
    expect((card.type, card.title, card.available), (ChatContextType.listing, 'برسيم حجازي درجة أولى', true));
    expect((card.priceHalalas, card.unit, card.unitWeightKg, card.quantity), (3800, 'bale', 20, 120));
    expect(card.typeName, {'ar': 'برسيم', 'en': 'Alfalfa'});
  });

  test('read-only reasons, one this version does not know included', () async {
    for (final (code, reason) in [
      ('blocked_by_me', ChatReadOnly.blockedByMe),
      ('feed_banned', ChatReadOnly.banned),
      ('blocked_me', ChatReadOnly.blockedMe),
      ('counterpart_deactivated', ChatReadOnly.counterpartDeactivated),
      ('context_unavailable', ChatReadOnly.contextUnavailable),
      ('something_new', ChatReadOnly.other),
    ]) {
      final c = await _repo(FakeHttp((_) => conversationJson('c1', readOnlyReason: code))).conversation('c1');
      expect((c.canSend, c.readOnly, c.blockedByMe), (false, reason, code == 'blocked_by_me'));
    }
  });

  test('a deleted buy request: the all-null card', () async {
    final c = await _repo(
      FakeHttp(
        (_) => conversationJson(
          'c1',
          name: null,
          readOnlyReason: 'context_unavailable',
          context: {
            'type': 'feed_buy_request',
            'id': 'r1',
            'title': null,
            'typeName': null,
            'quantity': null,
            'imageUrl': null,
            'status': 'removed',
            'available': false,
            'priceHalalasPerUnit': null,
            'unit': null,
            'unitWeightKg': null,
          },
        ),
      ),
    ).conversation('c1');
    expect((c.context.type, c.context.available, c.counterpartName), (ChatContextType.buyRequest, false, null));
  });

  test('open, read, block and unblock send what the API takes', () async {
    final http = FakeHttp(
      (r) => r.path.startsWith('/v1/customer/users/')
          ? {'userId': 'u2', 'name': null, 'blocked': true, 'blockedAt': null}
          : conversationJson('c1'),
    );
    final repo = _repo(http);
    await repo.open(ChatContextType.listing, 'l1');
    await repo.open(ChatContextType.buyRequest, 'r1');
    await repo.markRead('c1', 'm9');
    await repo.block('u2');
    await repo.unblock('u2');
    expect(http.to(_conversations).map(jsonBody), [
      {'contextType': 'feed_listing', 'contextId': 'l1'},
      {'contextType': 'feed_buy_request', 'contextId': 'r1'},
    ]);
    expect(jsonBody(http.to('$_conversations/c1/read').single), {'upToMessageId': 'm9'});
    expect(
      [for (final r in http.requests.skip(3)) '${r.method} ${r.path}'],
      [
        'POST /v1/customer/users/u2/block',
        'POST /v1/customer/users/u2/unblock',
      ],
    );
  });

  test("a report sends the contract's codes; a second one gets the open report back", () async {
    var calls = 0;
    final http = FakeHttp((r) {
      final body = jsonBody(r);
      return HttpAnswer(calls++ == 0 ? 201 : 200, {
        'id': 'rep1',
        'number': 2041,
        'targetType': body['targetType'],
        'targetId': body['targetId'],
        'reason': body['reason'],
        'status': 'open',
        'createdAt': '2026-12-27T06:18:00.000Z',
      });
    });
    final repo = _repo(http);
    const sent = [
      ('conversation', 'offensive_content'),
      ('conversation', 'fraud'),
      ('listing', 'harassment'),
      ('buy_request', 'other'),
    ];
    for (final (type, reason) in sent) {
      await repo.report(targetType: type, targetId: 't1', reason: reason);
    }
    expect(
      http.to('/v1/customer/reports').map((r) => (r.method, jsonBody(r))).toList().toString(),
      [
        for (final (type, reason) in sent) ('POST', {'targetType': type, 'targetId': 't1', 'reason': reason}),
      ].toString(),
    );
  });

  test('a refused report keeps its code', () async {
    final repo = _repo(FakeHttp((_) => apiError(409, 'REPORT_OWN_CONTENT')));
    await expectLater(
      repo.report(targetType: 'listing', targetId: 'l1', reason: 'fraud'),
      throwsA(isA<DioException>().having((e) => ApiError.from(e).code, 'code', 'REPORT_OWN_CONTENT')),
    );
  });

  test('the badge counts messages, not conversations', () async {
    expect(await _repo(FakeHttp((_) => {'conversations': 2, 'messages': 5})).unread(), 5);
  });

  test('messages: pages by cursor, the resync by after', () async {
    final http = FakeHttp(
      (r) => {
        'items': [
          chatMessageJson('m2', mine: true, readAt: '2026-12-27T07:43:00.000Z'),
          chatMessageJson('m1', body: null, imageUrl: 'https://s.test/p?sig=1'),
        ],
        'nextCursor': r.queryParameters.containsKey('after') ? null : 'next',
      },
    );
    final repo = _repo(http);
    final page = await repo.messages('c1', cursor: 'cur');
    expect(page.nextCursor, 'next');
    expect((page.items.first.sentByMe, page.items.first.readAt), (true, DateTime.utc(2026, 12, 27, 7, 43)));
    expect((page.items.last.type, page.items.last.image!.url), (ChatMessageType.image, 'https://s.test/p?sig=1'));
    await repo.messagesAfter('c1', 'm0', limit: 50);
    expect(http.requests.first.queryParameters['cursor'], 'cur');
    expect(http.requests.first.queryParameters, isNot(contains('after')));
    expect(http.requests.last.queryParameters, containsPair('after', 'm0'));
    expect(http.requests.last.queryParameters['limit'].toString(), '50');
    expect(http.requests.last.queryParameters, isNot(contains('cursor'))); // both together are refused
  });

  test('a text goes out under its own id', () async {
    final http = FakeHttp((r) => chatMessageJson('m1', mine: true, clientMessageId: 'k1', body: 'مرحبًا'));
    final m = await _repo(http).send(_outbox('k1', body: 'مرحبًا'));
    expect(jsonBody(http.requests.single), {'clientMessageId': 'k1', 'type': 'text', 'body': 'مرحبًا'});
    expect((m.id, m.clientMessageId), ('m1', 'k1'));
  });

  group('a photo', () {
    late Directory dir;
    late FakeHttp http;
    var tickets = 0;
    var sendFails = 0;
    setUp(() {
      dir = Directory.systemTemp.createTempSync('chat');
      tickets = 0;
      sendFails = 0;
      http = FakeHttp((r) {
        if (r.uri.host == 'storage.test') return const HttpAnswer(204, '');
        if (r.path == '/v1/customer/media/uploads') {
          return HttpAnswer(201, {
            'mediaId': 'media${++tickets}',
            'url': 'https://storage.test/private',
            'fields': {'key': 'chat/$tickets'},
            'expiresAt': '2026-12-27T10:00:00Z',
            'confirmBy': '2026-12-27T11:00:00Z',
          });
        }
        if (r.path.endsWith('/confirm')) {
          return {
            'id': 'media$tickets',
            'purpose': 'chat.image',
            'visibility': 'private',
            'status': 'confirmed',
            'sizeBytes': 12,
            'contentType': 'image/jpeg',
            'originalFileName': 'a.jpg',
            'confirmedAt': '2026-12-27T09:01:00Z',
          };
        }
        if (sendFails-- > 0) return apiError(503, 'SERVICE_UNAVAILABLE');
        return chatMessageJson('m1', mine: true, body: null, imageUrl: 'https://s.test/p');
      });
    });
    tearDown(() => dir.deleteSync(recursive: true));

    File file(String name, List<int> start) =>
        File('${dir.path}/$name')..writeAsBytesSync([...start, ...List.filled(12, 0)]);
    const jpeg = [0xFF, 0xD8, 0xFF, 0xE0];

    test('is uploaded for the chat, then sent with its caption', () async {
      final photo = file('a.jpg', jpeg);
      final m = await _repo(http).send(_outbox('k1', body: 'الشحنة', photo: photo.path));
      expect(jsonBody(http.to('/v1/customer/media/uploads').single), {
        'contentType': 'image/jpeg',
        'fileName': 'a.jpg',
        'purpose': 'chat.image',
      });
      expect(jsonBody(http.to('$_conversations/c1/messages').single), {
        'clientMessageId': 'k1',
        'type': 'image',
        'body': 'الشحنة',
        'mediaId': 'media1',
      });
      expect(m.type, ChatMessageType.image);
    });

    test('declares what the file is, not what its name says', () async {
      final repo = _repo(http);
      for (final (i, (name, start, type)) in [
        ('scaled_1.heic', jpeg, 'image/jpeg'),
        ('scaled_2.webp', jpeg, 'image/jpeg'),
        ('3.jpg', [0x89, 0x50, 0x4E, 0x47], 'image/png'),
        ('4.jpg', [...'RIFF'.codeUnits, 1, 2, 3, 4, ...'WEBP'.codeUnits], 'image/webp'),
      ].indexed) {
        await repo.send(_outbox('k$i', photo: file(name, start).path));
        expect(jsonBody(http.to('/v1/customer/media/uploads').last)['contentType'], type, reason: name);
        final form = http.requests.lastWhere((r) => r.uri.host == 'storage.test').data as FormData;
        expect(form.files.single.value.contentType.toString(), type, reason: name);
      }
    });

    test('a retry does not upload it again; the same photo in another message does', () async {
      final repo = _repo(http);
      final path = file('a.jpg', jpeg).path;
      sendFails = 1;
      await expectLater(repo.send(_outbox('k1', photo: path)), throwsA(isA<DioException>()));
      await repo.send(_outbox('k1', photo: path));
      expect(tickets, 1);
      await repo.send(_outbox('k2', photo: path));
      expect(
        [for (final r in http.to('$_conversations/c1/messages')) jsonBody(r)['mediaId']],
        [
          'media1',
          'media1',
          'media2',
        ],
      );
    });
  });

  test("a request's chats are asked for by the request; the whole list sends no filter", () async {
    final http = FakeHttp((_) => {'items': <Object>[], 'nextCursor': null});
    final repo = _repo(http);
    await repo.conversations(requestId: 'r1', cursor: 'n');
    await repo.conversations();
    expect(
      [for (final r in http.to(_conversations)) r.uri.queryParameters],
      [
        {'cursor': 'n', 'limit': '20', 'contextType': 'feed_buy_request', 'contextId': 'r1'},
        {'limit': '20'},
      ],
    );
  });

  test('a refusal keeps its code and message', () async {
    final repo = _repo(FakeHttp((_) => apiError(409, 'CONVERSATION_READ_ONLY')));
    try {
      await repo.send(_outbox('k1', body: 'x'));
      fail('sent');
    } on Object catch (e) {
      expect(ApiError.from(e).code, 'CONVERSATION_READ_ONLY');
    }
  });

  group('pushes', () {
    test('become chat events', () {
      expect(chatEventOf((name: null, data: null)), isA<ChatReconnected>());
      final m = chatEventOf((
        name: 'chat.message',
        data: {
          'conversationId': 'c1',
          'message': chatMessageJson('m7', body: 'أهلًا'),
        },
      ));
      expect((m! as ChatMessageArrived).message.body, 'أهلًا');
      final r =
          chatEventOf((
                name: 'chat.read',
                data: {
                  'conversationId': 'c1',
                  'readerId': 'u2',
                  'upToMessageId': 'm7',
                  'readAt': '2026-12-27T07:43:00.000Z',
                },
              ))!
              as ChatRead;
      expect((r.readerId, r.upToMessageId, r.readAt), ('u2', 'm7', DateTime.utc(2026, 12, 27, 7, 43)));
      final c = chatEventOf((name: 'chat.conversation', data: {'conversationId': 'c1'}))! as ChatConversationChanged;
      expect(c.conversationId, 'c1');
    });

    test('of another module, or unreadable, are ignored', () {
      expect(chatEventOf((name: 'order.updated', data: {'orderId': 'o1'})), isNull);
      expect(
        chatEventOf((
          name: 'chat.message',
          data: {
            'conversationId': 'c1',
            'message': {'id': 1},
          },
        )),
        isNull,
      );
      expect(chatEventOf((name: 'chat.read', data: 'x')), isNull);
    });
  });
}
