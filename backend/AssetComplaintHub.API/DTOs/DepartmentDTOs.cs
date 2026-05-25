namespace AssetComplaintHub.API.DTOs;

public record DepartmentDto(
    int DepartmentId,
    string Name,
    string? Description,
    int? ResponsibleId,
    string? ResponsibleName,
    int EmployeeCount,
    int AssetCount,
    DateTime CreatedAt);

public record CreateDepartmentRequest(string Name, string? Description, int? ResponsibleId);
public record UpdateDepartmentRequest(string Name, string? Description, int? ResponsibleId);
