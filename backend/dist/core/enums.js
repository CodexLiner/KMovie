"use strict";
// Central Domain Enums for KMovie Platform
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorCode = exports.AuditEntityType = exports.AuditAction = exports.ResolutionLabel = exports.DeviceType = exports.ProcessingStage = exports.ProcessingJobStatus = exports.UploadJobStatus = exports.PlaybackSessionStatus = exports.AssetType = exports.MovieStatus = exports.PrincipalType = exports.UserStatus = exports.AdminRole = void 0;
var AdminRole;
(function (AdminRole) {
    AdminRole["SUPER_ADMIN"] = "SUPER_ADMIN";
    AdminRole["ADMIN"] = "ADMIN";
    AdminRole["EDITOR"] = "EDITOR";
    AdminRole["UPLOADER"] = "UPLOADER";
})(AdminRole || (exports.AdminRole = AdminRole = {}));
var UserStatus;
(function (UserStatus) {
    UserStatus["ACTIVE"] = "ACTIVE";
    UserStatus["SUSPENDED"] = "SUSPENDED";
    UserStatus["PENDING_VERIFICATION"] = "PENDING_VERIFICATION";
})(UserStatus || (exports.UserStatus = UserStatus = {}));
var PrincipalType;
(function (PrincipalType) {
    PrincipalType["ADMIN"] = "ADMIN";
    PrincipalType["USER"] = "USER";
})(PrincipalType || (exports.PrincipalType = PrincipalType = {}));
var MovieStatus;
(function (MovieStatus) {
    MovieStatus["DRAFT"] = "DRAFT";
    MovieStatus["UPLOADING"] = "UPLOADING";
    MovieStatus["PROCESSING"] = "PROCESSING";
    MovieStatus["READY"] = "READY";
    MovieStatus["SCHEDULED"] = "SCHEDULED";
    MovieStatus["LIVE"] = "LIVE";
    MovieStatus["UNPUBLISHED"] = "UNPUBLISHED";
    MovieStatus["ARCHIVED"] = "ARCHIVED";
    MovieStatus["FAILED"] = "FAILED";
})(MovieStatus || (exports.MovieStatus = MovieStatus = {}));
var AssetType;
(function (AssetType) {
    AssetType["POSTER"] = "POSTER";
    AssetType["BACKDROP"] = "BACKDROP";
    AssetType["SUBTITLE"] = "SUBTITLE";
    AssetType["AUDIO"] = "AUDIO";
    AssetType["MASTER_VIDEO"] = "MASTER_VIDEO";
    AssetType["HLS_SEGMENT"] = "HLS_SEGMENT";
    AssetType["HLS_PLAYLIST"] = "HLS_PLAYLIST";
})(AssetType || (exports.AssetType = AssetType = {}));
var PlaybackSessionStatus;
(function (PlaybackSessionStatus) {
    PlaybackSessionStatus["ACTIVE"] = "ACTIVE";
    PlaybackSessionStatus["COMPLETED"] = "COMPLETED";
    PlaybackSessionStatus["TERMINATED"] = "TERMINATED";
    PlaybackSessionStatus["EXPIRED"] = "EXPIRED";
    PlaybackSessionStatus["REVOKED"] = "REVOKED";
})(PlaybackSessionStatus || (exports.PlaybackSessionStatus = PlaybackSessionStatus = {}));
var UploadJobStatus;
(function (UploadJobStatus) {
    UploadJobStatus["INITIALIZED"] = "INITIALIZED";
    UploadJobStatus["UPLOADING"] = "UPLOADING";
    UploadJobStatus["COMPLETED"] = "COMPLETED";
    UploadJobStatus["FAILED"] = "FAILED";
    UploadJobStatus["CANCELLED"] = "CANCELLED";
})(UploadJobStatus || (exports.UploadJobStatus = UploadJobStatus = {}));
var ProcessingJobStatus;
(function (ProcessingJobStatus) {
    ProcessingJobStatus["QUEUED"] = "QUEUED";
    ProcessingJobStatus["PROCESSING"] = "PROCESSING";
    ProcessingJobStatus["COMPLETED"] = "COMPLETED";
    ProcessingJobStatus["FAILED"] = "FAILED";
    ProcessingJobStatus["CANCELLED"] = "CANCELLED";
})(ProcessingJobStatus || (exports.ProcessingJobStatus = ProcessingJobStatus = {}));
var ProcessingStage;
(function (ProcessingStage) {
    ProcessingStage["QUEUED"] = "QUEUED";
    ProcessingStage["PROBING"] = "PROBING";
    ProcessingStage["TRANSCODING_1080P"] = "TRANSCODING_1080P";
    ProcessingStage["TRANSCODING_720P"] = "TRANSCODING_720P";
    ProcessingStage["TRANSCODING_480P"] = "TRANSCODING_480P";
    ProcessingStage["TRANSCODING_360P"] = "TRANSCODING_360P";
    ProcessingStage["GENERATING_MASTER_PLAYLIST"] = "GENERATING_MASTER_PLAYLIST";
    ProcessingStage["VALIDATING_ASSETS"] = "VALIDATING_ASSETS";
    ProcessingStage["DONE"] = "DONE";
})(ProcessingStage || (exports.ProcessingStage = ProcessingStage = {}));
var DeviceType;
(function (DeviceType) {
    DeviceType["ANDROID_MOBILE"] = "ANDROID_MOBILE";
    DeviceType["ANDROID_TV"] = "ANDROID_TV";
    DeviceType["WEB"] = "WEB";
    DeviceType["TABLET"] = "TABLET";
})(DeviceType || (exports.DeviceType = DeviceType = {}));
var ResolutionLabel;
(function (ResolutionLabel) {
    ResolutionLabel["RES_1080P"] = "1080p";
    ResolutionLabel["RES_720P"] = "720p";
    ResolutionLabel["RES_480P"] = "480p";
    ResolutionLabel["RES_360P"] = "360p";
})(ResolutionLabel || (exports.ResolutionLabel = ResolutionLabel = {}));
var AuditAction;
(function (AuditAction) {
    AuditAction["ADMIN_LOGIN"] = "ADMIN_LOGIN";
    AuditAction["MOVIE_CREATE"] = "MOVIE_CREATE";
    AuditAction["MOVIE_UPDATE"] = "MOVIE_UPDATE";
    AuditAction["MOVIE_DELETE"] = "MOVIE_DELETE";
    AuditAction["MOVIE_PUBLISH_IMMEDIATE"] = "MOVIE_PUBLISH_IMMEDIATE";
    AuditAction["MOVIE_PUBLISH_SCHEDULE"] = "MOVIE_PUBLISH_SCHEDULE";
    AuditAction["MOVIE_UNPUBLISH"] = "MOVIE_UNPUBLISH";
    AuditAction["MOVIE_ARCHIVE"] = "MOVIE_ARCHIVE";
    AuditAction["MOVIE_RESTORE"] = "MOVIE_RESTORE";
    AuditAction["VIDEO_UPLOAD_INITIATE"] = "VIDEO_UPLOAD_INITIATE";
    AuditAction["VIDEO_UPLOAD_COMPLETE"] = "VIDEO_UPLOAD_COMPLETE";
    AuditAction["VIDEO_UPLOAD_CANCEL"] = "VIDEO_UPLOAD_CANCEL";
    AuditAction["USER_SUSPEND"] = "USER_SUSPEND";
    AuditAction["USER_ACTIVATE"] = "USER_ACTIVATE";
    AuditAction["TMDB_IMPORT"] = "TMDB_IMPORT";
    AuditAction["TMDB_METADATA_REFRESH"] = "TMDB_METADATA_REFRESH";
})(AuditAction || (exports.AuditAction = AuditAction = {}));
var AuditEntityType;
(function (AuditEntityType) {
    AuditEntityType["ADMINISTRATOR"] = "ADMINISTRATOR";
    AuditEntityType["USER"] = "USER";
    AuditEntityType["MOVIE"] = "MOVIE";
    AuditEntityType["UPLOAD_JOB"] = "UPLOAD_JOB";
    AuditEntityType["PROCESSING_JOB"] = "PROCESSING_JOB";
})(AuditEntityType || (exports.AuditEntityType = AuditEntityType = {}));
var ErrorCode;
(function (ErrorCode) {
    ErrorCode["BAD_REQUEST"] = "BAD_REQUEST";
    ErrorCode["VALIDATION_FAILED"] = "VALIDATION_FAILED";
    ErrorCode["UNAUTHORIZED"] = "UNAUTHORIZED";
    ErrorCode["INVALID_CREDENTIALS"] = "INVALID_CREDENTIALS";
    ErrorCode["FORBIDDEN"] = "FORBIDDEN";
    ErrorCode["ACCOUNT_SUSPENDED"] = "ACCOUNT_SUSPENDED";
    ErrorCode["RESOURCE_NOT_FOUND"] = "RESOURCE_NOT_FOUND";
    ErrorCode["RESOURCE_CONFLICT"] = "RESOURCE_CONFLICT";
    ErrorCode["STREAM_LIMIT_EXCEEDED"] = "STREAM_LIMIT_EXCEEDED";
    ErrorCode["UNPROCESSABLE_ENTITY"] = "UNPROCESSABLE_ENTITY";
    ErrorCode["TOO_MANY_REQUESTS"] = "TOO_MANY_REQUESTS";
    ErrorCode["INTERNAL_SERVER_ERROR"] = "INTERNAL_SERVER_ERROR";
    ErrorCode["INTEGRATION_ERROR"] = "INTEGRATION_ERROR";
    ErrorCode["PROCESSING_TIMEOUT"] = "PROCESSING_TIMEOUT";
    ErrorCode["ROUTE_NOT_FOUND"] = "ROUTE_NOT_FOUND";
})(ErrorCode || (exports.ErrorCode = ErrorCode = {}));
//# sourceMappingURL=enums.js.map