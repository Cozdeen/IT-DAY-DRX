namespace AssetComplaintHub.API.DTOs;

public record EmployeeDto(
    int EmployeeId,
    string FirstName,
    string LastName,
    string FullName,
    string Email,
    string Role,
    int DepartmentId,
    string DepartmentName,
    bool IsActive,
    DateTime CreatedAt);

public record CreateEmployeeRequest(
    string FirstName,
    string LastName,
    string Email,
    string Password,
    string Role,
    int DepartmentId);

public record UpdateEmployeeRequest(
    string FirstName,
    string LastName,
    string Role,
    int DepartmentId,
    bool IsActive);
