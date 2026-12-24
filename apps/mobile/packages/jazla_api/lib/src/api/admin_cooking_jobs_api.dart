//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

import 'dart:async';

// ignore: unused_import
import 'dart:convert';
import 'package:jazla_api/src/deserialize.dart';
import 'package:dio/dio.dart';

import 'package:jazla_api/src/model/admin_cooking_job_page_response_dto.dart';
import 'package:jazla_api/src/model/admin_cooking_job_response_dto.dart';
import 'package:jazla_api/src/model/assign_cooking_job_dto.dart';
import 'package:jazla_api/src/model/cooking_job_candidate_list_response_dto.dart';
import 'package:jazla_api/src/model/cooking_job_status.dart';
import 'package:jazla_api/src/model/cooking_jobs_summary_response_dto.dart';
import 'package:jazla_api/src/model/error_response_dto.dart';
import 'package:jazla_api/src/model/mark_meat_sent_dto.dart';
import 'package:jazla_api/src/model/reschedule_cooking_job_dto.dart';
import 'package:jazla_api/src/model/reschedule_day_list_response_dto.dart';

class AdminCookingJobsApi {

  final Dio _dio;

  const AdminCookingJobsApi(this._dio);

  /// Give a job to a kitchen, or move it to another
  /// Admin dashboard, the picker’s confirm: assigns an unassigned job, or reassigns one still &#x60;assigned&#x60; or &#x60;meat_preparing&#x60; (the day load moves). KITCHEN_PAUSED: the kitchen is paused. KITCHEN_ZONE_NOT_SERVED: it does not serve the address zone. KITCHEN_DISH_NOT_COOKED: it does not cook a dish (&#x60;details.dishIds&#x60;). KITCHEN_FULL: no capacity left that day (&#x60;details: {date, remaining}&#x60;). COOKING_JOB_TRANSITION_NOT_ALLOWED: the job is past &#x60;meat_preparing&#x60; or cancelled (&#x60;details: {status, action}&#x60;). NOT_FOUND: an unknown job or kitchen.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [assignCookingJobDto] 
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [AdminCookingJobResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<AdminCookingJobResponseDto>> adminAssignCookingJob({ 
    required String id,
    required AssignCookingJobDto assignCookingJobDto,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/cooking-jobs/{id}/assign'.replaceAll('{' r'id' '}', id.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
_bodyData=jsonEncode(assignCookingJobDto);
    } catch(error, stackTrace) {
      throw DioException(
         requestOptions: _options.compose(
          _dio.options,
          _path,
        ),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    AdminCookingJobResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<AdminCookingJobResponseDto, AdminCookingJobResponseDto>(rawData, 'AdminCookingJobResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<AdminCookingJobResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// One cooking job
  /// Admin dashboard, a job’s panel. NOT_FOUND for an unknown id.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [AdminCookingJobResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<AdminCookingJobResponseDto>> adminGetCookingJob({ 
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/cooking-jobs/{id}'.replaceAll('{' r'id' '}', id.toString());
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    AdminCookingJobResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<AdminCookingJobResponseDto, AdminCookingJobResponseDto>(rawData, 'AdminCookingJobResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<AdminCookingJobResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// The cooking page’s day strip and KPIs
  /// Admin dashboard, «مهام الطبخ» header: the jobs per day from &#x60;from&#x60; to &#x60;to&#x60; (default today to today + 6, at most 31 days), the KPI groups of &#x60;date&#x60; (default today) and the no-kitchen banner.
  ///
  /// Parameters:
  /// * [from] - The strip’s first Riyadh day, `yyyy-MM-dd`; left out: today.
  /// * [to] - The strip’s last Riyadh day, included, `yyyy-MM-dd`; left out: today + 6. At most 31 days counting `from` and `to` (VALIDATION_FAILED `maxRange` on `to`).
  /// * [date] - The Riyadh day of `kpis` and `noKitchen`, `yyyy-MM-dd`; left out: today.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [CookingJobsSummaryResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<CookingJobsSummaryResponseDto>> adminGetCookingJobsSummary({ 
    DateTime? from,
    DateTime? to,
    DateTime? date,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/cooking-jobs/summary';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _queryParameters = <String, dynamic>{
      if (from != null) r'from': from,
      if (to != null) r'to': to,
      if (date != null) r'date': date,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    CookingJobsSummaryResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<CookingJobsSummaryResponseDto, CookingJobsSummaryResponseDto>(rawData, 'CookingJobsSummaryResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<CookingJobsSummaryResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// The kitchens that could take a job
  /// Admin dashboard, the «إسناد يدوي» picker: every active or paused kitchen with its capacity left on the job’s day, whether it serves the zone and cooks the dishes, its distance and whether it is available; available ones first, then by distance. Not paged. NOT_FOUND for an unknown job.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [CookingJobCandidateListResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<CookingJobCandidateListResponseDto>> adminListCookingJobCandidates({ 
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/cooking-jobs/{id}/candidates'.replaceAll('{' r'id' '}', id.toString());
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    CookingJobCandidateListResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<CookingJobCandidateListResponseDto, CookingJobCandidateListResponseDto>(rawData, 'CookingJobCandidateListResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<CookingJobCandidateListResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Days a cooking job can move to
  /// Admin dashboard, «إعادة جدولة» day picker: the days &#x60;adminRescheduleCookingJob&#x60; accepts, by the same checks and request (an available day passes it, a FULL day is DAY_FULL there): the order’s days for its cooked delivery (a non-Adha order without its current day), and before the meat is sent every open day without a kitchen that can take the job is FULL. An Eid al-Adha order: the season days, its own day kept, each with its &#x60;slots&#x60;; a day that refuses its lines is CUT_NOT_ALLOWED or COOKING_NOT_ALLOWED, as at checkout. COOKING_JOB_TRANSITION_NOT_ALLOWED (&#x60;action&#x60; &#x60;reschedule&#x60;) for a job the move refuses; NOT_FOUND for an unknown job.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [RescheduleDayListResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<RescheduleDayListResponseDto>> adminListCookingJobRescheduleDays({ 
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/cooking-jobs/{id}/reschedule-days'.replaceAll('{' r'id' '}', id.toString());
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    RescheduleDayListResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<RescheduleDayListResponseDto, RescheduleDayListResponseDto>(rawData, 'RescheduleDayListResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<RescheduleDayListResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// One day’s cooking jobs
  /// Admin dashboard, «مهام الطبخ»: the jobs due on &#x60;date&#x60; (default today), optionally of one &#x60;status&#x60; or &#x60;kitchenId&#x60;, by &#x60;dueAt&#x60; then id. Keyset paging: send &#x60;nextCursor&#x60; back as &#x60;cursor&#x60; until it is null; no total count.
  ///
  /// Parameters:
  /// * [cursor] - The `nextCursor` of the previous page; omit it for the first page. Opaque: never build or change it.
  /// * [limit] - How many items to return, 1 to 50.
  /// * [date] - The Riyadh day the jobs are due, `yyyy-MM-dd`; left out: today.
  /// * [status] - Only jobs in this status; left out: every status.
  /// * [kitchenId] - Only the jobs of this kitchen; left out: every kitchen.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [AdminCookingJobPageResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<AdminCookingJobPageResponseDto>> adminListCookingJobs({ 
    String? cursor,
    num? limit = 20,
    DateTime? date,
    CookingJobStatus? status,
    String? kitchenId,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/cooking-jobs';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _queryParameters = <String, dynamic>{
      if (cursor != null) r'cursor': cursor,
      if (limit != null) r'limit': limit,
      if (date != null) r'date': date,
      if (status != null) r'status': status,
      if (kitchenId != null) r'kitchenId': kitchenId,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    AdminCookingJobPageResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<AdminCookingJobPageResponseDto, AdminCookingJobPageResponseDto>(rawData, 'AdminCookingJobPageResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<AdminCookingJobPageResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Record the meat sent to the kitchen
  /// Admin dashboard, «أرسلت اللحم»: records Jazlah’s driver taking the meat to the kitchen; the job moves from &#x60;meat_preparing&#x60; to &#x60;meat_sent&#x60;. COOKING_JOB_TRANSITION_NOT_ALLOWED from any other status (&#x60;details: {status, action}&#x60;). NOT_FOUND for an unknown job.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [markMeatSentDto] 
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [AdminCookingJobResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<AdminCookingJobResponseDto>> adminMarkCookingJobMeatSent({ 
    required String id,
    required MarkMeatSentDto markMeatSentDto,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/cooking-jobs/{id}/meat-sent'.replaceAll('{' r'id' '}', id.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
_bodyData=jsonEncode(markMeatSentDto);
    } catch(error, stackTrace) {
      throw DioException(
         requestOptions: _options.compose(
          _dio.options,
          _path,
        ),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    AdminCookingJobResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<AdminCookingJobResponseDto, AdminCookingJobResponseDto>(rawData, 'AdminCookingJobResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<AdminCookingJobResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Move a cooking job and its order to another day
  /// Admin dashboard, «إعادة جدولة»: moves a job from &#x60;unassigned&#x60; up to &#x60;cooking&#x60;, and its order’s delivery day, to &#x60;date&#x60; in one transaction (the day capacity and the kitchen’s day load move with it). Before the meat is sent, a kitchen must be able to take the job that day: it stays at its own kitchen if that one still fits, else it moves to the nearest other fitting kitchen (&#x60;assignedBy&#x60; &#x60;auto&#x60;; an &#x60;unassigned&#x60; job gets a kitchen this way); if none fits, DAY_FULL and nothing changes. A reschedule never makes a job &#x60;unassigned&#x60;. From &#x60;meat_sent&#x60; on the meat is at the kitchen, so the job stays there even over its capacity. An Eid al-Adha order moves to &#x60;slotId&#x60; (required for it, refused for any other: ADHA_SLOT_REQUIRED &#x60;missing&#x60;, &#x60;notAdhaCart&#x60;, &#x60;notOnDate&#x60;), its own day allowed in another slot; its own slot again is RESCHEDULE_SAME_DAY. ADHA_CUT_NOT_ALLOWED (&#x60;details: {date, lineIds, allowedCutIds}&#x60;) or ADHA_COOKING_NOT_ALLOWED (&#x60;details: {date, lineIds}&#x60;): the season day refuses a line’s cut or cooking, as at checkout. DAY_NOT_AVAILABLE: the day is not open for the order (cutoff, a closed day, a non-Adha order’s current day). DAY_FULL: the day capacity, or every kitchen, is full. COOKING_JOB_TRANSITION_NOT_ALLOWED: the job is &#x60;ready&#x60;, &#x60;picked_up&#x60; or &#x60;cancelled&#x60; (&#x60;details: {status, action}&#x60;). NOT_FOUND for an unknown job. The order’s own reschedule route is unchanged.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [rescheduleCookingJobDto] 
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [AdminCookingJobResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<AdminCookingJobResponseDto>> adminRescheduleCookingJob({ 
    required String id,
    required RescheduleCookingJobDto rescheduleCookingJobDto,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/cooking-jobs/{id}/reschedule'.replaceAll('{' r'id' '}', id.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
_bodyData=jsonEncode(rescheduleCookingJobDto);
    } catch(error, stackTrace) {
      throw DioException(
         requestOptions: _options.compose(
          _dio.options,
          _path,
        ),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    AdminCookingJobResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<AdminCookingJobResponseDto, AdminCookingJobResponseDto>(rawData, 'AdminCookingJobResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<AdminCookingJobResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

}
