namespace AssetComplaintHub.API.DTOs;

public record ComplaintDto(
    int ComplaintId,
    string Title,
    string Description,
    string Priority,
    string Status,
    int AssetId,
    string AssetName,
    string AssetTag,
    int SubmittedById,
    string SubmittedByName,
    int? AssignedToId,
    string? AssignedToName,
    string? Resolution,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    DateTime? ResolvedAt,
    string DepartmentName,
    int DepartmentId);

public record ComplaintDetailDto(
    int ComplaintId,
    string Title,
    string Description,
    string Priority,
    string Status,
    int AssetId,
    string AssetName,
    string AssetTag,
    string AssetType,
    int SubmittedById,
    string SubmittedByName,
    int? AssignedToId,
    string? AssignedToName,
    string? Resolution,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    DateTime? ResolvedAt,
    string DepartmentName,
    int DepartmentId,
    List<CommentDto> Comments,
    List<WorkflowDto> Workflows,
    List<AttachmentDto> Attachments);

public record AttachmentDto(
    int AttachmentId,
    string FileName,
    long FileSize,
    string ContentType,
    int UploadedById,
    string UploadedByName,
    DateTime UploadedAt);

public record CommentDto(
    int CommentId,
    int AuthorId,
    string AuthorName,
    string Content,
    bool IsInternal,
    DateTime CreatedAt);

public record WorkflowDto(
    int WorkflowId,
    string? OldStatus,
    string NewStatus,
    int ChangedById,
    string ChangedByName,
    string? Comment,
    DateTime ChangedAt);

public record CreateComplaintRequest(
    string Title,
    string Description,
    string Priority,
    int AssetId);

public record UpdateComplaintStatusRequest(
    string NewStatus,
    string? Comment,
    int? AssignedToId,
    string? Resolution);

public record AddCommentRequest(
    string Content,
    bool IsInternal);

public record ComplaintStatsDto(
    int Total,
    int New,
    int InReview,
    int InProgress,
    int Resolved,
    int Closed,
    int Rejected,
    List<DeptStatDto> ByDepartment);

public record DeptStatDto(string Department, int Count);
