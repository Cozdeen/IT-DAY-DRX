namespace AssetComplaintHub.API.DTOs;

public record LoginRequest(string Email, string Password);

public record LoginResponse(
    string Token,
    int EmployeeId,
    string FullName,
    string Email,
    string Role,
    string DepartmentName,
    int DepartmentId);
