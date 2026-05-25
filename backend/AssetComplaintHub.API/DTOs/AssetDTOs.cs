namespace AssetComplaintHub.API.DTOs;

public record AssetDto(
    int AssetId,
    string Name,
    string AssetTag,
    string Type,
    string? SerialNumber,
    DateOnly? PurchaseDate,
    int? AssignedToId,
    string? AssignedToName,
    int? DepartmentId,
    string? DepartmentName,
    string Status,
    string? Description,
    DateTime CreatedAt,
    int ActiveComplaintsCount);

public record CreateAssetRequest(
    string Name,
    string AssetTag,
    string Type,
    string? SerialNumber,
    DateOnly? PurchaseDate,
    int? AssignedToId,
    int? DepartmentId,
    string Status,
    string? Description);

public record UpdateAssetRequest(
    string Name,
    string Type,
    string? SerialNumber,
    DateOnly? PurchaseDate,
    int? AssignedToId,
    int? DepartmentId,
    string Status,
    string? Description);
